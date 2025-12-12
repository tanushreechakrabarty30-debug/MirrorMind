// src/services/voiceAgent.ts
type RecognitionCallback = (text: string, isFinal: boolean) => void;

export interface VoiceOptions {
  lang?: "en-US" | "hi-IN";
  ttsVoice?: string; 
  ttsRate?: number;
  ttsPitch?: number;
}

export class VoiceAgent {
  recognition: any = null;
  synth = window.speechSynthesis;
  voices: SpeechSynthesisVoice[] = [];
  listening = false;
  onResult: RecognitionCallback | null = null;
  audioCtx: AudioContext | null = null;
  currentLang: "en-US" | "hi-IN" = "en-US";

  constructor() {
    this._loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }
    
    // Setup Speech Recognition
    const Rec = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (Rec) {
      this.recognition = new Rec();
      this.recognition.continuous = false; 
      this.recognition.interimResults = true;
      this.recognition.lang = this.currentLang;

      this.recognition.onresult = (ev: any) => {
        let finalTrans = "";
        let interimTrans = "";

        for (let i = ev.resultIndex; i < ev.results.length; ++i) {
          if (ev.results[i].isFinal) {
            finalTrans += ev.results[i][0].transcript;
          } else {
            interimTrans += ev.results[i][0].transcript;
          }
        }

        if (this.onResult) {
            if (finalTrans) this.onResult(finalTrans, true);
            else if (interimTrans) this.onResult(interimTrans, false);
        }
      };

      this.recognition.onerror = (ev: any) => {
        console.warn('Speech recognition error', ev);
        this.listening = false;
      };
      
      this.recognition.onend = () => {
        this.listening = false;
      };
    }
  }

  _loadVoices() {
    this.voices = this.synth.getVoices() || [];
  }

  setLanguage(lang: "en-US" | "hi-IN") {
    this.currentLang = lang;
    if (this.recognition) this.recognition.lang = lang;
  }

  startListening(onResult: RecognitionCallback) {
    if (!this.recognition) return Promise.reject(new Error('SpeechRecognition not supported'));
    if (this.listening) this.stopListening();
    
    this.onResult = onResult;
    try {
      this.recognition.start();
      this.listening = true;
      return Promise.resolve();
    } catch (e) {
      return Promise.reject(e);
    }
  }

  stopListening() {
    if (!this.recognition) return;
    try { this.recognition.stop(); } catch {}
    this.listening = false;
  }

  speak(text: string, options?: VoiceOptions) {
    if (!this.synth) return;
    this.synth.cancel(); // Stop previous

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = options?.lang || this.currentLang;
    utter.rate = options?.ttsRate ?? 1.1; // Slightly faster for AI feel
    
    // Try to find a good voice
    const voiceName = options?.ttsVoice || (utter.lang === "hi-IN" ? "Google Hindi" : "Google US English");
    const v = this.voices.find(x => x.name.includes(voiceName) || x.lang === utter.lang);
    if (v) utter.voice = v;

    this.synth.speak(utter);
  }

  // Gemini TTS - Raw PCM Decoding
  async playAudioData(base64Data: string) {
    try {
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      if (this.audioCtx.state === "suspended") {
        await this.audioCtx.resume();
      }

      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const buffer = await this.rawPcmToAudioBuffer(bytes.buffer, this.audioCtx, 24000, 1);
      const source = this.audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioCtx.destination);
      source.start(0);
    } catch (e) {
      console.error("Failed to play audio data", e);
    }
  }

  private async rawPcmToAudioBuffer(
    arrayBuffer: ArrayBuffer,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number
  ): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(arrayBuffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }
}
