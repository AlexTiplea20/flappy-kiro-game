/**
 * Game configuration interfaces for Flappy Kiro
 * Defines the structure and types for all game parameters
 */

export interface Vector2DConfig {
  x: number;
  y: number;
}

export interface PhysicsConfig {
  /** Gravity acceleration in px/s² (positive for downward force) */
  gravity: number;
  /** Jump force in px/s (negative for upward force) */
  jumpForce: number;
  /** Maximum falling velocity in px/s */
  terminalVelocity: number;
  /** Ghost collision radius in pixels */
  ghostRadius: number;
}

export interface CollisionConfig {
  /** Ghost collision detection radius in pixels */
  ghostCollisionRadius: number;
  /** Padding around pipe collision boxes in pixels */
  pipeCollisionPadding: number;
  /** Thickness of boundary collision areas in pixels */
  boundaryThickness: number;
}

export interface PipeConfig {
  /** Pipe movement speed in px/s */
  speed: number;
  /** Pipe width in pixels */
  width: number;
  /** Gap size between upper and lower pipes in pixels */
  gapSize: number;
  /** Horizontal spacing between pipe pairs in pixels */
  spacing: number;
  /** Minimum gap height from screen top in pixels */
  minGapHeight: number;
  /** Maximum gap height from screen top in pixels */
  maxGapHeight: number;
}

export interface RenderingConfig {
  /** Canvas width in pixels */
  canvasWidth: number;
  /** Canvas height in pixels */
  canvasHeight: number;
  /** Background color (CSS color string) */
  backgroundColor: string;
  /** Pipe color (CSS color string) */
  pipeColor: string;
}

export interface GameplayConfig {
  /** Target frames per second */
  targetFPS: number;
  /** Points awarded per successful pipe passage */
  scoreIncrement: number;
  /** Ghost starting position */
  startingPosition: Vector2DConfig;
}

export interface AssetConfig {
  /** Path to ghost sprite image */
  ghostSprite: string;
  /** Path to jump sound effect */
  jumpSound: string;
  /** Path to game over sound effect */
  gameOverSound: string;
}

/**
 * Complete game configuration interface
 */
export interface GameConfig {
  physics: PhysicsConfig;
  collision: CollisionConfig;
  pipes: PipeConfig;
  rendering: RenderingConfig;
  gameplay: GameplayConfig;
  assets: AssetConfig;
}

/**
 * Configuration validation result
 */
export interface ConfigValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG: GameConfig = {
  physics: {
    gravity: 800,
    jumpForce: -300,
    terminalVelocity: 400,
    ghostRadius: 20
  },
  collision: {
    ghostCollisionRadius: 18,
    pipeCollisionPadding: 2,
    boundaryThickness: 10
  },
  pipes: {
    speed: 120,
    width: 60,
    gapSize: 140,
    spacing: 350,
    minGapHeight: 100,
    maxGapHeight: 400
  },
  rendering: {
    canvasWidth: 800,
    canvasHeight: 600,
    backgroundColor: '#87CEEB',
    pipeColor: '#228B22'
  },
  gameplay: {
    targetFPS: 60,
    scoreIncrement: 1,
    startingPosition: {
      x: 150,
      y: 300
    }
  },
  assets: {
    ghostSprite: 'kiro-introduction-starter-kit/assets/ghosty.png',
    jumpSound: 'kiro-introduction-starter-kit/assets/jump.wav',
    gameOverSound: 'kiro-introduction-starter-kit/assets/game_over.wav'
  }
};