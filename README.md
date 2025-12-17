# Flappy Kiro

A browser-based endless scrolling game where players control a ghost character navigating through a series of green pipes. Built with TypeScript and HTML5 Canvas.

## 🚀 Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the project:**
   ```bash
   npm run build
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```

4. **Open your browser and navigate to:**
   ```
   http://localhost:8000
   ```

## 📁 Project Structure

```
flappy-kiro/
├── src/                          # Source code
│   ├── components/               # Game components
│   │   ├── SpriteComponent.ts    # Sprite rendering component
│   │   └── TransformComponent.ts # Position/velocity component
│   ├── engine/                   # Core game engine
│   │   ├── Component.ts          # Base component class
│   │   └── GameObject.ts         # Base game object class
│   ├── entities/                 # Game entities
│   │   └── Ghost.ts              # Player character
│   ├── examples/                 # Usage examples
│   │   └── GhostExample.ts       # Ghost implementation example
│   ├── managers/                 # Game managers
│   │   └── ConfigManager.ts      # Configuration management
│   ├── physics/                  # Physics systems
│   │   └── CollisionSystem.ts    # Collision detection
│   ├── rendering/                # Rendering systems (placeholder)
│   ├── audio/                    # Audio systems (placeholder)
│   ├── systems/                  # Game systems (placeholder)
│   ├── types/                    # TypeScript type definitions
│   │   └── GameConfig.ts         # Configuration interfaces
│   ├── utils/                    # Utility classes
│   │   └── Vector2D.ts           # 2D vector math
│   ├── main.ts                   # Main game entry point
│   └── test-config.ts            # Configuration system tests
├── dist/                         # Compiled JavaScript output
├── kiro-introduction-starter-kit/ # Game assets
│   └── assets/
│       ├── ghosty.png            # Ghost sprite
│       ├── jump.wav              # Jump sound effect
│       └── game_over.wav         # Game over sound effect
├── index.html                    # Main game page
├── test-config.html              # Configuration test page
├── game-config.json              # Game configuration file
├── package.json                  # Node.js dependencies
└── tsconfig.json                 # TypeScript configuration
```

## ⚙️ Configuration System

The game uses a centralized configuration system that allows easy modification of game parameters:

### Configuration File (`game-config.json`)

```json
{
  "physics": {
    "gravity": 800,
    "jumpForce": -300,
    "terminalVelocity": 400,
    "ghostRadius": 20
  },
  "collision": {
    "ghostCollisionRadius": 18,
    "pipeCollisionPadding": 2,
    "boundaryThickness": 10
  },
  "pipes": {
    "speed": 120,
    "width": 60,
    "gapSize": 140,
    "spacing": 350,
    "minGapHeight": 100,
    "maxGapHeight": 400
  },
  "rendering": {
    "canvasWidth": 800,
    "canvasHeight": 600,
    "backgroundColor": "#87CEEB",
    "pipeColor": "#228B22"
  },
  "gameplay": {
    "targetFPS": 60,
    "scoreIncrement": 1,
    "startingPosition": {
      "x": 150,
      "y": 300
    }
  },
  "assets": {
    "ghostSprite": "kiro-introduction-starter-kit/assets/ghosty.png",
    "jumpSound": "kiro-introduction-starter-kit/assets/jump.wav",
    "gameOverSound": "kiro-introduction-starter-kit/assets/game_over.wav"
  }
}
```

### Using the Configuration System

```typescript
import { ConfigManager } from './managers/ConfigManager.js';

// Get singleton instance
const configManager = ConfigManager.getInstance();

// Load configuration
const config = await configManager.loadConfig();

// Access specific sections
const physicsConfig = configManager.getPhysicsConfig();
const renderingConfig = configManager.getRenderingConfig();

// Update configuration at runtime
configManager.updateConfig({
  physics: { gravity: 900 }
});
```

## 🧪 Testing

### Configuration System Tests

Visit `test-config.html` to run comprehensive tests of the configuration system:

- Configuration loading and validation
- Type safety and error handling
- Runtime configuration updates
- Default value fallbacks

### Running Tests

```bash
# Run unit tests (when implemented)
npm test

# Run tests in watch mode
npm run test:watch
```

## 🎮 Game Features (Planned)

- ✅ **Configuration System**: Centralized game parameter management
- ✅ **Project Structure**: Modular TypeScript architecture
- ✅ **Build System**: TypeScript compilation and development workflow
- 🔄 **Physics System**: Gravity-based movement and collision detection
- 🔄 **Rendering System**: Canvas-based graphics with sprite support
- 🔄 **Audio System**: Sound effects and audio management
- 🔄 **Game Loop**: 60 FPS game loop with delta time
- 🔄 **Input Handling**: Mouse and keyboard input support
- 🔄 **Score System**: Score tracking and persistence
- 🔄 **Game States**: Menu, playing, game over, and pause states

## 🛠️ Development

### Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run dev` - Watch mode compilation
- `npm run serve` - Start HTTP server
- `npm start` - Build and serve
- `npm run clean` - Clean build directory
- `npm test` - Run tests

### Code Standards

The project follows strict TypeScript configuration with:

- Strict type checking
- No implicit any
- Unused variable detection
- Consistent import/export patterns
- Component-based architecture

## 📋 Implementation Status

### ✅ Completed (Task 1)

- [x] HTML file with canvas element and basic page structure
- [x] TypeScript configuration and build system
- [x] Directory structure for game modules (engine, physics, rendering, audio)
- [x] ConfigManager class with JSON configuration loading and validation
- [x] Default game configuration with physics, collision, rendering, and asset parameters
- [x] Configuration validation and error handling
- [x] Type-safe configuration access methods
- [x] Runtime configuration updates
- [x] Comprehensive test suite for configuration system

### 🔄 Next Steps

Refer to `.kiro/specs/flappy-kiro/tasks.md` for the complete implementation plan.

## 🎯 Requirements Validation

This implementation satisfies the following requirements:

- **Requirement 9.1**: Configuration system loads parameters from structured file
- **Requirement 9.2**: Validated default values for invalid/missing configuration
- **Requirement 9.3**: Type-safe access to all configuration values
- **Requirement 9.4**: Configuration validation with acceptable ranges
- **Requirement 9.5**: Runtime parameter updates for development and testing

## 🤝 Contributing

1. Follow the established TypeScript coding standards
2. Ensure all code compiles without errors or warnings
3. Add appropriate type definitions for new features
4. Test configuration changes thoroughly
5. Update documentation for new features

## 📄 License

MIT License - see LICENSE file for details.