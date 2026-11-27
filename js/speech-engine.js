// KuralSync - Speech Engine (Speech-to-Text, Text-to-Speech, Audio Visualizer, Voice Simulator)
class KuralSpeechEngine {
  constructor(options = {}) {
    this.onStateChange = options.onStateChange || (() => {});
    this.onTranscript = options.onTranscript || (() => {});
    this.onError = options.onError || (() => {});
    this.onFinalResult = options.onFinalResult || (() => {});

    this.recognition = null;
    this.synthesis = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.isListening = false;
    this.isSpeaking = false;
    this.visualizerCanvas = null;
    this.animFrameId = null;
    this.audioContext = null;
    this.analyser = null;
    this.micStream = null;

    this.initRecognition();
  }

  initRecognition() {
    const SpeechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;

      this.recognition.onstart = () => {
        this.isListening = true;
        this.onStateChange('LISTENING');
        this.startWaveformAnimation(true);
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const currentText = finalTranscript || interimTranscript;
        this.onTranscript(currentText, Boolean(finalTranscript));

        if (finalTranscript) {
          this.isListening = false;
          this.onStateChange('PROCESSING');
          this.stopWaveformAnimation();
          this.onFinalResult(finalTranscript);
        }
      };

      this.recognition.onerror = (event) => {
        console.warn('SpeechRecognition error:', event.error);
        this.isListening = false;
        this.stopWaveformAnimation();
        this.onError(event.error);
      };

      this.recognition.onend = () => {
        if (this.isListening) {
          this.isListening = false;
          this.stopWaveformAnimation();
          this.onStateChange('IDLE');
        }
      };
    }
  }

  // Start live microphone listening
  startListening(locale = 'ta-IN') {
    if (!this.recognition) {
      this.onError('NOT_SUPPORTED');
      return false;
    }

    try {
      this.recognition.lang = locale;
      this.recognition.start();
      return true;
    } catch (err) {
      console.warn('Failed to start speech recognition:', err);
      // If already started, stop and restart
      try {
        this.recognition.stop();
        setTimeout(() => this.recognition.start(), 200);
      } catch (e) {
        this.onError('CANNOT_START');
      }
      return false;
    }
  }

  // Stop listening
  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
    this.isListening = false;
    this.stopWaveformAnimation();
    this.onStateChange('IDLE');
  }

  // Text-To-Speech response
  speak(text, locale = 'ta-IN', speed = 1.0, onComplete = null) {
    if (!this.synthesis || !text) {
      if (onComplete) onComplete();
      return;
    }

    try {
      this.synthesis.cancel(); // Stop any pending speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale;
      utterance.rate = speed || 1.0;
      utterance.pitch = 1.0;

      // Select regional voice if available
      const voices = this.synthesis.getVoices();
      const langPrefix = locale.split('-')[0];
      const matchVoice = voices.find(v => v.lang === locale || v.lang.startsWith(langPrefix));
      if (matchVoice) {
        utterance.voice = matchVoice;
      }

      utterance.onstart = () => {
        this.isSpeaking = true;
        this.onStateChange('SPEAKING');
        this.startWaveformAnimation(false);
      };

      utterance.onend = () => {
        this.isSpeaking = false;
        this.stopWaveformAnimation();
        this.onStateChange('IDLE');
        if (onComplete) onComplete();
      };

      utterance.onerror = () => {
        this.isSpeaking = false;
        this.stopWaveformAnimation();
        this.onStateChange('IDLE');
        if (onComplete) onComplete();
      };

      this.synthesis.speak(utterance);
    } catch (e) {
      console.warn('TTS Error:', e);
      if (onComplete) onComplete();
    }
  }

  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
    this.isSpeaking = false;
    this.stopWaveformAnimation();
  }

  // Attach canvas for real-time waveform visualization
  setVisualizerCanvas(canvas) {
    this.visualizerCanvas = canvas;
  }

  startWaveformAnimation(isListening = true) {
    if (!this.visualizerCanvas) return;
    const canvas = this.visualizerCanvas;
    const ctx = canvas.getContext('2d');
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      // Multi-layer colored sine waves
      const waves = [
        { color: isListening ? 'rgba(6, 214, 160, 0.85)' : 'rgba(0, 180, 216, 0.85)', amp: 26, freq: 0.04, speed: 0.12 },
        { color: isListening ? 'rgba(0, 180, 216, 0.65)' : 'rgba(99, 102, 241, 0.65)', amp: 18, freq: 0.06, speed: -0.09 },
        { color: isListening ? 'rgba(255, 209, 102, 0.5)' : 'rgba(239, 71, 111, 0.5)', amp: 10, freq: 0.08, speed: 0.15 }
      ];

      waves.forEach(w => {
        ctx.beginPath();
        ctx.lineWidth = 3;
        ctx.strokeStyle = w.color;

        for (let x = 0; x < width; x++) {
          const envelope = Math.sin((x / width) * Math.PI); // Smooth edges
          const y = centerY + Math.sin(x * w.freq + phase * w.speed) * w.amp * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      phase += 0.5;
      this.animFrameId = requestAnimationFrame(render);
    };

    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    render();
  }

  stopWaveformAnimation() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.visualizerCanvas) {
      const ctx = this.visualizerCanvas.getContext('2d');
      ctx.clearRect(0, 0, this.visualizerCanvas.width, this.visualizerCanvas.height);
    }
  }

  // Simulated Voice Simulation Runner for testing on any browser
  simulateVoiceCommand(sampleText, onComplete) {
    this.onStateChange('LISTENING');
    this.startWaveformAnimation(true);

    // Simulate real-time word-by-word streaming transcript
    const words = sampleText.split(' ');
    let currentIdx = 0;
    let accumulated = '';

    const interval = setInterval(() => {
      if (currentIdx < words.length) {
        accumulated += (currentIdx > 0 ? ' ' : '') + words[currentIdx];
        this.onTranscript(accumulated, currentIdx === words.length - 1);
        currentIdx++;
      } else {
        clearInterval(interval);
        this.isListening = false;
        this.onStateChange('PROCESSING');
        this.stopWaveformAnimation();
        setTimeout(() => {
          this.onFinalResult(sampleText);
          if (onComplete) onComplete(sampleText);
        }, 500);
      }
    }, 280);
  }
}

// Export to window
if (typeof window !== 'undefined') {
  window.KuralSpeechEngine = KuralSpeechEngine;
}
