/**
 * Comprehensive Asset Management System for Flappy Kiro
 * Coordinates loading and management of all game assets
 */

import { AssetLoader, AssetDefinition, LoadingProgress, AssetLoadResult } from './AssetLoader.js';
import { SpriteManager } from './SpriteManager.js';
import { AudioManager } from './AudioManager.js';
import { ConfigManager } from './ConfigManager.js';

export interface AssetManagerOptions {
  canvas: HTMLCanvasElement;
  onProgress?: (progress: LoadingProgress) => void;
  onComplete?: (success: boolean, errors: string[]) => void;
}

export interface LoadedAssets {
  sprites: string[];
  audio: string[];
  errors: string[];
  warnings: string[];
}

export class AssetManager {
  private assetLoader: AssetLoader;
  private spriteManager: SpriteManager;
  private audioManager: AudioManager;
  private configManager: ConfigManager;
  private isInitialized: boolean = false;
  private loadedAssets: LoadedAssets = {
    sprites: [],
    audio: [],
    errors: [],
    warnings: []
  };

  constructor(options: AssetManagerOptions) {
    this.assetLoader = new AssetLoader();
    this.spriteManager = new SpriteManager(options.canvas);
    this.audioManager = new AudioManager();
    this.configManager = ConfigManager.getInstance();

    // Set up progress callback
    if (options.onProgress) {
      this.assetLoader.setProgressCallback(options.onProgress);
    }
  }

  /**
   * Initializes and loads all game assets
   */
  public async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      console.warn('AssetManager already initialized');
      return true;
    }

    console.log('Initializing AssetManager...');

    try {
      // Load configuration first
      await this.configManager.loadConfig();
      const assetConfig = this.configManager.getAssetConfig();

      // Define assets to load
      const assetsToLoad: AssetDefinition[] = [
        {
          name: 'ghost',
          url: assetConfig.ghostSprite,
          type: 'image',
          required: true
        },
        {
          name: 'jump',
          url: assetConfig.jumpSound,
          type: 'audio',
          required: false // Audio is nice to have but not required for gameplay
        },
        {
          name: 'gameOver',
          url: assetConfig.gameOverSound,
          type: 'audio',
          required: false
        }
      ];

      // Load all assets
      const results = await this.assetLoader.loadAssets(assetsToLoad);
      
      // Process results and set up managers
      await this.processLoadResults(results, assetsToLoad);

      this.isInitialized = true;
      console.log('AssetManager initialization complete');
      
      return this.loadedAssets.errors.length === 0;
    } catch (error) {
      console.error('Failed to initialize AssetManager:', error);
      this.loadedAssets.errors.push(`Initialization failed: ${error}`);
      return false;
    }
  }

  /**
   * Gets the sprite manager
   */
  public getSpriteManager(): SpriteManager {
    return this.spriteManager;
  }

  /**
   * Gets the audio manager
   */
  public getAudioManager(): AudioManager {
    return this.audioManager;
  }

  /**
   * Gets the asset loader
   */
  public getAssetLoader(): AssetLoader {
    return this.assetLoader;
  }

  /**
   * Checks if the asset manager is initialized
   */
  public isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Gets information about loaded assets
   */
  public getLoadedAssets(): LoadedAssets {
    return { ...this.loadedAssets };
  }

  /**
   * Checks if all required assets are loaded
   */
  public hasRequiredAssets(): boolean {
    // At minimum, we need the ghost sprite for gameplay
    return this.spriteManager.hasSprite('ghost');
  }

  /**
   * Preloads all audio for better performance
   */
  public async preloadAudio(): Promise<void> {
    try {
      await this.audioManager.preloadAll();
      console.log('Audio preloading complete');
    } catch (error) {
      console.warn('Audio preloading failed:', error);
    }
  }

  /**
   * Cleans up all asset resources
   */
  public dispose(): void {
    this.assetLoader.clear();
    this.spriteManager.clear();
    this.audioManager.clear();
    this.isInitialized = false;
    
    this.loadedAssets = {
      sprites: [],
      audio: [],
      errors: [],
      warnings: []
    };

    console.log('AssetManager disposed');
  }

  /**
   * Reloads all assets (useful for development)
   */
  public async reload(): Promise<boolean> {
    console.log('Reloading assets...');
    this.dispose();
    return await this.initialize();
  }

  /**
   * Gets asset loading statistics
   */
  public getStats(): {
    totalSprites: number;
    totalAudio: number;
    totalErrors: number;
    totalWarnings: number;
    memoryUsage: string;
  } {
    return {
      totalSprites: this.loadedAssets.sprites.length,
      totalAudio: this.loadedAssets.audio.length,
      totalErrors: this.loadedAssets.errors.length,
      totalWarnings: this.loadedAssets.warnings.length,
      memoryUsage: this.estimateMemoryUsage()
    };
  }

  /**
   * Processes asset loading results and sets up managers
   */
  private async processLoadResults(
    results: Map<string, AssetLoadResult<any>>,
    assetDefinitions: AssetDefinition[]
  ): Promise<void> {
    for (const assetDef of assetDefinitions) {
      const result = results.get(assetDef.name);
      
      if (!result) {
        this.loadedAssets.errors.push(`No result for asset: ${assetDef.name}`);
        continue;
      }

      if (result.success && result.asset) {
        if (assetDef.type === 'image') {
          await this.setupSprite(assetDef.name, result.asset as HTMLImageElement);
          this.loadedAssets.sprites.push(assetDef.name);
        } else if (assetDef.type === 'audio') {
          this.setupAudio(assetDef.name, result.asset as HTMLAudioElement);
          this.loadedAssets.audio.push(assetDef.name);
        }
      } else {
        const errorMsg = `Failed to load ${assetDef.type}: ${assetDef.name} - ${result.error}`;
        
        if (assetDef.required) {
          this.loadedAssets.errors.push(errorMsg);
        } else {
          this.loadedAssets.warnings.push(errorMsg);
        }
      }
    }
  }

  /**
   * Sets up a sprite in the sprite manager
   */
  private async setupSprite(name: string, image: HTMLImageElement): Promise<void> {
    // Wait for image to be fully loaded
    if (!image.complete) {
      await new Promise<void>((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve(); // Resolve anyway to not block
      });
    }

    // Register sprite with appropriate frames
    if (name === 'ghost') {
      // Ghost sprite setup - single frame sprite
      const frames = new Map();
      frames.set('idle', { x: 0, y: 0, width: image.width, height: image.height });
      frames.set('flap', { x: 0, y: 0, width: image.width, height: image.height });
      frames.set('death', { x: 0, y: 0, width: image.width, height: image.height });
      
      this.spriteManager.registerSprite(name, image, frames, 'idle');
    } else {
      // Default single-frame sprite
      this.spriteManager.registerSprite(name, image);
    }
  }

  /**
   * Sets up audio in the audio manager
   */
  private setupAudio(name: string, audio: HTMLAudioElement): void {
    // Set up audio properties based on type
    if (name === 'jump') {
      // Jump sound should be quick and responsive
      audio.volume = 0.7;
    } else if (name === 'gameOver') {
      // Game over sound should be prominent
      audio.volume = 0.9;
    }

    this.audioManager.registerAudio(name, audio);
  }

  /**
   * Estimates memory usage of loaded assets
   */
  private estimateMemoryUsage(): string {
    let totalBytes = 0;

    // Estimate sprite memory usage (rough calculation)
    this.loadedAssets.sprites.forEach(spriteName => {
      const sprite = this.spriteManager.getSpriteInfo(spriteName);
      if (sprite) {
        // Rough estimate: width * height * 4 bytes per pixel (RGBA)
        totalBytes += sprite.image.width * sprite.image.height * 4;
      }
    });

    // Audio memory is harder to estimate, so we'll use a rough approximation
    totalBytes += this.loadedAssets.audio.length * 50000; // ~50KB per audio file

    // Convert to human-readable format
    if (totalBytes < 1024) {
      return `${totalBytes} bytes`;
    } else if (totalBytes < 1024 * 1024) {
      return `${(totalBytes / 1024).toFixed(1)} KB`;
    } else {
      return `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
    }
  }

  /**
   * Validates that critical assets are available for gameplay
   */
  public validateCriticalAssets(): { valid: boolean; missing: string[] } {
    const missing: string[] = [];

    // Check for ghost sprite (absolutely required)
    if (!this.spriteManager.hasSprite('ghost')) {
      missing.push('ghost sprite');
    }

    // Audio is not critical for gameplay, but we can warn about it
    if (!this.audioManager.hasAudio('jump')) {
      console.warn('Jump audio not available - game will run without sound effects');
    }

    if (!this.audioManager.hasAudio('gameOver')) {
      console.warn('Game over audio not available - game will run without sound effects');
    }

    return {
      valid: missing.length === 0,
      missing
    };
  }
}