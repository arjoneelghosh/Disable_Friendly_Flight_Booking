from scipy.spatial import distance as dist
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
import cv2

POINT_COLOR = (0, 255, 0)
CONNECTION_COLOR = (255, 0, 0)
THICKNESS = 2

np.set_printoptions(precision=4, suppress=True)

classes = {
    0: 'A',
    1: 'B',
    2: 'C',
    3: 'D',
    4: 'E',
    5: 'F',
    6: 'G',
    7: 'H',
    8: 'I',
    9: 'K',
    10: 'L',
    11: 'M',
    12: 'N',
    13: 'O',
    14: 'P',
    15: 'Q',
    16: 'R',
    17: 'S',
    18: 'T',
    19: 'U',
    20: 'V',
    21: 'W',
    22: 'X',
    23: 'Y'
}

#        8   12  16  20
#        |   |   |   |
#        7   11  15  19
#    4   |   |   |   |
#    |   6   10  14  18
#    3   |   |   |   |
#    |   5---9---13--17
#    2    \         /
#     \    \       /
#      1    \     /
#       \    \   /
#        ------0-
connections = [
    (0, 1), (1, 2), (2, 3), (3, 4),
    (5, 6), (6, 7), (7, 8),
    (9, 10), (10, 11), (11, 12),
    (13, 14), (14, 15), (15, 16),
    (17, 18), (18, 19), (19, 20),
    (0, 5), (5, 9), (9, 13), (13, 17), (0, 17)
]


def append_points(data, joints):
    data.append(joints.tolist())
    print(len(data))


def calc_distances(joints):
    dist_20_0 = dist.euclidean(joints[20], joints[0])
    dist_16_0 = dist.euclidean(joints[16], joints[0])
    dist_12_0 = dist.euclidean(joints[12], joints[0])
    dist_8_0 = dist.euclidean(joints[8], joints[0])
    dist_4_0 = dist.euclidean(joints[4], joints[0])
    dist_20_16 = dist.euclidean(joints[20], joints[16])
    dist_16_12 = dist.euclidean(joints[16], joints[12])
    dist_12_8 = dist.euclidean(joints[12], joints[8])
    dist_8_4 = dist.euclidean(joints[8], joints[4])

    return [dist_20_0, dist_16_0, dist_12_0, dist_8_0, dist_4_0,
            dist_20_16, dist_16_12, dist_12_8, dist_8_4]


def create_csv(data, output, columns):
    df = pd.DataFrame(data, columns=columns)
    df.to_csv(output, index=False)


def anomaly_clf(data, label, outliers_fraction=0.3):
    clf = IsolationForest(contamination=outliers_fraction, random_state=9)
    preds = clf.fit_predict(data)

    copied_data = data.copy(deep=True)
    copied_data['label'] = preds
    copied_data = copied_data[copied_data.label != -1]
    copied_data['label'] = label

    return copied_data


def predict_sign(joints, gesture_clf, classes, confidence_threshold=0.6):
    distances = calc_distances(joints)
    distances = np.expand_dims(distances, axis=0)

    # --- Compatibility patch for old GaussianNB models ---
    if not hasattr(gesture_clf, "var_") and hasattr(gesture_clf, "sigma_"):
        gesture_clf.var_ = gesture_clf.sigma_
    if not hasattr(gesture_clf, "theta_") and hasattr(gesture_clf, "mean_"):
        gesture_clf.theta_ = gesture_clf.mean_
    # -----------------------------------------------------

    # Get prediction with probabilities
    pred = gesture_clf.predict(distances)[0]
    
    # Get confidence scores if available
    if hasattr(gesture_clf, 'predict_proba'):
        proba = gesture_clf.predict_proba(distances)[0]
        confidence = proba[pred]
        print(f"🎯 Prediction confidence: {confidence:.3f} for class {pred} ({classes[pred]})")
        
        # Only return prediction if confidence is high enough
        if confidence < confidence_threshold:
            print(f"⚠️ Low confidence ({confidence:.3f} < {confidence_threshold}), rejecting prediction")
            return None
    
    sign = classes[pred]
    return sign


def draw_points(points, frame):
    for point in points:
        x, y = point
        cv2.circle(frame, (int(x), int(y)), THICKNESS * 2, POINT_COLOR, THICKNESS)
    for connection in connections:
        x0, y0 = points[connection[0]]
        x1, y1 = points[connection[1]]
        cv2.line(frame, (int(x0), int(y0)), (int(x1), int(y1)), CONNECTION_COLOR, THICKNESS)


def draw_bboxes(bboxes, frame):
    if bboxes is not None:
        for i in range(0, len(bboxes)):
            i_inc_wrapped = (i + 1) % len(bboxes)
            start_x, start_y = bboxes[i]
            end_x, end_y = bboxes[i_inc_wrapped]
            cv2.line(frame, (int(start_x), int(start_y)), (int(end_x), int(end_y)), (0, 0, 255), THICKNESS)


def draw_sign(pred_sign, frame, position):
    word = "".join(pred_sign)
    cv2.putText(frame, word, position,
                cv2.FONT_HERSHEY_SIMPLEX, 2, (0, 0, 255), 2, lineType=cv2.LINE_AA)
