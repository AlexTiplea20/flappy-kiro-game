# Game Coding Standards

## Overview

This document establishes coding standards and patterns for JavaScript/TypeScript game development, specifically for browser-based games like Flappy Kiro. These standards ensure maintainable, performant, and consistent code across the project.

## Class Naming Conventions

### Core Game Classes
- **Game Engine**: `GameEngine` (main orchestrator)
- **Game Objects**: `GameObject` (base class), `Ghost`, `Pipe`
- **Systems**: `PhysicsSystem`, `CollisionSystem`, `AudioSystem`, `RenderSystem`
- **Managers**: `ConfigManager`, `AssetManager`, `InputManager`, `ScoreManager`
- **Utilities**: `Vector2D`, `Rectangle`, `Circle`

### Naming Patterns
```typescript
// Classes: PascalCase
class GameEngine { }
class PhysicsSystem { }

// Interfaces: PascalCase with 'I' prefix (optional)
interface GameObject { }
interface ICollisionDetector { }

// Enums: PascalCase
enum GameState {
  MENU = 'menu',
  PLAYING = 'playing',
  GAME_OVER = 'gameOver'
}

// Constants: SCREAMING_SNAKE_CASE
const DEFAULT_GRAVITY = 800;
const PIPE_SPAWN_INTERVAL = 2000;

// Variables and methods: camelCase
let currentScore = 0;
function updatePhysics() { }
```

## JavaScript Game Patterns

### 1. Component-Based Architecture
```typescript
// Base GameObject with component system
class GameObject {
  private components: Map<string, Component> = new Map();
  
  addComponent<T extends Component>(component: T): T {
    this.components.set(component.constructor.name, component);
    return component;
  }
  
  getComponent<T extends Component>(type: new() => T): T | null {
    return this.components.get(type.name) as T || null;
  }
  
  update(deltaTime: number): void {
    this.components.forEach(component => component.update(deltaTime));
  }
}

// Example components
class TransformComponent extends Component {
  position: Vector2D = new Vector2D(0, 0);
  velocity: Vector2D = new Vector2D(0, 0);
}

class SpriteComponent extends Component {
  sprite: HTMLImageElement;
  width: number;
  height: number;
}
```

### 2. System-Based Processing
```typescript
// Systems process components
abstract class System {
  abstract update(deltaTime: number, gameObjects: GameObject[]): void;
}

class PhysicsSystem extends System {
  update(deltaTime: number, gameObjects: GameObject[]): void {
    gameObjects.forEach(obj => {
      const transform = obj.getComponent(TransformComponent);
      if (transform) {
        this.applyPhysics(transform, deltaTime);
      }
    });
  }
}
```

### 3. State Management Pattern
```typescript
// State machine for game states
class GameStateMachine {
  private currentState: GameState;
  private states: Map<GameState, StateHandler> = new Map();
  
  addState(state: GameState, handler: StateHandler): void {
    this.states.set(state, handler);
  }
  
  transition(newState: GameState): void {
    const currentHandler = this.states.get(this.currentState);
    const newHandler = this.states.get(newState);
    
    currentHandler?.exit();
    this.currentState = newState;
    newHandler?.enter();
  }
  
  update(deltaTime: number): void {
    this.states.get(this.currentState)?.update(deltaTime);
  }
}
```

### 4. Object Pooling Pattern
```typescript
// Efficient object reuse for frequently created/destroyed objects
class ObjectPool<T> {
  private pool: T[] = [];
  private createFn: () => T;
  private resetFn: (obj: T) => void;
  
  constructor(createFn: () => T, resetFn: (obj: T) => void, initialSize = 10) {
    this.createFn = createFn;
    this.resetFn = resetFn;
    
    // Pre-populate pool
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(this.createFn());
    }
  }
  
  acquire(): T {
    return this.pool.pop() || this.createFn();
  }
  
  release(obj: T): void {
    this.resetFn(obj);
    this.pool.push(obj);
  }
}

// Usage example
const pipePool = new ObjectPool(
  () => new Pipe(),
  (pipe) => pipe.reset(),
  5
);
```

## Performance Optimization Guidelines

### 1. Rendering Optimizations
```typescript
class RenderSystem {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private imageCache: Map<string, HTMLImageElement> = new Map();
  
  // Batch rendering operations
  render(gameObjects: GameObject[]): void {
    // Clear once
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Group by render layer/type
    const sprites = gameObjects.filter(obj => obj.getComponent(SpriteComponent));
    const ui = gameObjects.filter(obj => obj.getComponent(UIComponent));
    
    // Render in batches
    this.renderSprites(sprites);
    this.renderUI(ui);
  }
  
  // Cache frequently used calculations
  private renderSprites(sprites: GameObject[]): void {
    sprites.forEach(obj => {
      const sprite = obj.getComponent(SpriteComponent);
      const transform = obj.getComponent(TransformComponent);
      
      if (sprite && transform) {
        // Use cached image
        const image = this.getImage(sprite.imagePath);
        this.context.drawImage(
          image,
          transform.position.x - sprite.width / 2,
          transform.position.y - sprite.height / 2,
          sprite.width,
          sprite.height
        );
      }
    });
  }
}
```

### 2. Memory Management
```typescript
// Proper cleanup and disposal
class GameEngine {
  private systems: System[] = [];
  private gameObjects: GameObject[] = [];
  
  dispose(): void {
    // Clean up systems
    this.systems.forEach(system => system.dispose?.());
    this.systems.length = 0;
    
    // Clean up game objects
    this.gameObjects.forEach(obj => obj.dispose?.());
    this.gameObjects.length = 0;
    
    // Remove event listeners
    this.removeEventListeners();
  }
  
  // Efficient object removal
  removeGameObject(obj: GameObject): void {
    const index = this.gameObjects.indexOf(obj);
    if (index > -1) {
      // Swap with last element and pop (O(1) removal)
      this.gameObjects[index] = this.gameObjects[this.gameObjects.length - 1];
      this.gameObjects.pop();
      obj.dispose?.();
    }
  }
}
```

### 3. Update Loop Optimization
```typescript
class GameLoop {
  private lastTime = 0;
  private accumulator = 0;
  private readonly fixedTimeStep = 1000 / 60; // 60 FPS
  
  // Fixed timestep with interpolation
  update(currentTime: number): void {
    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;
    
    // Cap delta time to prevent spiral of death
    const clampedDelta = Math.min(deltaTime, 250);
    this.accumulator += clampedDelta;
    
    // Fixed timestep updates
    while (this.accumulator >= this.fixedTimeStep) {
      this.fixedUpdate(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }
    
    // Interpolated rendering
    const interpolation = this.accumulator / this.fixedTimeStep;
    this.render(interpolation);
  }
}
```

### 4. Collision Detection Optimization
```typescript
class CollisionSystem {
  // Spatial partitioning for efficient collision detection
  private spatialGrid: Map<string, GameObject[]> = new Map();
  private readonly cellSize = 64;
  
  update(deltaTime: number, gameObjects: GameObject[]): void {
    // Clear and rebuild spatial grid
    this.spatialGrid.clear();
    this.buildSpatialGrid(gameObjects);
    
    // Only check objects in nearby cells
    gameObjects.forEach(obj => {
      const nearbyObjects = this.getNearbyObjects(obj);
      nearbyObjects.forEach(other => {
        if (obj !== other && this.checkCollision(obj, other)) {
          this.handleCollision(obj, other);
        }
      });
    });
  }
  
  private buildSpatialGrid(objects: GameObject[]): void {
    objects.forEach(obj => {
      const transform = obj.getComponent(TransformComponent);
      if (transform) {
        const cellKey = this.getCellKey(transform.position);
        if (!this.spatialGrid.has(cellKey)) {
          this.spatialGrid.set(cellKey, []);
        }
        this.spatialGrid.get(cellKey)!.push(obj);
      }
    });
  }
}
```

## Code Organization Standards

### 1. File Structure
```
src/
├── engine/
│   ├── GameEngine.ts
│   ├── GameObject.ts
│   └── Component.ts
├── systems/
│   ├── PhysicsSystem.ts
│   ├── RenderSystem.ts
│   └── CollisionSystem.ts
├── components/
│   ├── TransformComponent.ts
│   ├── SpriteComponent.ts
│   └── ColliderComponent.ts
├── entities/
│   ├── Ghost.ts
│   └── Pipe.ts
├── managers/
│   ├── ConfigManager.ts
│   ├── AssetManager.ts
│   └── InputManager.ts
├── utils/
│   ├── Vector2D.ts
│   ├── MathUtils.ts
│   └── ObjectPool.ts
└── main.ts
```

### 2. Import/Export Conventions
```typescript
// Use named exports for utilities and classes
export class Vector2D { }
export class GameEngine { }

// Use default exports for main classes
export default class Ghost extends GameObject { }

// Group related imports
import { Vector2D, Rectangle } from '../utils/math';
import { GameObject, Component } from '../engine/core';
import { TransformComponent, SpriteComponent } from '../components';
```

### 3. Error Handling Patterns
```typescript
// Consistent error handling
class AssetManager {
  async loadAsset(path: string): Promise<HTMLImageElement> {
    try {
      const image = new Image();
      return new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Failed to load asset: ${path}`));
        image.src = path;
      });
    } catch (error) {
      console.error(`Asset loading error: ${error.message}`);
      return this.getDefaultAsset(); // Graceful fallback
    }
  }
}
```

## Testing Standards

### 1. Unit Test Structure
```typescript
// Use descriptive test names
describe('PhysicsSystem', () => {
  describe('applyGravity', () => {
    it('should apply downward acceleration to objects with mass', () => {
      // Arrange
      const physics = new PhysicsSystem();
      const transform = new TransformComponent();
      transform.velocity.y = 0;
      
      // Act
      physics.applyGravity(transform, 16.67); // 1 frame at 60fps
      
      // Assert
      expect(transform.velocity.y).toBeGreaterThan(0);
    });
  });
});
```

### 2. Property-Based Test Patterns
```typescript
// Use fast-check for property testing
import fc from 'fast-check';

describe('Collision Detection Properties', () => {
  it('should detect collision when circle overlaps rectangle', () => {
    fc.assert(fc.property(
      fc.record({
        x: fc.float(-100, 100),
        y: fc.float(-100, 100),
        radius: fc.float(1, 50)
      }),
      fc.record({
        x: fc.float(-100, 100),
        y: fc.float(-100, 100),
        width: fc.float(1, 100),
        height: fc.float(1, 100)
      }),
      (circle, rect) => {
        // Property: if circle center is inside rect, collision should be detected
        const insideRect = circle.x >= rect.x && 
                          circle.x <= rect.x + rect.width &&
                          circle.y >= rect.y && 
                          circle.y <= rect.y + rect.height;
        
        if (insideRect) {
          expect(CollisionDetector.circleRectangle(circle, rect)).toBe(true);
        }
      }
    ));
  });
});
```

## Documentation Standards

### 1. JSDoc Comments
```typescript
/**
 * Manages the main game loop and coordinates all game systems.
 * 
 * @example
 * ```typescript
 * const engine = new GameEngine(canvas);
 * engine.addSystem(new PhysicsSystem());
 * engine.start();
 * ```
 */
class GameEngine {
  /**
   * Adds a system to the game engine.
   * 
   * @param system - The system to add
   * @throws {Error} When system is already added
   */
  addSystem(system: System): void {
    // Implementation
  }
}
```

### 2. Configuration Documentation
```typescript
/**
 * Game configuration interface with validation rules.
 * 
 * @interface GameConfig
 * @property {PhysicsConfig} physics - Physics simulation parameters
 * @property {RenderConfig} rendering - Visual rendering settings
 */
interface GameConfig {
  /** Physics parameters (gravity should be positive for downward force) */
  physics: {
    /** Gravity acceleration in px/s² (recommended: 400-1200) */
    gravity: number;
    /** Jump force in px/s (should be negative for upward force) */
    jumpForce: number;
  };
}
```

This coding standards document ensures consistent, maintainable, and performant game code throughout the Flappy Kiro project.