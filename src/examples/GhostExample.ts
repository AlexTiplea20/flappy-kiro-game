import { Ghost } from '../entities/Ghost.js';
import { GameConfig } from '../types/GameConfig.js';
import { SpriteComponent } from '../components/SpriteComponent.js';
import { CollisionDetector, RectangleCollider } from '../physics/CollisionSystem.js';

/**
 * Example usage of the Ghost class demonstrating integration
 * with the game systems and collision detection following established patterns
 */
export class GhostExample {
  private ghost: Ghost;
  private config: GameConfig;
  private collisionDetector: CollisionDetector;
  
  constructor() {
    // Load configuration (would typically come from ConfigManager)
    this.config = {
      physics: {
        gravity: 800,
        jumpForce: -300,
        terminalVelocity: 400,
        ghostRadius: 20
      },
      collision: {
        ghostCollisionRadius: 12,
        pipeCollisionPadding: 2,
        boundaryThickness: 10
      },
      pipes: {
        speed: 120,
        width: 60,
        gapSize: 140,
        spacing: 350,
        minGapHeight: 100,
        maxGapHeight: 400
      },
      rendering: {
        canvasWidth: 800,
        canvasHeight: 600,
        backgroundColor: '#87CEEB',
        pipeColor: '#228B22'
      },
      gameplay: {
        targetFPS: 60,
        scoreIncrement: 1,
        startingPosition: { x: 150, y: 300 }
      },
      assets: {
        ghostSprite: 'kiro-introduction-starter-kit/assets/ghosty.png',
        jumpSound: 'kiro-introduction-starter-kit/assets/jump.wav',
        gameOverSound: 'kiro-introduction-starter-kit/assets/game_over.wav'
      }
    };
    
    this.ghost = new Ghost(this.config);
    this.collisionDetector = new CollisionDetector(this.config);
  }
  
  /**
   * Example game loop integration
   */
  gameLoop(deltaTime: number, inputPressed: boolean): void {
    // Update ghost
    this.ghost.update(deltaTime, inputPressed);
    
    // Example collision checking using the collision system
    this.checkBoundaryCollisions();
    this.checkPipeCollisions();
    
    // Log ghost state for debugging
    this.logGhostState();
  }
  
  /**
   * Example boundary collision detection using the collision system
   */
  private checkBoundaryCollisions(): void {
    const ghostCollider = this.ghost.getCollisionBounds();
    
    // Use the collision system for precise boundary detection
    if (this.collisionDetector.checkBoundaryCollisions(ghostCollider)) {
      console.log('Ghost hit boundary!');
      this.ghost.kill();
    }
    
    // Example of checking specific boundaries
    if (this.collisionDetector.checkSpecificBoundaryCollision(ghostCollider, 'ground')) {
      console.log('Ghost hit ground specifically!');
    }
    
    if (this.collisionDetector.checkSpecificBoundaryCollision(ghostCollider, 'ceiling')) {
      console.log('Ghost hit ceiling specifically!');
    }
  }
  
  /**
   * Example pipe collision detection (for demonstration)
   */
  private checkPipeCollisions(): void {
    const ghostCollider = this.ghost.getCollisionBounds();
    
    // Example pipe colliders (would normally come from pipe entities)
    const upperPipe: RectangleCollider = {
      position: { x: 400, y: 0 } as any,
      width: this.config.pipes.width,
      height: 200
    };
    
    const lowerPipe: RectangleCollider = {
      position: { x: 400, y: 350 } as any,
      width: this.config.pipes.width,
      height: 250
    };
    
    if (this.collisionDetector.checkPipeCollisions(ghostCollider, upperPipe, lowerPipe)) {
      console.log('Ghost hit pipe!');
      this.ghost.kill();
    }
  }
  
  /**
   * Example rendering integration
   */
  render(context: CanvasRenderingContext2D): void {
    // Clear canvas
    context.fillStyle = this.config.rendering.backgroundColor;
    context.fillRect(0, 0, this.config.rendering.canvasWidth, this.config.rendering.canvasHeight);
    
    // Render ghost
    this.ghost.render(context);
    
    // Render debug information
    this.renderDebugInfo(context);
  }
  
  /**
   * Example debug information rendering
   */
  private renderDebugInfo(context: CanvasRenderingContext2D): void {
    const position = this.ghost.getPosition();
    const velocity = this.ghost.getVelocity();
    const animationState = this.ghost.getAnimationState();
    
    context.fillStyle = 'white';
    context.font = '14px monospace';
    context.fillText(`Position: (${position.x.toFixed(1)}, ${position.y.toFixed(1)})`, 10, 20);
    context.fillText(`Velocity: (${velocity.x.toFixed(1)}, ${velocity.y.toFixed(1)})`, 10, 40);
    context.fillText(`Animation: ${animationState}`, 10, 60);
    context.fillText(`Alive: ${this.ghost.getIsAlive()}`, 10, 80);
  }
  
  /**
   * Example state logging for debugging
   */
  private logGhostState(): void {
    if (Math.random() < 0.01) { // Log occasionally to avoid spam
      const position = this.ghost.getPosition();
      const velocity = this.ghost.getVelocity();
      console.log(`Ghost - Pos: (${position.x.toFixed(1)}, ${position.y.toFixed(1)}), Vel: (${velocity.x.toFixed(1)}, ${velocity.y.toFixed(1)})`);
    }
  }
  
  /**
   * Example input handling
   */
  handleInput(inputType: 'jump' | 'reset'): void {
    switch (inputType) {
      case 'jump':
        if (this.ghost.getIsAlive()) {
          this.ghost.jump();
          console.log('Ghost jumped!');
        }
        break;
      case 'reset':
        this.ghost.reset();
        console.log('Ghost reset to starting position');
        break;
    }
  }
  
  /**
   * Example sprite loading (would typically be handled by AssetManager)
   */
  async loadSprite(): Promise<void> {
    try {
      const sprite = new Image();
      sprite.src = this.config.assets.ghostSprite;
      
      await new Promise((resolve, reject) => {
        sprite.onload = resolve;
        sprite.onerror = reject;
      });
      
      // Update ghost with loaded sprite
      const spriteComponent = this.ghost.getComponent(SpriteComponent);
      if (spriteComponent) {
        spriteComponent.setSprite(sprite);
      }
      
      console.log('Ghost sprite loaded successfully');
    } catch (error) {
      console.warn('Failed to load ghost sprite, using fallback rendering');
    }
  }
}