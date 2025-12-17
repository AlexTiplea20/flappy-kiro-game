/**
 * Physics System for Flappy Kiro
 * Manages physics simulation for all game objects with physics components
 */

import { GameObject } from '../engine/GameObject.js';
import { TransformComponent } from '../components/TransformComponent.js';
import { GameConfig } from '../types/GameConfig.js';

/**
 * Base System class for component-based architecture
 */
export abstract class System {
  protected config: GameConfig;
  
  constructor(config: GameConfig) {
    this.config = config;
  }
  
  abstract update(deltaTime: number, gameObjects: GameObject[]): void;
  
  dispose?(): void;
}

/**
 * Physics system that handles gravity, movement, and physics simulation
 */
export class PhysicsSystem extends System {
  constructor(config: GameConfig) {
    super(config);
  }
  
  /**
   * Updates physics for all game objects with transform components
   */
  update(deltaTime: number, gameObjects: GameObject[]): void {
    gameObjects.forEach(obj => {
      const transform = obj.getComponent(TransformComponent);
      if (transform && obj.getActive()) {
        this.applyPhysics(transform, deltaTime);
      }
    });
  }
  
  /**
   * Applies physics simulation to a transform component
   */
  private applyPhysics(transform: TransformComponent, deltaTime: number): void {
    // Apply acceleration to velocity
    transform.velocity.x += transform.acceleration.x * deltaTime;
    transform.velocity.y += transform.acceleration.y * deltaTime;
    
    // Apply gravity (constant downward acceleration)
    transform.velocity.y += this.config.physics.gravity * deltaTime;
    
    // Clamp to terminal velocity
    if (transform.velocity.y > this.config.physics.terminalVelocity) {
      transform.velocity.y = this.config.physics.terminalVelocity;
    }
    
    // Update position based on velocity
    transform.position.x += transform.velocity.x * deltaTime;
    transform.position.y += transform.velocity.y * deltaTime;
  }
  
  /**
   * Applies an impulse force to a transform component
   */
  applyImpulse(transform: TransformComponent, forceX: number, forceY: number): void {
    transform.velocity.x += forceX;
    transform.velocity.y += forceY;
  }
  
  /**
   * Sets velocity directly (used for jump mechanics)
   */
  setVelocity(transform: TransformComponent, velocityX: number, velocityY: number): void {
    transform.velocity.set(velocityX, velocityY);
  }
  
  /**
   * Applies gravity to a specific transform component
   */
  applyGravity(transform: TransformComponent, deltaTime: number): void {
    transform.velocity.y += this.config.physics.gravity * deltaTime;
    
    // Clamp to terminal velocity
    if (transform.velocity.y > this.config.physics.terminalVelocity) {
      transform.velocity.y = this.config.physics.terminalVelocity;
    }
  }
}