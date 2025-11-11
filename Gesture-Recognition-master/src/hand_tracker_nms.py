import csv
import cv2
import numpy as np
import tensorflow as tf
from src.non_max_suppression import non_max_suppression_fast


class HandTrackerNMS:
    """
    Single-hand tracker using Google's Mediapipe TFLite models.
    """

    def __init__(self, palm_model, joint_model, anchors_path,
                 box_enlarge=1.5, box_shift=0.2):
        self.box_shift = box_shift
        self.box_enlarge = box_enlarge

        self.interp_palm = tf.lite.Interpreter(palm_model)
        self.interp_palm.allocate_tensors()
        self.interp_joint = tf.lite.Interpreter(joint_model)
        self.interp_joint.allocate_tensors()

        # Load SSD anchors
        with open(anchors_path, "r") as csv_f:
            self.anchors = np.r_[[x for x in csv.reader(csv_f, quoting=csv.QUOTE_NONNUMERIC)]]

        # Tensor indices
        output_details = self.interp_palm.get_output_details()
        input_details = self.interp_palm.get_input_details()
        self.in_idx = input_details[0]['index']
        self.out_reg_idx = output_details[0]['index']
        self.out_clf_idx = output_details[1]['index']

        self.in_idx_joint = self.interp_joint.get_input_details()[0]['index']
        self.out_idx_joint = self.interp_joint.get_output_details()[0]['index']

        # Rotation matrix & target coordinates
        self.R90 = np.r_[[[0, 1], [-1, 0]]]
        self._target_triangle = np.float32([[128, 128], [128, 0], [0, 128]])
        self._target_box = np.float32([
            [0, 0, 1], [256, 0, 1], [256, 256, 1], [0, 256, 1],
        ])

    def _get_triangle(self, kp0, kp2, dist=1):
        dir_v = kp2 - kp0
        norm = np.linalg.norm(dir_v)
        if norm == 0:
            return np.float32([[0, 0], [0, 0], [0, 0]])
        dir_v /= norm
        dir_v_r = dir_v @ self.R90.T
        return np.float32([kp2, kp2 + dir_v * dist, kp2 + dir_v_r * dist])

    @staticmethod
    def _triangle_to_bbox(source):
        bbox = np.c_[
            [source[2] - source[0] + source[1]],
            [source[1] + source[0] - source[2]],
            [3 * source[0] - source[1] - source[2]],
            [source[2] - source[1] + source[0]],
        ].reshape(-1, 2)
        return bbox

    @staticmethod
    def _im_normalize(img):
        return np.ascontiguousarray(2 * ((img / 255) - 0.5).astype("float32"))

    @staticmethod
    def _sigm(x):
        # Prevent overflow in exp()
        x = np.clip(x, -50, 50)
        return 1 / (1 + np.exp(-x))

    @staticmethod
    def _pad1(x):
        return np.pad(x, ((0, 0), (0, 1)), constant_values=1, mode="constant")

    def predict_joints(self, img_norm):
        self.interp_joint.set_tensor(self.in_idx_joint, img_norm.reshape(1, 256, 256, 3))
        self.interp_joint.invoke()
        joints = self.interp_joint.get_tensor(self.out_idx_joint)
        return joints.reshape(-1, 2)

    def detect_hand(self, img_norm):
        assert -1 <= img_norm.min() and img_norm.max() <= 1, \
            "img_norm should be in range [-1, 1]"
        assert img_norm.shape == (256, 256, 3), \
            "img_norm shape must be (256, 256, 3)"

        # Palm detection
        self.interp_palm.set_tensor(self.in_idx, img_norm[None])
        self.interp_palm.invoke()
        out_reg = self.interp_palm.get_tensor(self.out_reg_idx)[0]
        out_clf = self.interp_palm.get_tensor(self.out_clf_idx)[0, :, 0]

        probabilities = self._sigm(out_clf)
        detection_mask = probabilities > 0.7
        candidate_detect = out_reg[detection_mask]
        candidate_anchors = self.anchors[detection_mask]
        probabilities = probabilities[detection_mask]

        # Guard against NaN / inf
        if candidate_detect.shape[0] == 0 or not np.all(np.isfinite(candidate_detect)):
            return None, None

        moved_candidate_detect = candidate_detect.copy()
        moved_candidate_detect[:, :2] = candidate_detect[:, :2] + (candidate_anchors[:, :2] * 256)
        box_ids = non_max_suppression_fast(moved_candidate_detect[:, :4], probabilities)

        if len(box_ids) == 0:
            return None, None

        box_id = box_ids[0]
        dx, dy, w, h = candidate_detect[box_id, :4]
        center_wo_offst = candidate_anchors[box_id, :2] * 256
        keypoints = center_wo_offst + candidate_detect[box_id, 4:].reshape(-1, 2)

        side = max(w, h) * self.box_enlarge
        source = self._get_triangle(keypoints[0], keypoints[2], side)
        source -= (keypoints[0] - keypoints[2]) * self.box_shift
        return source, keypoints

    def preprocess_img(self, img):
        shape = np.r_[img.shape]
        pad = (shape.max() - shape[:2]).astype("uint32") // 2
        img_pad = np.pad(img, ((pad[0], pad[0]), (pad[1], pad[1]), (0, 0)), mode="constant")
        img_small = cv2.resize(img_pad, (256, 256))
        img_small = np.ascontiguousarray(img_small)
        img_norm = self._im_normalize(img_small)
        return img_pad, img_norm, pad

    def __call__(self, img):
        img_pad, img_norm, pad = self.preprocess_img(img)
        source, keypoints = self.detect_hand(img_norm)
        if source is None:
            return None, None, None

        scale = np.array(np.max(img.shape[:2]) / 256.0)
        Mtr = cv2.getAffineTransform(source * scale, self._target_triangle)
        img_landmark = cv2.warpAffine(self._im_normalize(img_pad), Mtr, (256, 256))

        joints = self.predict_joints(img_landmark)
        Mtr = self._pad1(Mtr.T).T
        Mtr[2, :2] = 0
        Minv = np.linalg.inv(Mtr)

        kp_orig = (self._pad1(joints) @ Minv.T)[:, :2]
        box_orig = (self._target_box @ Minv.T)[:, :2]
        kp_orig -= pad[::-1]
        box_orig -= pad[::-1]
        return kp_orig, box_orig, joints
