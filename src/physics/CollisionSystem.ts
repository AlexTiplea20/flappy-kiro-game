import { Vector2D } from '../utils/Vector2D.js';
import { GameConfig } from '../types/GameConfig.js';

/**
 * Circular collision bounds for the ghost character
 * Requirements: 8.1 - Use circular collision bounds centered on the ghost sprite
 */
export interface CircleCollider {
  center: Vector2D;
  radius: number;
}

/**
 * Rectangular collision bounds for pipes and boundaries
 * Requirements: 8.2, 8.3 - Use rectangular collision bounds for pipes and boundaries
 */
export interface RectangleCollider {
  position: Vector2D;
  width: number;
  height: number;
}

/**
 * Game boundary collision areas for ground, ceiling, and walls
 * Requirements: 8.3 - Use rectangular bounds for ground, ceiling, and wall detection
 */
export class GameBoundaries {
  public ground: RectangleCollider;
  public ceiling: RectangleCollider;
  public leftWall: RectangleCollider;
  public rightWall: RectangleCollider;

  constructor(canvasWidth: number, canvasHeight: number, boundaryThickness: number) {
    // Ground boundary (bottom of screen)
    this.ground = {
      position: new Vector2D(0, canvasHeight - boundaryThickness),
      width: canvasWidth,
      height: boundaryThickness
    };

    // Ceiling boundary (top of screen)
    this.ceiling = {
      position: new Vector2D(0, 0),
      width: canvasWidth,
      height: boundaryThickness
    };

    // Left wall boundary
    this.leftWall = {
      position: new Vector2D(0, 0),
      width: boundaryThickness,
      height: canvasHeight
    };

    // Right wall boundary (usually not used in Flappy Bird style games)
    this.rightWall = {
      position: new Vector2D(canvasWidth - boundaryThickness, 0),
      width: boundaryThickness,
      height: canvasHeight
    };
  }

  /**
   * Updates boundary dimensions when canvas size changes
   */
  updateBoundaries(canvasWidth: number, canvasHeight: number, boundaryThickness: number): void {
    this.ground.position.set(0, canvasHeight - boundaryThickness);
    this.ground.width = canvasWidth;
    this.ground.height = boundaryThickness;

    this.ceiling.position.set(0, 0);
    this.ceiling.width = canvasWidth;
    this.ceiling.height = boundaryThickness;

    this.leftWall.position.set(0, 0);
    this.leftWall.width = boundaryThickness;
    this.leftWall.height = canvasHeight;

    this.rightWall.position.set(canvasWidth - boundaryThickness, 0);
    this.rightWall.width = boundaryThickness;
    this.rightWall.height = canvasHeight;
  }

  /**
   * Gets all boundary colliders as an array for easy iteration
   */
  getAllBoundaries(): RectangleCollider[] {
    return [this.ground, this.ceiling, this.leftWall, this.rightWall];
  }
}

/**
 * Collision detection system implementing precise geometric algorithms
 * Requirements: 8.4 - Implement accurate circle-rectangle intersection algorithms
 * Requirements: 8.5 - Maintain consistent collision bounds relative to sprite positions
 */
export class CollisionDetector {
  private boundaries: GameBoundaries;

  constructor(config: GameConfig) {
    this.boundaries = new GameBoundaries(
      config.rendering.canvasWidth,
      config.rendering.canvasHeight,
      config.collision.boundaryThickness
    );
  }

  /**
   * Gets the game boundaries for collision detection
   */
  getBoundaries(): GameBoundaries {
    return this.boundaries;
  }

  /**
   * Updates boundaries when configuration changes
   */
  updateBoundaries(config: GameConfig): void {
    this.boundaries.updateBoundaries(
      config.rendering.canvasWidth,
      config.rendering.canvasHeight,
      config.collision.boundaryThickness
    );
  }

  /**
   * Detects collision between a circle (ghost) and rectangle (pipe)
   * Uses the closest point algorithm for accurate detection
   * Requirements: 8.4 - Accurate circle-rectangle intersection algorithms
   */
  static circleRectangleCollision(
    circle: CircleCollider,
    rect: RectangleCollider
  ): boolean {
    // Find the closest point on the rectangle to the circle center
    const closestX = Math.max(
      rect.position.x,
      Math.min(circle.center.x, rect.position.x + rect.width)
    );
    const closestY = Math.max(
      rect.position.y,
      Math.min(circle.center.y, rect.position.y + rect.height)
    );
    
    // Calculate distance from circle center to closest point
    const distanceX = circle.center.x - closestX;
    const distanceY = circle.center.y - closestY;
    const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);
    
    // Collision occurs if distance is less than radius
    return distanceSquared < (circle.radius * circle.radius);
  }
  
  /**
   * Optimized collision check for axis-aligned rectangles
   * Used for boundary collision detection
   * Requirements: 8.3 - Boundary collision detection
   */
  static circleAABBCollision(
    circle: CircleCollider,
    aabb: RectangleCollider
  ): boolean {
    // Quick rejection test using bounding boxes
    if (circle.center.x + circle.radius < aabb.position.x || 
        circle.center.x - circle.radius > aabb.position.x + aabb.width ||
        circle.center.y + circle.radius < aabb.position.y || 
        circle.center.y - circle.radius > aabb.position.y + aabb.height) {
      return false;
    }
    
    // Detailed collision test
    return this.circleRectangleCollision(circle, aabb);
  }

  /**
   * Checks collision between ghost and all game boundaries
   * Requirements: 8.3 - Boundary collision detection
   */
  checkBoundaryCollisions(ghostCollider: CircleCollider): boolean {
    const boundaries = this.boundaries.getAllBoundaries();
    
    for (const boundary of boundaries) {
      if (CollisionDetector.circleRectangleCollision(ghostCollider, boundary)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Checks collision between ghost and a specific boundary
   */
  checkSpecificBoundaryCollision(
    ghostCollider: CircleCollider, 
    boundaryType: 'ground' | 'ceiling' | 'leftWall' | 'rightWall'
  ): boolean {
    const boundary = this.boundaries[boundaryType];
    return CollisionDetector.circleRectangleCollision(ghostCollider, boundary);
  }

  /**
   * Checks collision between ghost and pipe sections
   * Requirements: 8.2 - Pipe collision detection with rectangular bounds
   */
  checkPipeCollisions(
    ghostCollider: CircleCollider,
    upperPipe: RectangleCollider,
    lowerPipe: RectangleCollider
  ): boolean {
    return CollisionDetector.circleRectangleCollision(ghostCollider, upperPipe) ||
           CollisionDetector.circleRectangleCollision(ghostCollider, lowerPipe);
  }
  
  /**
   * Checks if a point is inside a rectangle
   */
  static pointInRectangle(point: Vector2D, rect: RectangleCollider): boolean {
    return point.x >= rect.position.x &&
           point.x <= rect.position.x + rect.width &&
           point.y >= rect.position.y &&
           point.y <= rect.position.y + rect.height;
  }
  
  /**
   * Checks if a circle contains a point
   */
  static pointInCircle(point: Vector2D, circle: CircleCollider): boolean {
    const distanceSquared = circle.center.distanceSquaredTo(point);
    return distanceSquared <= (circle.radius * circle.radius);
  }

  /**
   * Creates a circle collider for the ghost character
   * Requirements: 8.1, 8.5 - Circular collision bounds centered on ghost sprite
   */
  static createGhostCollider(position: Vector2D, radius: number): CircleCollider {
    return {
      center: position.clone(),
      radius: radius
    };
  }

  /**
   * Creates a rectangle collider for pipe sections
   * Requirements: 8.2, 8.5 - Rectangular collision bounds for pipes
   */
  static createPipeCollider(
    position: Vector2D, 
    width: number, 
    height: number,
    padding: number = 0
  ): RectangleCollider {
    return {
      position: new Vector2D(position.x - padding, position.y - padding),
      width: width + (padding * 2),
      height: height + (padding * 2)
    };
  }

  /**
   * Updates a circle collider's position
   * Requirements: 8.5 - Maintain consistent collision bounds relative to sprite positions
   */
  static updateCircleCollider(collider: CircleCollider, newPosition: Vector2D): void {
    collider.center.set(newPosition.x, newPosition.y);
  }

  /**
   * Updates a rectangle collider's position
   * Requirements: 8.5 - Maintain consistent collision bounds relative to sprite positions
   */
  static updateRectangleCollider(collider: RectangleCollider, newPosition: Vector2D): void {
    collider.position.set(newPosition.x, newPosition.y);
  }
}