import { Pipe } from '../entities/Pipe.js';
import { GameConfig } from '../types/GameConfig.js';
import { Vector2D } from '../utils/Vector2D.js';

/**
 * PipeManager handles pipe generation, movement, and cleanup
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5 - Complete pipe system management
 */
export class PipeManager {
  private config: GameConfig;
  private pipes: Pipe[] = [];
  private lastPipeSpawnX: number = 0;
  private pipeSpawnX: number;
  
  constructor(config: GameConfig) {
    this.config = config;
    // Start spawning pipes off the right side of the screen
    this.pipeSpawnX = config.rendering.canvasWidth + config.pipes.width;
    this.lastPipeSpawnX = this.pipeSpawnX;
  }
  
  /**
   * Updates all pipes and manages generation/cleanup
   * Requirements: 2.2 - Move pipes at constant speed
   * Requirements: 2.3 - Remove pipes when off-screen
   */
  update(deltaTime: number): void {
    // Update existing pipes
    this.pipes.forEach(pipe => {
      pipe.update(deltaTime);
    });
    
    // Remove off-screen pipes
    this.cleanupOffScreenPipes();
    
    // Generate new pipes if needed
    this.generatePipesIfNeeded();
  }
  
  /**
   * Generates new pipes when spacing requirements are met
   * Requirements: 2.1 - Generate pairs of green pipes with gaps
   * Requirements: 2.4 - Randomize gap positions within bounds
   * Requirements: 2.5 - Maintain consistent spacing
   */
  private generatePipesIfNeeded(): void {
    // Check if we need to spawn a new pipe based on spacing
    const shouldSpawn = this.pipes.length === 0 || 
                       (this.lastPipeSpawnX - this.getRightmostPipeX()) >= this.config.pipes.spacing;
    
    if (shouldSpawn) {
      this.spawnPipe();
    }
  }
  
  /**
   * Spawns a new pipe with randomized gap position
   * Requirements: 2.1 - Generate pipe pairs with gaps
   * Requirements: 2.4 - Randomize gap positions within defined bounds
   */
  private spawnPipe(): void {
    // Calculate random gap position within bounds
    const minGapY = this.config.pipes.minGapHeight + (this.config.pipes.gapSize / 2);
    const maxGapY = this.config.pipes.maxGapHeight - (this.config.pipes.gapSize / 2);
    const gapCenterY = minGapY + Math.random() * (maxGapY - minGapY);
    
    // Create new pipe
    const pipe = new Pipe(this.config, this.pipeSpawnX, gapCenterY);
    this.pipes.push(pipe);
    
    // Update spawn tracking
    this.lastPipeSpawnX = this.pipeSpawnX;
  }
  
  /**
   * Removes pipes that have moved off-screen
   * Requirements: 2.3 - Remove pipes when they move off-screen
   */
  private cleanupOffScreenPipes(): void {
    this.pipes = this.pipes.filter(pipe => !pipe.isOffScreen);
  }
  
  /**
   * Gets the X position of the rightmost pipe
   */
  private getRightmostPipeX(): number {
    if (this.pipes.length === 0) {
      return -this.config.pipes.spacing; // Force immediate spawn
    }
    
    return Math.max(...this.pipes.map(pipe => pipe.getX()));
  }
  
  /**
   * Gets all active pipes
   */
  getPipes(): Pipe[] {
    return this.pipes;
  }
  
  /**
   * Checks collisions between ghost and all pipes
   * Requirements: 3.1 - Pipe collision detection
   */
  checkCollisions(ghostCollider: { center: Vector2D; radius: number }): boolean {
    return this.pipes.some(pipe => pipe.checkCollisionWithGhost(ghostCollider));
  }
  
  /**
   * Checks for successful pipe passages and returns score increment
   * Requirements: 3.4 - Register successful passage
   */
  checkPassages(ghostPosition: Vector2D): number {
    let scoreIncrement = 0;
    
    this.pipes.forEach(pipe => {
      if (pipe.checkGhostPassage(ghostPosition)) {
        scoreIncrement += this.config.gameplay.scoreIncrement;
      }
    });
    
    return scoreIncrement;
  }
  
  /**
   * Resets the pipe system for a new game
   * Requirements: 6.4 - Clear all existing pipes and restart generation
   */
  reset(): void {
    this.pipes.forEach(pipe => pipe.dispose());
    this.pipes = [];
    this.lastPipeSpawnX = this.pipeSpawnX;
  }
  
  /**
   * Gets the number of active pipes
   */
  getPipeCount(): number {
    return this.pipes.length;
  }
  
  /**
   * Gets pipes that the ghost has passed through
   */
  getPassedPipes(): Pipe[] {
    return this.pipes.filter(pipe => pipe.hasPassed);
  }
  
  /**
   * Gets pipes that are still ahead of the ghost
   */
  getUpcomingPipes(): Pipe[] {
    return this.pipes.filter(pipe => !pipe.hasPassed);
  }
  
  /**
   * Updates configuration (useful for difficulty scaling)
   */
  updateConfig(newConfig: GameConfig): void {
    this.config = newConfig;
    
    // Update existing pipes with new speed
    this.pipes.forEach(pipe => {
      pipe.speed = newConfig.pipes.speed;
      // Update velocity to match new speed - pipes handle this internally
      pipe.reset(pipe.getX(), pipe.getGapCenterY());
    });
  }
  
  /**
   * Gets the next pipe that the ghost will encounter
   */
  getNextPipe(): Pipe | null {
    const upcomingPipes = this.getUpcomingPipes();
    if (upcomingPipes.length === 0) {
      return null;
    }
    
    // Return the leftmost upcoming pipe
    return upcomingPipes.reduce((closest, current) => 
      current.getX() < closest.getX() ? current : closest
    );
  }
  
  /**
   * Checks if any pipes are currently on screen
   */
  hasVisiblePipes(): boolean {
    return this.pipes.some(pipe => {
      const pipeX = pipe.getX();
      return pipeX + pipe.width > 0 && pipeX < this.config.rendering.canvasWidth;
    });
  }
  
  /**
   * Gets debug information about the pipe system
   */
  getDebugInfo(): {
    totalPipes: number;
    passedPipes: number;
    upcomingPipes: number;
    rightmostPipeX: number;
    lastSpawnX: number;
  } {
    return {
      totalPipes: this.pipes.length,
      passedPipes: this.getPassedPipes().length,
      upcomingPipes: this.getUpcomingPipes().length,
      rightmostPipeX: this.getRightmostPipeX(),
      lastSpawnX: this.lastPipeSpawnX
    };
  }
}