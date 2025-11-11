'use client';

import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff } from 'lucide-react';
import { aslAPI } from '@/lib/api';

interface ASLInputProps {
  onText?: (text: string) => void;
  autoStart?: boolean; // For deaf/mute mode - start automatically
}

export default function ASLInput({ onText, autoStart = false }: ASLInputProps) {
  const [isActive, setIsActive] = useState(false);
  const [recognizedText, setRecognizedText] = useState(''); // Complete sentence
  const [currentWord, setCurrentWord] = useState(''); // Current word being built
  const [currentLetter, setCurrentLetter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(0); // Auto-space countdown
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastLetterRef = useRef<string>('');
  const letterCountRef = useRef<number>(0);
  const letterConfirmedRef = useRef<boolean>(false); // Track if current letter is already added
  const currentWordRef = useRef<string>(''); // Track current word for timer logic
  const recognizedTextRef = useRef<string>(''); // Track recognized text for timer logic (avoid stale closures)
  const autoSpaceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const noHandTimerRef = useRef<NodeJS.Timeout | null>(null);
  const noHandCountdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastDetectionTimeRef = useRef<number>(Date.now());

  // Component mount logging & comprehensive cleanup on unmount
  useEffect(() => {
    console.log('🎬 ASLInput component mounted');
    console.log('🔍 autoStart prop:', autoStart);
    
    return () => {
      console.log('🔚 ASLInput component unmounting');
      console.log("🧹 Cleaning up all timers and resources");
      
      // Clear all timers
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (noHandTimerRef.current) {
        clearTimeout(noHandTimerRef.current);
        noHandTimerRef.current = null;
      }
      if (autoSpaceTimerRef.current) {
        clearTimeout(autoSpaceTimerRef.current);
        autoSpaceTimerRef.current = null;
      }
      if (noHandCountdownIntervalRef.current) {
        clearInterval(noHandCountdownIntervalRef.current);
        noHandCountdownIntervalRef.current = null;
      }
      
      // Stop camera stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          track.stop();
          console.log("🛑 Stopped camera track:", track.kind);
        });
        streamRef.current = null;
      }
    };
  }, [autoStart]);

  // Auto-start for deaf/mute mode
  useEffect(() => {
    if (autoStart && typeof window !== 'undefined') {
      const timer = setTimeout(() => {
        console.log('🚀 Auto-starting ASL camera for deaf/mute mode...');
        console.log('🔍 Checking video element ref:', videoRef.current ? 'EXISTS' : 'NULL');
        
        if (videoRef.current) {
          console.log('✅ Video element ready, starting camera...');
          startCamera();
        } else {
          console.error('❌ Video element not ready yet, retrying in 500ms...');
          // Retry after a short delay if ref isn't ready
          setTimeout(() => {
            console.log('🔁 Retry attempt...');
            startCamera();
          }, 500);
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    setDebugInfo('Starting camera...');
    console.log('🎥 Starting ASL camera...');
    
    // Check if video element exists
    if (!videoRef.current) {
      console.error('❌ Video element ref is NULL - cannot start camera');
      setError('Video element not ready. Please wait and try again.');
      setDebugInfo('');
      return;
    }
    
    console.log('✅ Video element ref exists, proceeding...');
    
    try {
      // Request camera access
      setDebugInfo('Requesting camera access...');
      console.log('📷 Requesting camera access...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        }
      });

      setDebugInfo('Camera access granted');
      console.log('✅ Camera access granted, stream:', stream);

      if (videoRef.current) {
        setDebugInfo('Setting video source...');
        console.log('📹 Setting video source...');
        
        const video = videoRef.current;
        video.srcObject = stream;
        streamRef.current = stream;
        
        setDebugInfo('Waiting for video metadata...');
        
        // CRITICAL FIX: Force play() after metadata loads
        video.onloadedmetadata = async () => {
          setDebugInfo('Video metadata loaded, forcing play...');
          console.log('✅ Video metadata loaded');
          console.log(`📊 Video dimensions: ${video.videoWidth}x${video.videoHeight}`);
          console.log(`📊 Video readyState: ${video.readyState}`);
          
          try {
            // FORCE play - required for autostart to work
            await video.play();
            
            setDebugInfo('Video playing successfully!');
            console.log('✅ Video playing successfully');
            setIsActive(true); // Set active AFTER play succeeds
            console.log('🔓 isActive set to TRUE - UI should now be visible');
            setAutoplayBlocked(false); // Clear autoplay block flag
            
            // Start recognition loop after video is confirmed playing
            setTimeout(() => {
              console.log('🔄 Starting recognition loop...');
              setDebugInfo('Recognition active');
              
              intervalRef.current = setInterval(() => {
                captureAndRecognize();
              }, 1000); // Capture every 1 second
              
              // Clear debug message after 2 seconds
              setTimeout(() => setDebugInfo(''), 2000);
            }, 1000);
            
          } catch (playErr: any) {
            console.error('❌ Autoplay blocked or play failed:', playErr);
            setDebugInfo('');
            
            if (playErr.name === 'NotAllowedError') {
              setError('Autoplay blocked by browser. Please click "Allow Camera" below.');
              setAutoplayBlocked(true);
            } else {
              setError('Failed to play video: ' + playErr.message);
            }
            setIsActive(false);
          }
        };
        
        // Fallback: If metadata doesn't load within 2 seconds, try to play anyway
        setTimeout(() => {
          if (video.readyState >= 2 && !isActive) {
            console.log('⚠️ Fallback: Forcing play without waiting for event');
            video.play().catch(e => {
              console.error('Fallback play failed:', e);
              setError('Camera started but video won\'t play. Click "Start Camera" manually.');
            });
          }
        }, 2000);
        
      } else {
        setDebugInfo('');
        console.error('❌ Video ref is null');
        setError('Video element not found');
      }
    } catch (err: any) {
      setDebugInfo('');
      console.error('❌ Failed to access camera:', err);
      if (err.name === 'NotAllowedError') {
        setError('Camera permission denied. Please allow camera access in browser settings.');
      } else if (err.name === 'NotFoundError') {
        setError('No camera found. Please connect a camera and try again.');
      } else {
        setError('Failed to access camera: ' + (err.message || 'Unknown error'));
      }
    }
  };

  const stopCamera = () => {
    // Stop recognition loop
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Stop auto-space timer
    if (autoSpaceTimerRef.current) {
      clearTimeout(autoSpaceTimerRef.current);
      autoSpaceTimerRef.current = null;
    }

    // Stop no-hand timer
    if (noHandTimerRef.current) {
      clearTimeout(noHandTimerRef.current);
      noHandTimerRef.current = null;
    }
    
    // Stop no-hand countdown interval
    if (noHandCountdownIntervalRef.current) {
      clearInterval(noHandCountdownIntervalRef.current);
      noHandCountdownIntervalRef.current = null;
    }

    // Stop camera stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsActive(false);
    setIsProcessing(false);
    setCountdown(0);
  };

  const captureAndRecognize = async () => {
    console.log('🔍 captureAndRecognize called');
    
    if (!videoRef.current) {
      console.error('❌ videoRef.current is null - video element was unmounted!');
      // Stop the interval if video ref is lost
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    
    if (!canvasRef.current) {
      console.error('❌ canvasRef.current is null');
      return;
    }
    
    if (isProcessing) {
      console.log('⏳ Already processing, skipping frame');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    console.log(`📹 Video state: readyState=${video.readyState}, videoWidth=${video.videoWidth}, videoHeight=${video.videoHeight}`);
    
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      console.log('⚠️ Video dimensions are 0, skipping frame');
      return;
    }

    try {
      setIsProcessing(true);
      console.log('🎬 Starting frame capture...');
      
      const context = canvas.getContext('2d');

      if (!context) {
        console.error('❌ Canvas context is null - browser may not support 2D canvas');
        setIsProcessing(false);
        return;
      }

      // Set canvas size to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      console.log(`🖼️ Canvas size set to: ${canvas.width}x${canvas.height}`);

      // Draw current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      console.log('✅ Frame drawn to canvas');

      // Convert canvas to base64
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      console.log(`📦 Image data size: ${imageData.length} bytes`);

      // Send to backend for recognition with retry logic
      console.log('📡 Sending to backend...');
      let response;
      let retries = 0;
      const maxRetries = 3;
      
      while (retries <= maxRetries) {
        try {
          response = await aslAPI.recognizeGesture(imageData);
          console.log('✅ Backend response:', response);
          break; // Success - exit retry loop
        } catch (apiError: any) {
          retries++;
          if (retries > maxRetries) {
            throw apiError; // Max retries reached, propagate error
          }
          
          const backoffMs = Math.min(1000 * Math.pow(2, retries - 1), 4000); // 1s, 2s, 4s max
          console.warn(`⚠️ API call failed (attempt ${retries}/${maxRetries}), retrying in ${backoffMs}ms...`, apiError.message);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
      
      if (!response) {
        throw new Error('Failed to get response after retries');
      }
      
      // Store annotated image for debugging
      if (response.annotated_image) {
        console.log(`🖼️ Annotated image received: ${response.annotated_image.substring(0, 50)}... (${response.annotated_image.length} chars)`);
        setAnnotatedImage(response.annotated_image);
      } else {
        console.log('⚠️ No annotated image in response');
      }

      if (response.letter) {
        console.log(`🔤 Recognized letter: ${response.letter}`);
        setCurrentLetter(response.letter);
        lastDetectionTimeRef.current = Date.now();
        
        // Clear no-hand timer and countdown interval since we detected a hand
        if (noHandTimerRef.current) {
          clearTimeout(noHandTimerRef.current);
          noHandTimerRef.current = null;
          console.log('🛑 Cleared auto-space timer (hand detected)');
        }
        if (noHandCountdownIntervalRef.current) {
          clearInterval(noHandCountdownIntervalRef.current);
          noHandCountdownIntervalRef.current = null;
          console.log('🛑 Cleared countdown interval (hand detected)');
        }
        setCountdown(0);
        
        // Check if this is a new letter or same letter
        if (response.letter === lastLetterRef.current) {
          // Same letter - only increment if not already confirmed
          if (!letterConfirmedRef.current) {
            letterCountRef.current += 1;
            console.log(`📊 Letter count: ${letterCountRef.current}/3 (hold steady!)`);
            
            // After 3 seconds (3 detections at 1s interval), confirm letter
            if (letterCountRef.current >= 3) {
              setCurrentWord(prev => {
                const newWord = prev + response.letter;
                currentWordRef.current = newWord; // Update ref
                console.log(`✅ Letter confirmed! Adding "${response.letter}" to word: "${prev}" → "${newWord}"`);
                console.log(`📝 CurrentWord state updated to: "${newWord}" (ref also updated)`);
                return newWord;
              });
              
              // Mark letter as confirmed to prevent re-adding
              letterConfirmedRef.current = true;
              console.log(`🔒 Letter locked. Remove hand or change sign for next letter.`);
              
              // Start countdown timer - no visual countdown yet
              setCountdown(0);
            }
          } else {
            // Letter already confirmed, just keep displaying it
            console.log(`⏸️ Letter already added, waiting for hand removal or new letter`);
          }
        } else {
          // Different letter detected - reset everything
          console.log(`🆕 New letter detected: "${response.letter}" (was "${lastLetterRef.current}") - starting fresh`);
          lastLetterRef.current = response.letter;
          letterCountRef.current = 1;
          letterConfirmedRef.current = false;
          setCountdown(0);
        }
      } else {
        // No hand detected
        console.log('ℹ️ No hand detected in frame');
        setCurrentLetter('');
        
        // Reset letter detection state
        if (lastLetterRef.current) {
          console.log('👋 Hand removed - ready for next letter');
          lastLetterRef.current = '';
          letterCountRef.current = 0;
          letterConfirmedRef.current = false;
        }
        
        // Start no-hand timer for auto-spacing (5 seconds)
        // Only start if timer isn't already running and we have a word to space
        if (!noHandTimerRef.current && currentWordRef.current.trim()) {
          console.log(`⏱️ Starting 5-second no-hand timer for auto-space (current word: "${currentWordRef.current}")`);
          let countdown = 5;
          setCountdown(countdown);
          
          // Clear any existing countdown interval
          if (noHandCountdownIntervalRef.current) {
            clearInterval(noHandCountdownIntervalRef.current);
          }
          
          noHandCountdownIntervalRef.current = setInterval(() => {
            countdown -= 1;
            setCountdown(countdown);
            console.log(`⏱️ Auto-space countdown: ${countdown}s`);
            
            if (countdown <= 0) {
              if (noHandCountdownIntervalRef.current) {
                clearInterval(noHandCountdownIntervalRef.current);
                noHandCountdownIntervalRef.current = null;
              }
            }
          }, 1000);
          
          noHandTimerRef.current = setTimeout(() => {
            console.log('⏱️ 5 seconds no hand - auto-spacing word');
            confirmWord();
            setCountdown(0);
            if (noHandCountdownIntervalRef.current) {
              clearInterval(noHandCountdownIntervalRef.current);
              noHandCountdownIntervalRef.current = null;
            }
            noHandTimerRef.current = null;
          }, 5000);
        }
      }
    } catch (err: any) {
      console.error('❌ Recognition error:', err);
      console.error('Error details:', {
        message: err.message,
        stack: err.stack,
        response: err.response?.data
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // No longer needed - using no-hand detection instead
  // const startAutoSpaceTimer = () => { ... };

  // Confirm current word and add to sentence
  const confirmWord = () => {
    if (currentWordRef.current.trim()) {
      // Use recognizedTextRef instead of recognizedText state to avoid stale closures
      const newSentence = recognizedTextRef.current ? `${recognizedTextRef.current} ${currentWordRef.current.trim()}` : currentWordRef.current.trim();
      console.log(`✅ Word confirmed: "${currentWordRef.current}" → Sentence: "${newSentence}"`);
      console.log(`📊 Previous sentence (from ref): "${recognizedTextRef.current}"`);
      setRecognizedText(newSentence);
      recognizedTextRef.current = newSentence; // Sync ref to avoid stale closures
      setCurrentWord('');
      currentWordRef.current = ''; // Update ref
      setCountdown(0);
      
      // Clear all timers
      if (autoSpaceTimerRef.current) {
        clearTimeout(autoSpaceTimerRef.current);
        autoSpaceTimerRef.current = null;
      }
      if (noHandTimerRef.current) {
        clearTimeout(noHandTimerRef.current);
        noHandTimerRef.current = null;
      }
      if (noHandCountdownIntervalRef.current) {
        clearInterval(noHandCountdownIntervalRef.current);
        noHandCountdownIntervalRef.current = null;
      }
      
      // Reset letter detection state
      lastLetterRef.current = '';
      letterCountRef.current = 0;
      letterConfirmedRef.current = false;
    }
  };

  // Delete last character from current word or last word from sentence
  const deleteLastChar = () => {
    if (currentWordRef.current) {
      // Delete from current word
      const newWord = currentWordRef.current.slice(0, -1);
      setCurrentWord(newWord);
      currentWordRef.current = newWord; // Update ref
      console.log(`🗑️ Deleted char from current word: "${newWord}"`);
      
      // Reset letter detection state
      lastLetterRef.current = '';
      letterCountRef.current = 0;
      letterConfirmedRef.current = false;
    } else if (recognizedText) {
      // Delete last word from sentence
      const words = recognizedText.trim().split(' ');
      words.pop();
      const newText = words.join(' ');
      setRecognizedText(newText);
      recognizedTextRef.current = newText; // Sync ref
      console.log(`🗑️ Deleted last word from sentence: "${newText}"`);
    }
  };

  const clearText = () => {
    setRecognizedText('');
    recognizedTextRef.current = ''; // Sync ref
    setCurrentWord('');
    currentWordRef.current = ''; // Clear ref
    setCurrentLetter('');
    setCountdown(0);
    lastLetterRef.current = '';
    letterCountRef.current = 0;
    letterConfirmedRef.current = false;
    
    if (autoSpaceTimerRef.current) {
      clearTimeout(autoSpaceTimerRef.current);
      autoSpaceTimerRef.current = null;
    }
    
    if (noHandTimerRef.current) {
      clearTimeout(noHandTimerRef.current);
      noHandTimerRef.current = null;
    }
    
    if (noHandCountdownIntervalRef.current) {
      clearInterval(noHandCountdownIntervalRef.current);
      noHandCountdownIntervalRef.current = null;
    }
  };

  const sendText = () => {
    // Cancel any pending auto-space timers to prevent race condition
    if (noHandTimerRef.current) {
      clearTimeout(noHandTimerRef.current);
      noHandTimerRef.current = null;
      console.log('🛑 Cancelled auto-space timer (manual send)');
    }
    if (noHandCountdownIntervalRef.current) {
      clearInterval(noHandCountdownIntervalRef.current);
      noHandCountdownIntervalRef.current = null;
      console.log('🛑 Cancelled countdown interval (manual send)');
    }
    setCountdown(0);
    
    // Build final text directly without waiting for async state updates
    let textToSend = recognizedText.trim();
    
    if (currentWord.trim()) {
      textToSend = textToSend ? 
        `${textToSend} ${currentWord.trim()}` : 
        currentWord.trim();
    }
    
    if (textToSend && onText) {
      console.log(`💬 Sending to chat: "${textToSend}"`);
      onText(textToSend);
      clearText();
    }
  };

  return (
    <Card className="p-3 h-full flex flex-col relative">
      {/* Status Box - Top Right Corner */}
      <div className="absolute top-2 right-2 bg-black/80 text-white text-[10px] p-1 rounded z-50 flex items-center gap-1">
        <span>{isActive ? '✅' : '⭕'}</span>
        <span>Video: {videoRef.current ? '✅' : '❌'}</span>
        <span>Canvas: {canvasRef.current ? '✅' : '❌'}</span>
      </div>

      {/* Header with Start/Stop */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-base font-semibold">ASL Sign Language Detector</h3>
        <Button
          onClick={isActive ? stopCamera : startCamera}
          variant={isActive ? 'destructive' : 'default'}
          size="sm"
        >
          {isActive ? (
            <>
              <CameraOff className="w-3 h-3 mr-1" />
              Stop
            </>
          ) : (
            <>
              <Camera className="w-3 h-3 mr-1" />
              Start
            </>
          )}
        </Button>
      </div>

      {/* Debug Panel with Status + Action Buttons */}
      <div className="mb-2 p-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 border-2 border-blue-400 rounded">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs font-mono flex-wrap flex-1">
            <span className="text-blue-300 font-bold">Letter: <span className="text-yellow-400">{currentLetter || "-"}</span></span>
            <span className="text-green-300 font-bold">Word: <span className="text-white">"{currentWord}"</span></span>
            <span className="text-purple-300 font-bold">Sentence: <span className="text-white">{recognizedText ? `"${recognizedText}"` : "-"}</span></span>
            {countdown > 0 && (
              <span className="text-red-400 font-bold animate-pulse">⏱️ {countdown}s</span>
            )}
          </div>
          <div className="flex gap-1">
            <Button 
              onClick={sendText} 
              size="sm" 
              variant="default"
              disabled={!currentWord.trim() && !recognizedText.trim()}
              className="bg-green-600 hover:bg-green-700 h-7 px-2 text-xs"
            >
              ✅ Send
            </Button>
            <Button 
              onClick={deleteLastChar} 
              size="sm" 
              variant="outline"
              disabled={!currentWord && !recognizedText}
              className="h-7 px-2 text-xs"
            >
              ⌫ Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Live Camera Preview */}
      <div className="bg-black rounded-lg overflow-hidden flex items-center justify-center relative mb-2" style={{ height: '300px' }}>
        <div className="relative w-full h-full flex items-center justify-center">
          {/* Video element - ALWAYS rendered but may be hidden */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`border-2 border-green-500 ${annotatedImage ? 'hidden' : 'block'}`}
            style={{ 
              transform: 'scaleX(-1)', 
              width: '100%',
              height: '100%',
              objectFit: 'contain'
            }}
          />
          
          {/* Annotated image overlay - shows when available */}
          {annotatedImage && (
            <img 
              src={annotatedImage} 
              alt="Live ASL Detection" 
              className="border-2 border-green-500"
              style={{ 
                transform: 'scaleX(-1)', 
                width: '100%',
                height: '100%',
                objectFit: 'contain'
              }}
            />
          )}
          
          {/* Simple overlay - current letter + progress */}
          {isActive && currentLetter && (
            <div className="absolute top-2 left-2 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
              <div className="text-3xl font-bold">{currentLetter}</div>
              <div className="text-xs text-center mt-1">
                {letterCountRef.current >= 3 ? '✅ Confirmed' : `${letterCountRef.current}/3`}
              </div>
            </div>
          )}
          
          {/* Placeholder - show when inactive */}
          {!isActive && (
            <div className="text-center p-8 absolute inset-0 flex items-center justify-center">
              <div>
                <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-sm text-muted-foreground">
                  {debugInfo || "Click 'Start Camera' to begin sign language recognition"}
                </p>
                {debugInfo && (
                  <p className="text-xs text-yellow-500 mt-2">
                    Status: {debugInfo}
                  </p>
                )}
                {autoplayBlocked && (
                  <Button 
                    onClick={startCamera} 
                    variant="default" 
                    size="lg"
                    className="mt-4 animate-pulse"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Allow Camera Access
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Model View - Backend Detection Preview */}
      <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded" style={{ height: '200px' }}>
        <p className="text-xs font-semibold mb-1 text-blue-400">🔍 Model View (Hand Landmarks):</p>
        {annotatedImage ? (
          <img 
            src={annotatedImage} 
            alt="Backend detection view" 
            className="w-full h-full object-contain rounded"
          />
        ) : (
          <div className="w-full h-full bg-gray-800 rounded flex items-center justify-center text-xs text-gray-400">
            {isActive ? "⏳ Waiting for hand detection..." : "📷 Start camera to see detection"}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-md text-sm">
          <p className="font-semibold mb-2">⚠️ ASL Camera Unavailable</p>
          <p className="text-xs leading-relaxed">{error}</p>
          <p className="text-xs mt-2 opacity-80">💡 You can still use the text chat box - it works perfectly!</p>
        </div>
      )}
    </Card>
  );
}
