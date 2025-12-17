import { Vector2D } from '../utils/Vector2D.js';
import { CircleCollider } from '../physics/CollisionSystem.js';
import { GameConfig } from '../types/GameConfig.js';
import { SpriteComponent } from '../components/SpriteComponent.js';
import { TransformComponent } from '../components/TransformComponent.js';
import { GameObject } from '../engine/GameObject.js';

/**
 * Ghost character class representing the player-controlled entity in Flappy Kiro.
 * Implements physics-based movement, animation states, and collision detection.
 * 
 * @example
 * ```typescript
 * const ghost = new Ghost(config, spriteManager);
 * ghost.setPosition(150, 300);
 * ghost.update(deltaTime, inputPressed);
 * ```
 */
export class Ghost extends GameObject {
  // Physics properties
  private velocity: Vector2D = new Vector2D(0, 0);
  private acceleration: Vector2D = new Vector2D(0, 0);
  private isAlive: boolean = true;
  
  // Animation properties
  private animationState: GhostAnimationState = 'idle';
  private stateTimer: number = 0;
  private rotation: number = 0;
  private targetRotation: number = 0;
  
  // Collision properties
  private collisionRadius: number;
  
  // Configuration
  private config: GameConfig;
  
  // Animation constants
  private readonly FLAP_DURATION = 200; // ms
  private readonly MAX_ROTATION = 15;   // degrees
  private readonly ROTATION_SPEED = 5;  // degrees per frame
  private readonly FALL_THRESHOLD = 200; // velocity threshold for fall animation
  
  // Sprite properties
  private readonly SPRITE_WIDTH = 8;
  private readonly SPRITE_HEIGHT = 8;
  
  constructor(config: GameConfig, sprite?: HTMLImageElement) {
    super();
    
    this.config = config;
    this.collisionRadius = config.collision.ghostCollisionRadius;
    
    // Add transform component
    const transform = this.addComponent(new TransformComponent());
    transform.position.set(config.gameplay.startingPosition.x, config.gameplay.startingPosition.y);
    
    // Add sprite component if sprite provided
    if (sprite) {
      const spriteComponent = this.addComponent(new SpriteComponent());
      spriteComponent.sprite = sprite;
      spriteComponent.width = this.SPRITE_WIDTH;
      spriteComponent.height = this.SPRITE_HEIGHT;
    }
    
    this.reset();
  }
  
  /**
   * Updates ghost physics, animation, and state for one frame
   * @param deltaTime - Time elapsed since last frame (in seconds)
   * @param inputPressed - Whether jump input was pressed this frame
   */
  override update(deltaTime: number, inputPressed: boolean = false): void {
    if (!this.isAlive) {
      this.updateDeathAnimation(deltaTime);
      return;
    }
    
    // Handle input
    if (inputPressed) {
      this.jump();
    }
    
    // Update physics
    this.updatePhysics(deltaTime);
    
    // Update animation
    this.updateAnimation(deltaTime, inputPressed);
    
    // Update transform component
    const transform = this.getComponent(TransformComponent);
    if (transform) {
      transform.position.set(this.getPosition().x, this.getPosition().y);
      transform.velocity.set(this.velocity.x, this.velocity.y);
    }
    
    super.update(deltaTime);
  }
  
  /**
   * Applies jump force to the ghost
   */
  jump(): void {
    if (!this.isAlive) return;
    
    // Apply instant upward velocity (replaces current y velocity)
    this.velocity.y = this.config.physics.jumpForce;
    
    // Trigger flap animation
    this.setAnimationState('flap');
  }
  
  /**
   * Resets ghost to initial state
   */
  reset(): void {
    const transform = this.getComponent(TransformComponent);
    if (transform) {
      transform.position.set(
        this.config.gameplay.startingPosition.x,
        this.config.gameplay.startingPosition.y
      );
    }
    
    this.velocity.set(0, 0);
    this.acceleration.set(0, 0);
    this.isAlive = true;
    this.rotation = 0;
    this.targetRotation = 0;
    this.setAnimationState('idle');
  }
  
  /**
   * Kills the ghost (triggers death state)
   */
  kill(): void {
    this.isAlive = false;
    this.setAnimationState('death');
  }
  
  /**
   * Gets the current collision bounds for the ghost
   */
  getCollisionBounds(): CircleCollider {
    const position = this.getPosition();
    return {
      center: new Vector2D(position.x, position.y),
      radius: this.collisionRadius
    };
  }
  
  /**
   * Gets the current position of the ghost
   */
  getPosition(): Vector2D {
    const transform = this.getComponent(TransformComponent);
    return transform ? transform.position : new Vector2D(0, 0);
  }
  
  /**
   * Sets the ghost position
   */
  setPosition(x: number, y: number): void {
    const transform = this.getComponent(TransformComponent);
    if (transform) {
      transform.position.set(x, y);
    }
  }
  
  /**
   * Gets the current velocity of the ghost
   */
  getVelocity(): Vector2D {
    return this.velocity.clone();
  }
  
  /**
   * Gets the current animation state
   */
  getAnimationState(): GhostAnimationState {
    return this.animationState;
  }
  
  /**
   * Gets the current rotation in radians
   */
  getRotation(): number {
    return (this.rotation * Math.PI) / 180; // Convert to radians
  }
  
  /**
   * Checks if the ghost is alive
   */
  getIsAlive(): boolean {
    return this.isAlive;
  }
  
  /**
   * Updates physics simulation
   */
  private updatePhysics(deltaTime: number): void {
    // Apply gravity continuously
    this.velocity.y += this.config.physics.gravity * deltaTime;
    
    // Clamp to terminal velocity
    if (this.velocity.y > this.config.physics.terminalVelocity) {
      this.velocity.y = this.config.physics.terminalVelocity;
    }
    
    // Update position based on velocity
    const transform = this.getComponent(TransformComponent);
    if (transform) {
      // Only update vertical position (horizontal is fixed during gameplay)
      transform.position.y += this.velocity.y * deltaTime;
      
      // Maintain fixed horizontal position during gameplay
      transform.position.x = this.config.gameplay.startingPosition.x;
    }
  }
  
  /**
   * Updates animation state and rotation
   */
  private updateAnimation(deltaTime: number, inputPressed: boolean): void {
    this.updateAnimationState(inputPressed);
    this.updateRotation(deltaTime);
    this.updateStateTimer(deltaTime);
  }
  
  /**
   * Updates the current animation state based on game conditions
   */
  private updateAnimationState(inputPressed: boolean): void {
    if (inputPressed) {
      this.setAnimationState('flap');
    } else if (this.velocity.y > this.FALL_THRESHOLD) {
      this.setAnimationState('fall');
    } else if (this.animationState === 'flap' && this.stateTimer > this.FLAP_DURATION) {
      this.setAnimationState('idle');
    }
  }
  
  /**
   * Updates rotation based on velocity for natural movement feel
   */
  private updateRotation(deltaTime: number): void {
    // Calculate target rotation based on velocity
    if (this.velocity.y < -100) {
      // Flying upward - tilt up
      this.targetRotation = -this.MAX_ROTATION;
    } else if (this.velocity.y > 100) {
      // Falling - tilt down
      this.targetRotation = this.MAX_ROTATION;
    } else {
      // Neutral
      this.targetRotation = 0;
    }
    
    // Smoothly interpolate to target rotation
    const rotationDiff = this.targetRotation - this.rotation;
    const rotationStep = this.ROTATION_SPEED * deltaTime * 60; // 60fps normalized
    
    if (Math.abs(rotationDiff) < rotationStep) {
      this.rotation = this.targetRotation;
    } else {
      this.rotation += Math.sign(rotationDiff) * rotationStep;
    }
  }
  
  /**
   * Updates the state timer for animation transitions
   */
  private updateStateTimer(deltaTime: number): void {
    this.stateTimer += deltaTime * 1000; // Convert to milliseconds
  }
  
  /**
   * Updates death animation (falling with rotation)
   */
  private updateDeathAnimation(deltaTime: number): void {
    // Continue falling with gravity
    this.velocity.y += this.config.physics.gravity * deltaTime;
    
    // Rotate while falling
    this.rotation += 180 * deltaTime; // Spin during death
    
    // Update position
    const transform = this.getComponent(TransformComponent);
    if (transform) {
      transform.position.y += this.velocity.y * deltaTime;
    }
  }
  
  /**
   * Sets the animation state and resets timer
   */
  private setAnimationState(newState: GhostAnimationState): void {
    if (this.animationState !== newState) {
      this.animationState = newState;
      this.stateTimer = 0;
    }
  }
  
  /**
   * Renders the ghost sprite with current animation state
   */
  render(context: CanvasRenderingContext2D): void {
    const transform = this.getComponent(TransformComponent);
    const spriteComponent = this.getComponent(SpriteComponent);
    
    if (!transform || !spriteComponent || !spriteComponent.sprite) {
      this.renderFallback(context, transform || undefined);
      return;
    }
    
    const position = transform.position;
    const rotationRadians = this.getRotation();
    
    context.save();
    
    // Move to ghost center
    context.translate(position.x, position.y);
    
    // Apply rotation
    context.rotate(rotationRadians);
    
    // Draw sprite centered
    context.drawImage(
      spriteComponent.sprite,
      -spriteComponent.width / 2,
      -spriteComponent.height / 2,
      spriteComponent.width,
      spriteComponent.height
    );
    
    context.restore();
    
    // Debug: Draw collision bounds (remove in production)
    if (typeof process !== 'undefined' && process.env && process.env['NODE_ENV'] === 'development') {
      this.renderCollisionBounds(context, position);
    }
  }
  
  /**
   * Renders a fallback representation when sprite is not available
   */
  private renderFallback(context: CanvasRenderingContext2D, transform?: TransformComponent): void {
    if (!transform) return;
    
    const position = transform.position;
    
    context.save();
    context.fillStyle = '#F8F8FF'; // Ghost white
    context.strokeStyle = '#000000';
    context.lineWidth = 2;
    
    // Draw simple circle as fallback
    context.beginPath();
    context.arc(position.x, position.y, this.SPRITE_WIDTH / 2, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    
    // Draw simple eyes
    context.fillStyle = '#000000';
    context.beginPath();
    context.arc(position.x - 6, position.y - 4, 2, 0, Math.PI * 2);
    context.arc(position.x + 6, position.y - 4, 2, 0, Math.PI * 2);
    context.fill();
    
    context.restore();
  }
  
  /**
   * Renders collision bounds for debugging
   */
  private renderCollisionBounds(context: CanvasRenderingContext2D, position: Vector2D): void {
    context.save();
    context.strokeStyle = 'rgba(255, 0, 0, 0.5)';
    context.lineWidth = 1;
    context.setLineDash([2, 2]);
    
    context.beginPath();
    context.arc(position.x, position.y, this.collisionRadius, 0, Math.PI * 2);
    context.stroke();
    
    context.restore();
  }
  
  /**
   * Disposes of the ghost and cleans up resources
   */
  override dispose(): void {
    // Clean up any resources if needed
    super.dispose();
  }
}

/**
 * Animation states for the ghost character
 */
export type GhostAnimationState = 'idle' | 'flap' | 'fall' | 'death';

/**
 * Ghost configuration interface for dependency injection
 */
export interface GhostConfig {
  physics: {
    gravity: number;
    jumpForce: number;
    terminalVelocity: number;
  };
  collision: {
    ghostCollisionRadius: number;
  };
  gameplay: {
    startingPosition: { x: number; y: number };
  };
}