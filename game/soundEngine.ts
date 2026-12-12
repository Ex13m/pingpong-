import { AppLanguage, getCurrentLanguage, translateVoiceLine } from '../services/i18n';
import { ForgedAtariSong, ForgedGameSpec, MusicTrack, VisualTheme } from '../types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const R = 0;
const C3 = 48, D3 = 50, E3 = 52, F3 = 53, G3 = 55, Gs3 = 56, A3 = 57, B3 = 59;
const C4 = 60, Cs4 = 61, D4 = 62, Ds4 = 63, E4 = 64, F4 = 65, G4 = 67, Gs4 = 68, A4 = 69, B4 = 71;
const C5 = 72, Cs5 = 73, D5 = 74, E5 = 76, F5 = 77, G5 = 79, Gs5 = 80, A5 = 81, B5 = 83;
const C6 = 84;

interface MusicStep {
  lead: number;
  harmony?: number;
  bass: number;
  drum?: 'k' | 's' | 'h' | 'kh';
  dur?: number;
}

// Track 0: Bella Ciao («Белла Чао») — Authentic Atari 8-Bit Chiptune Arrangement in A Minor (128 steps / 16 bars)
// Starts right on the iconic 3-eighth pickup (E4-A4-B4 -> C5-A4) and loops seamlessly on beat 3& of bar 16!
const BELLACIAO_STEPS: MusicStep[] = [
  // === SECTION A: Classic Atari 1972 Crisp Square-Wave Verse (Bars 1–8) ===
  // Pickup: "U-na mat-"
  { lead: E4, bass: E3, drum: 'h', dur: 0.9 },
  { lead: A4, bass: A3, drum: 's', dur: 0.9 },
  { lead: B4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 1 (Am): "-ti-na... mi son sve-"
  { lead: C5, harmony: A4, bass: A3, drum: 'kh', dur: 1.0 },
  { lead: A4, harmony: E4, bass: E4, drum: 'h', dur: 3.1 },
  { lead: R, bass: C4, drum: 's' },
  { lead: R, harmony: E4, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, bass: A3, drum: 'kh' },
  { lead: E4, bass: E4, drum: 'h', dur: 0.9 },
  { lead: A4, bass: C4, drum: 's', dur: 0.9 },
  { lead: B4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 2 (Am): "-glia-to... o bel-la"
  { lead: C5, harmony: A4, bass: A3, drum: 'kh', dur: 1.0 },
  { lead: A4, harmony: E4, bass: E4, drum: 'h', dur: 3.1 },
  { lead: R, bass: C4, drum: 's' },
  { lead: R, harmony: E4, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, bass: A3, drum: 'kh' },
  { lead: E4, bass: E4, drum: 'h', dur: 0.9 },
  { lead: A4, bass: C4, drum: 's', dur: 0.9 },
  { lead: B4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 3 (Am): "ciao, bel-la ciao, bel-la"
  { lead: C5, harmony: A4, bass: A3, drum: 'kh', dur: 1.8 },
  { lead: R, bass: E4, drum: 'h' },
  { lead: B4, harmony: Gs4, bass: C4, drum: 's', dur: 0.9 },
  { lead: A4, bass: E4, drum: 'h', dur: 0.9 },
  { lead: C5, harmony: A4, bass: A3, drum: 'kh', dur: 1.8 },
  { lead: R, bass: E4, drum: 'h' },
  { lead: B4, harmony: Gs4, bass: C4, drum: 's', dur: 0.9 },
  { lead: A4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 4 (Am -> A7): "ciao, ciao, ciao! U-na mat-"
  { lead: E5, harmony: C5, bass: A3, drum: 'kh', dur: 1.7 },
  { lead: R, bass: E4, drum: 'h' },
  { lead: E5, harmony: C5, bass: A3, drum: 's', dur: 1.7 },
  { lead: R, bass: E4, drum: 'h' },
  { lead: E5, harmony: Cs5, bass: A3, drum: 'kh', dur: 0.95 },
  { lead: D5, bass: G3, drum: 'h', dur: 0.9 },
  { lead: E5, harmony: Cs5, bass: A3, drum: 's', dur: 0.9 },
  { lead: F5, bass: Cs4, drum: 'h', dur: 0.9 },

  // Bar 5 (Dm): "-ti-na... mi son sve-"
  { lead: F5, harmony: D5, bass: D3, drum: 'kh', dur: 3.3 },
  { lead: R, bass: A3, drum: 'h' },
  { lead: R, harmony: A4, bass: F3, drum: 's', dur: 0.8 },
  { lead: R, harmony: D5, bass: A3, drum: 'h', dur: 0.8 },
  { lead: R, bass: D3, drum: 'kh' },
  { lead: F5, harmony: D5, bass: A3, drum: 'h', dur: 0.9 },
  { lead: E5, bass: F3, drum: 's', dur: 0.9 },
  { lead: D5, bass: A3, drum: 'h', dur: 0.9 },

  // Bar 6 (Dm -> Am): "-glia-to... e ho tro-"
  { lead: F5, harmony: D5, bass: D3, drum: 'kh', dur: 1.0 },
  { lead: E5, harmony: C5, bass: A3, drum: 'h', dur: 3.1 },
  { lead: R, bass: C4, drum: 's' },
  { lead: R, harmony: A4, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, bass: A3, drum: 'kh' },
  { lead: E5, harmony: C5, bass: E4, drum: 'h', dur: 0.9 },
  { lead: D5, bass: C4, drum: 's', dur: 0.9 },
  { lead: C5, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 7 (E7): "-va-to l'in-va-"
  { lead: B4, harmony: Gs4, bass: E3, drum: 'kh', dur: 1.8 },
  { lead: R, bass: B3, drum: 'h' },
  { lead: E5, harmony: Gs4, bass: Gs3, drum: 's', dur: 1.8 },
  { lead: R, bass: B3, drum: 'h' },
  { lead: B4, harmony: Gs4, bass: E3, drum: 'kh', dur: 1.8 },
  { lead: R, bass: B3, drum: 'h' },
  { lead: C5, harmony: Gs4, bass: Gs3, drum: 's', dur: 1.8 },
  { lead: R, bass: B3, drum: 'h' },

  // Bar 8 (Am cadence): "-sor!" + Atari arpeggio bridge into Section B
  { lead: A4, harmony: E4, bass: A3, drum: 'kh', dur: 3.2 },
  { lead: R, harmony: C5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, harmony: E5, bass: C4, drum: 's', dur: 0.8 },
  { lead: R, harmony: C5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, bass: A3, drum: 'kh' },

  // === SECTION B: Full-Power Atari Arcade Harmony & Arpeggio Chorus (Bars 9–16) ===
  // Pickup into Bar 9
  { lead: E4, harmony: C4, bass: E3, drum: 'h', dur: 0.9 },
  { lead: A4, harmony: E4, bass: A3, drum: 's', dur: 0.9 },
  { lead: B4, harmony: Gs4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 9 (Am)
  { lead: C5, harmony: E4, bass: A3, drum: 'kh', dur: 1.0 },
  { lead: A4, harmony: C5, bass: E4, drum: 'h', dur: 2.6 },
  { lead: R, harmony: E5, bass: C4, drum: 's', dur: 0.8 },
  { lead: R, harmony: C5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, harmony: A4, bass: A3, drum: 'kh', dur: 0.8 },
  { lead: E4, harmony: C4, bass: E4, drum: 'h', dur: 0.9 },
  { lead: A4, harmony: E4, bass: C4, drum: 's', dur: 0.9 },
  { lead: B4, harmony: Gs4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 10 (Am)
  { lead: C5, harmony: E4, bass: A3, drum: 'kh', dur: 1.0 },
  { lead: A4, harmony: C5, bass: E4, drum: 'h', dur: 2.6 },
  { lead: R, harmony: E5, bass: C4, drum: 's', dur: 0.8 },
  { lead: R, harmony: C5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, harmony: A4, bass: A3, drum: 'kh', dur: 0.8 },
  { lead: E4, harmony: C4, bass: E4, drum: 'h', dur: 0.9 },
  { lead: A4, harmony: E4, bass: C4, drum: 's', dur: 0.9 },
  { lead: B4, harmony: Gs4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 11 (Am — driving double-accent harmony)
  { lead: C5, harmony: A4, bass: A3, drum: 'kh', dur: 1.75 },
  { lead: R, harmony: E4, bass: E4, drum: 'h', dur: 0.7 },
  { lead: B4, harmony: Gs4, bass: C4, drum: 's', dur: 0.9 },
  { lead: A4, harmony: E4, bass: E4, drum: 'h', dur: 0.9 },
  { lead: C5, harmony: A4, bass: A3, drum: 'kh', dur: 1.75 },
  { lead: R, harmony: E4, bass: E4, drum: 'h', dur: 0.7 },
  { lead: B4, harmony: Gs4, bass: C4, drum: 's', dur: 0.9 },
  { lead: A4, harmony: E4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 12 (Am -> A7 climax!)
  { lead: E5, harmony: C5, bass: A3, drum: 'kh', dur: 1.7 },
  { lead: R, harmony: A4, bass: E4, drum: 'h', dur: 0.7 },
  { lead: E5, harmony: C5, bass: A3, drum: 's', dur: 1.7 },
  { lead: R, harmony: A4, bass: E4, drum: 'h', dur: 0.7 },
  { lead: E5, harmony: Cs5, bass: A3, drum: 'kh', dur: 0.95 },
  { lead: D5, harmony: B4, bass: G3, drum: 'h', dur: 0.9 },
  { lead: E5, harmony: Cs5, bass: A3, drum: 's', dur: 0.9 },
  { lead: F5, harmony: D5, bass: Cs4, drum: 'h', dur: 0.9 },

  // Bar 13 (Dm — soaring arcade arpeggio)
  { lead: F5, harmony: D5, bass: D3, drum: 'kh', dur: 3.1 },
  { lead: R, harmony: A4, bass: A3, drum: 'h', dur: 0.8 },
  { lead: R, harmony: D5, bass: F3, drum: 's', dur: 0.8 },
  { lead: R, harmony: A5, bass: A3, drum: 'h', dur: 0.8 },
  { lead: R, harmony: D5, bass: D3, drum: 'kh', dur: 0.8 },
  { lead: F5, harmony: D5, bass: A3, drum: 'h', dur: 0.9 },
  { lead: E5, harmony: C5, bass: F3, drum: 's', dur: 0.9 },
  { lead: D5, harmony: A4, bass: A3, drum: 'h', dur: 0.9 },

  // Bar 14 (Dm -> Am)
  { lead: F5, harmony: D5, bass: D3, drum: 'kh', dur: 1.0 },
  { lead: E5, harmony: C5, bass: A3, drum: 'h', dur: 2.9 },
  { lead: R, harmony: A4, bass: C4, drum: 's', dur: 0.8 },
  { lead: R, harmony: C5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, harmony: E4, bass: A3, drum: 'kh', dur: 0.8 },
  { lead: E5, harmony: C5, bass: E4, drum: 'h', dur: 0.9 },
  { lead: D5, harmony: B4, bass: C4, drum: 's', dur: 0.9 },
  { lead: C5, harmony: A4, bass: E4, drum: 'h', dur: 0.9 },

  // Bar 15 (E7 — dramatic Atari turnaround)
  { lead: B4, harmony: Gs4, bass: E3, drum: 'kh', dur: 1.8 },
  { lead: R, harmony: E4, bass: B3, drum: 'h', dur: 0.7 },
  { lead: E5, harmony: B4, bass: Gs3, drum: 's', dur: 1.8 },
  { lead: R, harmony: Gs4, bass: B3, drum: 'h', dur: 0.7 },
  { lead: B4, harmony: Gs4, bass: E3, drum: 'kh', dur: 1.8 },
  { lead: R, harmony: E4, bass: B3, drum: 'h', dur: 0.7 },
  { lead: C5, harmony: Gs4, bass: Gs3, drum: 's', dur: 1.8 },
  { lead: R, harmony: B4, bass: B3, drum: 'h', dur: 0.7 },

  // Bar 16 (Am final cadence -> seamlessly loops to Step 0 pickup!)
  { lead: A4, harmony: C5, bass: A3, drum: 'kh', dur: 3.1 },
  { lead: R, harmony: E5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, harmony: A5, bass: C4, drum: 's', dur: 0.8 },
  { lead: R, harmony: E5, bass: E4, drum: 'h', dur: 0.8 },
  { lead: R, harmony: C5, bass: A3, drum: 'kh', dur: 0.8 },
];

// Track 1: Driving Retro Atari Arcade Electro Beat (Original Pong 1972 -> Modern Synthwave pulse!)
const ARCADE72_STEPS: MusicStep[] = [
  { lead: A4, harmony: E5, bass: A3, drum: 'kh' },
  { lead: C5, bass: A3, drum: 'h' },
  { lead: E5, harmony: A4, bass: A3, drum: 'h' },
  { lead: G5, bass: E3, drum: 's' },
  { lead: A5, harmony: E5, bass: A3, drum: 'kh' },
  { lead: G5, bass: A3, drum: 'h' },
  { lead: E5, harmony: C5, bass: G3, drum: 'h' },
  { lead: D5, bass: G3, drum: 's' },

  { lead: F4, harmony: C5, bass: F3, drum: 'kh' },
  { lead: A4, bass: F3, drum: 'h' },
  { lead: C5, harmony: F4, bass: F3, drum: 'h' },
  { lead: E5, bass: C3, drum: 's' },
  { lead: F5, harmony: C5, bass: F3, drum: 'kh' },
  { lead: E5, bass: F3, drum: 'h' },
  { lead: D5, harmony: A4, bass: D3, drum: 'h' },
  { lead: C5, bass: D3, drum: 's' },

  { lead: G4, harmony: D5, bass: G3, drum: 'kh' },
  { lead: B4, bass: G3, drum: 'h' },
  { lead: D5, harmony: G4, bass: G3, drum: 'h' },
  { lead: G5, bass: D3, drum: 's' },
  { lead: B5, harmony: G5, bass: G3, drum: 'kh' },
  { lead: A5, bass: G3, drum: 'h' },
  { lead: G5, harmony: D5, bass: E3, drum: 'h' },
  { lead: E5, bass: E3, drum: 's' },

  { lead: E5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: D5, bass: E3, drum: 'h' },
  { lead: C5, harmony: A4, bass: A3, drum: 'h' },
  { lead: B4, bass: E3, drum: 's' },
  { lead: A4, harmony: E4, bass: A3, drum: 'kh' },
  { lead: C5, bass: A3, drum: 'h' },
  { lead: E5, harmony: B4, bass: E3, drum: 's' },
  { lead: G5, bass: E3, drum: 's' },
];

// Track 2: Original Korobeiniki («Коробейники»)
const KOROBEINIKI_STEPS: MusicStep[] = [
  { lead: E5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: B4, bass: E3, drum: 'h' },
  { lead: C5, bass: E4, drum: 's' },
  { lead: D5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: C5, bass: E3, drum: 'h' },
  { lead: B4, bass: E4, drum: 's' },

  { lead: A4, harmony: E4, bass: A3, drum: 'kh' },
  { lead: R, bass: A4, drum: 'h' },
  { lead: A4, bass: A3, drum: 'h' },
  { lead: C5, bass: A4, drum: 's' },
  { lead: E5, harmony: C5, bass: A3, drum: 'kh' },
  { lead: R, bass: A4, drum: 'h' },
  { lead: D5, bass: A3, drum: 'h' },
  { lead: C5, bass: A4, drum: 's' },

  { lead: B4, harmony: Gs4, bass: Gs3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: R, bass: Gs3, drum: 'h' },
  { lead: C5, bass: E4, drum: 's' },
  { lead: D5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: E5, harmony: B4, bass: E3, drum: 'h' },
  { lead: R, bass: E4, drum: 's' },

  { lead: C5, harmony: A4, bass: A3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: A4, harmony: E4, bass: A3, drum: 'h' },
  { lead: R, bass: E4, drum: 's' },
  { lead: A4, harmony: E4, bass: A3, drum: 'kh' },
  { lead: R, bass: B3, drum: 'h' },
  { lead: R, bass: C4, drum: 'h' },
  { lead: R, bass: D4, drum: 's' },

  { lead: R, bass: D4, drum: 'kh' },
  { lead: D5, harmony: A4, bass: A3, drum: 'h' },
  { lead: R, bass: D4, drum: 'h' },
  { lead: F5, harmony: D5, bass: A3, drum: 's' },
  { lead: A5, harmony: F5, bass: D4, drum: 'kh' },
  { lead: R, bass: A3, drum: 'h' },
  { lead: G5, bass: D4, drum: 'h' },
  { lead: F5, bass: A3, drum: 's' },

  { lead: E5, harmony: C5, bass: C4, drum: 'kh' },
  { lead: R, bass: G4, drum: 'h' },
  { lead: R, bass: C4, drum: 'h' },
  { lead: C5, harmony: G4, bass: G4, drum: 's' },
  { lead: E5, harmony: C5, bass: C4, drum: 'kh' },
  { lead: R, bass: G4, drum: 'h' },
  { lead: D5, bass: C4, drum: 'h' },
  { lead: C5, bass: G4, drum: 's' },

  { lead: B4, harmony: Gs4, bass: E3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: B4, bass: E3, drum: 'h' },
  { lead: C5, bass: E4, drum: 's' },
  { lead: D5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: E5, harmony: Gs4, bass: E3, drum: 'h' },
  { lead: R, bass: E4, drum: 's' },

  { lead: C5, harmony: A4, bass: A3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: A4, harmony: E4, bass: A3, drum: 'h' },
  { lead: R, bass: E4, drum: 's' },
  { lead: A4, harmony: E4, bass: A3, drum: 'kh' },
  { lead: R, bass: E4, drum: 'h' },
  { lead: R, bass: A3, drum: 'h' },
  { lead: R, bass: E3, drum: 's' },
];

// Track 3: Kalinka («Калинка»)
const KALINKA_STEPS: MusicStep[] = [
  { lead: E5, harmony: C5, bass: A3, drum: 'kh' },
  { lead: D5, bass: E4, drum: 'h' },
  { lead: C5, harmony: A4, bass: A3, drum: 'h' },
  { lead: D5, bass: E4, drum: 's' },
  { lead: E5, harmony: C5, bass: A3, drum: 'kh' },
  { lead: C5, bass: E4, drum: 'h' },
  { lead: B4, harmony: Gs4, bass: E3, drum: 'h' },
  { lead: R, bass: E4, drum: 's' },

  { lead: D5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: C5, bass: E4, drum: 'h' },
  { lead: B4, harmony: Gs4, bass: E3, drum: 'h' },
  { lead: C5, bass: E4, drum: 's' },
  { lead: D5, harmony: B4, bass: E3, drum: 'kh' },
  { lead: B4, bass: E4, drum: 'h' },
  { lead: A4, harmony: E4, bass: A3, drum: 'h' },
  { lead: R, bass: E4, drum: 's' },

  { lead: A5, harmony: E5, bass: A3, drum: 'kh' },
  { lead: G5, bass: E4, drum: 'h' },
  { lead: F5, harmony: D5, bass: D4, drum: 'h' },
  { lead: G5, bass: A3, drum: 's' },
  { lead: A5, harmony: F5, bass: D4, drum: 'kh' },
  { lead: F5, bass: A3, drum: 'h' },
  { lead: E5, harmony: C5, bass: C4, drum: 'h' },
  { lead: R, bass: G4, drum: 's' },

  { lead: G5, harmony: D5, bass: E3, drum: 'kh' },
  { lead: F5, bass: E4, drum: 'h' },
  { lead: E5, harmony: B4, bass: E3, drum: 'h' },
  { lead: D5, bass: E4, drum: 's' },
  { lead: C5, harmony: A4, bass: A3, drum: 'kh' },
  { lead: B4, bass: E3, drum: 'h' },
  { lead: A4, harmony: E4, bass: A3, drum: 'kh' },
  { lead: R, bass: E4, drum: 's' },
];

class PongSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private theme: VisualTheme = 'atari';
  private track: MusicTrack = 'bellaciao';
  private intensity = 1;
  private ambientBackground = true;

  private isPlayingMusic = false;
  private stepIndex = 0;
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private forgedSongs = new Map<string, { song: ForgedAtariSong; steps: MusicStep[] }>();

  private language: AppLanguage = getCurrentLanguage();
  private radioOverdriveCurve: Float32Array<ArrayBuffer> | null = null;
  private radioBedGain: GainNode | null = null;
  private radioBedSources: AudioScheduledSourceNode[] = [];
  private radioBedFailsafe: number | null = null;
  private radioSpeakTimer: number | null = null;
  private radioVoicesPrimed = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      this.syncGains();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.74, now, 0.015);
    this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.32 : 0, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.68 : 0, now, 0.015);
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setLanguage(lang: AppLanguage): void {
    this.language = lang;
  }

  public getLanguage(): AppLanguage {
    return this.language;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGains();
    if (muted) {
      this.stopRadioCarrierBed(false);
      if (this.radioSpeakTimer !== null) {
        window.clearTimeout(this.radioSpeakTimer);
        this.radioSpeakTimer = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech cancel error
        }
      }
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.syncGains();
    if (!enabled) {
      this.stopMusic(true);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.syncGains();
  }

  public setTheme(theme: VisualTheme): void {
    this.theme = theme;
  }

  public setTrack(track: MusicTrack): void {
    if (this.track !== track) {
      this.track = track;
      this.stepIndex = 0;
    }
  }

  public registerForgedSongs(games: ForgedGameSpec[]): void {
    for (const g of games) {
      if (!g.atariSong) continue;
      const song = g.atariSong;
      const len = Math.min(song.leadMidi.length, song.bassMidi.length);
      if (len < 16) continue;
      const steps: MusicStep[] = [];
      for (let i = 0; i < len; i++) {
        const rawLead = Math.round(Number(song.leadMidi[i]) || 0);
        const rawBass = Math.round(Number(song.bassMidi[i]) || 0);
        const lead = rawLead >= 45 && rawLead <= 88 ? rawLead : R;
        const bass = rawBass >= 32 && rawBass <= 64 ? rawBass : R;
        const harmony = lead > 0 && i % 4 === 0 ? Math.max(48, lead - 5) : undefined;
        const drum: MusicStep['drum'] =
          i % 4 === 0 ? 'kh' : i % 4 === 2 ? 's' : 'h';
        steps.push({ lead, harmony, bass, drum, dur: 0.92 });
      }
      this.forgedSongs.set(g.id, { song, steps });
    }
  }

  public setIntensity(val: number): void {
    this.intensity = Math.max(1, Math.min(12, val));
  }

  public isMusicPlaying(): boolean {
    return this.isPlayingMusic;
  }

  public startMusic(): void {
    if (!this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.nextStepTime = ctx.currentTime + 0.05;

    const tick = () => {
      if (!this.isPlayingMusic || !this.ctx) return;
      while (this.nextStepTime < this.ctx.currentTime + 0.14) {
        const forgedEntry = this.track.startsWith('forged:')
          ? this.forgedSongs.get(this.track)
          : undefined;
        const baseBpm = forgedEntry
          ? Math.max(96, Math.min(180, forgedEntry.song.bpm))
          : this.track === 'bellaciao'
            ? 138
            : this.track === 'arcade72'
              ? 136
              : this.track === 'korobeiniki'
                ? 142
                : 148;
        const boost = Math.min(28, (this.intensity - 1) * 2.5) + (this.theme !== 'atari' ? 8 : 0);
        const stepDur = 60 / (baseBpm + boost) / 2;
        this.scheduleStep(this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
      }
      this.schedulerId = window.setTimeout(tick, 35);
    };
    tick();
  }

  public stopMusic(force = false): void {
    this.intensity = 1;
    if (!force && this.ambientBackground && this.musicEnabled) {
      return;
    }
    this.isPlayingMusic = false;
    if (this.schedulerId !== null) {
      window.clearTimeout(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private getSequence(): MusicStep[] {
    if (this.track.startsWith('forged:')) {
      const entry = this.forgedSongs.get(this.track);
      if (entry && entry.steps.length >= 16) {
        return entry.steps;
      }
      return BELLACIAO_STEPS;
    }
    if (this.track === 'bellaciao') return BELLACIAO_STEPS;
    if (this.track === 'korobeiniki') return KOROBEINIKI_STEPS;
    if (this.track === 'kalinka') return KALINKA_STEPS;
    return ARCADE72_STEPS;
  }

  private scheduleStep(time: number, stepDur: number): void {
    const seq = this.getSequence();
    if (!this.ctx || !this.musicGain || this.muted || !this.musicEnabled) {
      this.stepIndex = (this.stepIndex + 1) % seq.length;
      return;
    }

    const step = seq[this.stepIndex % seq.length];
    this.stepIndex = (this.stepIndex + 1) % seq.length;
    const isModern = this.theme !== 'atari';
    const durMult = step.dur ?? 1;

    if (step.lead > 0) {
      const freq = midiToFreq(step.lead);
      if (!isModern) {
        const atariDur = step.dur ? Math.max(0.12, stepDur * durMult * 0.88) : 0.15;
        this.playVoice(freq, time, atariDur, 'square', 0.2, this.musicGain);
      } else {
        const modernDur = step.dur ? Math.max(0.16, stepDur * durMult * 1.02) : 0.2;
        this.playModernSynthLead(freq, time, modernDur, 0.16, this.musicGain);
      }
    }

    if (step.harmony && step.harmony > 0) {
      const hFreq = midiToFreq(step.harmony);
      if (!isModern) {
        const hDur = step.dur ? Math.max(0.11, Math.min(0.28, stepDur * durMult * 0.72)) : 0.14;
        this.playVoice(hFreq, time, hDur, 'square', 0.085, this.musicGain);
      } else {
        const hDur = step.dur ? Math.max(0.16, Math.min(0.42, stepDur * durMult * 0.9)) : 0.22;
        this.playVoice(hFreq, time, hDur, 'triangle', 0.13, this.musicGain);
      }
    }

    if (step.bass > 0) {
      const bFreq = midiToFreq(step.bass);
      if (!isModern) {
        this.playVoice(bFreq, time, 0.14, 'triangle', 0.25, this.musicGain);
      } else {
        this.playVoice(bFreq * 0.5, time, 0.18, 'sine', 0.34, this.musicGain);
        this.playModernBass(bFreq, time, 0.16, 0.17, this.musicGain);
      }
    }

    if (step.drum) {
      if (step.drum.includes('k')) this.playKick(time, isModern);
      if (step.drum.includes('s')) this.playSnare(time, isModern);
      if (step.drum.includes('h')) this.playHiHat(time, isModern);
    }
  }

  private playVoice(
    freq: number,
    time: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playModernSynthLead(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.4), time + duration);
    filter.Q.setValueAtTime(3.2, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-9, time);
    osc2.detune.setValueAtTime(9, time);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.02);
    osc2.stop(time + duration + 0.02);
  }

  private playModernBass(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.5, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + duration);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playKick(time: number, isModern: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isModern ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(isModern ? 150 : 120, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + (isModern ? 0.12 : 0.07));
    gain.gain.setValueAtTime(isModern ? 0.42 : 0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + (isModern ? 0.14 : 0.08));
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  private playSnare(time: number, isModern: boolean): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(isModern ? 1200 : 1800, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isModern ? 0.18 : 0.1, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + (isModern ? 0.11 : 0.055));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.13);
  }

  private playHiHat(time: number, isModern: boolean): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isModern ? 0.07 : 0.035, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.04);
  }

  // --- Authentic 1972 Atari Pong & Super Modern Pong SFX ---

  public playPaddleHit(rally = 1, isFire = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;

    if (this.theme === 'atari' && !isFire) {
      // Iconic 1972 Atari Pong paddle BLIP (459 Hz square wave!)
      this.playVoice(459, t, 0.065, 'square', 0.34, this.sfxGain);
    } else {
      // Super Modern crystal ping rising with rally + punchy sub
      const semitoneLift = Math.min(14, rally);
      const freq = midiToFreq(69 + semitoneLift);
      this.playVoice(freq, t, 0.11, 'triangle', 0.28, this.sfxGain);
      this.playVoice(freq * 1.5, t + 0.01, 0.09, 'sine', 0.14, this.sfxGain);
      this.playVoice(isFire ? 110 : 165, t, 0.08, 'sine', isFire ? 0.45 : 0.22, this.sfxGain);
    }
  }

  public playWallBounce(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    if (this.theme === 'atari') {
      // Classic 1972 Atari wall BEEP (226 Hz square wave!)
      this.playVoice(226, t, 0.055, 'square', 0.28, this.sfxGain);
    } else {
      this.playVoice(310, t, 0.07, 'sine', 0.24, this.sfxGain);
      this.playVoice(620, t, 0.04, 'triangle', 0.09, this.sfxGain);
    }
  }

  public playCurveSlice(spinPower = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    const clamped = Math.max(0.4, Math.min(2.2, spinPower));

    // Authentic Atari 2600 pitch-whip smear sound ("zwoooip!")
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = this.theme === 'atari' ? 'square' : 'sawtooth';
    const startFreq = 260 + clamped * 160;
    const peakFreq = 620 + clamped * 320;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(peakFreq, t + 0.075);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.72, t + 0.19);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(this.theme === 'atari' ? 0.28 : 0.22, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);

    if (this.theme !== 'atari') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(peakFreq * 1.1, t);
      filter.Q.setValueAtTime(2.6, t);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.23);

    // Crisp Atari paddle thump layered underneath
    this.playVoice(this.theme === 'atari' ? 459 : 190, t, 0.06, this.theme === 'atari' ? 'square' : 'sine', 0.26, this.sfxGain);
  }

  public playTunnelWall(bounceCount = 1, isBackWall = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    const lift = Math.min(14, Math.max(0, bounceCount - 1));
    if (isBackWall) {
      // Deep punchy far-wall echo slam
      const base = this.theme === 'atari' ? 185 : 140;
      this.playVoice(base, t, 0.095, this.theme === 'atari' ? 'square' : 'sine', 0.34, this.sfxGain);
      this.playVoice(base * 2.1, t + 0.012, 0.07, this.theme === 'atari' ? 'square' : 'triangle', 0.18, this.sfxGain);
      return;
    }
    const freq = midiToFreq(57 + lift * 2);
    if (this.theme === 'atari') {
      this.playVoice(freq, t, 0.055, 'square', 0.24, this.sfxGain);
    } else {
      this.playVoice(freq, t, 0.075, 'triangle', 0.22, this.sfxGain);
      this.playVoice(freq * 1.5, t + 0.008, 0.05, 'sine', 0.11, this.sfxGain);
    }
  }

  public playScore(isPlayerGoal: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    if (this.theme === 'atari') {
      // Iconic Atari 1972 miss buzz or celebratory double blip
      if (isPlayerGoal) {
        this.playVoice(520, t, 0.1, 'square', 0.26, this.sfxGain);
        this.playVoice(780, t + 0.09, 0.18, 'square', 0.26, this.sfxGain);
      } else {
        this.playVoice(128, t, 0.32, 'square', 0.3, this.sfxGain);
      }
    } else {
      const notes = isPlayerGoal ? [C5, E5, G5, C6] : [E4, D4, C4];
      notes.forEach((m, idx) => {
        this.playVoice(midiToFreq(m), t + idx * 0.06, 0.22, 'triangle', 0.24, this.sfxGain!);
      });
    }
  }

  public playCountdownBeep(isGo: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.playVoice(
      isGo ? 880 : 440,
      t,
      isGo ? 0.22 : 0.09,
      this.theme === 'atari' ? 'square' : 'triangle',
      0.24,
      this.sfxGain
    );
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    [C5, E5, G5, E5, G5, C6].forEach((m, i) => {
      const f = midiToFreq(m);
      if (this.theme === 'atari') {
        this.playVoice(f, t + i * 0.08, 0.18, 'square', 0.25, this.sfxGain!);
      } else {
        this.playModernSynthLead(f, t + i * 0.08, 0.28, 0.22, this.sfxGain!);
      }
    });
  }

  public playGameOver(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    [E5, Ds4 + 12, D5, C5, B4, A4].forEach((m, i) => {
      this.playVoice(
        midiToFreq(m),
        t + i * 0.1,
        0.2,
        this.theme === 'atari' ? 'square' : 'sawtooth',
        0.22,
        this.sfxGain!
      );
    });
  }

  // --- Walkie-Talkie Tactical Male Radio Comms Voice Engine (RU / EN + PTT Squelch Hiss) ---

  private getRadioOverdriveCurve(): Float32Array<ArrayBuffer> {
    if (this.radioOverdriveCurve) return this.radioOverdriveCurve;
    const samples = 512;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const k = 32;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    this.radioOverdriveCurve = curve;
    return curve;
  }

  private playRadioPttKeyUp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const dest = this.sfxGain ?? this.masterGain;
    if (!dest) return;
    const t = ctx.currentTime;

    // 1. Mechanical PTT switch click (crisp high-frequency transient)
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(2400, t);
    clickOsc.frequency.exponentialRampToValueAtTime(680, t + 0.018);
    clickGain.gain.setValueAtTime(0.28, t);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
    clickOsc.connect(clickGain);
    clickGain.connect(dest);
    clickOsc.start(t);
    clickOsc.stop(t + 0.025);

    // 2. Bandpass-filtered overdriven radio squelch burst ("ksshh!")
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(750, t);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, t);
    bp.Q.setValueAtTime(2.1, t);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getRadioOverdriveCurve();

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t + 0.008);
    gain.gain.linearRampToValueAtTime(0.26, t + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(shaper);
    shaper.connect(gain);
    gain.connect(dest);
    src.start(t + 0.008);
    src.stop(t + 0.14);

    // 3. Subtle tactical VHF carrier chirp
    this.playVoice(1480, t + 0.015, 0.032, 'triangle', 0.11, dest);
  }

  private startRadioCarrierBed(): void {
    this.stopRadioCarrierBed(false);
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const dest = this.sfxGain ?? this.masterGain;
    if (!dest) return;
    const t = ctx.currentTime;

    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, t);
    bedGain.gain.linearRampToValueAtTime(0.034, t + 0.04);
    bedGain.connect(dest);

    // Continuous bandpass walkie-talkie static hiss while voice transmits
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;
    noiseSrc.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1780, t);
    bp.Q.setValueAtTime(1.85, t);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getRadioOverdriveCurve();

    noiseSrc.connect(bp);
    bp.connect(shaper);
    shaper.connect(bedGain);
    noiseSrc.start(t);

    // Subtle analog intercom carrier hum (185 Hz)
    const humOsc = ctx.createOscillator();
    const humGain = ctx.createGain();
    humOsc.type = 'sawtooth';
    humOsc.frequency.setValueAtTime(185, t);
    humGain.gain.setValueAtTime(0.14, t);
    const humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.setValueAtTime(420, t);
    humOsc.connect(humLp);
    humLp.connect(humGain);
    humGain.connect(bedGain);
    humOsc.start(t);

    this.radioBedGain = bedGain;
    this.radioBedSources = [noiseSrc, humOsc];

    // Failsafe auto-stop in case browser omits speechSynthesis onend
    this.radioBedFailsafe = window.setTimeout(() => {
      this.stopRadioCarrierBed(true);
    }, 6500);
  }

  private stopRadioCarrierBed(withKeyDownSquelch = true): void {
    if (this.radioBedFailsafe !== null) {
      window.clearTimeout(this.radioBedFailsafe);
      this.radioBedFailsafe = null;
    }

    const hadBed = this.radioBedGain !== null || this.radioBedSources.length > 0;
    const ctx = this.ctx;
    if (this.radioBedGain && ctx) {
      const t = ctx.currentTime;
      try {
        this.radioBedGain.gain.cancelScheduledValues(t);
        this.radioBedGain.gain.setTargetAtTime(0.0001, t, 0.018);
      } catch {
        // Ignore gain cleanup error
      }
      const oldGain = this.radioBedGain;
      const oldSources = [...this.radioBedSources];
      window.setTimeout(() => {
        oldSources.forEach((s) => {
          try {
            s.stop();
          } catch {
            // Already stopped
          }
        });
        try {
          oldGain.disconnect();
        } catch {
          // Already disconnected
        }
      }, 90);
    }
    this.radioBedGain = null;
    this.radioBedSources = [];

    if (withKeyDownSquelch && hadBed && !this.muted) {
      this.playRadioPttKeyDown();
    }
  }

  private playRadioPttKeyDown(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const dest = this.sfxGain ?? this.masterGain;
    if (!dest) return;
    const t = ctx.currentTime;

    // 1. Classic Walkie-Talkie Roger Beep (dual-tone over bandpass)
    const rogerBp = ctx.createBiquadFilter();
    rogerBp.type = 'bandpass';
    rogerBp.frequency.setValueAtTime(1600, t);
    rogerBp.Q.setValueAtTime(1.8, t);
    rogerBp.connect(dest);

    this.playVoice(1760, t, 0.042, 'square', 0.13, rogerBp);
    this.playVoice(1320, t + 0.044, 0.048, 'square', 0.11, rogerBp);

    // 2. Squelch tail hiss ("psshhh-chk!")
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, t + 0.06);
    bp.Q.setValueAtTime(2.0, t + 0.06);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getRadioOverdriveCurve();

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t + 0.06);
    g.gain.linearRampToValueAtTime(0.24, t + 0.075);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);

    src.connect(bp);
    bp.connect(shaper);
    shaper.connect(g);
    g.connect(dest);
    src.start(t + 0.06);
    src.stop(t + 0.22);

    // 3. Mechanical PTT release click
    const rel = ctx.createOscillator();
    const relG = ctx.createGain();
    rel.type = 'square';
    rel.frequency.setValueAtTime(1750, t + 0.2);
    rel.frequency.exponentialRampToValueAtTime(420, t + 0.218);
    relG.gain.setValueAtTime(0.22, t + 0.2);
    relG.gain.exponentialRampToValueAtTime(0.0001, t + 0.222);
    rel.connect(relG);
    relG.connect(dest);
    rel.start(t + 0.2);
    rel.stop(t + 0.225);
  }

  private pickMaleVoice(lang: AppLanguage): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    if (!this.radioVoicesPrimed) {
      this.radioVoicesPrimed = true;
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', () => {
          window.speechSynthesis.getVoices();
        });
      } catch {
        // Ignore voiceschanged listener error
      }
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const prefix = lang === 'en' ? 'en' : 'ru';
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matching.length === 0) return null;

    const maleHints =
      lang === 'en'
        ? [
            'google uk english male',
            'microsoft david',
            'microsoft mark',
            'microsoft george',
            'microsoft ryan',
            'microsoft guy',
            'microsoft christopher',
            'microsoft eric',
            'daniel',
            'alex',
            'aaron',
            'arthur',
            'fred',
            'gordon',
            'oliver',
            'male',
          ]
        : [
            'microsoft pavel',
            'microsoft dmitry',
            'yuri',
            'pavel',
            'dmitry',
            'maxim',
            'boris',
            'ivan',
            'male',
          ];

    const femaleHints = [
      'female',
      'samantha',
      'victoria',
      'karen',
      'tessa',
      'moira',
      'fiona',
      'zira',
      'hazel',
      'susan',
      'sonia',
      'jenny',
      'aria',
      'libby',
      'milena',
      'irina',
      'svetlana',
      'katya',
      'anna',
      'elena',
      'dariya',
    ];

    for (const hint of maleHints) {
      const hit = matching.find((v) => v.name.toLowerCase().includes(hint));
      if (hit) return hit;
    }

    const nonFemale = matching.find(
      (v) => !femaleHints.some((fh) => v.name.toLowerCase().includes(fh))
    );
    return nonFemale ?? matching[0];
  }

  public speakRussian(text: string, pitch = 0.74, rate = 0.98): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const lang = this.language;
      const spokenText = lang === 'en' ? translateVoiceLine(text) : text;

      if (this.radioSpeakTimer !== null) {
        window.clearTimeout(this.radioSpeakTimer);
        this.radioSpeakTimer = null;
      }
      this.stopRadioCarrierBed(false);
      window.speechSynthesis.cancel();

      // PTT Key-Up click + radio static hiss BEFORE voice starts
      this.playRadioPttKeyUp();

      this.radioSpeakTimer = window.setTimeout(() => {
        this.radioSpeakTimer = null;
        if (this.muted) return;
        try {
          const utter = new SpeechSynthesisUtterance(spokenText);
          utter.lang = lang === 'en' ? 'en-US' : 'ru-RU';
          // Deep tactical masculine baritone radio timbre
          utter.pitch = Math.max(0.55, Math.min(0.75, pitch * 0.82));
          utter.rate = Math.max(0.92, Math.min(1.12, rate));
          utter.volume = 0.96;

          const maleVoice = this.pickMaleVoice(lang);
          if (maleVoice) {
            utter.voice = maleVoice;
          }

          utter.onstart = () => {
            this.startRadioCarrierBed();
          };
          utter.onend = () => {
            this.stopRadioCarrierBed(true);
          };
          utter.onerror = () => {
            this.stopRadioCarrierBed(true);
          };

          window.speechSynthesis.speak(utter);
        } catch {
          this.stopRadioCarrierBed(false);
        }
      }, 95);
    } catch {
      // Speech synthesis unavailable
    }
  }

  public playRadioCommsCheck(): void {
    this.unlock();
    if (this.language === 'en') {
      this.speakRussian('Проверка связи! Рация Аркады 72 на приёме! К бою готов!', 0.72, 1.0);
    } else {
      this.speakRussian('Проверка связи! Рация Аркады 72 на приёме! К бою готов!', 0.72, 1.0);
    }
  }

  public playIgorWarning(): void {
    const ctx = this.ensureContext();
    if (ctx && this.sfxGain && !this.muted && this.sfxEnabled) {
      const t = ctx.currentTime;
      const siren = ctx.createOscillator();
      const gain = ctx.createGain();
      siren.type = 'sawtooth';
      siren.frequency.setValueAtTime(310, t);
      siren.frequency.linearRampToValueAtTime(780, t + 0.22);
      siren.frequency.linearRampToValueAtTime(290, t + 0.44);
      siren.frequency.linearRampToValueAtTime(860, t + 0.66);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      siren.connect(gain);
      gain.connect(this.sfxGain);
      siren.start(t);
      siren.stop(t + 0.75);
      this.playVoice(92, t, 0.45, 'sine', 0.36, this.sfxGain);
    }
    this.speakRussian('Внимание! Включён режим И-И-горь!', 0.78, 0.92);
  }

  public playTrickSfx(kind: 'intercept' | 'smash' | 'freeze' | 'shield' | 'teleport' | 'cheat'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;

    if (kind === 'intercept') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(170, t + 0.16);
      osc.frequency.exponentialRampToValueAtTime(1160, t + 0.3);
      g.gain.setValueAtTime(0.26, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.36);
    } else if (kind === 'smash') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.28);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.34);
      this.playVoice(920, t, 0.12, 'sawtooth', 0.2, this.sfxGain);
    } else if (kind === 'freeze') {
      [C6, G5, E5, B5, C6 + 4].forEach((m, i) => {
        this.playVoice(midiToFreq(m), t + i * 0.045, 0.22, 'triangle', 0.22, this.sfxGain!);
      });
    } else if (kind === 'shield') {
      [C5, G5, C6].forEach((m, i) => {
        this.playVoice(midiToFreq(m), t + i * 0.05, 0.24, 'sine', 0.25, this.sfxGain!);
      });
    } else if (kind === 'teleport') {
      [260, 520, 390, 780, 1040].forEach((f, i) => {
        this.playVoice(f, t + i * 0.035, 0.07, 'square', 0.22, this.sfxGain!);
      });
    } else {
      [E5, Gs5, B5, E5, B5].forEach((m, i) => {
        this.playVoice(midiToFreq(m), t + i * 0.05, 0.11, 'sawtooth', 0.2, this.sfxGain!);
      });
    }
  }

  public playShoot(isLaser = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = this.theme === 'atari' ? 'square' : isLaser ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isLaser ? 1320 : 840, t);
    osc.frequency.exponentialRampToValueAtTime(isLaser ? 240 : 180, t + (isLaser ? 0.14 : 0.09));
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (isLaser ? 0.15 : 0.1));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  public playExplosion(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    const dur = heavy ? 0.42 : 0.24;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.theme === 'atari' ? 900 : 1400, t);
    filter.frequency.exponentialRampToValueAtTime(110, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.48 : 0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);

    if (this.theme !== 'atari' || heavy) {
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(heavy ? 120 : 150, t);
      sub.frequency.exponentialRampToValueAtTime(28, t + dur);
      sg.gain.setValueAtTime(heavy ? 0.45 : 0.25, t);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      sub.connect(sg);
      sg.connect(this.sfxGain);
      sub.start(t);
      sub.stop(t + dur + 0.02);
    }
  }

  public playBombPlace(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.playVoice(210, t, 0.06, this.theme === 'atari' ? 'square' : 'triangle', 0.24, this.sfxGain);
    this.playVoice(150, t + 0.05, 0.07, 'sine', 0.22, this.sfxGain);
  }

  public playPowerup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    [C5, E5, G5, C6].forEach((m, i) => {
      this.playVoice(
        midiToFreq(m),
        t + i * 0.045,
        0.13,
        this.theme === 'atari' ? 'square' : 'triangle',
        0.22,
        this.sfxGain!
      );
    });
  }

  public playBrickBreak(combo = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    const note = midiToFreq(64 + Math.min(18, combo));
    if (this.theme === 'atari') {
      this.playVoice(note, t, 0.06, 'square', 0.26, this.sfxGain);
    } else {
      this.playVoice(note, t, 0.09, 'triangle', 0.25, this.sfxGain);
      this.playVoice(note * 1.5, t + 0.01, 0.07, 'sine', 0.14, this.sfxGain);
    }
  }

  public playEvilLaugh(): void {
    const ctx = this.ensureContext();
    if (ctx && this.sfxGain && !this.muted && this.sfxEnabled) {
      const t = ctx.currentTime;
      // Wicked descending arcade "MUA-HA-HA-HA-HA!" synth bursts
      const laughNotes = [460, 415, 370, 330, 294, 247, 210];
      laughNotes.forEach((freq, i) => {
        const start = t + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(freq * 1.12, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.78, start + 0.11);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.28, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(start);
        osc.stop(start + 0.13);
      });
    }
    this.speakRussian('Муа-ха-ха-ха-ха! И-И-горь вас развёл! Играйте бесплатно!', 0.74, 0.92);
  }

  public playMatchAcceptedAlarm(rivalName?: string): void {
    const ctx = this.ensureContext();
    if (ctx && !this.muted) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const dest = this.sfxGain ?? this.masterGain;
      if (dest) {
        const t = ctx.currentTime;
        // Loud, unmistakable arcade "CHALLENGE ACCEPTED / FIGHT!" fanfare + double bell
        const fanfare = [
          { f: 880, offset: 0, dur: 0.11, wave: 'square' as OscillatorType, gain: 0.34 },
          { f: 1174.66, offset: 0.09, dur: 0.11, wave: 'square' as OscillatorType, gain: 0.34 },
          { f: 1318.51, offset: 0.18, dur: 0.14, wave: 'square' as OscillatorType, gain: 0.36 },
          { f: 1760, offset: 0.3, dur: 0.28, wave: 'triangle' as OscillatorType, gain: 0.42 },
          { f: 880, offset: 0.3, dur: 0.28, wave: 'square' as OscillatorType, gain: 0.24 },
          // Second crisp chime pulse so it cuts through background noise
          { f: 1318.51, offset: 0.62, dur: 0.11, wave: 'square' as OscillatorType, gain: 0.32 },
          { f: 1760, offset: 0.73, dur: 0.34, wave: 'triangle' as OscillatorType, gain: 0.4 },
          { f: 2093, offset: 0.73, dur: 0.26, wave: 'sine' as OscillatorType, gain: 0.22 },
        ];
        fanfare.forEach((n) => {
          this.playVoice(n.f, t + n.offset, n.dur, n.wave, n.gain, dest);
        });
        // Punchy sub-bass impact at the drop
        this.playVoice(110, t + 0.3, 0.24, 'sine', 0.42, dest);
      }
    }
    const cleanName = rivalName ? rivalName.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().slice(0, 24) : '';
    this.speakRussian(
      cleanName ? `Вызов принят! Соперник ${cleanName} в игре! В бой!` : 'Вызов принят! Матч начинается!',
      1.02,
      1.04
    );
  }

  public playIncomingChallengePing(challengerName?: string): void {
    const ctx = this.ensureContext();
    if (ctx && !this.muted) {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const dest = this.sfxGain ?? this.masterGain;
      if (dest) {
        const t = ctx.currentTime;
        // Distinct double arcade ring bell for incoming direct challenge
        this.playVoice(987.77, t, 0.1, 'triangle', 0.32, dest);
        this.playVoice(1318.51, t + 0.1, 0.16, 'triangle', 0.34, dest);
        this.playVoice(987.77, t + 0.32, 0.1, 'triangle', 0.32, dest);
        this.playVoice(1567.98, t + 0.42, 0.24, 'triangle', 0.36, dest);
      }
    }
    const cleanName = challengerName ? challengerName.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().slice(0, 24) : '';
    this.speakRussian(
      cleanName ? `Вас вызывает на дуэль ${cleanName}!` : 'Вас вызвали на онлайн-матч!',
      1.0,
      1.02
    );
  }
}

export const soundEngine = new PongSoundEngine();
