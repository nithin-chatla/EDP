/* ==========================================================================
   Passport Seva Kendra (PSK) - Web Audio Procedural Chime & Speech Synthesizer
   ========================================================================== */

class PSKAudioManager {
  constructor() {
    this.audioCtx = null;
    this.isMuted = false;
    this.speechEnabled = true;
    this.initAudioContext();
  }

  initAudioContext() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  resumeContext() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  // Play official PSK Airport-style 2-tone chime (E5 -> C5 or G4 -> C5)
  playChime() {
    if (this.isMuted) return;
    this.resumeContext();
    if (!this.audioCtx) return;

    try {
      const now = this.audioCtx.currentTime;

      // First Tone: High crisp chime (659.25 Hz - E5)
      const osc1 = this.audioCtx.createOscillator();
      const gain1 = this.audioCtx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, now);

      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.3, now + 0.05);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc1.connect(gain1);
      gain1.connect(this.audioCtx.destination);

      osc1.start(now);
      osc1.stop(now + 0.6);

      // Second Tone: Melodic descent (523.25 Hz - C5)
      const osc2 = this.audioCtx.createOscillator();
      const gain2 = this.audioCtx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(523.25, now + 0.28);

      gain2.gain.setValueAtTime(0, now + 0.28);
      gain2.gain.linearRampToValueAtTime(0.35, now + 0.32);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      osc2.connect(gain2);
      gain2.connect(this.audioCtx.destination);

      osc2.start(now + 0.28);
      osc2.stop(now + 0.95);
    } catch (err) {
      console.warn("Chime playback error:", err);
    }
  }

  // Announce token and counter using Web Speech API
  speakAnnouncement(tokenId, counterName) {
    if (this.isMuted || !this.speechEnabled) return;

    // First ring the chime
    this.playChime();

    // After chime finishes (approx 800ms), announce through speech synthesis
    setTimeout(() => {
      if (!('speechSynthesis' in window)) return;

      try {
        window.speechSynthesis.cancel(); // clear previous queue

        // Format token speech: "T - 1 0 1" for clarity
        const formattedToken = tokenId.split('').join(' ');
        const messageText = `Token number ${formattedToken}, please proceed to ${counterName}.`;

        const utterance = new SpeechSynthesisUtterance(messageText);
        utterance.rate = 0.92; // Slightly measured official pace
        utterance.pitch = 1.05;
        utterance.volume = 1.0;

        // Try to pick an English (India) or clear English voice if available
        const voices = window.speechSynthesis.getVoices();
        const inVoice = voices.find(v => v.lang.includes('en-IN')) || 
                        voices.find(v => v.lang.includes('en-GB')) || 
                        voices.find(v => v.lang.includes('en'));
        if (inVoice) {
          utterance.voice = inVoice;
        }

        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("Speech synthesis error:", err);
      }
    }, 850);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }
}

// Global instance
window.pskAudio = new PSKAudioManager();
