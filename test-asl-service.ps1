# Test ASL Service Directly
Write-Host "Testing ASL Service Integration..." -ForegroundColor Cyan
Write-Host ""

cd 'C:\Users\footb\Desktop\New folder (2)\backend'

Write-Host "Step 1: Testing path resolution..." -ForegroundColor Yellow
.\venv\Scripts\python.exe -c @"
from pathlib import Path
import sys

# Simulate the path from asl_service.py
service_file = Path('app/services/asl_service.py').resolve()
print(f'Service file: {service_file}')

# Calculate GESTURE_MODULE_PATH
gesture_path = service_file.parent.parent.parent.parent / 'Gesture-Recognition-master'
print(f'Gesture module path: {gesture_path}')
print(f'Path exists: {gesture_path.exists()}')

# Check model files
models_path = gesture_path / 'models'
print(f'\nModel files:')
print(f'  palm_detection: {(models_path / "palm_detection_without_custom_op.tflite").exists()}')
print(f'  hand_landmark: {(models_path / "hand_landmark.tflite").exists()}')
print(f'  anchors: {(models_path / "anchors.csv").exists()}')
print(f'  gesture_clf: {(models_path / "gesture_clf.pkl").exists()}')
"@

Write-Host ""
Write-Host "Step 2: Testing module imports..." -ForegroundColor Yellow
.\venv\Scripts\python.exe -c @"
import sys
from pathlib import Path

gesture_path = Path('..').resolve() / 'Gesture-Recognition-master'
sys.path.insert(0, str(gesture_path))

print(f'Importing from: {gesture_path}')

try:
    from src.hand_tracker_nms import HandTrackerNMS
    print('✅ HandTrackerNMS imported')
except Exception as e:
    print(f'❌ Failed to import HandTrackerNMS: {e}')

try:
    import src.extra
    print('✅ src.extra imported')
    print(f'   Classes available: {len(src.extra.classes)} letters')
except Exception as e:
    print(f'❌ Failed to import src.extra: {e}')
"@

Write-Host ""
Write-Host "Step 3: Testing ASL service initialization..." -ForegroundColor Yellow
.\venv\Scripts\python.exe -c @"
try:
    from app.services.asl_service import get_asl_service
    print('Attempting to initialize ASL service...')
    service = get_asl_service()
    print('✅ ASL service initialized successfully!')
    print(f'   Detector: {type(service.detector).__name__}')
    print(f'   Classifier loaded: {service.gesture_clf is not None}')
    print(f'   Letters supported: {len(service.int_to_char)}')
except Exception as e:
    print(f'❌ Failed to initialize ASL service:')
    print(f'   {type(e).__name__}: {e}')
    import traceback
    traceback.print_exc()
"@

Write-Host ""
Write-Host "Step 4: Testing with sample image..." -ForegroundColor Yellow
.\venv\Scripts\python.exe -c @"
import base64
from pathlib import Path

# Check if there's a test image
gesture_path = Path('..').resolve() / 'Gesture-Recognition-master'
input_path = gesture_path / 'input'

print(f'Looking for test images in: {input_path}')
if input_path.exists():
    images = list(input_path.glob('*.jpg')) + list(input_path.glob('*.png'))
    print(f'Found {len(images)} test images')
    
    if images:
        test_image = images[0]
        print(f'Testing with: {test_image.name}')
        
        try:
            from app.services.asl_service import get_asl_service
            service = get_asl_service()
            
            # Read and encode image
            with open(test_image, 'rb') as f:
                img_data = base64.b64encode(f.read()).decode('utf-8')
                img_data = f'data:image/jpeg;base64,{img_data}'
            
            # Test recognition
            print('Running recognition...')
            letter, annotated = service.recognize_gesture(img_data)
            
            if letter:
                print(f'✅ Recognized letter: {letter}')
            else:
                print('ℹ️  No hand detected in image')
                
        except Exception as e:
            print(f'❌ Recognition failed: {e}')
    else:
        print('⚠️  No test images found')
else:
    print('⚠️  Input directory does not exist')
"@

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Test Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
