/**
 * Text-to-Speech Manager for Blind Users
 * Uses Web Speech API (built into modern browsers)
 */

export interface TTSOptions {
  rate?: number; // 0.1 to 10 (default: 1)
  pitch?: number; // 0 to 2 (default: 1)
  volume?: number; // 0 to 1 (default: 1)
  voice?: string; // Voice name (e.g., "Google US English")
  lang?: string; // Language code (e.g., "en-US")
}

export class TextToSpeechManager {
  private synth: SpeechSynthesis;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private queue: string[] = [];
  private isSpeaking: boolean = false;
  private defaultOptions: Required<TTSOptions> = {
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
    voice: '',
    lang: 'en-US'
  };
  private enabled: boolean = true;

  constructor() {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      console.warn('⚠️ Text-to-Speech not supported in this browser');
      this.synth = null as any;
      return;
    }

    this.synth = window.speechSynthesis;
    
    // Preload voices
    this.getVoices();
  }

  /**
   * Get available voices
   */
  getVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    return this.synth.getVoices();
  }

  /**
   * Set default TTS options
   */
  setOptions(options: Partial<TTSOptions>) {
    this.defaultOptions = { ...this.defaultOptions, ...options };
  }

  /**
   * Enable/disable TTS
   */
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  /**
   * Check if TTS is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Speak text immediately (cancels current speech)
   */
  speak(text: string, options?: Partial<TTSOptions>): Promise<void> {
    if (!this.synth || !this.enabled || !text.trim()) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      // Cancel any ongoing speech
      this.stop();

      const utterance = new SpeechSynthesisUtterance(text);
      const opts = { ...this.defaultOptions, ...options };

      utterance.rate = opts.rate;
      utterance.pitch = opts.pitch;
      utterance.volume = opts.volume;
      utterance.lang = opts.lang;

      // Set voice if specified
      if (opts.voice) {
        const voices = this.getVoices();
        const selectedVoice = voices.find(v => v.name === opts.voice);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }

      utterance.onend = () => {
        this.isSpeaking = false;
        this.currentUtterance = null;
        console.log('🔊 TTS finished');
        resolve();
      };

      utterance.onerror = (error) => {
        this.isSpeaking = false;
        this.currentUtterance = null;
        console.error('❌ TTS error:', error);
        reject(error);
      };

      this.currentUtterance = utterance;
      this.isSpeaking = true;
      this.synth.speak(utterance);
      console.log('🔊 TTS speaking:', text.substring(0, 50) + '...');
    });
  }

  /**
   * Add text to queue (speaks after current finishes)
   */
  enqueue(text: string, options?: Partial<TTSOptions>): void {
    if (!this.enabled || !text.trim()) return;

    this.queue.push(text);
    
    if (!this.isSpeaking) {
      this.processQueue();
    }
  }

  /**
   * Process speech queue
   */
  private async processQueue() {
    if (this.queue.length === 0) return;

    const text = this.queue.shift()!;
    
    try {
      await this.speak(text);
      // Process next in queue
      this.processQueue();
    } catch (error) {
      console.error('Queue processing error:', error);
      this.processQueue(); // Try next
    }
  }

  /**
   * Stop current speech and clear queue
   */
  stop() {
    if (!this.synth) return;

    this.synth.cancel();
    this.queue = [];
    this.isSpeaking = false;
    this.currentUtterance = null;
    console.log('🛑 TTS stopped');
  }

  /**
   * Pause current speech
   */
  pause() {
    if (!this.synth || !this.isSpeaking) return;
    this.synth.pause();
    console.log('⏸️ TTS paused');
  }

  /**
   * Resume paused speech
   */
  resume() {
    if (!this.synth) return;
    this.synth.resume();
    console.log('▶️ TTS resumed');
  }

  /**
   * Check if currently speaking
   */
  isSpeakingNow(): boolean {
    return this.isSpeaking;
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.queue.length;
  }
}

// Singleton instance
let ttsInstance: TextToSpeechManager | null = null;

export function getTTS(): TextToSpeechManager {
  if (!ttsInstance) {
    ttsInstance = new TextToSpeechManager();
  }
  return ttsInstance;
}

// Helper function to format time for speech
function formatTimeForSpeech(timeString: string): string {
  try {
    const date = new Date(timeString);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${displayHours}:${displayMinutes} ${ampm}`;
  } catch {
    return timeString;
  }
}

// Helper function to speak flight results
export function speakFlightResult(flight: {
  airline?: string;
  price?: number | string;
  departure_time?: string;
  arrival_time?: string;
  duration?: string;
}) {
  const tts = getTTS();
  
  let text = '';
  
  if (flight.airline) {
    text += `${flight.airline}. `;
  }
  
  if (flight.price) {
    const priceText = typeof flight.price === 'number' ? 
      `${flight.price} dollars` : 
      flight.price;
    text += `Price: ${priceText}. `;
  }
  
  if (flight.departure_time) {
    const formattedTime = formatTimeForSpeech(flight.departure_time);
    text += `Departs at ${formattedTime}. `;
  }
  
  if (flight.arrival_time) {
    const formattedTime = formatTimeForSpeech(flight.arrival_time);
    text += `Arrives at ${formattedTime}. `;
  }
  
  if (flight.duration) {
    text += `Flight duration: ${flight.duration}. `;
  }
  
  if (text) {
    tts.enqueue(text);
  }
}
