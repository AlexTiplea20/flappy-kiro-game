/**
 * Example demonstrating how to use the AssetManager system
 * This shows the complete workflow for loading and using game assets
 */

import { AssetManager } from '../managers/AssetManager.js';
import { Vector2D } from '../utils/Vector2D.js';

export class AssetManagerExample {
  private assetManager: AssetManager;
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private isRunning: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D rendering context');
    }
    this.context = context;

    // Initialize asset manager with progress callback
    this.assetManager = new AssetManager({
      canvas: this.canvas,
      onProgress: (progress) => {
        console.log(`Loading assets: ${progress.loaded}/${progress.total} - ${progress.currentAsset}`);
      },
      onComplete: (success, errors) => {
        if (success) {
          console.log('✅ All assets loaded successfully!');
        } else {
          console.error('❌ Asset loading failed:', errors);
        }
      }
    });
  }

  /**
   * Initialize and start the example
   */
  public async start(): Promise<void> {
    console.log('🚀 Starting AssetManager Example...');

    try {
      // Initialize asset manager (loads all assets)
      const success = await this.assetManager.initialize();
      
      if (!success) {
        console.error('Failed to initialize asset manager');
        return;
      }

      // Validate that we have the required assets
      const validation = this.assetManager.validateCriticalAssets();
      if (!validation.valid) {
        console.error('Missing critical assets:', validation.missing);
        return;
      }

      // Display asset statistics
      this.displayAssetStats();

      // Start the demo loop
      this.isRunning = true;
      this.demoLoop();

    } catch (error) {
      console.error('Error starting example:', error);
    }
  }

  /**
   * Stop the example
   */
  public stop(): void {
    this.isRunning = false;
    this.assetManager.dispose();
    console.log('🛑 AssetManager Example stopped');
  }

  /**
   * Display asset loading statistics
   */
  private displayAssetStats(): void {
    const stats = this.assetManager.getStats();
    const loadedAssets = this.assetManager.getLoadedAssets();

    console.log('📊 Asset Statistics:');
    console.log(`  - Sprites loaded: ${stats.totalSprites}`);
    console.log(`  - Audio files loaded: ${stats.totalAudio}`);
    console.log(`  - Memory usage: ${stats.memoryUsage}`);
    console.log(`  - Errors: ${stats.totalErrors}`);
    console.log(`  - Warnings: ${stats.totalWarnings}`);

    console.log('📋 Loaded Assets:');
    console.log(`  - Sprites: ${loadedAssets.sprites.join(', ')}`);
    console.log(`  - Audio: ${loadedAssets.audio.join(', ')}`);

    if (loadedAssets.errors.length > 0) {
      console.log('❌ Errors:', loadedAssets.errors);
    }

    if (loadedAssets.warnings.length > 0) {
      console.log('⚠️ Warnings:', loadedAssets.warnings);
    }
  }

  /**
   * Demo loop showing sprite rendering and audio playback
   */
  private demoLoop(): void {
    if (!this.isRunning) return;

    // Clear canvas
    this.context.fillStyle = '#87CEEB'; // Light blue background
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Get managers
    const spriteManager = this.assetManager.getSpriteManager();
    const audioManager = this.assetManager.getAudioManager();

    // Demo sprite rendering
    this.demoSpriteRendering(spriteManager);

    // Demo audio controls
    this.demoAudioControls(audioManager);

    // Continue loop
    requestAnimationFrame(() => this.demoLoop());
  }

  /**
   * Demonstrate sprite rendering capabilities
   */
  private demoSpriteRendering(spriteManager: any): void {
    const time = Date.now() * 0.001; // Convert to seconds

    // Render ghost sprite in different positions and states
    const positions = [
      { pos: new Vector2D(200, 150), frame: 'idle', label: 'Idle' },
      { pos: new Vector2D(400, 150), frame: 'flap', label: 'Flap' },
      { pos: new Vector2D(600, 150), frame: 'death', label: 'Death' }
    ];

    positions.forEach(({ pos, frame, label }, index) => {
      // Add some animation
      const animatedPos = new Vector2D(
        pos.x + Math.sin(time + index) * 20,
        pos.y + Math.cos(time + index) * 10
      );

      // Render sprite
      const success = spriteManager.renderSprite('ghost', animatedPos, frame, {
        rotation: Math.sin(time + index) * 0.2,
        scale: 1 + Math.sin(time * 2 + index) * 0.1
      });

      // Draw label
      this.context.fillStyle = '#000000';
      this.context.font = '16px Arial';
      this.context.textAlign = 'center';
      this.context.fillText(label, animatedPos.x, animatedPos.y + 40);

      // Show fallback if sprite failed to render
      if (!success) {
        this.context.fillStyle = '#FF0000';
        this.context.fillText('(Fallback)', animatedPos.x, animatedPos.y + 60);
      }
    });

    // Show sprite info
    this.context.fillStyle = '#000000';
    this.context.font = '14px Arial';
    this.context.textAlign = 'left';
    this.context.fillText('Ghost Sprite Frames:', 50, 50);
    
    const frameNames = spriteManager.getFrameNames('ghost');
    frameNames.forEach((frameName: string, index: number) => {
      this.context.fillText(`  - ${frameName}`, 50, 70 + index * 20);
    });

    const dimensions = spriteManager.getFrameDimensions('ghost');
    if (dimensions) {
      this.context.fillText(`Dimensions: ${dimensions.width}x${dimensions.height}`, 50, 70 + frameNames.length * 20);
    }
  }

  /**
   * Demonstrate audio control capabilities
   */
  private demoAudioControls(audioManager: any): void {
    // Show audio controls info
    this.context.fillStyle = '#000000';
    this.context.font = '14px Arial';
    this.context.textAlign = 'left';

    const audioInfo = [
      'Audio Controls:',
      `  Master Volume: ${(audioManager.getMasterVolume() * 100).toFixed(0)}%`,
      `  Muted: ${audioManager.isMuted() ? 'Yes' : 'No'}`,
      '  Available Sounds:',
      ...audioManager.getRegisteredAudio().map((name: string) => `    - ${name}`)
    ];

    audioInfo.forEach((info, index) => {
      this.context.fillText(info, 50, 300 + index * 20);
    });

    // Show instructions
    const instructions = [
      'Instructions:',
      '  Press SPACE to play jump sound',
      '  Press G to play game over sound',
      '  Press M to toggle mute',
      '  Press + to increase volume',
      '  Press - to decrease volume'
    ];

    instructions.forEach((instruction, index) => {
      this.context.fillText(instruction, 400, 300 + index * 20);
    });
  }

  /**
   * Set up keyboard controls for the demo
   */
  public setupControls(): void {
    document.addEventListener('keydown', (event) => {
      if (!this.isRunning) return;

      const audioManager = this.assetManager.getAudioManager();

      switch (event.code) {
        case 'Space':
          event.preventDefault();
          audioManager.playSound('jump');
          console.log('🔊 Playing jump sound');
          break;

        case 'KeyG':
          audioManager.playSound('gameOver');
          console.log('🔊 Playing game over sound');
          break;

        case 'KeyM':
          const wasMuted = audioManager.toggleMute();
          console.log(`🔇 Audio ${wasMuted ? 'muted' : 'unmuted'}`);
          break;

        case 'Equal': // Plus key
        case 'NumpadAdd':
          const currentVolume = audioManager.getMasterVolume();
          const newVolume = Math.min(1.0, currentVolume + 0.1);
          audioManager.setMasterVolume(newVolume);
          console.log(`🔊 Volume: ${(newVolume * 100).toFixed(0)}%`);
          break;

        case 'Minus':
        case 'NumpadSubtract':
          const currentVol = audioManager.getMasterVolume();
          const newVol = Math.max(0.0, currentVol - 0.1);
          audioManager.setMasterVolume(newVol);
          console.log(`🔊 Volume: ${(newVol * 100).toFixed(0)}%`);
          break;
      }
    });
  }
}

// Example usage:
/*
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const example = new AssetManagerExample(canvas);

example.setupControls();
example.start().then(() => {
  console.log('Example started successfully!');
}).catch(error => {
  console.error('Failed to start example:', error);
});

// To stop the example:
// example.stop();
*/