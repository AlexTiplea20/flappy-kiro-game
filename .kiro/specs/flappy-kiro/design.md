# Flappy Kiro Design Document

## Overview

Flappy Kiro is implemented as a single-page web application using HTML5 Canvas for rendering and vanilla JavaScript for game logic. The architecture follows a component-based game engine pattern with separate systems for rendering, physics, input handling, and game state management. The game runs at 60 FPS using requestAnimationFrame and employs object pooling for performance optimization.

## Architecture

The game follows a modular architecture with clear separation of concerns:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Game Engine   │────│  Render System  │────│   HTML5 Canvas  │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
         │              ┌─────────────────┐
         │              │  Asset Manager  │
         │              │                 │
         │              └─────────────────┘
         │
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Physics System  │────│  Game Objects   │────│  Input Handler  │
│                 │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │
┌─────────────────┐    ┌─────────────────┐
│ Collision Sys.  │    │  Score System   │
│                 │    │                 │
└─────────────────┘    └─────────────────┘
```

## Components and Interfaces

### Game Engine
- **GameEngine**: Main orchestrator that manages the game loop, state transitions, and system coordination
- **GameState**: Enumeration for game states (MENU, PLAYING, GAME_OVER, PAUSED)
- **GameLoop**: Handles requestAnimationFrame timing and delta time calculations

### Game Objects
- **GameObject**: Base class with position, velocity, and basic update/render methods
- **Ghost**: Player character with physics properties and input response
- **Pipe**: Obstacle with collision bounds and movement behavior
- **PipeManager**: Handles pipe generation, pooling, and cleanup

### Physics System
- **PhysicsEngine**: Applies gravity, handles movement, and manages physics constants
- **CollisionDetector**: Multi-shape collision detection system supporting circular and rectangular bounds
- **CircleCollider**: Circular collision detection for the ghost character
- **RectangleCollider**: Rectangular collision detection for pipes and boundaries
- **Vector2D**: Utility class for 2D position and velocity calculations

### Rendering System
- **Renderer**: Canvas-based rendering with sprite support and efficient drawing
- **Camera**: Viewport management and coordinate transformations
- **SpriteManager**: Handles sprite loading, caching, and drawing operations
- **AssetLoader**: Manages loading of game assets including ghosty.png sprite and audio files

### Input System
- **InputHandler**: Processes keyboard and mouse events with event delegation
- **InputState**: Tracks current input state and provides input queries

### Configuration System
- **ConfigManager**: Centralized configuration management with validation and persistence
- **GameConfig**: Structured configuration object with nested categories for different systems
- **ConfigValidator**: Ensures configuration values are within valid ranges and types

### Audio System
- **AudioManager**: Manages sound effects with Web Audio API fallback to HTML5 Audio
- **SoundEffect**: Individual sound instances with volume and playback control

## Data Models

### Ghost Character
```typescript
interface Ghost {
  position: Vector2D;
  velocity: Vector2D;
  acceleration: Vector2D;
  circleCollider: CircleCollider;
  isAlive: boolean;
  sprite: HTMLImageElement; // ghosty.png from assets folder
  spriteWidth: number;
  spriteHeight: number;
}
```

### Collision System
```typescript
interface CircleCollider {
  center: Vector2D;
  radius: number;
}

interface RectangleCollider {
  position: Vector2D;
  width: number;
  height: number;
}

interface CollisionDetector {
  checkCircleRectangle(circle: CircleCollider, rect: RectangleCollider): boolean;
  checkCirclePoint(circle: CircleCollider, point: Vector2D): boolean;
  checkPointInRectangle(point: Vector2D, rect: RectangleCollider): boolean;
}
```

### Game Assets
```typescript
interface GameAssets {
  sprites: {
    ghost: HTMLImageElement; // assets/ghosty.png
  };
  audio: {
    jump: HTMLAudioElement; // assets/jump.wav
    gameOver: HTMLAudioElement; // assets/game_over.wav
  };
}
```

### Pipe Object
```typescript
interface Pipe {
  position: Vector2D;
  width: number;
  height: number;
  gapSize: number;
  gapPosition: number;
  upperPipeCollider: RectangleCollider;
  lowerPipeCollider: RectangleCollider;
  isActive: boolean;
  hasPassed: boolean;
}
```

### Boundary System
```typescript
interface GameBoundaries {
  ground: RectangleCollider;
  ceiling: RectangleCollider;
  leftWall: RectangleCollider;
  rightWall: RectangleCollider;
}
```

### Game State
```typescript
interface GameState {
  currentScore: number;
  highScore: number;
  gameStatus: GameStatus;
  pipes: Pipe[];
  ghost: Ghost;
  deltaTime: number;
  lastFrameTime: number;
}
```

### Game Configuration
```typescript
interface GameConfig {
  physics: {
    gravity: number;
    jumpForce: number;
    terminalVelocity: number;
    ghostRadius: number; // Circular collision radius for ghost
  };
  collision: {
    ghostCollisionRadius: number;
    pipeCollisionPadding: number; // Padding for pipe collision boxes
    boundaryThickness: number; // Thickness of ground/ceiling collision areas
  };
  pipes: {
    speed: number;
    width: number;
    gapSize: number;
    spacing: number;
    minGapHeight: number;
    maxGapHeight: number;
  };
  rendering: {
    canvasWidth: number;
    canvasHeight: number;
    backgroundColor: string;
    pipeColor: string;
  };
  assets: {
    ghostSprite: string; // "assets/ghosty.png"
    jumpSound: string; // "assets/jump.wav"
    gameOverSound: string; // "assets/game_over.wav"
  };
  gameplay: {
    targetFPS: number;
    scoreIncrement: number;
    startingPosition: Vector2D;
  };
}
```

### Configuration Management
```typescript
interface ConfigManager {
  loadConfig(): GameConfig;
  saveConfig(config: GameConfig): void;
  resetToDefaults(): GameConfig;
  validateConfig(config: GameConfig): boolean;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Property 1: Input triggers upward force**
*For any* game state where the ghost is alive, when input is received, the ghost's velocity should change to have an upward component
**Validates: Requirements 1.1**

**Property 2: Gravity causes downward movement**
*For any* game state with no input over time, the ghost's position should move downward due to gravity
**Validates: Requirements 1.2**

**Property 3: Ghost maintains horizontal position**
*For any* game update during active gameplay, the ghost's x-coordinate should remain constant
**Validates: Requirements 1.5**

**Property 4: Pipes generate with gaps**
*For any* pipe generation event, the created pipe pair should have a gap of the specified size between upper and lower sections
**Validates: Requirements 2.1**

**Property 5: Pipes move at constant speed**
*For any* active pipe over time, its x-position should decrease at the defined constant velocity
**Validates: Requirements 2.2**

**Property 6: Pipes cleanup when off-screen**
*For any* pipe that moves beyond the left screen boundary, it should be removed from the active pipe collection
**Validates: Requirements 2.3**

**Property 7: Gap positions are randomized within bounds**
*For any* set of generated pipes, the gap positions should vary and fall within the defined vertical bounds
**Validates: Requirements 2.4**

**Property 8: Pipe spacing remains consistent**
*For any* consecutive pair of pipes, the horizontal distance between them should equal the defined spacing constant
**Validates: Requirements 2.5**

**Property 9: Pipe collision triggers game over**
*For any* ghost position that intersects with a pipe's bounds, the game state should transition to game over
**Validates: Requirements 3.1**

**Property 10: Boundary collision triggers game over**
*For any* ghost position at or beyond screen boundaries, the game state should transition to game over
**Validates: Requirements 3.2**

**Property 11: Collision stops game immediately**
*For any* collision detection event, the game state should immediately change to game over
**Validates: Requirements 3.3**

**Property 12: Successful passage registers**
*For any* ghost position that passes through a pipe gap without collision, a successful passage should be recorded
**Validates: Requirements 3.4**

**Property 13: Score increments on passage**
*For any* successful pipe passage, the current score should increase by exactly one point
**Validates: Requirements 4.1**

**Property 14: Score comparison on game end**
*For any* game over event, the current score should be compared with the stored high score
**Validates: Requirements 4.3**

**Property 15: High score persistence**
*For any* new high score achievement, the high score value should be stored and retrievable in subsequent games
**Validates: Requirements 4.4**

**Property 16: Game state reset preserves high score**
*For any* game restart, all game state should reset to initial values except the high score should be preserved
**Validates: Requirements 6.2, 6.3**

**Property 17: Pipe system reset**
*For any* game restart, the pipe collection should be cleared and pipe generation should restart from initial conditions
**Validates: Requirements 6.4**

**Property 18: Ghost position reset**
*For any* game restart, the ghost should return to the defined starting position coordinates
**Validates: Requirements 6.5**

**Property 19: Canvas responsive scaling**
*For any* browser window resize event, the game canvas should maintain proper aspect ratio and scaling
**Validates: Requirements 7.2**

**Property 20: Multi-input support**
*For any* input type (mouse click or keyboard press), the ghost should respond with the same upward force application
**Validates: Requirements 7.3**

## Configuration Management

### Configuration Architecture
The game uses a centralized configuration system that allows easy modification of game parameters without code changes:

- **JSON Configuration File**: External `config.json` file containing all tunable parameters
- **Runtime Configuration**: Ability to modify parameters during development and testing
- **Configuration Validation**: Type checking and range validation for all parameters
- **Hot Reloading**: Development mode support for live configuration updates
- **Default Fallbacks**: Robust defaults when configuration is missing or invalid

### Configuration Categories
- **Physics Parameters**: Gravity, jump force, terminal velocity, collision bounds
- **Pipe Settings**: Speed, dimensions, gap sizes, spacing, generation bounds
- **Visual Settings**: Colors, sizes, canvas dimensions, rendering options
- **Gameplay Tuning**: Scoring, difficulty progression, starting conditions

### Configuration Access Pattern
```typescript
// Centralized access to configuration
const config = ConfigManager.getInstance();
const gravity = config.physics.gravity;
const pipeSpeed = config.pipes.speed;

// Runtime updates for testing
config.updatePhysics({ gravity: 0.8, jumpForce: -12 });
```

## Error Handling

### Configuration Errors
- **Invalid Values**: Validate numeric ranges and provide meaningful error messages
- **Missing Configuration**: Graceful fallback to default values when config is unavailable
- **Type Validation**: Ensure configuration values match expected types
- **Dependency Validation**: Check that related configuration values are compatible

### Collision Detection Errors
- **Boundary Validation**: Ensure all collision bounds are properly initialized and updated
- **Null Reference Protection**: Guard against undefined game objects during collision checks
- **Performance Safeguards**: Limit collision checks to active objects only

### Asset Loading Errors
- **Graceful Degradation**: Provide fallback rendering when sprites fail to load
- **Loading State Management**: Display loading indicators and handle timeout scenarios
- **Error Recovery**: Allow game to continue with basic shapes if image assets are unavailable

### Input Handling Errors
- **Event Listener Management**: Properly attach and detach event listeners to prevent memory leaks
- **Input Validation**: Sanitize and validate all user input before processing
- **Multiple Input Sources**: Handle conflicts between simultaneous keyboard and mouse input

### Game State Errors
- **State Transition Validation**: Ensure valid state transitions and prevent invalid state combinations
- **Persistence Errors**: Handle localStorage failures gracefully with fallback to session storage
- **Memory Management**: Implement object pooling to prevent memory leaks from frequent object creation

## Testing Strategy

### Unit Testing Approach
The game will use **Jest** as the testing framework for unit tests. Unit tests will focus on:

- **Individual Component Logic**: Test each game system (Physics, Collision, Score) in isolation
- **State Management**: Verify game state transitions and data integrity
- **Edge Cases**: Test boundary conditions like screen edges, maximum scores, and rapid input
- **Error Conditions**: Validate error handling for invalid inputs and edge cases

### Property-Based Testing Approach
The game will use **fast-check** library for property-based testing. Property-based tests will:

- **Run 100+ iterations** per property to ensure comprehensive coverage across input space
- **Generate random game states** to test properties across diverse scenarios
- **Validate universal behaviors** that should hold regardless of specific input values
- **Test invariants** that must remain true throughout game execution

**Property Test Configuration:**
- Minimum 100 iterations per property test
- Custom generators for game objects (Ghost, Pipe, GameState)
- Shrinking enabled to find minimal failing cases
- Timeout protection for long-running property tests

**Test Tagging Requirements:**
- Each property-based test must include a comment with format: `**Feature: flappy-kiro, Property {number}: {property_text}**`
- Each test must reference the specific correctness property from this design document
- Tests must be grouped by system (Physics, Collision, Score, etc.)

### Integration Testing
- **Game Loop Integration**: Test complete game cycles from start to game over
- **System Interaction**: Verify proper communication between game systems
- **Browser Compatibility**: Test across different browsers and screen sizes
- **Performance Validation**: Ensure consistent frame rates and memory usage

### Test Data Generation
- **Random Game States**: Generate valid game configurations for property testing
- **Boundary Conditions**: Create test cases at system limits and edge cases
- **Invalid Inputs**: Generate malformed data to test error handling
- **Performance Scenarios**: Create high-load situations to test system stability