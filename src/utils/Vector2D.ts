/**
 * 2D Vector utility class for position and velocity calculations
 * Follows the game coding standards for utility classes
 */
export class Vector2D {
  public x: number;
  public y: number;
  
  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }
  
  /**
   * Sets both x and y components
   */
  set(x: number, y: number): Vector2D {
    this.x = x;
    this.y = y;
    return this;
  }
  
  /**
   * Creates a copy of this vector
   */
  clone(): Vector2D {
    return new Vector2D(this.x, this.y);
  }
  
  /**
   * Adds another vector to this vector
   */
  add(other: Vector2D): Vector2D {
    this.x += other.x;
    this.y += other.y;
    return this;
  }
  
  /**
   * Subtracts another vector from this vector
   */
  subtract(other: Vector2D): Vector2D {
    this.x -= other.x;
    this.y -= other.y;
    return this;
  }
  
  /**
   * Multiplies this vector by a scalar
   */
  multiply(scalar: number): Vector2D {
    this.x *= scalar;
    this.y *= scalar;
    return this;
  }
  
  /**
   * Gets the magnitude (length) of this vector
   */
  magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  
  /**
   * Gets the squared magnitude (more efficient when comparing distances)
   */
  magnitudeSquared(): number {
    return this.x * this.x + this.y * this.y;
  }
  
  /**
   * Normalizes this vector to unit length
   */
  normalize(): Vector2D {
    const mag = this.magnitude();
    if (mag > 0) {
      this.x /= mag;
      this.y /= mag;
    }
    return this;
  }
  
  /**
   * Calculates distance to another vector
   */
  distanceTo(other: Vector2D): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  
  /**
   * Calculates squared distance to another vector (more efficient)
   */
  distanceSquaredTo(other: Vector2D): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return dx * dx + dy * dy;
  }
  
  /**
   * Resets vector to zero
   */
  zero(): Vector2D {
    this.x = 0;
    this.y = 0;
    return this;
  }
  
  /**
   * String representation for debugging
   */
  toString(): string {
    return `Vector2D(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`;
  }
}