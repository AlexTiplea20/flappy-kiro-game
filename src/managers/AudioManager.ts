/**
 * Audio Management System for Flappy Kiro
 * Handles audio loading, playback, and volume control with fallback support
 */

export interface AudioOptions {
  volume?: number;
  loop?: boolean;
  playbackRate?: number;
}

export interface AudioInstance {
  name: string;
  element: HTMLAudioElement;
  volume: number;
  isPlaying: boolean;
  duration: number;
}

export class AudioManager {
  private audioElements: Map<string, HTMLAudioElement> = new Map();
  private audioInstances: Map<string, AudioInstance[]> = new Map();
  private masterVolume: number = 1.0;
  private muted: boolean = false;
  private maxInstances: number = 5; // Maximum simultaneous instances per sound

  /**
   * Registers an audio element with the manager
   */
  public registerAudio(name: string, audioElement: HTMLAudioElement): void {
    this.audioElements.set(name, audioElement);
    this.audioInstances.set(name, []);
    
    // Set up the audio element
    audioElement.preload = 'auto';
    audioElement.volume = this.masterVolume;
    
    console.log(`Registered audio: ${name} (duration: ${audioElement.duration || 'unknown'}s)`);
  }

  /**
   * Plays an audio sound
   */
  public playSound(name: string, options: AudioOptions = {}): boolean {
    if (this.muted) {
      return false;
    }

    const baseAudio = this.audioElements.get(name);
    if (!baseAudio) {
      console.warn(`Audio not found: ${name}`);
      return false;
    }

    try {
      // Get or create an available audio instance
      const audioInstance = this.getAvailableInstance(name, baseAudio);
      if (!audioInstance) {
        console.warn(`No available audio instance for: ${name}`);
        return false;
      }

      // Apply options
      const volume = (options.volume ?? 1.0) * this.masterVolume;
      audioInstance.volume = Math.max(0, Math.min(1, volume));
      audioInstance.loop = options.loop ?? false;
      audioInstance.playbackRate = options.playbackRate ?? 1.0;

      // Reset to beginning and play
      audioInstance.currentTime = 0;
      const playPromise = audioInstance.play();

      // Handle play promise (required for modern browsers)
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.warn(`Failed to play audio ${name}:`, error);
        });
      }

      return true;
    } catch (error) {
      console.error(`Error playing audio ${name}:`, error);
      return false;
    }
  }

  /**
   * Stops a specific audio sound
   */
  public stopSound(name: string): void {
    const instances = this.audioInstances.get(name);
    if (!instances) {
      return;
    }

    instances.forEach(instance => {
      if (!instance.element.paused) {
        instance.element.pause();
        instance.element.currentTime = 0;
      }
    });
  }

  /**
   * Stops all audio
   */
  public stopAllSounds(): void {
    this.audioInstances.forEach((_instances, name) => {
      this.stopSound(name);
    });
  }

  /**
   * Sets the master volume (0.0 to 1.0)
   */
  public setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    
    // Update all audio elements
    this.audioElements.forEach(audio => {
      audio.volume = this.masterVolume;
    });

    // Update all instances
    this.audioInstances.forEach(instances => {
      instances.forEach(instance => {
        instance.element.volume = this.masterVolume;
      });
    });
  }

  /**
   * Gets the current master volume
   */
  public getMasterVolume(): number {
    return this.masterVolume;
  }

  /**
   * Mutes all audio
   */
  public mute(): void {
    this.muted = true;
    this.stopAllSounds();
  }

  /**
   * Unmutes all audio
   */
  public unmute(): void {
    this.muted = false;
  }

  /**
   * Toggles mute state
   */
  public toggleMute(): boolean {
    if (this.muted) {
      this.unmute();
    } else {
      this.mute();
    }
    return this.muted;
  }

  /**
   * Checks if audio is muted
   */
  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Sets the volume for a specific audio type
   */
  public setSoundVolume(name: string, volume: number): void {
    const baseAudio = this.audioElements.get(name);
    if (!baseAudio) {
      console.warn(`Audio not found: ${name}`);
      return;
    }

    const clampedVolume = Math.max(0, Math.min(1, volume));
    baseAudio.volume = clampedVolume * this.masterVolume;

    // Update all instances
    const instances = this.audioInstances.get(name);
    if (instances) {
      instances.forEach(instance => {
        instance.element.volume = clampedVolume * this.masterVolume;
      });
    }
  }

  /**
   * Gets the volume for a specific audio type
   */
  public getSoundVolume(name: string): number {
    const baseAudio = this.audioElements.get(name);
    return baseAudio ? baseAudio.volume / this.masterVolume : 0;
  }

  /**
   * Checks if an audio is registered
   */
  public hasAudio(name: string): boolean {
    return this.audioElements.has(name);
  }

  /**
   * Gets all registered audio names
   */
  public getRegisteredAudio(): string[] {
    return Array.from(this.audioElements.keys());
  }

  /**
   * Gets audio duration
   */
  public getAudioDuration(name: string): number {
    const audio = this.audioElements.get(name);
    return audio ? audio.duration : 0;
  }

  /**
   * Checks if audio is currently playing
   */
  public isPlaying(name: string): boolean {
    const instances = this.audioInstances.get(name);
    if (!instances) {
      return false;
    }

    return instances.some(instance => !instance.element.paused);
  }

  /**
   * Preloads all registered audio
   */
  public preloadAll(): Promise<void[]> {
    const loadPromises: Promise<void>[] = [];

    this.audioElements.forEach((audio, name) => {
      const loadPromise = new Promise<void>((resolve) => {
        if (audio.readyState >= 3) { // HAVE_FUTURE_DATA or better
          resolve();
          return;
        }

        const onCanPlay = () => {
          audio.removeEventListener('canplay', onCanPlay);
          audio.removeEventListener('error', onError);
          resolve();
        };

        const onError = () => {
          audio.removeEventListener('canplay', onCanPlay);
          audio.removeEventListener('error', onError);
          console.warn(`Failed to preload audio: ${name}`);
          resolve(); // Resolve anyway to not block other audio
        };

        audio.addEventListener('canplay', onCanPlay);
        audio.addEventListener('error', onError);
        
        // Trigger loading
        audio.load();
      });

      loadPromises.push(loadPromise);
    });

    return Promise.all(loadPromises);
  }

  /**
   * Clears all audio resources
   */
  public clear(): void {
    this.stopAllSounds();
    this.audioElements.clear();
    this.audioInstances.clear();
  }

  /**
   * Gets or creates an available audio instance for playback
   */
  private getAvailableInstance(name: string, baseAudio: HTMLAudioElement): HTMLAudioElement | null {
    let instances = this.audioInstances.get(name);
    if (!instances) {
      instances = [];
      this.audioInstances.set(name, instances);
    }

    // Find an available instance (not playing)
    for (const instance of instances) {
      if (instance.element.paused || instance.element.ended) {
        return instance.element;
      }
    }

    // Create a new instance if under the limit
    if (instances.length < this.maxInstances) {
      const newAudio = baseAudio.cloneNode() as HTMLAudioElement;
      newAudio.volume = baseAudio.volume;
      newAudio.preload = 'auto';
      
      const instance: AudioInstance = {
        name,
        element: newAudio,
        volume: baseAudio.volume,
        isPlaying: false,
        duration: baseAudio.duration
      };

      instances.push(instance);
      return newAudio;
    }

    // If at limit, reuse the oldest instance
    const oldestInstance = instances[0];
    if (oldestInstance) {
      oldestInstance.element.pause();
      oldestInstance.element.currentTime = 0;
      return oldestInstance.element;
    }

    return null;
  }

  /**
   * Sets the maximum number of simultaneous instances per sound
   */
  public setMaxInstances(max: number): void {
    this.maxInstances = Math.max(1, max);
  }

  /**
   * Gets the maximum number of simultaneous instances per sound
   */
  public getMaxInstances(): number {
    return this.maxInstances;
  }
}