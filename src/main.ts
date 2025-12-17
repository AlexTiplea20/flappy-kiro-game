/**
 * Main entry point for Flappy Kiro game
 * Initializes the game engine and configuration system
 */

import { ConfigManager } from './managers/ConfigManager.js';
import { GameConfig } from './types/GameConfig.js';
import { GameEngine } from './engine/GameEngine.js';
import { AssetManager } from './managers/AssetManager.js';

// Global game engine instance
let gameEngine: GameEngine | null = null;

/**
 * Main game initialization function
 */
async function initializeGame(): Promise<void> {
  console.log('🎮 Initializing Flappy Kiro...');
  
  try {
    // Initialize configuration manager
    const configManager = ConfigManager.getInstance();
    
    // Load configuration
    console.log('📋 Loading game configuration...');
    const config: GameConfig = await configManager.loadConfig();
    
    // Log configuration summary
    console.log('⚙️ Configuration loaded:');
    console.log(`  Canvas: ${config.rendering.canvasWidth}x${config.rendering.canvasHeight}`);
    console.log(`  Physics: gravity=${config.physics.gravity}, jumpForce=${config.physics.jumpForce}`);
    console.log(`  Pipes: speed=${config.pipes.speed}, gapSize=${config.pipes.gapSize}`);
    console.log(`  Assets: ghost=${config.assets.ghostSprite}`);
    
    // Get canvas element
    const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
    if (!canvas) {
      throw new Error('Game canvas not found');
    }
    
    // Initialize asset manager
    console.log('🎨 Initializing asset manager...');
    const assetManager = new AssetManager({
      canvas,
      onProgress: (progress) => {
        const percentage = Math.round((progress.loaded / progress.total) * 100);
        console.log(`Loading assets: ${progress.loaded}/${progress.total} (${percentage}%)`);
      },
      onComplete: (success, errors) => {
        if (success) {
          console.log('✅ All assets loaded successfully');
        } else {
          console.warn('⚠️ Some assets failed to load:', errors);
        }
      }
    });
    
    // Load all game assets
    const assetsLoaded = await assetManager.initialize();
    if (!assetsLoaded) {
      console.warn('⚠️ Some assets failed to load, but continuing with available assets');
    }
    
    // Validate critical assets
    const validation = assetManager.validateCriticalAssets();
    if (!validation.valid) {
      throw new Error(`Critical assets missing: ${validation.missing.join(', ')}`);
    }
    
    // Preload audio for better performance
    await assetManager.preloadAudio();
    
    // Hide loading message
    const loadingMessage = document.getElementById('loadingMessage');
    if (loadingMessage) {
      loadingMessage.classList.add('hidden');
    }
    
    // Initialize game engine
    gameEngine = new GameEngine(canvas, config);
    
    // Set up asset manager after engine creation
    gameEngine.setAssetManager(assetManager);
    
    // Start the game engine
    gameEngine.start();
    
    console.log('✅ Game initialization complete!');
    console.log('🎯 Game engine started and ready!');
    
  } catch (error) {
    console.error('❌ Failed to initialize game:', error);
    
    // Show error message to user
    const loadingMessage = document.getElementById('loadingMessage');
    if (loadingMessage) {
      loadingMessage.textContent = 'Failed to load game. Please refresh the page.';
      loadingMessage.style.color = '#e74c3c';
    }
  }
}

/**
 * Start the game when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', initializeGame);

// Handle page unload to clean up game engine
window.addEventListener('beforeunload', () => {
  if (gameEngine) {
    gameEngine.stop();
  }
});

// Export for potential use by other modules
export { initializeGame, gameEngine };