
// Aviator Game Sound Manager
class SoundManager {
  private audioContext: AudioContext | null = null;
  private enabled: boolean = true;
  private unlocked: boolean = false;
  private bgMusic: HTMLAudioElement | null = null;
  private flewAwaySound: HTMLAudioElement | null = null;

  private ensureMedia() {
    if (typeof window === 'undefined') return;
    if (!this.bgMusic) {
      this.bgMusic = new Audio('https://files.catbox.moe/kyybgc.mp3');
      this.bgMusic.loop = true;
      this.bgMusic.volume = 0.26;
      this.bgMusic.preload = 'auto';
      this.bgMusic.crossOrigin = 'anonymous';
      this.bgMusic.setAttribute('playsinline', 'true');
      this.bgMusic.setAttribute('webkit-playsinline', 'true');
    }
    if (!this.flewAwaySound) {
      this.flewAwaySound = new Audio('https://files.catbox.moe/fek66z.mp4');
      this.flewAwaySound.loop = false;
      this.flewAwaySound.volume = 0.85;
      this.flewAwaySound.preload = 'auto';
      this.flewAwaySound.crossOrigin = 'anonymous';
      this.flewAwaySound.setAttribute('playsinline', 'true');
      this.flewAwaySound.setAttribute('webkit-playsinline', 'true');
    }
  }

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.audioContext;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.bgMusic) {
        this.bgMusic.pause();
      }
    } else {
      this.playBackground();
    }
  }

  // Must be called from a user gesture (tap/click/key) to satisfy autoplay policies.
  unlock() {
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    this.ensureMedia();
    try {
      const ctx = this.getContext();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch (e) {}

    if (this.enabled) {
      this.playBackground();
    }
  }

  playBackground() {
    if (!this.enabled || !this.unlocked || typeof window === 'undefined') return;
    this.ensureMedia();
    this.bgMusic?.play().catch(() => {});
  }

  // Keep only current background media during flight phase.
  playTakeoff() {
    if (!this.enabled) return;
    this.playBackground();
  }

  // FLEW AWAY sound from provided media source.
  playCrash() {
    if (!this.enabled || !this.unlocked || typeof window === 'undefined') return;
    this.ensureMedia();
    if (this.flewAwaySound) {
      this.flewAwaySound.currentTime = 0;
      this.flewAwaySound.play().catch(() => {});
    }
  }

  // Cashout success sound
  playCashout() {
    return;
  }

  // Bet placed sound
  playBetPlaced() {
    return;
  }

  // Tick sound for multiplier increase
  playTick() {
    return;
  }

  // Win sound
  playWin() {
    return;
  }

  // Countdown beep
  playCountdown() {
    return;
  }

  private playTone(frequency: number, duration: number, type: OscillatorType, volume: number) {
    try {
      const ctx = this.getContext();
      if (ctx.state === 'suspended') ctx.resume();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }
}

export const soundManager = new SoundManager();
