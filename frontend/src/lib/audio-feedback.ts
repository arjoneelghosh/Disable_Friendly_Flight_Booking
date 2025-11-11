/**
 * Audio Feedback for Mic Start/Stop
 * Provides audio cues for blind users
 */

export type SoundType = 'mic-start' | 'mic-stop';

export class AudioFeedbackManager {
  private sounds: Map<SoundType, HTMLAudioElement> = new Map();
  private enabled: boolean = true;

  constructor() {
    if (typeof window === 'undefined') return;

    // Preload sounds
    this.preloadSounds();
  }

  /**
   * Preload audio files
   */
  private preloadSounds() {
    const soundFiles: Record<SoundType, string> = {
      'mic-start': '/sounds/mic-start.mp3',
      'mic-stop': '/sounds/mic-stop.mp3'
    };

    for (const [type, path] of Object.entries(soundFiles)) {
      try {
        const audio = new Audio(path);
        audio.preload = 'auto';
        audio.volume = 0.5; // 50% volume by default
        this.sounds.set(type as SoundType, audio);
        console.log(`🔊 Preloaded sound: ${type}`);
      } catch (error) {
        console.warn(`⚠️ Failed to preload sound: ${type}`, error);
      }
    }
  }

  /**
   * Play a sound
   */
  play(soundType: SoundType): Promise<void> {
    if (!this.enabled) return Promise.resolve();

    const audio = this.sounds.get(soundType);
    if (!audio) {
      console.warn(`⚠️ Sound not found: ${soundType}`);
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      // Reset audio to start
      audio.currentTime = 0;
      
      audio.onended = () => {
        console.log(`✅ Sound played: ${soundType}`);
        resolve();
      };

      audio.onerror = (error) => {
        console.error(`❌ Error playing sound: ${soundType}`, error);
        resolve(); // Resolve anyway to not block
      };

      audio.play().catch((error) => {
        console.warn(`⚠️ Could not play sound: ${soundType}`, error);
        resolve();
      });
    });
  }

  /**
   * Enable/disable audio feedback
   */
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  /**
   * Check if audio feedback is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Set volume for all sounds (0 to 1)
   */
  setVolume(volume: number) {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    this.sounds.forEach((audio) => {
      audio.volume = clampedVolume;
    });
  }

  /**
   * Generate beep sound programmatically (fallback if files don't exist)
   */
  generateBeep(frequency: number, duration: number, volume: number = 0.3): Promise<void> {
    if (typeof window === 'undefined' || !window.AudioContext) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        gainNode.gain.value = volume;

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration / 1000);

        oscillator.onended = () => {
          audioContext.close();
          resolve();
        };
      } catch (error) {
        console.warn('⚠️ Could not generate beep', error);
        resolve();
      }
    });
  }

  /**
   * Play mic start beep (higher pitch)
   */
  playMicStartBeep(): Promise<void> {
    return this.generateBeep(800, 150, 0.3); // 800Hz, 150ms
  }

  /**
   * Play mic stop beep (lower pitch)
   */
  playMicStopBeep(): Promise<void> {
    return this.generateBeep(400, 200, 0.3); // 400Hz, 200ms
  }
}

// Singleton instance
let audioFeedbackInstance: AudioFeedbackManager | null = null;

export function getAudioFeedback(): AudioFeedbackManager {
  if (!audioFeedbackInstance) {
    audioFeedbackInstance = new AudioFeedbackManager();
  }
  return audioFeedbackInstance;
}

/**
 * Helper functions for easy use
 */
export function playMicStart() {
  const audio = getAudioFeedback();
  // Try to play sound file, fallback to beep
  audio.play('mic-start').catch(() => audio.playMicStartBeep());
}

export function playMicStop() {
  const audio = getAudioFeedback();
  // Try to play sound file, fallback to beep
  audio.play('mic-stop').catch(() => audio.playMicStopBeep());
}
