# Flappy Kiro Domain Patterns

## Overview

This document defines domain-specific patterns for Flappy Kiro, including game state management, score persistence, difficulty progression, and gameplay flow. These patterns ensure consistent behavior and provide a framework for implementing the core game logic.

## Game State Management

### 1. Core Game States
```typescript
enum GameState {
  LOADING = 'loading',
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'gameOver'
}

interface GameStateData {
  currentScore: number;
  highScore: number;
  pipes: Pipe[];
  ghost: Ghost;
  gameTime: number;
  lastPipePassTime: number;
  isNewHighScore: boolean;
}
```

### 2. State Machine Implementation
```typescript
class FlappyKiroStateMachine {
  private currentState: GameState = GameState.LOADING;
  private gameData: GameStateData;
  private stateHandlers: Map<GameState, StateHandler> = new Map();
  
  constructor() {
    this.initializeStateHandlers();
    this.initializeGameData();
  }
  
  private initializeStateHandlers(): void {
    this.stateHandlers.set(GameState.LOADING, new LoadingStateHandler());
    this.stateHandlers.set(GameState.MENU, new MenuStateHandler());
    this.stateHandlers.set(GameState.PLAYING, new PlayingStateHandler());
    this.stateHandlers.set(GameState.PAUSED, new PausedStateHandler());
    this.stateHandlers.set(GameState.GAME_OVER, new GameOverStateHandler());
  }
  
  transition(newState: GameState, reason?: string): void {
    const currentHandler = this.stateHandlers.get(this.currentState);
    const newHandler = this.stateHandlers.get(newState);
    
    console.log(`State transition: ${this.currentState} -> ${newState}${reason ? ` (${reason})` : ''}`);
    
    // Exit current state
    currentHandler?.exit(this.gameData);
    
    // Update state
    const previousState = this.currentState;
    this.currentState = newState;
    
    // Enter new state
    newHandler?.enter(this.gameData, previousState);
  }
  
  update(deltaTime: number): void {
    const handler = this.stateHandlers.get(this.currentState);
    handler?.update(deltaTime, this.gameData);
  }
  
  handleInput(inputType: InputType): void {
    const handler = this.stateHandlers.get(this.currentState);
    handler?.handleInput(inputType, this.gameData);
  }
  
  getCurrentState(): GameState {
    return this.currentState;
  }
  
  getGameData(): Readonly<GameStateData> {
    return this.gameData;
  }
}
```

### 3. State Handlers
```typescript
abstract class StateHandler {
  abstract enter(gameData: GameStateData, previousState?: GameState): void;
  abstract update(deltaTime: number, gameData: GameStateData): void;
  abstract exit(gameData: GameStateData): void;
  abstract handleInput(inputType: InputType, gameData: GameStateData): void;
}

class PlayingStateHandler extends StateHandler {
  enter(gameData: GameStateData, previousState?: GameState): void {
    if (previousState === GameState.MENU) {
      // Starting new game
      this.resetGameData(gameData);
    }
    // Resume from pause - no reset needed
  }
  
  update(deltaTime: number, gameData: GameStateData): void {
    // Update game time
    gameData.gameTime += deltaTime;
    
    // Update ghost physics
    gameData.ghost.update(deltaTime);
    
    // Update pipes
    this.updatePipes(deltaTime, gameData);
    
    // Check collisions
    const collisionResult = this.checkCollisions(gameData);
    if (collisionResult.hasCollision) {
      this.handleCollision(gameData, collisionResult);
    }
    
    // Check score
    this.checkScoring(gameData);
  }
  
  exit(gameData: GameStateData): void {
    // Save high score if needed
    if (gameData.currentScore > gameData.highScore) {
      gameData.highScore = gameData.currentScore;
      gameData.isNewHighScore = true;
      ScorePersistence.saveHighScore(gameData.highScore);
    }
  }
  
  handleInput(inputType: InputType, gameData: GameStateData): void {
    if (inputType === InputType.JUMP) {
      gameData.ghost.jump();
      AudioManager.playSound('flap');
    } else if (inputType === InputType.PAUSE) {
      GameStateMachine.transition(GameState.PAUSED);
    }
  }
  
  private resetGameData(gameData: GameStateData): void {
    gameData.currentScore = 0;
    gameData.gameTime = 0;
    gameData.lastPipePassTime = 0;
    gameData.isNewHighScore = false;
    gameData.pipes = [];
    gameData.ghost.reset();
  }
  
  private handleCollision(gameData: GameStateData, collision: CollisionResult): void {
    AudioManager.playSound('collision');
    ParticleSystem.createCollisionEffect(gameData.ghost.position);
    GameStateMachine.transition(GameState.GAME_OVER, 'collision');
  }
  
  private checkScoring(gameData: GameStateData): void {
    gameData.pipes.forEach(pipe => {
      if (!pipe.hasPassed && this.hasGhostPassedPipe(gameData.ghost, pipe)) {
        pipe.hasPassed = true;
        gameData.currentScore++;
        gameData.lastPipePassTime = gameData.gameTime;
        
        AudioManager.playSound('score');
        ParticleSystem.createScoreEffect(gameData.ghost.position);
      }
    });
  }
}

class GameOverStateHandler extends StateHandler {
  private restartDelay = 1000; // ms before allowing restart
  private stateEnterTime = 0;
  
  enter(gameData: GameStateData): void {
    this.stateEnterTime = Date.now();
    
    // Stop ghost movement
    gameData.ghost.velocity.set(0, 0);
    gameData.ghost.isAlive = false;
  }
  
  update(deltaTime: number, gameData: GameStateData): void {
    // Continue pipe movement for visual effect
    gameData.pipes.forEach(pipe => {
      pipe.position.x -= PIPE_CONSTANTS.SPEED * deltaTime;
    });
    
    // Remove off-screen pipes
    gameData.pipes = gameData.pipes.filter(pipe => 
      pipe.position.x + pipe.width > -100
    );
  }
  
  exit(gameData: GameStateData): void {
    // Reset for new game
    gameData.isNewHighScore = false;
  }
  
  handleInput(inputType: InputType, gameData: GameStateData): void {
    if (inputType === InputType.JUMP || inputType === InputType.RESTART) {
      const timeSinceGameOver = Date.now() - this.stateEnterTime;
      
      if (timeSinceGameOver > this.restartDelay) {
        GameStateMachine.transition(GameState.PLAYING, 'restart');
      }
    }
  }
}
```

## Score Persistence System

### 1. Local Storage Management
```typescript
class ScorePersistence {
  private static readonly HIGH_SCORE_KEY = 'flappy-kiro-high-score';
  private static readonly STATS_KEY = 'flappy-kiro-stats';
  
  /**
   * Loads high score from localStorage with fallback
   */
  static loadHighScore(): number {
    try {
      const stored = localStorage.getItem(this.HIGH_SCORE_KEY);
      return stored ? parseInt(stored, 10) : 0;
    } catch (error) {
      console.warn('Failed to load high score from localStorage:', error);
      return 0;
    }
  }
  
  /**
   * Saves high score to localStorage with error handling
   */
  static saveHighScore(score: number): boolean {
    try {
      localStorage.setItem(this.HIGH_SCORE_KEY, score.toString());
      this.updateStats(score);
      return true;
    } catch (error) {
      console.warn('Failed to save high score to localStorage:', error);
      return false;
    }
  }
  
  /**
   * Loads game statistics
   */
  static loadStats(): GameStats {
    try {
      const stored = localStorage.getItem(this.STATS_KEY);
      return stored ? JSON.parse(stored) : this.getDefaultStats();
    } catch (error) {
      console.warn('Failed to load stats from localStorage:', error);
      return this.getDefaultStats();
    }
  }
  
  /**
   * Updates game statistics
   */
  private static updateStats(newScore: number): void {
    const stats = this.loadStats();
    
    stats.gamesPlayed++;
    stats.totalScore += newScore;
    stats.averageScore = stats.totalScore / stats.gamesPlayed;
    
    if (newScore > stats.bestScore) {
      stats.bestScore = newScore;
      stats.lastHighScoreDate = new Date().toISOString();
    }
    
    try {
      localStorage.setItem(this.STATS_KEY, JSON.stringify(stats));
    } catch (error) {
      console.warn('Failed to save stats to localStorage:', error);
    }
  }
  
  private static getDefaultStats(): GameStats {
    return {
      gamesPlayed: 0,
      totalScore: 0,
      averageScore: 0,
      bestScore: 0,
      lastHighScoreDate: null
    };
  }
  
  /**
   * Clears all saved data (for testing or reset functionality)
   */
  static clearAllData(): void {
    try {
      localStorage.removeItem(this.HIGH_SCORE_KEY);
      localStorage.removeItem(this.STATS_KEY);
    } catch (error) {
      console.warn('Failed to clear localStorage data:', error);
    }
  }
}

interface GameStats {
  gamesPlayed: number;
  totalScore: number;
  averageScore: number;
  bestScore: number;
  lastHighScoreDate: string | null;
}
```

### 2. Score Validation and Security
```typescript
class ScoreValidator {
  private static readonly MAX_REASONABLE_SCORE = 1000;
  private static readonly MIN_TIME_PER_POINT = 2000; // ms minimum between scores
  
  /**
   * Validates that a score is reasonable and not tampered with
   */
  static validateScore(score: number, gameTime: number, gameData: GameStateData): boolean {
    // Basic range check
    if (score < 0 || score > this.MAX_REASONABLE_SCORE) {
      console.warn(`Invalid score range: ${score}`);
      return false;
    }
    
    // Time-based validation
    const minTimeRequired = score * this.MIN_TIME_PER_POINT;
    if (gameTime < minTimeRequired) {
      console.warn(`Score achieved too quickly: ${score} in ${gameTime}ms`);
      return false;
    }
    
    // Pipe passage validation
    const passedPipes = gameData.pipes.filter(pipe => pipe.hasPassed).length;
    if (score > passedPipes) {
      console.warn(`Score higher than passed pipes: ${score} > ${passedPipes}`);
      return false;
    }
    
    return true;
  }
  
  /**
   * Sanitizes score before saving
   */
  static sanitizeScore(score: number): number {
    return Math.max(0, Math.min(score, this.MAX_REASONABLE_SCORE));
  }
}
```

## Difficulty Progression (Optional Enhancement)

### 1. Dynamic Difficulty System
```typescript
class DifficultyManager {
  private baseConfig: GameConfig;
  private currentDifficulty = 1.0;
  
  constructor(baseConfig: GameConfig) {
    this.baseConfig = { ...baseConfig };
  }
  
  /**
   * Calculates difficulty multiplier based on current score
   * Flappy Kiro traditionally has no difficulty progression,
   * but this provides framework for optional enhancement
   */
  calculateDifficulty(currentScore: number): number {
    // Very gradual difficulty increase (optional)
    // Every 10 points increases difficulty by 5%
    return 1.0 + (Math.floor(currentScore / 10) * 0.05);
  }
  
  /**
   * Gets adjusted game configuration based on current difficulty
   */
  getAdjustedConfig(currentScore: number): GameConfig {
    const difficulty = this.calculateDifficulty(currentScore);
    
    return {
      ...this.baseConfig,
      pipes: {
        ...this.baseConfig.pipes,
        // Slightly increase pipe speed (very gradual)
        speed: this.baseConfig.pipes.speed * Math.min(difficulty, 1.3),
        // Slightly decrease gap size (very gradual)
        gapSize: Math.max(
          this.baseConfig.pipes.gapSize * (2.0 - difficulty * 0.1),
          100 // Minimum gap size
        )
      }
    };
  }
  
  /**
   * Resets difficulty to base level
   */
  reset(): void {
    this.currentDifficulty = 1.0;
  }
}
```

### 2. Achievement System (Optional)
```typescript
class AchievementManager {
  private achievements: Map<string, Achievement> = new Map();
  private unlockedAchievements: Set<string> = new Set();
  
  constructor() {
    this.initializeAchievements();
    this.loadUnlockedAchievements();
  }
  
  private initializeAchievements(): void {
    this.achievements.set('first-flight', {
      id: 'first-flight',
      name: 'First Flight',
      description: 'Score your first point',
      condition: (stats) => stats.bestScore >= 1,
      icon: '🎯'
    });
    
    this.achievements.set('high-flyer', {
      id: 'high-flyer',
      name: 'High Flyer',
      description: 'Score 10 points in a single game',
      condition: (stats) => stats.bestScore >= 10,
      icon: '🚀'
    });
    
    this.achievements.set('persistent', {
      id: 'persistent',
      name: 'Persistent',
      description: 'Play 50 games',
      condition: (stats) => stats.gamesPlayed >= 50,
      icon: '💪'
    });
  }
  
  checkAchievements(gameStats: GameStats): Achievement[] {
    const newlyUnlocked: Achievement[] = [];
    
    this.achievements.forEach(achievement => {
      if (!this.unlockedAchievements.has(achievement.id) && 
          achievement.condition(gameStats)) {
        
        this.unlockedAchievements.add(achievement.id);
        newlyUnlocked.push(achievement);
      }
    });
    
    if (newlyUnlocked.length > 0) {
      this.saveUnlockedAchievements();
    }
    
    return newlyUnlocked;
  }
  
  private loadUnlockedAchievements(): void {
    try {
      const stored = localStorage.getItem('flappy-kiro-achievements');
      if (stored) {
        this.unlockedAchievements = new Set(JSON.parse(stored));
      }
    } catch (error) {
      console.warn('Failed to load achievements:', error);
    }
  }
  
  private saveUnlockedAchievements(): void {
    try {
      const achievementArray = Array.from(this.unlockedAchievements);
      localStorage.setItem('flappy-kiro-achievements', JSON.stringify(achievementArray));
    } catch (error) {
      console.warn('Failed to save achievements:', error);
    }
  }
}

interface Achievement {
  id: string;
  name: string;
  description: string;
  condition: (stats: GameStats) => boolean;
  icon: string;
}
```

## Game Flow Patterns

### 1. Input Handling
```typescript
class FlappyKiroInputManager {
  private stateMachine: FlappyKiroStateMachine;
  private inputBuffer: InputEvent[] = [];
  private lastInputTime = 0;
  private readonly INPUT_COOLDOWN = 100; // ms to prevent input spam
  
  constructor(stateMachine: FlappyKiroStateMachine) {
    this.stateMachine = stateMachine;
    this.setupEventListeners();
  }
  
  private setupEventListeners(): void {
    // Mouse input
    document.addEventListener('click', (e) => {
      this.handleInput(InputType.JUMP, e.timeStamp);
    });
    
    // Keyboard input
    document.addEventListener('keydown', (e) => {
      switch (e.code) {
        case 'Space':
        case 'ArrowUp':
          e.preventDefault();
          this.handleInput(InputType.JUMP, e.timeStamp);
          break;
        case 'Escape':
          this.handleInput(InputType.PAUSE, e.timeStamp);
          break;
        case 'KeyR':
          this.handleInput(InputType.RESTART, e.timeStamp);
          break;
      }
    });
    
    // Touch input for mobile
    document.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.handleInput(InputType.JUMP, e.timeStamp);
    });
  }
  
  private handleInput(inputType: InputType, timestamp: number): void {
    // Prevent input spam
    if (timestamp - this.lastInputTime < this.INPUT_COOLDOWN) {
      return;
    }
    
    this.lastInputTime = timestamp;
    this.stateMachine.handleInput(inputType);
  }
}

enum InputType {
  JUMP = 'jump',
  PAUSE = 'pause',
  RESTART = 'restart'
}
```

### 2. Game Loop Integration
```typescript
class FlappyKiroGameLoop {
  private stateMachine: FlappyKiroStateMachine;
  private renderer: GameRenderer;
  private lastFrameTime = 0;
  private isRunning = false;
  
  constructor(canvas: HTMLCanvasElement) {
    this.stateMachine = new FlappyKiroStateMachine();
    this.renderer = new GameRenderer(canvas);
    
    // Initialize input handling
    new FlappyKiroInputManager(this.stateMachine);
  }
  
  start(): void {
    this.isRunning = true;
    this.lastFrameTime = performance.now();
    this.gameLoop();
  }
  
  stop(): void {
    this.isRunning = false;
  }
  
  private gameLoop = (currentTime: number): void => {
    if (!this.isRunning) return;
    
    const deltaTime = (currentTime - this.lastFrameTime) / 1000; // Convert to seconds
    this.lastFrameTime = currentTime;
    
    // Cap delta time to prevent large jumps
    const clampedDelta = Math.min(deltaTime, 1/30); // Max 30fps minimum
    
    // Update game state
    this.stateMachine.update(clampedDelta);
    
    // Render current frame
    this.renderer.render(this.stateMachine.getGameData(), this.stateMachine.getCurrentState());
    
    // Schedule next frame
    requestAnimationFrame(this.gameLoop);
  };
}
```

This domain-specific document provides the complete framework for implementing Flappy Kiro's core game logic, state management, and progression systems while maintaining the classic gameplay feel.