import { Component } from '../engine/Component.js';
import { Vector2D } from '../utils/Vector2D.js';

/**
 * Transform component for position and velocity data
 * Follows the component-based architecture pattern
 */
export class TransformComponent extends Component {
  public position: Vector2D = new Vector2D(0, 0);
  public velocity: Vector2D = new Vector2D(0, 0);
  public acceleration: Vector2D = new Vector2D(0, 0);
  
  constructor() {
    super();
  }
  
  /**
   * Updates the transform component
   */
  update(_deltaTime: number): void {
    // Basic physics integration can be done here if needed
    // For Flappy Kiro, physics is handled in the Ghost class directly
  }
  
  /**
   * Resets transform to default values
   */
  reset(): void {
    this.position.zero();
    this.velocity.zero();
    this.acceleration.zero();
  }
  
  /**
   * Sets position from x, y coordinates
   */
  setPosition(x: number, y: number): void {
    this.position.set(x, y);
  }
  
  /**
   * Sets velocity from x, y components
   */
  setVelocity(x: number, y: number): void {
    this.velocity.set(x, y);
  }
  
  /**
   * Gets position as a new Vector2D (safe copy)
   */
  getPosition(): Vector2D {
    return this.position.clone();
  }
  
  /**
   * Gets velocity as a new Vector2D (safe copy)
   */
  getVelocity(): Vector2D {
    return this.velocity.clone();
  }
}