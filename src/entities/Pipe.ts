import { GameObject } from '../engine/GameObject.js';
import { TransformComponent } from '../components/TransformComponent.js';
import { Vector2D } from '../utils/Vector2D.js';
import { RectangleCollider, CollisionDetector } from '../physics/CollisionSystem.js';
import { GameConfig } from '../types/GameConfig.js';

/**
 * Pipe entity representing obstacles in the game
 * Requirements: 2.1 - Generate pairs of green pipes with gaps between them
 * Requirements: 2.2 - Move pipes from right to left at constant speed
 */
export class Pipe extends GameObject {
  private transform: TransformComponent;
  private config: GameConfig;
  
  // Pipe properties
  public width: number;
  public gapSize: number;
  public gapPosition: number; // Y position of the gap center
  public speed: number;
  
  // Collision bounds
  public upperPipeCollider!: RectangleCollider;
  public lowerPipeCollider!: RectangleCollider;
  
  // State tracking
  public hasPassed: boolean = false;
  public isOffScreen: boolean = false;
  
  constructor(config: GameConfig, startX: number, gapCenterY: number) {
    super();
    
    this.config = config;
    this.width = config.pipes.width;
    this.gapSize = config.pipes.gapSize;
    this.gapPosition = gapCenterY;
    this.speed = config.pipes.speed;
    
    // Add transform component
    this.transform = this.addComponent(new TransformComponent());
    this.transform.setPosition(startX, 0); // Y position not used for pipes
    this.transform.setVelocity(-this.speed, 0); // Move left
    
    // Initialize collision bounds
    this.updateCollisionBounds();
  }
  
  /**
   * Updates the pipe's position and collision bounds
   * Requirements: 2.2 - Move pipes at constant speed
   */
  override update(deltaTime: number): void {
    super.update(deltaTime);
    
    // Update position based on velocity
    this.transform.position.x += this.transform.velocity.x * deltaTime;
    
    // Update collision bounds to match new position
    this.updateCollisionBounds();
    
    // Check if pipe has moved off screen
    this.checkOffScreen();
  }
  
  /**
   * Updates collision bounds based on current position
   * Requirements: 2.1 - Upper and lower rectangular collision bounds
   */
  private updateCollisionBounds(): void {
    const x = this.transform.position.x;
    const canvasHeight = this.config.rendering.canvasHeight;
    const padding = this.config.collision.pipeCollisionPadding;
    
    // Calculate upper pipe bounds (from top of screen to gap start)
    const upperPipeHeight = this.gapPosition - (this.gapSize / 2);
    this.upperPipeCollider = CollisionDetector.createPipeCollider(
      new Vector2D(x, 0),
      this.width,
      upperPipeHeight,
      padding
    );
    
    // Calculate lower pipe bounds (from gap end to bottom of screen)
    const lowerPipeY = this.gapPosition + (this.gapSize / 2);
    const lowerPipeHeight = canvasHeight - lowerPipeY;
    this.lowerPipeCollider = CollisionDetector.createPipeCollider(
      new Vector2D(x, lowerPipeY),
      this.width,
      lowerPipeHeight,
      padding
    );
  }
  
  /**
   * Checks if the pipe has moved off the left side of the screen
   * Requirements: 2.3 - Remove pipes when they move off-screen
   */
  private checkOffScreen(): void {
    const rightEdge = this.transform.position.x + this.width;
    this.isOffScreen = rightEdge < 0;
  }
  
  /**
   * Checks if the ghost has passed through this pipe's gap
   * Requirements: 3.4 - Register successful passage
   */
  checkGhostPassage(ghostPosition: Vector2D): boolean {
    if (this.hasPassed) {
      return false;
    }
    
    // Ghost has passed if it's to the right of the pipe's right edge
    const pipeRightEdge = this.transform.position.x + this.width;
    if (ghostPosition.x > pipeRightEdge) {
      this.hasPassed = true;
      return true;
    }
    
    return false;
  }
  
  /**
   * Checks collision with the ghost
   * Requirements: 3.1 - Pipe collision triggers game over
   */
  checkCollisionWithGhost(ghostCollider: { center: Vector2D; radius: number }): boolean {
    return CollisionDetector.circleRectangleCollision(ghostCollider, this.upperPipeCollider) ||
           CollisionDetector.circleRectangleCollision(ghostCollider, this.lowerPipeCollider);
  }
  
  /**
   * Gets the current X position of the pipe
   */
  getX(): number {
    return this.transform.position.x;
  }
  
  /**
   * Gets the gap center Y position
   */
  getGapCenterY(): number {
    return this.gapPosition;
  }
  
  /**
   * Gets the gap bounds for rendering or other purposes
   */
  getGapBounds(): { top: number; bottom: number } {
    return {
      top: this.gapPosition - (this.gapSize / 2),
      bottom: this.gapPosition + (this.gapSize / 2)
    };
  }
  
  /**
   * Resets the pipe for object pooling
   */
  reset(startX: number, gapCenterY: number): void {
    this.transform.setPosition(startX, 0);
    this.transform.setVelocity(-this.speed, 0);
    this.gapPosition = gapCenterY;
    this.hasPassed = false;
    this.isOffScreen = false;
    this.updateCollisionBounds();
  }
  
  /**
   * Gets pipe bounds for rendering
   */
  getUpperPipeBounds(): { x: number; y: number; width: number; height: number } {
    return {
      x: this.transform.position.x,
      y: 0,
      width: this.width,
      height: this.gapPosition - (this.gapSize / 2)
    };
  }
  
  getUpperPipeCollider(): RectangleCollider {
    return this.upperPipeCollider;
  }
  
  getLowerPipeCollider(): RectangleCollider {
    return this.lowerPipeCollider;
  }
  
  /**
   * Gets pipe bounds for rendering
   */
  getLowerPipeBounds(): { x: number; y: number; width: number; height: number } {
    const gapBottom = this.gapPosition + (this.gapSize / 2);
    return {
      x: this.transform.position.x,
      y: gapBottom,
      width: this.width,
      height: this.config.rendering.canvasHeight - gapBottom
    };
  }
}