'use client';

import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { playMicStart, playMicStop } from '@/lib/audio-feedback';

interface VoiceInputProps {
  onTranscript?: (text: string) => void;
  autoStart?: boolean; // For blind mode - start automatically
}

export interface VoiceInputHandle {
  startListening: () => void;
  stopListening: () => void;
  isListening: boolean;
}

const VoiceInput = forwardRef<VoiceInputHandle, VoiceInputProps>(({ onTranscript, autoStart = false }, ref) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastTranscriptRef = useRef<string>('');
  const isListeningRef = useRef<boolean>(false); // ✅ FIX: Ref to avoid stale closure
  const isRestartingRef = useRef<boolean>(false); // ✅ FIX: Prevent double restarts

  // Expose startListening/stopListening to parent via ref
  useImperativeHandle(ref, () => ({
    startListening,
    stopListening,
    isListening
  }));

  useEffect(() => {
    // Auto-start for blind mode
    if (autoStart && typeof window !== 'undefined') {
      const timer = setTimeout(() => {
        console.log('Auto-starting voice for blind mode...');
        startListening();
      }, 1500); // Start after 1.5 seconds
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const visualizeAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      microphone.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateLevel = () => {
        if (!isListening) return;
        
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(average);
        
        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };
      
      updateLevel();
    } catch (err) {
      console.error('Failed to access microphone:', err);
      // Fallback to simulated visualization
      const interval = setInterval(() => {
        if (isListening) {
          setAudioLevel(Math.random() * 50 + 20);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  };

  const startListening = async () => {
    setError(null);
    setTranscript('');
    lastTranscriptRef.current = '';
    isRestartingRef.current = false; // ✅ FIX: Clear restart flag
    console.log('🎤 Starting voice input with clean state');
    
    // Ensure we're in a browser environment
    if (typeof window === 'undefined') {
      setError('Voice recognition only works in the browser');
      return;
    }
    
    // Check for browser support
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Speech recognition not supported. Please use Chrome, Edge, or Safari.');
      return;
    }

    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      // Use simpler settings that work more reliably
      recognition.continuous = true; // Changed to false for better reliability
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;
      
      recognition.onstart = () => {
        console.log('🎤 Speech recognition started - Ready to listen');
        setIsListening(true);
        isListeningRef.current = true; // ✅ FIX: Sync ref
        isRestartingRef.current = false; // Clear restart flag
        setError(null);
        visualizeAudio();
        
        // 🔊 Play mic start sound for blind users
        playMicStart();
      };
      
      recognition.onresult = (event: any) => {
        // Get only the LATEST result, not all accumulated results
        const lastResultIndex = event.results.length - 1;
        const lastResult = event.results[lastResultIndex];
        const transcript = lastResult[0].transcript;
        
        console.log(`📝 Voice result [${lastResultIndex}]: "${transcript}" (Final: ${lastResult.isFinal})`);
        
        setTranscript(transcript);
        setError(null); // Clear error when receiving results
        
        // Send final transcript to chat
        if (lastResult.isFinal && transcript.trim() && transcript !== lastTranscriptRef.current) {
          lastTranscriptRef.current = transcript;
          if (onTranscript) {
            console.log('✅ Sending to chat:', transcript);
            onTranscript(transcript);
            
            // Automatically restart recognition for next input (for blind users)
            // This clears the internal buffer and gives us a fresh session
            setTimeout(() => {
              if (recognitionRef.current && isListeningRef.current && !isRestartingRef.current) {
                try {
                  console.log('🔄 Auto-restarting recognition for next input...');
                  isRestartingRef.current = true; // ✅ FIX: Prevent double restart
                  setTranscript(''); // Clear UI
                  recognitionRef.current.stop(); // Will trigger onend which auto-restarts
                  lastTranscriptRef.current = ''; // Reset ref for next input
                } catch (e) {
                  console.error('Failed to restart recognition:', e);
                  isRestartingRef.current = false;
                }
              }
            }, 500); // Quick restart (500ms) for continuous hands-free use
          }
        }
      };
      
      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        let errorMessage = 'Voice input error';
        let helpText = '';
        
        switch (event.error) {
          case 'network':
            errorMessage = 'Speech API temporarily unavailable';
            helpText = 'This is a known issue with Google\'s Web Speech API. Please use the text chat below instead, or try again in a few minutes.';
            break;
          case 'not-allowed':
            errorMessage = 'Microphone access denied';
            helpText = 'Click the lock icon in your address bar and allow microphone access, then refresh the page.';
            break;
          case 'no-speech':
            errorMessage = 'No speech detected';
            helpText = 'Make sure your microphone is working and speak clearly. You can also type in the chat box below.';
            break;
          case 'audio-capture':
            errorMessage = 'No microphone found';
            helpText = 'Connect a microphone or headset and try again. You can use text chat in the meantime.';
            break;
          case 'service-not-allowed':
            errorMessage = 'Speech service blocked';
            helpText = 'Your browser or network may be blocking the speech API. Try using Edge browser or type in the chat box.';
            break;
          default:
            errorMessage = `Error: ${event.error}`;
            helpText = 'An unexpected error occurred. Please use the text chat box below instead.';
        }
        
        setError(`${errorMessage}. ${helpText}`);
        setIsListening(false);
        isListeningRef.current = false; // ✅ FIX: Sync ref on error
        isRestartingRef.current = false;
      };
      
      recognition.onend = () => {
        console.log('🛑 Speech recognition ended');
        // ✅ FIX: Use ref instead of state to avoid stale closure
        if (isListeningRef.current && recognitionRef.current) {
          console.log('♻️ Auto-restarting recognition for continuous use...');
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error('❌ Failed to restart:', e);
            setIsListening(false);
            isListeningRef.current = false;
            isRestartingRef.current = false;
            setAudioLevel(0);
          }
        } else {
          console.log('👋 Stopping - user ended session');
          setIsListening(false);
          isListeningRef.current = false;
          isRestartingRef.current = false;
          setAudioLevel(0);
        }
      };
      
      recognitionRef.current = recognition;
      
      console.log('Starting speech recognition...');
      recognition.start();
    } catch (err: any) {
      console.error('Failed to start recognition:', err);
      setError('Unable to start voice recognition. Please use the text chat box below instead. Error: ' + (err.message || 'Unknown error'));
    }
  };

  const stopListening = () => {
    console.log('🛑 User manually stopping voice input');
    isListeningRef.current = false; // ✅ FIX: Update ref FIRST to prevent restart
    isRestartingRef.current = false;
    
    // 🔊 Play mic stop sound for blind users
    playMicStop();
    
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    setIsListening(false);
    setAudioLevel(0);
    setTranscript('');
    lastTranscriptRef.current = '';
    console.log('✅ Voice stopped and all state cleared');
  };

  return (
    <Card className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Voice Input</h3>
        <Button
          onClick={isListening ? stopListening : startListening}
          variant={isListening ? 'destructive' : 'default'}
          size="sm"
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4 mr-2" />
              Stop
            </>
          ) : (
            <>
              <Mic className="w-4 h-4 mr-2" />
              Start
            </>
          )}
        </Button>
      </div>

      <div className="flex-1 bg-secondary rounded-lg p-6 flex items-center justify-center">
        {isListening ? (
          <div className="text-center w-full">
            <div className="mb-4">
              <Mic className="w-12 h-12 mx-auto text-primary animate-pulse" />
            </div>
            
            {/* Audio visualizer */}
            <div className="flex items-end justify-center gap-1 h-24 mb-4">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="w-2 bg-primary rounded-full transition-all duration-75"
                  style={{
                    height: `${Math.max(10, Math.random() * audioLevel)}%`,
                  }}
                />
              ))}
            </div>
            
            <p className="text-sm text-muted-foreground">Listening...</p>
            {transcript && (
              <p className="mt-4 text-foreground">{transcript}</p>
            )}
          </div>
        ) : (
          <div className="text-center">
            <Mic className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground">Click "Start" to use voice input</p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-md text-sm">
          <p className="font-semibold mb-2">⚠️ Voice Input Unavailable</p>
          <p className="text-xs leading-relaxed">{error}</p>
          <p className="text-xs mt-2 opacity-80">💡 You can still use the text chat box below - it works perfectly!</p>
        </div>
      )}
    </Card>
  );
});

VoiceInput.displayName = 'VoiceInput';

export default VoiceInput;
