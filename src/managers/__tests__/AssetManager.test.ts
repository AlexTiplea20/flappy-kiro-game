/**
 * Tests for AssetManager
 * Validates asset loading, sprite management, and audio management functionality
 */

import { AssetManager } from '../AssetManager';

// Mock HTML elements for testing
class MockImage {
  public width = 32;
  public height = 32;
  public complete = true;
  public src = '';
  public onload: (() => void) | null = null;
  public onerror: (() => void) | null = null;

  constructor() {
    // Simulate immediate loading
    setTimeout(() => {
      if (this.onload) {
        this.onload();
      }
    }, 10);
  }
}

class MockAudio {
  public duration = 0.1;
  public volume = 1.0;
  public preload = 'auto';
  public readyState = 4; // HAVE_ENOUGH_DATA
  public paused = true;
  public ended = false;
  public currentTime = 0;
  public loop = false;
  public playbackRate = 1.0;
  public src = '';

  public play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }

  public pause(): void {
    this.paused = true;
  }

  public load(): void {
    // Mock load
  }

  public cloneNode(): MockAudio {
    return new MockAudio();
  }

  public addEventListener(event: string, handler: () => void): void {
    if (event === 'canplay' || event === 'canplaythrough') {
      setTimeout(handler, 10);
    }
  }

  public removeEventListener(_event: string, _handler: () => void): void {
    // Mock remove
  }
}

// Mock canvas and context
class MockCanvas {
  public width = 800;
  public height = 600;

  public getContext(type: string): MockCanvasContext | null {
    if (type === '2d') {
      return new MockCanvasContext();
    }
    return null;
  }
}

class MockCanvasContext {
  public globalAlpha = 1;
  public fillStyle = '#000000';
  public strokeStyle = '#000000';
  public lineWidth = 1;

  public save(): void {}
  public restore(): void {}
  public translate(_x: number, _y: number): void {}
  public rotate(_angle: number): void {}
  public scale(_x: number, _y: number): void {}
  public beginPath(): void {}
  public arc(_x: number, _y: number, _radius: number, _startAngle: number, _endAngle: number): void {}
  public fill(): void {}
  public stroke(): void {}
  public drawImage(..._args: any[]): void {}
}

// Mock global objects
(global as any).Image = MockImage;
(global as any).Audio = MockAudio;
(global as any).HTMLCanvasElement = MockCanvas;
(global as any).HTMLImageElement = MockImage;
(global as any).HTMLAudioElement = MockAudio;

// Mock fetch for configuration loading
(global as any).fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({
      assets: {
        ghostSprite: 'test-assets/ghost.png',
        jumpSound: 'test-assets/jump.wav',
        gameOverSound: 'test-assets/game_over.wav'
      }
    })
  })
);

describe('AssetManager', () => {
  let canvas: MockCanvas;
  let assetManager: AssetManager;

  beforeEach(() => {
    canvas = new MockCanvas();
    assetManager = new AssetManager({
      canvas: canvas as any
    });
  });

  afterEach(() => {
    assetManager.dispose();
  });

  describe('initialization', () => {
    it('should initialize successfully with valid assets', async () => {
      const success = await assetManager.initialize();
      
      expect(success).toBe(true);
      expect(assetManager.isReady()).toBe(true);
    });

    it('should have required assets after initialization', async () => {
      await assetManager.initialize();
      
      expect(assetManager.hasRequiredAssets()).toBe(true);
      
      const validation = assetManager.validateCriticalAssets();
      expect(validation.valid).toBe(true);
      expect(validation.missing).toHaveLength(0);
    });

    it('should provide access to managers', async () => {
      await assetManager.initialize();
      
      expect(assetManager.getSpriteManager()).toBeDefined();
      expect(assetManager.getAudioManager()).toBeDefined();
      expect(assetManager.getAssetLoader()).toBeDefined();
    });
  });

  describe('sprite management', () => {
    beforeEach(async () => {
      await assetManager.initialize();
    });

    it('should register ghost sprite with multiple frames', () => {
      const spriteManager = assetManager.getSpriteManager();
      
      expect(spriteManager.hasSprite('ghost')).toBe(true);
      
      const frameNames = spriteManager.getFrameNames('ghost');
      expect(frameNames).toContain('idle');
      expect(frameNames).toContain('flap');
      expect(frameNames).toContain('death');
    });

    it('should provide sprite dimensions', () => {
      const spriteManager = assetManager.getSpriteManager();
      
      const dimensions = spriteManager.getFrameDimensions('ghost');
      expect(dimensions).toEqual({ width: 32, height: 32 });
    });
  });

  describe('audio management', () => {
    beforeEach(async () => {
      await assetManager.initialize();
    });

    it('should register audio files', () => {
      const audioManager = assetManager.getAudioManager();
      
      expect(audioManager.hasAudio('jump')).toBe(true);
      expect(audioManager.hasAudio('gameOver')).toBe(true);
    });

    it('should support volume control', () => {
      const audioManager = assetManager.getAudioManager();
      
      audioManager.setMasterVolume(0.5);
      expect(audioManager.getMasterVolume()).toBe(0.5);
      
      audioManager.setSoundVolume('jump', 0.8);
      expect(audioManager.getSoundVolume('jump')).toBeCloseTo(0.8, 1);
    });

    it('should support muting', () => {
      const audioManager = assetManager.getAudioManager();
      
      expect(audioManager.isMuted()).toBe(false);
      
      audioManager.mute();
      expect(audioManager.isMuted()).toBe(true);
      
      audioManager.unmute();
      expect(audioManager.isMuted()).toBe(false);
    });

    it('should play sounds when not muted', () => {
      const audioManager = assetManager.getAudioManager();
      
      const result = audioManager.playSound('jump');
      expect(result).toBe(true);
    });

    it('should not play sounds when muted', () => {
      const audioManager = assetManager.getAudioManager();
      
      audioManager.mute();
      const result = audioManager.playSound('jump');
      expect(result).toBe(false);
    });
  });

  describe('asset statistics', () => {
    beforeEach(async () => {
      await assetManager.initialize();
    });

    it('should provide loading statistics', () => {
      const stats = assetManager.getStats();
      
      expect(stats.totalSprites).toBeGreaterThan(0);
      expect(stats.totalAudio).toBeGreaterThan(0);
      expect(stats.memoryUsage).toBeDefined();
    });

    it('should track loaded assets', () => {
      const loadedAssets = assetManager.getLoadedAssets();
      
      expect(loadedAssets.sprites).toContain('ghost');
      expect(loadedAssets.audio).toContain('jump');
      expect(loadedAssets.audio).toContain('gameOver');
    });
  });

  describe('cleanup', () => {
    it('should dispose resources properly', async () => {
      await assetManager.initialize();
      expect(assetManager.isReady()).toBe(true);
      
      assetManager.dispose();
      expect(assetManager.isReady()).toBe(false);
      
      const stats = assetManager.getStats();
      expect(stats.totalSprites).toBe(0);
      expect(stats.totalAudio).toBe(0);
    });

    it('should support reloading', async () => {
      await assetManager.initialize();
      const initialStats = assetManager.getStats();
      
      const reloadSuccess = await assetManager.reload();
      expect(reloadSuccess).toBe(true);
      
      const newStats = assetManager.getStats();
      expect(newStats.totalSprites).toBe(initialStats.totalSprites);
      expect(newStats.totalAudio).toBe(initialStats.totalAudio);
    });
  });

  describe('error handling', () => {
    it('should handle missing assets gracefully', async () => {
      // Mock Image to simulate loading failure
      const OriginalImage = (global as any).Image;
      (global as any).Image = class MockFailingImage {
        public width = 32;
        public height = 32;
        public complete = false;
        public src = '';
        public onload: (() => void) | null = null;
        public onerror: (() => void) | null = null;

        constructor() {
          // Simulate loading failure
          setTimeout(() => {
            if (this.onerror) {
              this.onerror();
            }
          }, 10);
        }
      };

      const newAssetManager = new AssetManager({
        canvas: canvas as any
      });

      await newAssetManager.initialize();
      
      // Should still initialize but with errors
      expect(newAssetManager.isReady()).toBe(true);
      
      const loadedAssets = newAssetManager.getLoadedAssets();
      expect(loadedAssets.errors.length).toBeGreaterThan(0);
      
      // Restore original Image
      (global as any).Image = OriginalImage;
      
      newAssetManager.dispose();
    });

    it('should validate critical assets', async () => {
      // Create asset manager without proper initialization
      const validation = assetManager.validateCriticalAssets();
      
      expect(validation.valid).toBe(false);
      expect(validation.missing).toContain('ghost sprite');
    });
  });
});