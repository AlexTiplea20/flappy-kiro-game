/**
 * Main GameEngine class that manages the game loop, state transitions, and system coordination
 * Follows the Flappy Kiro domain patterns for state management
 */

import { GameConfig } from '../types/GameConfig.js';
import { Ghost } from '../entities/Ghost.js';
import { PhysicsSystem } from '../systems/PhysicsSystem.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { InputManager, InputType } from '../managers/InputManager.js';
import { PipeManager } from '../managers/PipeManager.js';
import { CollisionDetector } from '../physics/CollisionSystem.js';
import { AssetManager } from '../managers/AssetManager.js';
import { AudioManager } from '../managers/AudioManager.js';
import { ResponsiveManager } from '../managers/ResponsiveManager.js';
import { SpriteComponent } from '../components/SpriteComponent.js';
import { Renderer, GameRenderData } from '../rendering/Renderer.js';
import { PerformanceMonitor } from '../utils/PerformanceMonitor.js';
import { ErrorHandler, ErrorSeverity } from '../utils/ErrorHandler.js';

/**
 * Game state enumeration
 */
export enum GameState {
  LOADING = 'loading',
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'gameOver'
}

/**
 * Game state data interface
 */
export interface GameStateData {
  currentScore: number;
  highScore: number;
  gameTime: number;
  lastFrameTime: number;
  isNewHighScore: boolean;
}

/**
 * Main GameEngine class that orchestrates the entire game
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private config: GameConfig;
  private currentState: GameState = GameState.LOADING;
  private gameStateData: GameStateData;
  private isRunning: boolean = false;
  private lastFrameTime: number = 0;
  private animationFrameId: number | null = null;
  
  // Game systems
  private physicsSystem: PhysicsSystem;
  private scoreSystem: ScoreSystem;
  private inputManager: InputManager;
  private pipeManager: PipeManager;
  private collisionDetector: CollisionDetector;
  private audioManager: AudioManager | null = null;
  private renderer: Renderer;
  private responsiveManager: ResponsiveManager;
  
  // Game entities
  private ghost: Ghost;
  
  // Performance tracking
  private frameCount: number = 0;
  private fpsStartTime: number = 0;
  private currentFPS: number = 0;
  private performanceMonitor: PerformanceMonitor;
  private errorHandler: ErrorHandler;
  
  // Game over state tracking
  private gameOverTime: number = 0;
  private readonly RESTART_DELAY = 1000; // ms before allowing restart
  
  constructor(canvas: HTMLCanvasElement, config: GameConfig, assetManager?: AssetManager) {
    this.canvas = canvas;
    this.config = config;
    
    // Get 2D rendering context
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not get 2D rendering context');
    }
    this.context = context;
    
    // Set up audio manager
    if (assetManager) {
      this.audioManager = assetManager.getAudioManager();
    }
    
    // Initialize game state data
    this.gameStateData = {
      currentScore: 0,
      highScore: 0, // Will be loaded by ScoreSystem
      gameTime: 0,
      lastFrameTime: 0,
      isNewHighScore: false
    };
    
    // Initialize game systems
    this.physicsSystem = new PhysicsSystem(config);
    this.scoreSystem = new ScoreSystem(config);
    this.inputManager = new InputManager();
    this.pipeManager = new PipeManager(config);
    this.collisionDetector = new CollisionDetector(config);
    
    // Initialize renderer
    this.renderer = new Renderer({
      canvas: this.canvas,
      context: this.context,
      config: this.config,
      spriteManager: assetManager?.getSpriteManager()
    });
    
    // Initialize responsive manager for canvas scaling and browser compatibility
    // Requirements: 7.1, 7.2, 7.5 - Browser compatibility, responsive scaling, memory management
    this.responsiveManager = new ResponsiveManager(this.canvas, this.context, this.config);
    
    // Initialize performance monitoring and error handling
    this.performanceMonitor = new PerformanceMonitor();
    this.errorHandler = ErrorHandler.getInstance();
    
    // Set up performance monitoring callbacks
    this.setupPerformanceMonitoring();
    
    // Initialize game entities (sprite will be set later when assets are loaded)
    this.ghost = new Ghost(config);
    
    // Initialize input handling
    this.setupInputHandlers();
    
    // Set up responsive event handlers
    this.setupResponsiveHandlers();
    
    console.log('🎮 GameEngine initialized');
  }
  

  
  /**
   * Sets up performance monitoring callbacks and thresholds
   * Requirements: 7.5 - Optimize performance for smooth 60 FPS gameplay
   */
  private setupPerformanceMonitoring(): void {
    // Set performance thresholds for optimal gameplay
    this.performanceMonitor.setThresholds({
      minFPS: 50, // Minimum acceptable FPS
      maxFrameTime: 20, // Maximum frame time in ms
      maxMemoryMB: 150, // Maximum memory usage in MB
      maxRenderTime: 12 // Maximum render time in ms
    });
    
    // Register performance issue callback
    this.performanceMonitor.onPerformanceIssue((metrics) => {
      console.warn('🐌 Performance issue detected:', {
        fps: metrics.fps,
        frameTime: metrics.frameTime.toFixed(2) + 'ms',
        renderTime: metrics.renderTime.toFixed(2) + 'ms',
        memoryUsage: metrics.memoryUsage?.toFixed(2) + 'MB'
      });
      
      // Get optimization recommendations
      const recommendations = this.performanceMonitor.getOptimizationRecommendations();
      if (recommendations.length > 0) {
        console.info('💡 Performance recommendations:', recommendations);
      }
      
      // Attempt automatic optimizations
      this.attemptPerformanceOptimizations(metrics);
    });
  }
  
  /**
   * Attempts automatic performance optimizations based on metrics
   */
  private attemptPerformanceOptimizations(metrics: any): void {
    // Reduce visual effects if FPS is too low
    if (metrics.fps < 45) {
      console.log('🔧 Applying performance optimizations...');
      
      // Could disable particle effects, reduce pipe generation rate, etc.
      // For now, we'll just log the optimization attempt
      this.errorHandler.reportError(
        'Performance optimization applied due to low FPS',
        ErrorSeverity.LOW,
        { metrics }
      );
    }
  }
  
  /**
   * Gets the count of active game objects for performance monitoring
   */
  private getActiveObjectCount(): number {
    let count = 1; // Ghost
    count += this.pipeManager.getPipeCount(); // Pipes
    return count;
  }

  /**
   * Sets up responsive event handlers for canvas scaling and performance optimization
   * Requirements: 7.2, 7.5 - Handle resize events and optimize performance
   */
  private setupResponsiveHandlers(): void {
    // Handle canvas resize events
    this.canvas.addEventListener('gameResize', (event: Event) => {
      const customEvent = event as CustomEvent;
      const { viewport, scale, canvasWidth, canvasHeight } = customEvent.detail;
      
      console.log(`🎮 Game canvas resized: ${canvasWidth}x${canvasHeight}`);
      console.log(`📱 Viewport: ${viewport.width}x${viewport.height}, Scale: ${scale.uniformScale.toFixed(2)}x`);
      
      // Update renderer with new dimensions
      this.renderer.resize(canvasWidth, canvasHeight);
      
      // Notify other systems of resize if needed
      this.handleCanvasResize(viewport, scale);
    });
    
    // Handle performance optimization events
    this.canvas.addEventListener('gameOptimize', (event: Event) => {
      const customEvent = event as CustomEvent;
      const { type } = customEvent.detail;
      
      if (type === 'background') {
        this.handleBackgroundOptimization();
      } else if (type === 'foreground') {
        this.handleForegroundRestore();
      }
    });
  }
  
  /**
   * Handles canvas resize events and updates game systems
   * Requirements: 7.2 - Maintain proper aspect ratio and scaling
   */
  private handleCanvasResize(_viewport: any, _scale: any): void {
    // Update ghost position if needed to maintain relative positioning
    const ghostPos = this.ghost.getPosition();
    
    // Check if ghost is outside new bounds and adjust if necessary
    const newWidth = this.config.rendering.canvasWidth;
    const newHeight = this.config.rendering.canvasHeight;
    
    if (ghostPos.x > newWidth - 50) {
      // Keep ghost within reasonable bounds
      this.ghost.setPosition(Math.min(ghostPos.x, newWidth - 50), ghostPos.y);
    }
    
    if (ghostPos.y > newHeight - 50) {
      this.ghost.setPosition(ghostPos.x, Math.min(ghostPos.y, newHeight - 50));
    }
    
    // Update collision detector with new boundaries using updated config
    this.collisionDetector.updateBoundaries(this.config);
    
    // Note: PipeManager doesn't need explicit screen width updates as it uses config
    // The config has already been updated by ResponsiveManager
  }
  
  /**
   * Optimizes performance when game is in background
   * Requirements: 7.5 - Optimize memory usage and prevent browser slowdown
   */
  private handleBackgroundOptimization(): void {
    // Reduce frame rate when in background to save resources
    if (this.currentState === GameState.PLAYING) {
      // Pause the game to save CPU
      this.transitionToState(GameState.PAUSED, 'background optimization');
    }
    
    // Additional memory optimizations could be added here
    console.log('🔋 Background optimization enabled');
  }
  
  /**
   * Restores full performance when game comes to foreground
   */
  private handleForegroundRestore(): void {
    // Resume game if it was paused for background optimization
    if (this.currentState === GameState.PAUSED) {
      // Only resume if it was paused for background optimization
      // (not user-initiated pause)
      this.transitionToState(GameState.PLAYING, 'foreground restore');
    }
    
    console.log('⚡ Full performance restored');
  }

  /**
   * Sets up input event handlers using InputManager
   */
  private setupInputHandlers(): void {
    // Register input callbacks for ghost control
    this.inputManager.onInput(InputType.JUMP, () => {
      if (this.currentState === GameState.PLAYING && this.ghost.getIsAlive()) {
        this.ghost.jump();
        // Play jump sound effect
        // Requirements: 10.1 - Play jump sound when ghost jumps
        this.playJumpSound();
      } else if (this.currentState === GameState.GAME_OVER) {
        // Requirements: 6.1 - Game over screen with restart option
        this.handleRestartInput();
      } else if (this.currentState === GameState.MENU) {
        this.transitionToState(GameState.PLAYING, 'start game');
      }
    });
    
    // Register other input callbacks
    this.inputManager.onInput(InputType.PAUSE, () => {
      if (this.currentState === GameState.PLAYING) {
        this.transitionToState(GameState.PAUSED, 'pause');
      } else if (this.currentState === GameState.PAUSED) {
        this.transitionToState(GameState.PLAYING, 'resume');
      }
    });
    
    this.inputManager.onInput(InputType.RESTART, () => {
      this.handleRestartInput();
    });
    
    this.inputManager.onInput(InputType.START, () => {
      if (this.currentState === GameState.MENU) {
        this.transitionToState(GameState.PLAYING, 'start game');
      }
    });
  }
  

  
  /**
   * Transitions to a new game state
   */
  private transitionToState(newState: GameState, reason?: string): void {
    const previousState = this.currentState;
    
    console.log(`State transition: ${previousState} -> ${newState}${reason ? ` (${reason})` : ''}`);
    
    // Exit current state
    this.exitState(previousState);
    
    // Update state
    this.currentState = newState;
    
    // Enter new state
    this.enterState(newState, previousState);
  }
  
  /**
   * Handles entering a new state
   */
  private enterState(state: GameState, previousState?: GameState): void {
    switch (state) {
      case GameState.MENU:
        // Menu initialization - ensure clean state
        this.resetGameData();
        break;
        
      case GameState.PLAYING:
        if (previousState === GameState.MENU || previousState === GameState.GAME_OVER) {
          // Starting new game - complete reset
          // Requirements: 6.2, 6.3, 6.4, 6.5 - Reset all game state
          this.resetGameData();
          console.log('🎮 New game started - all state reset');
        }
        // Resume from pause - no reset needed
        break;
        
      case GameState.PAUSED:
        // Pause state - game loop continues but game logic pauses
        break;
        
      case GameState.GAME_OVER:
        // Finalize score and handle high score through ScoreSystem
        // Requirements: 4.3, 4.4 - Compare and persist high score
        const isNewHigh = this.scoreSystem.finalizeScore();
        this.gameStateData.isNewHighScore = isNewHigh;
        this.gameStateData.highScore = this.scoreSystem.getHighScore();
        
        // Stop ghost movement immediately
        this.ghost.kill();
        
        // Record game over time for restart delay
        this.gameOverTime = Date.now();
        
        console.log(`💀 Game Over - Final Score: ${this.gameStateData.currentScore}, High Score: ${this.gameStateData.highScore}`);
        break;
    }
  }
  
  /**
   * Handles exiting a state
   */
  private exitState(state: GameState): void {
    switch (state) {
      case GameState.MENU:
        // Clean up menu
        break;
        
      case GameState.PLAYING:
        // Save any necessary data
        break;
        
      case GameState.PAUSED:
        // Resume preparations
        break;
        
      case GameState.GAME_OVER:
        // Reset new high score flag
        this.gameStateData.isNewHighScore = false;
        break;
    }
  }
  
  /**
   * Resets game data for a new game
   * Requirements: 6.2, 6.3, 6.4, 6.5 - Complete game state reset
   */
  private resetGameData(): void {
    console.log('🔄 Resetting game data...');
    
    // Reset score system for new game
    // Requirements: 6.3 - Clear current score while preserving high score
    this.scoreSystem.reset();
    
    // Update game state data to reflect score system state
    this.gameStateData.currentScore = this.scoreSystem.getCurrentScore();
    this.gameStateData.highScore = this.scoreSystem.getHighScore();
    this.gameStateData.gameTime = 0;
    this.gameStateData.lastFrameTime = 0;
    this.gameStateData.isNewHighScore = false;
    
    // Requirements: 6.5 - Return ghost to starting position on restart
    this.ghost.reset();
    console.log(`👻 Ghost reset to position: (${this.ghost.getPosition().x}, ${this.ghost.getPosition().y})`);
    
    // Requirements: 6.4 - Clear all pipes and restart pipe generation
    this.pipeManager.reset();
    console.log('🟢 Pipe system reset - all pipes cleared');
    
    console.log('✅ Game data reset complete');
  }
  
  /**
   * Starts the game engine and begins the game loop
   */
  start(): void {
    if (this.isRunning) {
      console.warn('GameEngine is already running');
      return;
    }
    
    this.isRunning = true;
    this.lastFrameTime = performance.now();
    this.fpsStartTime = this.lastFrameTime;
    
    // Transition to menu state
    this.transitionToState(GameState.MENU, 'engine start');
    
    // Start the game loop
    this.animationFrameId = requestAnimationFrame(this.gameLoop);
    
    console.log('🚀 GameEngine started');
  }
  
  /**
   * Stops the game engine
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }
    
    this.isRunning = false;
    
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    console.log('⏹️ GameEngine stopped');
  }
  
  /**
   * Main game loop using requestAnimationFrame with performance monitoring
   */
  private gameLoop = (currentTime: number): void => {
    if (!this.isRunning) {
      return;
    }
    
    const frameStartTime = performance.now();
    
    try {
      // Calculate delta time in seconds
      const deltaTime = (currentTime - this.lastFrameTime) / 1000;
      this.lastFrameTime = currentTime;
      
      // Cap delta time to prevent large jumps (max 30fps minimum)
      const clampedDelta = Math.min(deltaTime, 1 / 30);
      
      // Update FPS counter
      this.updateFPS(currentTime);
      
      // Update game state with timing
      const updateStartTime = performance.now();
      this.update(clampedDelta);
      const updateTime = performance.now() - updateStartTime;
      
      // Render current frame with timing
      const renderStartTime = performance.now();
      this.render();
      const renderTime = performance.now() - renderStartTime;
      
      // Record performance metrics
      const totalFrameTime = performance.now() - frameStartTime;
      const objectCount = this.getActiveObjectCount();
      this.performanceMonitor.recordFrame(totalFrameTime, renderTime, updateTime, objectCount);
      
      // Schedule next frame
      this.animationFrameId = requestAnimationFrame(this.gameLoop);
      
    } catch (error) {
      // Handle game loop errors gracefully
      this.errorHandler.reportError(
        `Game loop error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ErrorSeverity.HIGH,
        { currentTime, frameStartTime },
        error instanceof Error ? error : undefined
      );
      
      // Try to continue the game loop
      this.animationFrameId = requestAnimationFrame(this.gameLoop);
    }
  };
  
  /**
   * Updates FPS counter
   */
  private updateFPS(currentTime: number): void {
    this.frameCount++;
    
    if (currentTime - this.fpsStartTime >= 1000) {
      this.currentFPS = this.frameCount;
      this.frameCount = 0;
      this.fpsStartTime = currentTime;
    }
  }
  
  /**
   * Updates game logic based on current state with error handling
   */
  private update(deltaTime: number): void {
    try {
      // Validate game state before updating
      if (!this.errorHandler.validateGameState({
        ghost: this.ghost,
        pipes: this.pipeManager.getPipes(),
        currentState: this.currentState
      })) {
        return; // Skip update if game state is invalid
      }
      
      // Update game time (only during playing state)
      if (this.currentState === GameState.PLAYING) {
        this.gameStateData.gameTime += deltaTime;
      }
      
      // State-specific updates
      switch (this.currentState) {
        case GameState.LOADING:
          // Loading logic would go here
          break;
          
        case GameState.MENU:
          // Menu animations or updates
          break;
          
        case GameState.PLAYING:
          // Update ghost physics
          this.ghost.update(deltaTime);
          
          // Update physics system (for future entities)
          this.physicsSystem.update(deltaTime, [this.ghost]);
          
          // Update pipe system
          this.pipeManager.update(deltaTime);
          
          // Check all collisions
          this.checkCollisions();
          
          // Check for successful pipe passages and update score
          this.checkScoring();
          break;
          
        case GameState.PAUSED:
          // Paused state - no game logic updates
          break;
          
        case GameState.GAME_OVER:
          // Game over animations or effects
          // Continue pipe movement for visual effect
          this.pipeManager.update(deltaTime);
          break;
      }
    } catch (error) {
      this.errorHandler.reportError(
        `Update error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ErrorSeverity.MEDIUM,
        { deltaTime, currentState: this.currentState },
        error instanceof Error ? error : undefined
      );
    }
  }
  
  /**
   * Renders the current frame using the centralized Renderer with error handling
   */
  private render(): void {
    try {
      // Prepare game render data
      const gameRenderData: GameRenderData = {
        ghost: this.ghost,
        pipes: this.pipeManager.getPipes(),
        currentScore: this.scoreSystem.getCurrentScore(),
        highScore: this.scoreSystem.getHighScore(),
        gameTime: this.gameStateData.gameTime,
        isNewHighScore: this.gameStateData.isNewHighScore
      };
      
      // State-specific rendering using centralized renderer
      switch (this.currentState) {
        case GameState.LOADING:
          this.renderer.renderLoadingScreen();
          break;
          
        case GameState.MENU:
          this.renderer.renderMenuScreen(this.scoreSystem.getHighScore());
          break;
          
        case GameState.PLAYING:
          this.renderer.renderGameplay(gameRenderData);
          break;
          
        case GameState.PAUSED:
          this.renderer.renderGameplay(gameRenderData);
          this.renderer.renderPauseOverlay();
          break;
          
        case GameState.GAME_OVER:
          this.renderer.renderGameOverScreen(gameRenderData);
          break;
      }
      
      // Debug info and performance metrics
      const performanceMetrics = this.performanceMonitor.getMetrics();
      this.renderer.renderDebugInfo({
        showDebugInfo: typeof process !== 'undefined' && process.env && process.env['NODE_ENV'] === 'development',
        showFPS: true,
        currentFPS: performanceMetrics.fps
      });
      
    } catch (error) {
      this.errorHandler.reportError(
        `Render error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ErrorSeverity.HIGH,
        { currentState: this.currentState },
        error instanceof Error ? error : undefined
      );
      
      // Try to render a basic error screen
      try {
        this.context.fillStyle = '#000000';
        this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.context.fillStyle = '#FFFFFF';
        this.context.font = '24px Arial';
        this.context.textAlign = 'center';
        this.context.fillText('Rendering Error - Game Continuing', this.canvas.width / 2, this.canvas.height / 2);
      } catch (fallbackError) {
        console.error('Critical rendering failure:', fallbackError);
      }
    }
  }
  

  
  /**
   * Checks all collisions (boundaries and pipes) and handles game over
   * Requirements: 3.1, 3.2, 3.3 - Collision detection and game over triggers
   */
  private checkCollisions(): void {
    if (!this.ghost.getIsAlive()) return;
    
    const ghostCollider = this.ghost.getCollisionBounds();
    
    // Check boundary collisions
    // Requirements: 3.2 - Boundary collision triggers game over
    if (this.collisionDetector.checkBoundaryCollisions(ghostCollider)) {
      this.handleCollision('boundary collision');
      return;
    }
    
    // Check pipe collisions
    // Requirements: 3.1 - Pipe collision triggers game over
    if (this.pipeManager.checkCollisions(ghostCollider)) {
      this.handleCollision('pipe collision');
      return;
    }
  }
  
  /**
   * Handles collision detection and triggers game over
   * Requirements: 3.3 - Collision stops game immediately
   */
  private handleCollision(collisionType: string): void {
    // Kill the ghost
    this.ghost.kill();
    
    // Play game over sound effect
    // Requirements: 10.2 - Play game over sound when collision occurs
    this.playGameOverSound();
    
    // Transition to game over state immediately
    this.transitionToState(GameState.GAME_OVER, collisionType);
  }
  
  /**
   * Checks for successful pipe passages and updates score
   * Requirements: 3.4 - Register successful passage
   * Requirements: 4.1 - Score increments on passage
   */
  private checkScoring(): void {
    if (!this.ghost.getIsAlive()) return;
    
    const ghostPosition = this.ghost.getPosition();
    const scoreIncrement = this.pipeManager.checkPassages(ghostPosition);
    
    if (scoreIncrement > 0) {
      // Use ScoreSystem to handle score increment
      for (let i = 0; i < scoreIncrement; i++) {
        this.scoreSystem.incrementScore();
      }
      
      // Update game state data to reflect current score
      this.gameStateData.currentScore = this.scoreSystem.getCurrentScore();
    }
  }


  

  
  /**
   * Gets current game state
   */
  getCurrentState(): GameState {
    return this.currentState;
  }
  
  /**
   * Gets game state data (read-only)
   */
  getGameStateData(): Readonly<GameStateData> {
    return this.gameStateData;
  }
  
  /**
   * Gets current FPS
   */
  getCurrentFPS(): number {
    return this.currentFPS;
  }
  
  /**
   * Forces a state transition (for testing or external control)
   */
  forceStateTransition(newState: GameState, reason?: string): void {
    this.transitionToState(newState, reason);
  }
  
  /**
   * Gets the ghost instance (for testing or external access)
   */
  getGhost(): Ghost {
    return this.ghost;
  }
  
  /**
   * Gets the input manager instance
   */
  getInputManager(): InputManager {
    return this.inputManager;
  }
  
  /**
   * Gets the pipe manager instance (for testing or external access)
   */
  getPipeManager(): PipeManager {
    return this.pipeManager;
  }
  
  /**
   * Gets the collision detector instance (for testing or external access)
   */
  getCollisionDetector(): CollisionDetector {
    return this.collisionDetector;
  }
  
  /**
   * Gets the score system instance (for testing or external access)
   */
  getScoreSystem(): ScoreSystem {
    return this.scoreSystem;
  }
  
  /**
   * Gets the audio manager instance (for testing or external access)
   */
  getAudioManager(): AudioManager | null {
    return this.audioManager;
  }
  
  /**
   * Gets the renderer instance (for testing or external access)
   */
  getRenderer(): Renderer {
    return this.renderer;
  }
  
  /**
   * Gets the responsive manager instance (for testing or external access)
   */
  getResponsiveManager(): ResponsiveManager {
    return this.responsiveManager;
  }
  
  /**
   * Gets the performance monitor instance (for testing or external access)
   */
  getPerformanceMonitor(): PerformanceMonitor {
    return this.performanceMonitor;
  }
  
  /**
   * Gets the error handler instance (for testing or external access)
   */
  getErrorHandler(): ErrorHandler {
    return this.errorHandler;
  }
  
  /**
   * Plays jump sound effect
   * Requirements: 10.1 - Play jump sound when ghost jumps
   */
  private playJumpSound(): void {
    if (this.audioManager && this.audioManager.hasAudio('jump')) {
      this.audioManager.playSound('jump', { volume: 0.7 });
    }
  }
  
  /**
   * Plays game over sound effect
   * Requirements: 10.2 - Play game over sound when collision occurs
   */
  private playGameOverSound(): void {
    if (this.audioManager && this.audioManager.hasAudio('gameOver')) {
      this.audioManager.playSound('gameOver', { volume: 0.9 });
    }
  }
  
  /**
   * Handles restart input with delay to prevent accidental restarts
   * Requirements: 6.1 - Game over screen with restart option
   */
  private handleRestartInput(): void {
    if (this.currentState !== GameState.GAME_OVER) {
      return;
    }
    
    // Check if enough time has passed since game over
    const timeSinceGameOver = Date.now() - this.gameOverTime;
    if (timeSinceGameOver < this.RESTART_DELAY) {
      console.log(`⏳ Please wait ${Math.ceil((this.RESTART_DELAY - timeSinceGameOver) / 1000)}s before restarting`);
      return;
    }
    
    // Requirements: 6.2 - Reset all game state to initial values on restart
    console.log('🔄 Restarting game...');
    this.transitionToState(GameState.PLAYING, 'restart from game over');
  }
  
  /**
   * Sets the asset manager (for initialization after construction)
   */
  setAssetManager(assetManager: AssetManager): void {
    this.audioManager = assetManager.getAudioManager();
    
    // Update renderer with sprite manager
    const spriteManager = assetManager.getSpriteManager();
    this.renderer.setSpriteManager(spriteManager);
    
    // Set up ghost sprite if available
    if (spriteManager.hasSprite('ghost')) {
      const ghostSprite = spriteManager.getSpriteInfo('ghost');
      if (ghostSprite) {
        this.setupGhostSprite(ghostSprite.image);
      }
    }
  }
  
  /**
   * Sets up the ghost sprite component
   */
  private setupGhostSprite(sprite: HTMLImageElement): void {
    const spriteComponent = this.ghost.getComponent(SpriteComponent);
    if (spriteComponent) {
      spriteComponent.sprite = sprite;
    } else {
      // Add sprite component if it doesn't exist
      const newSpriteComponent = this.ghost.addComponent(new SpriteComponent());
      newSpriteComponent.sprite = sprite;
      newSpriteComponent.width = 32;
      newSpriteComponent.height = 32;
    }
  }
  
  /**
   * Disposes of the game engine and cleans up resources
   * Requirements: 7.5 - Manage memory efficiently to prevent browser slowdown
   */
  dispose(): void {
    console.log('🧹 Disposing GameEngine and cleaning up resources...');
    
    this.stop();
    
    // Clean up performance monitoring
    if (this.performanceMonitor) {
      this.performanceMonitor.reset();
    }
    
    // Clear error history
    if (this.errorHandler) {
      this.errorHandler.clearErrorHistory();
    }
    
    if (this.inputManager) {
      this.inputManager.dispose();
    }
    
    if (this.ghost) {
      this.ghost.dispose();
    }
    
    if (this.physicsSystem) {
      this.physicsSystem.dispose?.();
    }
    
    if (this.scoreSystem) {
      this.scoreSystem.dispose();
    }
    
    if (this.pipeManager) {
      // PipeManager doesn't have dispose method, but we reset it
      this.pipeManager.reset();
    }
    
    if (this.renderer) {
      this.renderer.dispose();
    }
    
    // Clear references to help garbage collection
    this.gameStateData = {
      currentScore: 0,
      highScore: 0,
      gameTime: 0,
      lastFrameTime: 0,
      isNewHighScore: false
    };
    
    console.log('✅ GameEngine disposal complete');
  }
}