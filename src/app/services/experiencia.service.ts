import { Injectable, OnDestroy, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { AlmacenamientoService, Experiencia } from './almacenamiento.service';

const defaults: Experiencia = {
  sonidos: false, musica: false, vibracion: false, volumen: 0.35,
  movimientoReducido: false, textoGrande: false, acento: 'default',
};

@Injectable({ providedIn: 'root' })
export class ExperienciaService implements OnDestroy {
  private readonly configuracion = signal<Experiencia>({ ...defaults });
  readonly valores = this.configuracion.asReadonly();
  private audio?: AudioContext;
  private notas = new Set<OscillatorNode>();
  private intervalo?: ReturnType<typeof setInterval>;
  private readonly visibilidad = () => {
    if (document.hidden) void this.audio?.suspend().catch(() => undefined);
    else if (this.audio && this.valores().musica) void this.prepararAudio().then(() => this.sincronizarMusica());
    if (document.hidden) {
      for (const nota of this.notas) { try { nota.stop(); } catch { /* Ya concluida. */ } }
    }
    this.sincronizarMusica();
  };

  constructor(private datos: AlmacenamientoService) {
    this.recargar();
    document.addEventListener('visibilitychange', this.visibilidad);
  }

  actualizar<K extends keyof Experiencia>(clave: K, valor: Experiencia[K]) {
    const siguiente = { ...this.valores(), [clave]: valor };
    this.datos.actualizar((datos) => datos.experiencia = siguiente);
    this.configuracion.set(siguiente);
    this.tema();
    if (siguiente.musica) void this.prepararAudio().then(() => this.sincronizarMusica());
    else this.sincronizarMusica();
  }

  recargar() {
    this.configuracion.set(this.datos.consultar().experiencia ?? { ...defaults });
    this.tema();
    this.sincronizarMusica();
  }

  indicar(tipo: 'action' | 'correct' | 'wrong' | 'reward') {
    const valores = this.valores();
    if (valores.vibracion && Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: tipo === 'reward' ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => undefined);
    }
    if (valores.sonidos) void this.prepararAudio().then((audio) => {
      if (!audio || document.hidden || !this.valores().sonidos) return;
      const secuencia = {
        action: [440], correct: [392, 523.25], wrong: [330, 247], reward: [392, 494, 587, 784],
      }[tipo];
      secuencia.forEach((tono, i) => this.nota(audio, tono, i * 0.09, 0.13, 0.18));
    });
    if (valores.musica && !this.intervalo) void this.prepararAudio().then(() => this.sincronizarMusica());
  }

  movimientoReducido() {
    return this.valores().movimientoReducido || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private tema() {
    const valores = this.valores();
    const raiz = document.documentElement;
    raiz.classList.toggle('ultimate-reduced', valores.movimientoReducido);
    raiz.classList.toggle('ultimate-large-text', valores.textoGrande);
    raiz.dataset['ultimateAccent'] = valores.acento;
  }

  private async prepararAudio() {
    if (document.hidden || typeof AudioContext !== 'function') return undefined;
    try {
      const audio = this.audio ??= new AudioContext();
      if (audio.state !== 'running') await audio.resume();
      return audio;
    } catch { return undefined; }
  }

  private sincronizarMusica() {
    clearInterval(this.intervalo);
    if (!this.audio || this.audio.state !== 'running' || !this.valores().musica || document.hidden) return;
    const reproducir = () => {
      if (!this.audio || document.hidden) return;
      [261.63, 329.63, 392, 293.66, 349.23, 440, 392, 329.63].forEach((tono, i) =>
        this.nota(this.audio!, tono, i * 0.52, 0.42, 0.045));
    };
    reproducir();
    this.intervalo = setInterval(reproducir, 4800);
  }

  private nota(audio: AudioContext, tono: number, retraso: number, duracion: number, factor: number) {
    const amplitud = factor * this.valores().volumen;
    if (!amplitud) return;
    const ahora = audio.currentTime + retraso;
    const oscilador = audio.createOscillator();
    const volumen = audio.createGain();
    oscilador.type = 'sine';
    oscilador.frequency.value = tono;
    volumen.gain.setValueAtTime(0.0001, ahora);
    volumen.gain.exponentialRampToValueAtTime(Math.max(0.0001, amplitud), ahora + 0.025);
    volumen.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);
    oscilador.connect(volumen).connect(audio.destination);
    this.notas.add(oscilador);
    oscilador.start(ahora);
    oscilador.stop(ahora + duracion);
    oscilador.onended = () => { this.notas.delete(oscilador); oscilador.disconnect(); volumen.disconnect(); };
  }

  ngOnDestroy() {
    clearInterval(this.intervalo);
    document.removeEventListener('visibilitychange', this.visibilidad);
    void this.audio?.close().catch(() => undefined);
  }
}
