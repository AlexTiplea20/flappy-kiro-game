# Ghosty Character Sprite Specifications

## Overview

The Ghosty character is the player-controlled sprite in Flappy Kiro. This document defines the technical specifications for sprite rendering, animation states, and collision detection properties.

## Sprite Dimensions

- **Base Sprite Size**: 32x32 pixels
- **Render Scale**: 1.0x (32x32px on screen)
- **Collision Radius**: 12px (circular hitbox)
- **Sprite Format**: PNG with transparency
- **Source File**: `kiro-introduction-starter-kit/assets/ghosty.png`

## Animation States

### Idle State
- **Description**: Default floating animation when no input is received
- **Frame Count**: 1 frame (static)
- **Duration**: Continuous
- **Sprite Region**: Full 32x32px area
- **Behavior**: Gentle floating motion with gravity applied

### Flap State
- **Description**: Active animation when player provides input (jump)
- **Frame Count**: 1 frame (same as idle)
- **Duration**: 200ms after input
- **Sprite Region**: Full 32x32px area
- **Behavior**: Brief upward rotation/tilt effect (optional visual enhancement)

### Death State
- **Description**: Animation when collision occurs (game over)
- **Frame Count**: 1 frame (same sprite)
- **Duration**: Until restart
- **Sprite Region**: Full 32x32px area
- **Behavior**: Rotation animation as ghost falls

## Collision Properties

### Hitbox Configuration
- **Shape**: Circular
- **Radius**: 12px (from sprite center)
- **Center Offset**: (16, 16) from top-left corner
- **Collision Type**: Circle-to-Rectangle detection
- **Precision**: Sub-pixel accuracy

### Collision Bounds
```
Sprite Bounds: (0, 0, 32, 32)
Collision Circle: center(16, 16), radius(12)
Safe Zone: 4px padding from sprite edges
```

## Rendering Specifications

### Sprite Positioning
- **Anchor Point**: Center of sprite (16, 16)
- **World Position**: Ghost position represents sprite center
- **Z-Index**: Foreground layer (above pipes and background)
- **Transparency**: Full alpha channel support

### Visual Effects
- **Rotation**: Optional tilt during flap animation (-15° to +15°)
- **Scale**: Fixed 1.0x scale (no size changes)
- **Opacity**: 1.0 (fully opaque) during gameplay
- **Shadow**: None (retro aesthetic)

## Technical Implementation

### Sprite Loading
```typescript
interface GhostSprite {
  image: HTMLImageElement;
  width: 32;
  height: 32;
  frames: {
    idle: SpriteFrame;
    flap: SpriteFrame;
    death: SpriteFrame;
  };
}

interface SpriteFrame {
  x: number;        // 0 (single frame)
  y: number;        // 0 (single frame)
  width: number;    // 32
  height: number;   // 32
}
```

### Animation Controller
```typescript
interface GhostAnimator {
  currentState: 'idle' | 'flap' | 'death';
  stateTimer: number;
  rotation: number;
  
  setState(state: AnimationState): void;
  update(deltaTime: number): void;
  render(context: CanvasRenderingContext2D, x: number, y: number): void;
}
```

### Collision Integration
```typescript
interface GhostCollider {
  center: Vector2D;     // World position of ghost
  radius: 12;           // Fixed collision radius
  
  updatePosition(ghostPosition: Vector2D): void;
  checkCollision(rect: RectangleCollider): boolean;
}
```

## Configuration Parameters

### From game-config.json
- `physics.ghostRadius`: 20 (visual size reference)
- `collision.ghostCollisionRadius`: 18 (should be updated to 12)
- `assets.ghostSprite`: Path to ghosty.png file

### Recommended Updates
Update the collision radius in `game-config.json`:
```json
{
  "collision": {
    "ghostCollisionRadius": 12,
    "pipeCollisionPadding": 2,
    "boundaryThickness": 10
  }
}
```

## Performance Considerations

### Optimization
- **Single Sprite**: No sprite sheet required (one 32x32 image)
- **Minimal Animation**: Reduces CPU overhead
- **Efficient Collision**: Simple circle-rectangle math
- **Memory Usage**: ~4KB for sprite data

### Rendering Efficiency
- Pre-calculate collision bounds on position update
- Cache sprite transformations when possible
- Use requestAnimationFrame for smooth animation
- Avoid unnecessary canvas state changes

## Visual Style Guidelines

### Retro Aesthetic
- **Pixel Perfect**: Render at exact pixel boundaries
- **No Anti-aliasing**: Maintain crisp pixel art look
- **Simple Colors**: Limited palette for classic feel
- **Clean Silhouette**: Clear shape recognition

### Consistency
- Match pipe and background art style
- Maintain consistent lighting (no shadows)
- Use similar color saturation levels
- Keep visual complexity minimal for gameplay clarity