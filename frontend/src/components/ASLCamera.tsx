'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Camera, CameraOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function ASLCamera() {
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      
      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        streamRef.current = stream;
        
        // CRITICAL FIX: Force play() after metadata loads
        video.onloadedmetadata = async () => {
          console.log('✅ ASLCamera: Video metadata loaded');
          console.log(`📊 Video dimensions: ${video.videoWidth}x${video.videoHeight}`);
          
          try {
            // Force play - required for autostart to work
            await video.play();
            console.log('✅ ASLCamera: Video playing successfully');
            setIsActive(true);
            setError(null);
          } catch (playErr: any) {
            console.error('❌ ASLCamera: Autoplay blocked:', playErr);
            
            if (playErr.name === 'NotAllowedError') {
              setError('Autoplay blocked. Please click "Start Camera" again.');
            } else {
              setError('Failed to play video: ' + playErr.message);
            }
          }
        };
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera. Please check permissions.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <Card className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">ASL Camera</h3>
        <Button
          onClick={isActive ? stopCamera : startCamera}
          variant={isActive ? 'destructive' : 'default'}
          size="sm"
        >
          {isActive ? (
            <>
              <CameraOff className="w-4 h-4 mr-2" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="w-4 h-4 mr-2" />
              Start Camera
            </>
          )}
        </Button>
      </div>

      <div className="flex-1 bg-secondary rounded-lg overflow-hidden relative">
        {isActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Click "Start Camera" to begin</p>
              <p className="text-sm mt-2">ASL recognition coming soon</p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-destructive/10 text-destructive rounded-md text-sm">
          {error}
        </div>
      )}

      <div className="mt-4 text-xs text-muted-foreground">
        <p>Simplified ASL camera - model inference not yet implemented</p>
      </div>
    </Card>
  );
}
