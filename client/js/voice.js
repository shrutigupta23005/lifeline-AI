/**
 * LifeLine AI — Voice Input Module
 * Web Speech API integration for voice-to-text
 */

class VoiceInput {
  constructor() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.supported = !!SpeechRecognition;
    this.recognition = this.supported ? new SpeechRecognition() : null;
    this.isListening = false;
    this.onResult = null;
    this.onError = null;
    this.onStart = null;
    this.onEnd = null;

    if (this.recognition) {
      this.recognition.lang = 'en-US';
      this.recognition.interimResults = false;
      this.recognition.maxAlternatives = 1;

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        this.isListening = false;
        if (this.onResult) this.onResult(transcript);
        if (this.onEnd) this.onEnd();
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        if (this.onError) this.onError(event.error);
        if (this.onEnd) this.onEnd();
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (this.onEnd) this.onEnd();
      };
    }
  }

  start() {
    if (!this.supported) {
      if (this.onError) this.onError('Speech recognition is not supported in this browser.');
      return;
    }
    if (this.isListening) return;

    try {
      this.isListening = true;
      this.recognition.start();
      if (this.onStart) this.onStart();
    } catch (e) {
      this.isListening = false;
      if (this.onError) this.onError(e.message);
    }
  }

  stop() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  toggle() {
    if (this.isListening) {
      this.stop();
    } else {
      this.start();
    }
  }
}

export const voiceInput = new VoiceInput();
