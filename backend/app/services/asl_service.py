"""
ASL Gesture Recognition Service
Integrates the gesture recognition model for deaf/mute users
"""
import cv2
import numpy as np
import joblib
import base64
from pathlib import Path
from typing import Optional, Tuple
import sys

# Add Gesture-Recognition to path
GESTURE_MODULE_PATH = Path(__file__).parent.parent.parent.parent / "Gesture-Recognition-master"
sys.path.insert(0, str(GESTURE_MODULE_PATH))

from src.hand_tracker_nms import HandTrackerNMS
import src.extra

class ASLRecognitionService:
    """Service for recognizing ASL gestures from images"""
    
    def __init__(self):
        """Initialize the ASL recognition models"""
        models_path = GESTURE_MODULE_PATH / "models"
        
        self.detector = HandTrackerNMS(
            str(models_path / "palm_detection_without_custom_op.tflite"),
            str(models_path / "hand_landmark.tflite"),
            str(models_path / "anchors.csv"),
            box_shift=0.2,
            box_enlarge=1.3
        )
        
        self.gesture_clf = joblib.load(str(models_path / "gesture_clf.pkl"))
        self.int_to_char = src.extra.classes
        
        print("✅ ASL Recognition Service initialized")
    
    def decode_base64_image(self, base64_string: str) -> np.ndarray:
        """Decode base64 image string to numpy array"""
        # Remove data URL prefix if present
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]
        
        # Decode base64 to bytes
        img_bytes = base64.b64decode(base64_string)
        
        # Convert to numpy array
        nparr = np.frombuffer(img_bytes, np.uint8)
        
        # Decode image
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        return image
    
    def recognize_gesture(self, image_data: str) -> Tuple[Optional[str], Optional[np.ndarray]]:
        """
        Recognize ASL gesture from base64 encoded image
        
        Args:
            image_data: Base64 encoded image string
            
        Returns:
            Tuple of (recognized_letter, annotated_image)
        """
        try:
            # Decode image
            image_orig = self.decode_base64_image(image_data)
            
            if image_orig is None:
                print("❌ Failed to decode image")
                return None, None
            
            print(f"📷 Decoded image shape: {image_orig.shape}")
            print(f"📷 Image dtype: {image_orig.dtype}")
            
            # Keep original resolution (detector handles normalization internally)
            # No resize needed - this preserves aspect ratio and hand proportions
            image_rgb = cv2.cvtColor(image_orig, cv2.COLOR_BGR2RGB)
            
            # CRITICAL: Ensure image is uint8 type (detector expects this)
            if image_rgb.dtype != np.uint8:
                print(f"⚠️ Converting image from {image_rgb.dtype} to uint8")
                image_rgb = image_rgb.astype(np.uint8)
            
            print(f"🔍 Processing image: {image_rgb.shape}, dtype: {image_rgb.dtype}")
            
            # Detect hand and recognize gesture
            points, bboxes, joints = self.detector(image_rgb)
            
            print(f"👋 Detection results - Points: {points is not None}, Bboxes: {bboxes is not None}, Joints: {joints is not None}")
            
            if points is not None and joints is not None:
                print(f"✅ Hand detected! Points shape: {points.shape}, Joints shape: {joints.shape}")
                
                # Draw hand landmarks
                src.extra.draw_points(points, image_orig)
                
                # Predict sign with confidence threshold (0.85 = 85% confidence required)
                pred_sign = src.extra.predict_sign(joints, self.gesture_clf, self.int_to_char, confidence_threshold=0.85)
                
                if pred_sign is not None:
                    print(f"🔤 Predicted sign: {pred_sign}")
                    
                    # Draw sign on image (adjust position based on image height)
                    text_y_position = image_orig.shape[0] - 40  # 40 pixels from bottom
                    src.extra.draw_sign(pred_sign, image_orig, (50, text_y_position))
                    
                    return pred_sign, image_orig
                else:
                    print("⚠️ Hand detected but prediction confidence too low")
                    return None, image_orig
            else:
                print("⚠️ No hand detected in frame")
            
            return None, image_orig
            
        except Exception as e:
            print(f"❌ Error recognizing gesture: {e}")
            import traceback
            traceback.print_exc()
            return None, None
    
    def encode_image_to_base64(self, image: np.ndarray) -> str:
        """Encode numpy image array to base64 string"""
        _, buffer = cv2.imencode('.jpg', image)
        img_base64 = base64.b64encode(buffer).decode('utf-8')
        return f"data:image/jpeg;base64,{img_base64}"


# Global instance
_asl_service: Optional[ASLRecognitionService] = None

def get_asl_service() -> ASLRecognitionService:
    """Get or create ASL recognition service instance"""
    global _asl_service
    if _asl_service is None:
        _asl_service = ASLRecognitionService()
    return _asl_service
