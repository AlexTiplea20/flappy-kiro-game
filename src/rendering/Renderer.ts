/**
 * Main Renderer class for Flappy Kiro
 * Handles all canvas-based drawing operations including sprites, UI, and game elements
 * Requirements: 5.1, 5.2, 5.3, 4.2, 4.5
 */

import { GameConfig } from '../types/GameConfig.js';
import { SpriteManager } from '../managers/SpriteManager.js';
import { Ghost } from '../entities/Ghost.js';
import { Pipe } from '../entities/Pipe.js';

export interface RenderContext {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  config: GameConfig;
  spriteManager?: SpriteManager | undefined;
}

export interface GameRenderData {
  ghost: Ghost;
  pipes: Pipe[];
  currentScore: number;
  highScore: number;
  gameTime: number;
  isNewHighScore: boolean;
}

export interface UIRenderOptions {
  showDebugInfo?: boolean;
  showFPS?: boolean;
  currentFPS?: number;
}

/**
 * Main rendering system for Flappy Kiro
 * Provides centralized rendering operations with proper sprite handling and UI display
 */
export class Renderer {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private config: GameConfig;
  private spriteManager?: SpriteManager | undefined;
  
  // Cached gradient for performance
  private backgroundGradient?: CanvasGradient | undefined;
  
  // UI styling constants
  private readonly UI_COLORS = {
    WHITE: '#FFFFFF',
    BLACK: '#000000',
    SCORE_TEXT: '#FFFFFF',
    SCORE_SHADOW: '#000000',
    HIGH_SCORE_HIGHLIGHT: '#FFD700',
    GAME_OVER_TEXT: '#FF4444',
    MENU_TEXT: '#FFFFFF',
    DEBUG_TEXT: '#FFFFFF',
    DEBUG_SHADOW: '#000000'
  };
  
  private readonly UI_FONTS = {
    TITLE: 'bold 48px Arial',
    SCORE: 'bold 32px Arial',
    HIGH_SCORE: 'bold 24px Arial',
    MENU: '20px Arial',
    INSTRUCTIONS: '16px Arial',
    DEBUG: '12px Arial'
  };

  constructor(renderContext: RenderContext) {
    this.canvas = renderContext.canvas;
    this.context = renderContext.context;
    this.config = renderContext.config;
    this.spriteManager = renderContext.spriteManager;
    
    this.setupCanvas();
    this.createBackgroundGradient();
  }

  /**
   * Sets up canvas properties for optimal rendering
   */
  private setupCanvas(): void {
    // Set canvas dimensions
    this.canvas.width = this.config.rendering.canvasWidth;
    this.canvas.height = this.config.rendering.canvasHeight;
    
    // Configure context for crisp rendering
    this.context.imageSmoothingEnabled = false;
    this.context.textAlign = 'left';
    this.context.textBaseline = 'top';
  }

  /**
   * Creates background gradient for performance optimization
   * Requirements: 5.3 - Light blue background for retro aesthetic
   */
  private createBackgroundGradient(): void {
    const { canvasHeight } = this.config.rendering;
    
    this.backgroundGradient = this.context.createLinearGradient(0, 0, 0, canvasHeight);
    this.backgroundGradient.addColorStop(0, '#87CEEB'); // Light sky blue
    this.backgroundGradient.addColorStop(1, '#4682B4'); // Steel blue
  }

  /**
   * Clears the canvas and renders the background
   * Requirements: 5.3 - Light blue background color for retro aesthetic
   */
  public renderBackground(): void {
    const { canvasWidth, canvasHeight } = this.config.rendering;
    
    // Clear canvas
    this.context.clearRect(0, 0, canvasWidth, canvasHeight);
    
    // Draw gradient background
    if (this.backgroundGradient) {
      this.context.fillStyle = this.backgroundGradient;
      this.context.fillRect(0, 0, canvasWidth, canvasHeight);
    }
    
    // Draw ground
    this.renderGround();
  }

  /**
   * Renders the ground/floor element
   */
  private renderGround(): void {
    const { canvasWidth, canvasHeight } = this.config.rendering;
    const groundHeight = 50;
    
    this.context.fillStyle = '#8B4513'; // Saddle brown
    this.context.fillRect(0, canvasHeight - groundHeight, canvasWidth, groundHeight);
    
    // Add ground texture/pattern
    this.context.fillStyle = '#A0522D'; // Sienna
    for (let x = 0; x < canvasWidth; x += 20) {
      this.context.fillRect(x, canvasHeight - groundHeight, 10, 5);
    }
  }

  /**
   * Renders the ghost character using sprite or fallback
   * Requirements: 5.1 - Render ghost character using ghosty.png sprite with proper scaling
   */
  public renderGhost(ghost: Ghost): void {
    if (!this.spriteManager || !this.spriteManager.hasSprite('ghost')) {
      // Use ghost's built-in fallback rendering
      ghost.render(this.context);
      return;
    }

    const position = ghost.getPosition();
    const rotation = ghost.getRotation();
    const animationState = ghost.getAnimationState();
    
    // Determine sprite frame based on animation state
    let frameName = 'idle';
    switch (animationState) {
      case 'flap':
        frameName = 'flap';
        break;
      case 'fall':
        frameName = 'idle'; // Use idle frame for falling
        break;
      case 'death':
        frameName = 'death';
        break;
      default:
        frameName = 'idle';
    }

    // Render sprite with proper scaling and rotation
    const success = this.spriteManager.renderSprite(
      'ghost',
      position,
      frameName,
      {
        rotation: rotation,
        scale: 0.05, // Ultra-tiny size for maximum obstacle visibility
        opacity: ghost.getIsAlive() ? 1.0 : 0.7 // Fade when dead
      }
    );

    // If sprite rendering failed, fall back to ghost's built-in rendering
    if (!success) {
      ghost.render(this.context);
    }

    // Debug: Render collision bounds in development
    if (typeof process !== 'undefined' && process.env && process.env['NODE_ENV'] === 'development') {
      this.renderGhostCollisionBounds(ghost);
    }
  }

  /**
   * Renders collision bounds for the ghost (debug only)
   */
  private renderGhostCollisionBounds(ghost: Ghost): void {
    const collisionBounds = ghost.getCollisionBounds();
    
    this.context.save();
    this.context.strokeStyle = 'rgba(255, 0, 0, 0.5)';
    this.context.lineWidth = 1;
    this.context.setLineDash([2, 2]);
    
    this.context.beginPath();
    this.context.arc(
      collisionBounds.center.x,
      collisionBounds.center.y,
      collisionBounds.radius,
      0,
      Math.PI * 2
    );
    this.context.stroke();
    
    this.context.restore();
  }

  /**
   * Renders all pipes as solid green rectangles
   * Requirements: 5.2 - Draw pipes as solid green rectangles with consistent styling
   */
  public renderPipes(pipes: Pipe[]): void {
    this.context.fillStyle = this.config.rendering.pipeColor;
    
    pipes.forEach(pipe => {
      // Render upper pipe
      const upperBounds = pipe.getUpperPipeBounds();
      this.context.fillRect(
        upperBounds.x,
        upperBounds.y,
        upperBounds.width,
        upperBounds.height
      );
      
      // Render lower pipe
      const lowerBounds = pipe.getLowerPipeBounds();
      this.context.fillRect(
        lowerBounds.x,
        lowerBounds.y,
        lowerBounds.width,
        lowerBounds.height
      );
      
      // Add pipe highlights for 3D effect
      this.renderPipeHighlights(upperBounds, lowerBounds);
      
      // Debug: Render collision bounds in development
      if (typeof process !== 'undefined' && process.env && process.env['NODE_ENV'] === 'development') {
        this.renderPipeCollisionBounds(pipe);
      }
    });
  }

  /**
   * Adds highlights to pipes for a more polished look
   */
  private renderPipeHighlights(upperBounds: any, lowerBounds: any): void {
    this.context.save();
    
    // Light highlight on left edge
    this.context.fillStyle = 'rgba(255, 255, 255, 0.3)';
    this.context.fillRect(upperBounds.x, upperBounds.y, 3, upperBounds.height);
    this.context.fillRect(lowerBounds.x, lowerBounds.y, 3, lowerBounds.height);
    
    // Dark shadow on right edge
    this.context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    this.context.fillRect(
      upperBounds.x + upperBounds.width - 3,
      upperBounds.y,
      3,
      upperBounds.height
    );
    this.context.fillRect(
      lowerBounds.x + lowerBounds.width - 3,
      lowerBounds.y,
      3,
      lowerBounds.height
    );
    
    this.context.restore();
  }

  /**
   * Renders pipe collision bounds for debugging
   */
  private renderPipeCollisionBounds(pipe: Pipe): void {
    this.context.save();
    this.context.strokeStyle = 'rgba(255, 0, 0, 0.3)';
    this.context.lineWidth = 1;
    this.context.setLineDash([2, 2]);
    
    // Draw upper pipe collision bounds
    const upperCollider = pipe.getUpperPipeCollider();
    this.context.strokeRect(
      upperCollider.position.x,
      upperCollider.position.y,
      upperCollider.width,
      upperCollider.height
    );
    
    // Draw lower pipe collision bounds
    const lowerCollider = pipe.getLowerPipeCollider();
    this.context.strokeRect(
      lowerCollider.position.x,
      lowerCollider.position.y,
      lowerCollider.width,
      lowerCollider.height
    );
    
    this.context.restore();
  }

  /**
   * Renders current score and high score prominently on screen
   * Requirements: 4.2, 4.5 - Display current score and high score prominently
   */
  public renderScores(currentScore: number, highScore: number, isNewHighScore: boolean = false): void {
    const { canvasWidth } = this.config.rendering;
    
    // Render current score (top center)
    this.renderCurrentScore(currentScore, canvasWidth / 2, 30);
    
    // Render high score (top right)
    this.renderHighScore(highScore, canvasWidth - 20, 20, isNewHighScore);
  }

  /**
   * Renders the current score with shadow effect
   */
  private renderCurrentScore(score: number, x: number, y: number): void {
    const scoreText = score.toString();
    
    this.context.save();
    this.context.font = this.UI_FONTS.SCORE;
    this.context.textAlign = 'center';
    
    // Draw shadow
    this.context.fillStyle = this.UI_COLORS.SCORE_SHADOW;
    this.context.fillText(scoreText, x + 2, y + 2);
    
    // Draw main text
    this.context.fillStyle = this.UI_COLORS.SCORE_TEXT;
    this.context.fillText(scoreText, x, y);
    
    this.context.restore();
  }

  /**
   * Renders the high score with optional highlight for new records
   */
  private renderHighScore(highScore: number, x: number, y: number, isNewRecord: boolean = false): void {
    const highScoreText = `Best: ${highScore}`;
    
    this.context.save();
    this.context.font = this.UI_FONTS.HIGH_SCORE;
    this.context.textAlign = 'right';
    
    // Use special color for new high score
    const textColor = isNewRecord ? this.UI_COLORS.HIGH_SCORE_HIGHLIGHT : this.UI_COLORS.SCORE_TEXT;
    
    // Draw shadow
    this.context.fillStyle = this.UI_COLORS.SCORE_SHADOW;
    this.context.fillText(highScoreText, x + 1, y + 1);
    
    // Draw main text
    this.context.fillStyle = textColor;
    this.context.fillText(highScoreText, x, y);
    
    // Add pulsing effect for new high score
    if (isNewRecord) {
      this.renderNewHighScoreEffect(x, y, highScoreText);
    }
    
    this.context.restore();
  }

  /**
   * Renders a pulsing effect for new high score
   */
  private renderNewHighScoreEffect(x: number, y: number, text: string): void {
    const time = Date.now() / 1000;
    const pulse = Math.sin(time * 4) * 0.3 + 0.7; // Pulse between 0.4 and 1.0
    
    this.context.save();
    this.context.globalAlpha = pulse;
    this.context.strokeStyle = this.UI_COLORS.HIGH_SCORE_HIGHLIGHT;
    this.context.lineWidth = 2;
    this.context.strokeText(text, x, y);
    this.context.restore();
  }

  /**
   * Renders the complete game screen
   */
  public renderGameplay(gameData: GameRenderData): void {
    // Render background
    this.renderBackground();
    
    // Render pipes
    this.renderPipes(gameData.pipes);
    
    // Render ghost
    this.renderGhost(gameData.ghost);
    
    // Render UI scores
    this.renderScores(gameData.currentScore, gameData.highScore, gameData.isNewHighScore);
  }

  /**
   * Renders the menu screen
   */
  public renderMenuScreen(highScore: number): void {
    this.renderBackground();
    
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    this.context.save();
    
    // Title
    this.context.font = this.UI_FONTS.TITLE;
    this.context.textAlign = 'center';
    
    // Title shadow
    this.context.fillStyle = this.UI_COLORS.BLACK;
    this.context.fillText('Flappy Kiro', centerX + 3, centerY - 97);
    
    // Title main text
    this.context.fillStyle = this.UI_COLORS.MENU_TEXT;
    this.context.fillText('Flappy Kiro', centerX, centerY - 100);
    
    // Instructions
    this.context.font = this.UI_FONTS.MENU;
    this.context.fillStyle = this.UI_COLORS.MENU_TEXT;
    this.context.fillText('Click or Press Space to Start', centerX, centerY);
    this.context.fillText('ESC to Pause • R to Restart', centerX, centerY + 30);
    
    // High Score
    this.context.font = this.UI_FONTS.INSTRUCTIONS;
    this.context.fillText(`High Score: ${highScore}`, centerX, centerY + 80);
    
    this.context.restore();
  }

  /**
   * Renders the game over screen
   */
  public renderGameOverScreen(gameData: GameRenderData): void {
    // Render the game state first
    this.renderGameplay(gameData);
    
    // Semi-transparent overlay
    this.context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    this.context.save();
    this.context.textAlign = 'center';
    
    // Game Over text
    this.context.font = this.UI_FONTS.TITLE;
    
    // Shadow
    this.context.fillStyle = this.UI_COLORS.WHITE;
    this.context.fillText('GAME OVER', centerX + 2, centerY - 48);
    
    // Main text
    this.context.fillStyle = this.UI_COLORS.GAME_OVER_TEXT;
    this.context.fillText('GAME OVER', centerX, centerY - 50);
    
    // Final scores
    this.context.font = this.UI_FONTS.HIGH_SCORE;
    this.context.fillStyle = this.UI_COLORS.WHITE;
    
    this.context.fillText(`Score: ${gameData.currentScore}`, centerX, centerY + 20);
    
    const highScoreText = gameData.isNewHighScore 
      ? `NEW HIGH SCORE: ${gameData.highScore}!`
      : `High Score: ${gameData.highScore}`;
    
    this.context.fillStyle = gameData.isNewHighScore 
      ? this.UI_COLORS.HIGH_SCORE_HIGHLIGHT 
      : this.UI_COLORS.WHITE;
    
    this.context.fillText(highScoreText, centerX, centerY + 50);
    
    // Restart instruction
    this.context.font = this.UI_FONTS.INSTRUCTIONS;
    this.context.fillStyle = this.UI_COLORS.WHITE;
    this.context.fillText('Click, Space, or R to Restart', centerX, centerY + 120);
    
    // Additional instruction for better UX
    this.context.font = '14px Arial';
    this.context.fillStyle = 'rgba(255, 255, 255, 0.7)';
    this.context.fillText('(Wait 1 second after game over)', centerX, centerY + 140);
    
    this.context.restore();
  }

  /**
   * Renders the pause overlay
   */
  public renderPauseOverlay(): void {
    // Semi-transparent overlay
    this.context.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    this.context.save();
    this.context.textAlign = 'center';
    
    // Pause text
    this.context.font = 'bold 36px Arial';
    this.context.fillStyle = this.UI_COLORS.WHITE;
    this.context.fillText('PAUSED', centerX, centerY);
    
    this.context.font = this.UI_FONTS.INSTRUCTIONS;
    this.context.fillText('Press ESC or Click to Resume', centerX, centerY + 50);
    
    this.context.restore();
  }

  /**
   * Renders loading screen
   */
  public renderLoadingScreen(): void {
    this.renderBackground();
    
    this.context.save();
    this.context.fillStyle = this.UI_COLORS.WHITE;
    this.context.font = '24px Arial';
    this.context.textAlign = 'center';
    this.context.fillText('Loading...', this.canvas.width / 2, this.canvas.height / 2);
    this.context.restore();
  }

  /**
   * Renders debug information
   */
  public renderDebugInfo(options: UIRenderOptions): void {
    if (!options.showDebugInfo) return;
    
    this.context.save();
    this.context.font = this.UI_FONTS.DEBUG;
    
    const debugY = this.canvas.height - 90;
    let lineOffset = 0;
    
    // FPS
    if (options.showFPS && options.currentFPS !== undefined) {
      this.renderDebugLine(`FPS: ${options.currentFPS}`, 10, debugY + lineOffset);
      lineOffset += 15;
    }
    
    this.context.restore();
  }

  /**
   * Renders a single debug line with shadow
   */
  private renderDebugLine(text: string, x: number, y: number): void {
    // Shadow
    this.context.fillStyle = this.UI_COLORS.DEBUG_SHADOW;
    this.context.fillText(text, x + 1, y + 1);
    
    // Main text
    this.context.fillStyle = this.UI_COLORS.DEBUG_TEXT;
    this.context.fillText(text, x, y);
  }

  /**
   * Updates the sprite manager reference
   */
  public setSpriteManager(spriteManager: SpriteManager): void {
    this.spriteManager = spriteManager;
  }

  /**
   * Gets the canvas element
   */
  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Gets the rendering context
   */
  public getContext(): CanvasRenderingContext2D {
    return this.context;
  }

  /**
   * Resizes the canvas and updates internal state
   */
  public resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    
    // Update config
    this.config.rendering.canvasWidth = width;
    this.config.rendering.canvasHeight = height;
    
    // Recreate background gradient
    this.createBackgroundGradient();
    
    // Reapply canvas settings
    this.setupCanvas();
  }

  /**
   * Disposes of the renderer and cleans up resources
   */
  public dispose(): void {
    // Clear any cached resources
    this.backgroundGradient = undefined;
    this.spriteManager = undefined;
  }
}