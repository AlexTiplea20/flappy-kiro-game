/**
 * Asset Loading System for Flappy Kiro
 * Handles loading of sprites, audio files, and other game assets
 */

export interface AssetLoadResult<T> {
  success: boolean;
  asset?: T;
  error?: string;
}

export interface LoadingProgress {
  loaded: number;
  total: number;
  currentAsset: string;
}

export type AssetType = 'image' | 'audio';

export interface AssetDefinition {
  name: string;
  url: string;
  type: AssetType;
  required: boolean;
}

export class AssetLoader {
  private loadedAssets: Map<string, HTMLImageElement | HTMLAudioElement> = new Map();
  private loadingPromises: Map<string, Promise<AssetLoadResult<any>>> = new Map();
  private progressCallback?: (progress: LoadingProgress) => void;

  /**
   * Sets a callback to receive loading progress updates
   */
  public setProgressCallback(callback: (progress: LoadingProgress) => void): void {
    this.progressCallback = callback;
  }

  /**
   * Loads a single image asset
   */
  public async loadImage(name: string, url: string): Promise<AssetLoadResult<HTMLImageElement>> {
    // Check if already loaded
    const existing = this.loadedAssets.get(name);
    if (existing && existing instanceof HTMLImageElement) {
      return { success: true, asset: existing };
    }

    // Check if already loading
    const existingPromise = this.loadingPromises.get(name);
    if (existingPromise) {
      return existingPromise;
    }

    // Start loading
    const loadPromise = this.loadImageInternal(name, url);
    this.loadingPromises.set(name, loadPromise);

    try {
      const result = await loadPromise;
      this.loadingPromises.delete(name);
      
      if (result.success && result.asset) {
        this.loadedAssets.set(name, result.asset);
      }
      
      return result;
    } catch (error) {
      this.loadingPromises.delete(name);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error loading image'
      };
    }
  }

  /**
   * Loads a single audio asset
   */
  public async loadAudio(name: string, url: string): Promise<AssetLoadResult<HTMLAudioElement>> {
    // Check if already loaded
    const existing = this.loadedAssets.get(name);
    if (existing && existing instanceof HTMLAudioElement) {
      return { success: true, asset: existing };
    }

    // Check if already loading
    const existingPromise = this.loadingPromises.get(name);
    if (existingPromise) {
      return existingPromise;
    }

    // Start loading
    const loadPromise = this.loadAudioInternal(name, url);
    this.loadingPromises.set(name, loadPromise);

    try {
      const result = await loadPromise;
      this.loadingPromises.delete(name);
      
      if (result.success && result.asset) {
        this.loadedAssets.set(name, result.asset);
      }
      
      return result;
    } catch (error) {
      this.loadingPromises.delete(name);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error loading audio'
      };
    }
  }

  /**
   * Loads multiple assets in parallel
   */
  public async loadAssets(assets: AssetDefinition[]): Promise<Map<string, AssetLoadResult<any>>> {
    const results = new Map<string, AssetLoadResult<any>>();
    const loadPromises: Promise<void>[] = [];

    let completedCount = 0;
    const totalCount = assets.length;

    for (const asset of assets) {
      const loadPromise = (async () => {
        this.updateProgress(completedCount, totalCount, asset.name);

        let result: AssetLoadResult<any>;
        
        if (asset.type === 'image') {
          result = await this.loadImage(asset.name, asset.url);
        } else if (asset.type === 'audio') {
          result = await this.loadAudio(asset.name, asset.url);
        } else {
          result = {
            success: false,
            error: `Unknown asset type: ${asset.type}`
          };
        }

        results.set(asset.name, result);
        completedCount++;
        this.updateProgress(completedCount, totalCount, asset.name);

        // Log loading results
        if (result.success) {
          console.log(`✓ Loaded ${asset.type}: ${asset.name}`);
        } else {
          const logLevel = asset.required ? 'error' : 'warn';
          console[logLevel](`✗ Failed to load ${asset.type}: ${asset.name} - ${result.error}`);
        }
      })();

      loadPromises.push(loadPromise);
    }

    await Promise.all(loadPromises);
    return results;
  }

  /**
   * Gets a loaded asset by name
   */
  public getAsset<T extends HTMLImageElement | HTMLAudioElement>(name: string): T | null {
    const asset = this.loadedAssets.get(name);
    return asset as T || null;
  }

  /**
   * Gets a loaded image asset
   */
  public getImage(name: string): HTMLImageElement | null {
    const asset = this.loadedAssets.get(name);
    return asset instanceof HTMLImageElement ? asset : null;
  }

  /**
   * Gets a loaded audio asset
   */
  public getAudio(name: string): HTMLAudioElement | null {
    const asset = this.loadedAssets.get(name);
    return asset instanceof HTMLAudioElement ? asset : null;
  }

  /**
   * Checks if an asset is loaded
   */
  public isLoaded(name: string): boolean {
    return this.loadedAssets.has(name);
  }

  /**
   * Gets all loaded asset names
   */
  public getLoadedAssetNames(): string[] {
    return Array.from(this.loadedAssets.keys());
  }

  /**
   * Clears all loaded assets (for cleanup)
   */
  public clear(): void {
    this.loadedAssets.clear();
    this.loadingPromises.clear();
  }

  /**
   * Internal image loading implementation
   */
  private loadImageInternal(_name: string, url: string): Promise<AssetLoadResult<HTMLImageElement>> {
    return new Promise((resolve) => {
      const image = new Image();
      
      image.onload = () => {
        resolve({
          success: true,
          asset: image
        });
      };

      image.onerror = () => {
        resolve({
          success: false,
          error: `Failed to load image from: ${url}`
        });
      };

      // Set crossOrigin if needed for external assets
      if (url.startsWith('http')) {
        image.crossOrigin = 'anonymous';
      }

      image.src = url;
    });
  }

  /**
   * Internal audio loading implementation
   */
  private loadAudioInternal(_name: string, url: string): Promise<AssetLoadResult<HTMLAudioElement>> {
    return new Promise((resolve) => {
      const audio = new Audio();
      
      const onCanPlayThrough = () => {
        audio.removeEventListener('canplaythrough', onCanPlayThrough);
        audio.removeEventListener('error', onError);
        
        resolve({
          success: true,
          asset: audio
        });
      };

      const onError = () => {
        audio.removeEventListener('canplaythrough', onCanPlayThrough);
        audio.removeEventListener('error', onError);
        
        resolve({
          success: false,
          error: `Failed to load audio from: ${url}`
        });
      };

      audio.addEventListener('canplaythrough', onCanPlayThrough);
      audio.addEventListener('error', onError);

      // Set properties for better compatibility
      audio.preload = 'auto';
      audio.volume = 1.0;

      audio.src = url;
    });
  }

  /**
   * Updates loading progress
   */
  private updateProgress(loaded: number, total: number, currentAsset: string): void {
    if (this.progressCallback) {
      this.progressCallback({
        loaded,
        total,
        currentAsset
      });
    }
  }
}