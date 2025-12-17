/**
 * Configuration Manager for Flappy Kiro
 * Handles loading, validation, and management of game configuration
 */

import { 
  GameConfig, 
  DEFAULT_CONFIG, 
  ConfigValidationResult,
  PhysicsConfig,
  CollisionConfig,
  PipeConfig,
  RenderingConfig,
  GameplayConfig,
  AssetConfig
} from '../types/GameConfig.js';

// Re-export GameConfig for other modules
export { GameConfig } from '../types/GameConfig.js';

export class ConfigManager {
  private static instance: ConfigManager;
  private config: GameConfig;
  private configPath: string;

  private constructor(configPath: string = 'game-config.json') {
    this.configPath = configPath;
    this.config = { ...DEFAULT_CONFIG };
  }

  /**
   * Gets the singleton instance of ConfigManager
   */
  public static getInstance(configPath?: string): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager(configPath);
    }
    return ConfigManager.instance;
  }

  /**
   * Loads configuration from JSON file
   */
  public async loadConfig(): Promise<GameConfig> {
    try {
      const response = await fetch(this.configPath);
      
      if (!response.ok) {
        console.warn(`Failed to load config from ${this.configPath}, using defaults`);
        return this.config;
      }

      const loadedConfig = await response.json();
      const validationResult = this.validateConfig(loadedConfig);

      if (!validationResult.isValid) {
        console.error('Configuration validation failed:', validationResult.errors);
        console.warn('Using default configuration');
        return this.config;
      }

      if (validationResult.warnings.length > 0) {
        console.warn('Configuration warnings:', validationResult.warnings);
      }

      // Merge loaded config with defaults to ensure all properties exist
      this.config = this.mergeWithDefaults(loadedConfig);
      console.log('Configuration loaded successfully');
      
      return this.config;
    } catch (error) {
      console.error('Error loading configuration:', error);
      console.warn('Using default configuration');
      return this.config;
    }
  }

  /**
   * Saves current configuration to JSON file (for development/testing)
   */
  public async saveConfig(config?: GameConfig): Promise<boolean> {
    try {
      const configToSave = config || this.config;
      const validationResult = this.validateConfig(configToSave);

      if (!validationResult.isValid) {
        console.error('Cannot save invalid configuration:', validationResult.errors);
        return false;
      }

      // Note: In a browser environment, we can't directly write files
      // This would typically be handled by a server endpoint
      console.log('Configuration to save:', JSON.stringify(configToSave, null, 2));
      console.warn('File saving not available in browser environment');
      
      return true;
    } catch (error) {
      console.error('Error saving configuration:', error);
      return false;
    }
  }

  /**
   * Gets the current configuration
   */
  public getConfig(): GameConfig {
    return { ...this.config };
  }

  /**
   * Updates configuration at runtime
   */
  public updateConfig(updates: Partial<GameConfig>): boolean {
    try {
      const newConfig = this.deepMerge(this.config, updates);
      const validationResult = this.validateConfig(newConfig);

      if (!validationResult.isValid) {
        console.error('Configuration update validation failed:', validationResult.errors);
        return false;
      }

      this.config = newConfig;
      console.log('Configuration updated successfully');
      return true;
    } catch (error) {
      console.error('Error updating configuration:', error);
      return false;
    }
  }

  /**
   * Resets configuration to defaults
   */
  public resetToDefaults(): GameConfig {
    this.config = { ...DEFAULT_CONFIG };
    console.log('Configuration reset to defaults');
    return this.config;
  }

  /**
   * Validates configuration object
   */
  public validateConfig(config: any): ConfigValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!config || typeof config !== 'object') {
      errors.push('Configuration must be an object');
      return { isValid: false, errors, warnings };
    }

    // Validate physics configuration
    if (!this.validatePhysicsConfig(config.physics)) {
      errors.push('Invalid physics configuration');
    }

    // Validate collision configuration
    if (!this.validateCollisionConfig(config.collision)) {
      errors.push('Invalid collision configuration');
    }

    // Validate pipe configuration
    if (!this.validatePipeConfig(config.pipes)) {
      errors.push('Invalid pipe configuration');
    }

    // Validate rendering configuration
    if (!this.validateRenderingConfig(config.rendering)) {
      errors.push('Invalid rendering configuration');
    }

    // Validate gameplay configuration
    if (!this.validateGameplayConfig(config.gameplay)) {
      errors.push('Invalid gameplay configuration');
    }

    // Validate asset configuration
    if (!this.validateAssetConfig(config.assets)) {
      errors.push('Invalid asset configuration');
    }

    // Add warnings for potentially problematic values
    if (config.physics?.gravity < 0) {
      warnings.push('Negative gravity will cause upward acceleration');
    }

    if (config.physics?.jumpForce > 0) {
      warnings.push('Positive jump force will cause downward acceleration');
    }

    if (config.pipes?.gapSize < 50) {
      warnings.push('Very small pipe gap may make game too difficult');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Validates physics configuration
   */
  private validatePhysicsConfig(physics: any): boolean {
    if (!physics || typeof physics !== 'object') return false;
    
    return (
      typeof physics.gravity === 'number' && physics.gravity > 0 &&
      typeof physics.jumpForce === 'number' && physics.jumpForce < 0 &&
      typeof physics.terminalVelocity === 'number' && physics.terminalVelocity > 0 &&
      typeof physics.ghostRadius === 'number' && physics.ghostRadius > 0
    );
  }

  /**
   * Validates collision configuration
   */
  private validateCollisionConfig(collision: any): boolean {
    if (!collision || typeof collision !== 'object') return false;
    
    return (
      typeof collision.ghostCollisionRadius === 'number' && collision.ghostCollisionRadius > 0 &&
      typeof collision.pipeCollisionPadding === 'number' && collision.pipeCollisionPadding >= 0 &&
      typeof collision.boundaryThickness === 'number' && collision.boundaryThickness > 0
    );
  }

  /**
   * Validates pipe configuration
   */
  private validatePipeConfig(pipes: any): boolean {
    if (!pipes || typeof pipes !== 'object') return false;
    
    return (
      typeof pipes.speed === 'number' && pipes.speed > 0 &&
      typeof pipes.width === 'number' && pipes.width > 0 &&
      typeof pipes.gapSize === 'number' && pipes.gapSize > 0 &&
      typeof pipes.spacing === 'number' && pipes.spacing > 0 &&
      typeof pipes.minGapHeight === 'number' && pipes.minGapHeight >= 0 &&
      typeof pipes.maxGapHeight === 'number' && pipes.maxGapHeight > pipes.minGapHeight
    );
  }

  /**
   * Validates rendering configuration
   */
  private validateRenderingConfig(rendering: any): boolean {
    if (!rendering || typeof rendering !== 'object') return false;
    
    return (
      typeof rendering.canvasWidth === 'number' && rendering.canvasWidth > 0 &&
      typeof rendering.canvasHeight === 'number' && rendering.canvasHeight > 0 &&
      typeof rendering.backgroundColor === 'string' && rendering.backgroundColor.length > 0 &&
      typeof rendering.pipeColor === 'string' && rendering.pipeColor.length > 0
    );
  }

  /**
   * Validates gameplay configuration
   */
  private validateGameplayConfig(gameplay: any): boolean {
    if (!gameplay || typeof gameplay !== 'object') return false;
    
    return (
      typeof gameplay.targetFPS === 'number' && gameplay.targetFPS > 0 &&
      typeof gameplay.scoreIncrement === 'number' && gameplay.scoreIncrement > 0 &&
      gameplay.startingPosition &&
      typeof gameplay.startingPosition.x === 'number' &&
      typeof gameplay.startingPosition.y === 'number'
    );
  }

  /**
   * Validates asset configuration
   */
  private validateAssetConfig(assets: any): boolean {
    if (!assets || typeof assets !== 'object') return false;
    
    return (
      typeof assets.ghostSprite === 'string' && assets.ghostSprite.length > 0 &&
      typeof assets.jumpSound === 'string' && assets.jumpSound.length > 0 &&
      typeof assets.gameOverSound === 'string' && assets.gameOverSound.length > 0
    );
  }

  /**
   * Merges loaded config with defaults to ensure all properties exist
   */
  private mergeWithDefaults(loadedConfig: any): GameConfig {
    return this.deepMerge(DEFAULT_CONFIG, loadedConfig);
  }

  /**
   * Deep merge utility function
   */
  private deepMerge(target: any, source: any): any {
    const result = { ...target };
    
    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    
    return result;
  }

  /**
   * Gets specific configuration section
   */
  public getPhysicsConfig(): PhysicsConfig {
    return { ...this.config.physics };
  }

  public getCollisionConfig(): CollisionConfig {
    return { ...this.config.collision };
  }

  public getPipeConfig(): PipeConfig {
    return { ...this.config.pipes };
  }

  public getRenderingConfig(): RenderingConfig {
    return { ...this.config.rendering };
  }

  public getGameplayConfig(): GameplayConfig {
    return { ...this.config.gameplay };
  }

  public getAssetConfig(): AssetConfig {
    return { ...this.config.assets };
  }
}