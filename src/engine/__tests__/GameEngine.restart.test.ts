/**
 * GameEngine restart functionality tests
 * Tests the complete game state management and restart functionality
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
 */

import { GameEngine, GameState } from '../GameEngine';
import { GameConfig } from '../../types/GameConfig';

// Mock canvas and context
const mockCanvas = {
  width: 800,
  height: 600,
  style: {
    width: '',
    height: '',
    position: '',
    top: '',
    left: '',
    zIndex: '',
    display: '',
  },
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  getContext: jest.fn(() => ({
    clearRect: jest.fn(),
    fillRect: jest.fn(),
    drawImage: jest.fn(),
    save: jest.fn(),
    restore: jest.fn(),
    translate: jest.fn(),
    rotate: jest.fn(),
    scale: jest.fn(),
    beginPath: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    fillText: jest.fn(),
    strokeText: jest.fn(),
    createLinearGradient: jest.fn(() => ({
      addColorStop: jest.fn()
    })),
    setLineDash: jest.fn()
  }))
} as unknown as HTMLCanvasElement;

// Test configuration
const testConfig: GameConfig = {
  physics: {
    gravity: 800,
    jumpForce: -400,
    terminalVelocity: 600,
    ghostRadius: 16
  },
  collision: {
    ghostCollisionRadius: 16,
    pipeCollisionPadding: 2,
    boundaryThickness: 10
  },
  pipes: {
    speed: 200,
    width: 60,
    gapSize: 150,
    spacing: 300,
    minGapHeight: 100,
    maxGapHeight: 400
  },
  rendering: {
    canvasWidth: 800,
    canvasHeight: 600,
    backgroundColor: '#87CEEB',
    pipeColor: '#228B22'
  },
  assets: {
    ghostSprite: 'assets/ghosty.png',
    jumpSound: 'assets/jump.wav',
    gameOverSound: 'assets/game_over.wav'
  },
  gameplay: {
    targetFPS: 60,
    scoreIncrement: 1,
    startingPosition: { x: 150, y: 300 }
  }
};

describe('GameEngine Restart Functionality', () => {
  let gameEngine: GameEngine;

  beforeEach(() => {
    gameEngine = new GameEngine(mockCanvas, testConfig);
    // Disable timing validation for testing
    gameEngine.getScoreSystem().disableTimingValidationForTesting();
  });

  afterEach(() => {
    gameEngine.dispose();
  });

  describe('Game Over Screen and Restart', () => {
    test('should display game over screen when game ends', () => {
      // Arrange: Start game
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Act: Trigger game over
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test collision');
      
      // Assert: Game should be in game over state
      expect(gameEngine.getCurrentState()).toBe(GameState.GAME_OVER);
      expect(gameEngine.getGhost().getIsAlive()).toBe(false);
    });

    test('should reset all game state when restarting from game over', () => {
      // Arrange: Set up game with some state
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Simulate some game progress
      const scoreSystem = gameEngine.getScoreSystem();
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      const initialScore = scoreSystem.getCurrentScore();
      
      // Move ghost away from starting position
      const ghost = gameEngine.getGhost();
      ghost.setPosition(200, 400);
      
      // Add some pipes
      const pipeManager = gameEngine.getPipeManager();
      // Simulate pipe generation by updating
      pipeManager.update(1.0);
      
      // Trigger game over
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test collision');
      
      // Act: Restart game
      gameEngine.forceStateTransition(GameState.PLAYING, 'restart from game over');
      
      // Assert: All state should be reset
      // Requirements: 6.2 - Reset all game state to initial values on restart
      expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
      
      // Requirements: 6.3 - Clear current score while preserving high score
      expect(scoreSystem.getCurrentScore()).toBe(0);
      expect(scoreSystem.getHighScore()).toBeGreaterThanOrEqual(initialScore);
      
      // Requirements: 6.5 - Return ghost to starting position on restart
      const ghostPosition = ghost.getPosition();
      expect(ghostPosition.x).toBe(testConfig.gameplay.startingPosition.x);
      expect(ghostPosition.y).toBe(testConfig.gameplay.startingPosition.y);
      expect(ghost.getIsAlive()).toBe(true);
      
      // Requirements: 6.4 - Clear all pipes and restart pipe generation
      expect(pipeManager.getPipeCount()).toBe(0);
    });

    test('should preserve high score across restarts', () => {
      // Arrange: Play a game and achieve a score
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      const scoreSystem = gameEngine.getScoreSystem();
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      
      // End game to finalize score
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test');
      const highScore = scoreSystem.getHighScore();
      
      // Act: Restart multiple times
      gameEngine.forceStateTransition(GameState.PLAYING, 'restart 1');
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test end 1');
      
      gameEngine.forceStateTransition(GameState.PLAYING, 'restart 2');
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test end 2');
      
      // Assert: High score should be preserved
      // Requirements: 6.3 - Clear current score while preserving high score
      expect(scoreSystem.getHighScore()).toBe(highScore);
      expect(scoreSystem.getCurrentScore()).toBe(0);
    });

    test('should handle restart input with delay', () => {
      // Arrange: Set up game over state
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test');
      
      // Mock Date.now to control timing
      const originalDateNow = Date.now;
      let mockTime = 1000;
      Date.now = jest.fn(() => mockTime);
      
      try {
        // Act: Try to restart immediately (should be blocked)
        const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
        
        // Simulate restart input immediately after game over
        mockTime = 1000; // Game over time
        gameEngine.forceStateTransition(GameState.GAME_OVER, 'test'); // Reset game over time
        
        // Try restart immediately (should be blocked by delay)
        mockTime = 1500; // Only 500ms later
        gameEngine['handleRestartInput'](); // Access private method for testing
        
        expect(gameEngine.getCurrentState()).toBe(GameState.GAME_OVER);
        expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Please wait'));
        
        // Act: Try restart after delay
        mockTime = 2100; // More than 1000ms later
        gameEngine['handleRestartInput']();
        
        // Assert: Should now allow restart
        expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
        
        consoleSpy.mockRestore();
      } finally {
        Date.now = originalDateNow;
      }
    });

    test('should reset ghost physics state on restart', () => {
      // Arrange: Start game and modify ghost physics
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      const ghost = gameEngine.getGhost();
      
      // Simulate ghost movement and physics
      ghost.jump(); // Apply jump force
      ghost.update(0.1); // Update physics
      
      const velocityBeforeRestart = ghost.getVelocity();
      expect(velocityBeforeRestart.y).not.toBe(0); // Should have some velocity
      
      // Trigger game over
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test');
      
      // Act: Restart game
      gameEngine.forceStateTransition(GameState.PLAYING, 'restart');
      
      // Assert: Ghost physics should be reset
      // Requirements: 6.5 - Return ghost to starting position on restart
      const velocityAfterRestart = ghost.getVelocity();
      expect(velocityAfterRestart.x).toBe(0);
      expect(velocityAfterRestart.y).toBe(0);
      expect(ghost.getIsAlive()).toBe(true);
    });

    test('should handle multiple restart cycles correctly', () => {
      // Test multiple game cycles to ensure state management is robust
      for (let cycle = 0; cycle < 3; cycle++) {
        // Start game
        gameEngine.forceStateTransition(GameState.PLAYING, `test cycle ${cycle}`);
        
        // Verify initial state
        expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
        expect(gameEngine.getScoreSystem().getCurrentScore()).toBe(0);
        expect(gameEngine.getGhost().getIsAlive()).toBe(true);
        expect(gameEngine.getPipeManager().getPipeCount()).toBe(0);
        
        // Simulate some gameplay
        gameEngine.getScoreSystem().incrementScore();
        
        // End game
        gameEngine.forceStateTransition(GameState.GAME_OVER, `test end cycle ${cycle}`);
        
        // Verify game over state
        expect(gameEngine.getCurrentState()).toBe(GameState.GAME_OVER);
        expect(gameEngine.getGhost().getIsAlive()).toBe(false);
      }
    });
  });

  describe('State Transitions', () => {
    test('should properly transition from menu to playing with reset', () => {
      // Arrange: Start in menu
      gameEngine.forceStateTransition(GameState.MENU, 'test');
      
      // Act: Start game from menu
      gameEngine.forceStateTransition(GameState.PLAYING, 'start from menu');
      
      // Assert: Should be in playing state with reset data
      expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
      expect(gameEngine.getScoreSystem().getCurrentScore()).toBe(0);
      expect(gameEngine.getGhost().getIsAlive()).toBe(true);
    });

    test('should handle pause and resume without reset', () => {
      // Arrange: Start game and make some progress
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      gameEngine.getScoreSystem().incrementScore();
      const scoreBeforePause = gameEngine.getScoreSystem().getCurrentScore();
      
      // Act: Pause and resume
      gameEngine.forceStateTransition(GameState.PAUSED, 'pause');
      expect(gameEngine.getCurrentState()).toBe(GameState.PAUSED);
      
      gameEngine.forceStateTransition(GameState.PLAYING, 'resume');
      
      // Assert: Score should be preserved (no reset on resume)
      expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
      expect(gameEngine.getScoreSystem().getCurrentScore()).toBe(scoreBeforePause);
    });
  });
});