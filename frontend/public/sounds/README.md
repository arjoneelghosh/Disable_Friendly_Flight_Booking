# Sound Files

This directory contains audio feedback sounds for the voice input feature.

## Files:
- `mic-start.mp3` - Played when microphone starts recording
- `mic-stop.mp3` - Played when microphone stops recording

## Fallback:
If these files are not present, the application will automatically generate beep sounds using the Web Audio API:
- Mic start: 800Hz, 150ms (higher pitch)
- Mic stop: 400Hz, 200ms (lower pitch)

## How to add custom sounds:
1. Replace the .mp3 files with your own audio files
2. Keep the filenames the same
3. Recommended: Short sounds (< 500ms) for quick feedback
