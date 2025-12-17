/**
 * Integration tests for GameEngine with Ghost physics
 * Tests the integration between GameEngine, Ghost, and input handling
 */

import { GameEngine, GameState } from '../GameEngine';
import { DEFAULT_CONFIG } from '../../types/GameConfig';
import { InputType } from '../../managers/InputManager';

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
    strokeRect: jest.fn(),
    beginPath: jest.fn(),
    arc: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    drawImage: jest.fn(),
    save: jest.fn(),
    restore: jest.fn(),
    translate: jest.fn(),
    rotate: jest.fn(),
    createLinearGradient: jest.fn(() => ({
      addColorStop: jest.fn()
    })),
    setLineDash: jest.fn(),
    strokeText: jest.fn(),
    fillText: jest.fn()
  }))
} as any;

// Mock document methods
Object.defineProperty(document, 'addEventListener', {
  value: jest.fn(),
  writable: true
});

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(() => '0'),
  setItem: jest.fn(),
  removeItem: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true
});

describe('GameEngine Ghost Integration', () => {
  let gameEngine: GameEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    gameEngine = new GameEngine(mockCanvas, DEFAULT_CONFIG);
  });

  afterEach(() => {
    gameEngine.dispose();
  });

  describe('ghost integration', () => {
    it('should initialize with a ghost instance', () => {
      const ghost = gameEngine.getGhost();
      expect(ghost).toBeDefined();
      expect(ghost.getIsAlive()).toBe(true);
    });

    it('should reset ghost when starting new game from game over', () => {
      const ghost = gameEngine.getGhost();
      
      // Go to game over state first
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test');
      
      // Kill the ghost and modify its state
      ghost.kill();
      ghost.setPosition(200, 500); // Move to different position
      expect(ghost.getIsAlive()).toBe(false);
      
      // Start new game from game over (should reset ghost)
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Ghost should be alive and reset
      expect(ghost.getIsAlive()).toBe(true);
      // Position should be close to starting position (allowing for small physics updates)
      const position = ghost.getPosition();
      expect(position.x).toBeCloseTo(DEFAULT_CONFIG.gameplay.startingPosition.x, 0);
      expect(position.y).toBeCloseTo(DEFAULT_CONFIG.gameplay.startingPosition.y, 0);
    });

    it('should transition to game over when ghost hits boundaries', () => {
      // Start playing state first
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Force ghost to ground level - use the collision radius to ensure collision
      // Ground boundary is at y=590 (600-10), ghost collision radius is 18
      // So ghost center at y=590+18 = 608 should definitely collide
      const ghost = gameEngine.getGhost();
      ghost.setPosition(150, 608); // Ghost center well into collision zone
      
      // Verify the ghost position was set correctly
      expect(ghost.getPosition().y).toBe(608);
      
      // Verify the collision bounds
      const collisionBounds = ghost.getCollisionBounds();
      expect(collisionBounds.center.y).toBe(608);
      
      // Update game engine (should detect collision)
      gameEngine['update'](1/60);
      
      // Should transition to game over
      expect(gameEngine.getCurrentState()).toBe(GameState.GAME_OVER);
      expect(ghost.getIsAlive()).toBe(false);
    });

    it('should handle ghost physics during gameplay', () => {
      const ghost = gameEngine.getGhost();
      const initialY = ghost.getPosition().y;
      
      // Start playing state
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Update multiple frames
      for (let i = 0; i < 10; i++) {
        gameEngine['update'](1/60);
      }
      
      // Ghost should have fallen due to gravity
      const newY = ghost.getPosition().y;
      expect(newY).toBeGreaterThan(initialY);
    });
  });

  describe('input manager integration', () => {
    it('should have input manager instance', () => {
      const inputManager = gameEngine.getInputManager();
      expect(inputManager).toBeDefined();
      expect(inputManager.getEnabled()).toBe(true);
    });

    it('should handle jump input during playing state', () => {
      const ghost = gameEngine.getGhost();
      
      // Start playing state
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Let ghost fall a bit
      ghost.update(1/60, false);
      const velocityBeforeJump = ghost.getVelocity().y;
      
      // Simulate jump input through input manager
      const inputManager = gameEngine.getInputManager();
      inputManager['handleInput'](InputType.JUMP, Date.now());
      
      // Update game to process input
      gameEngine['update'](1/60);
      
      const velocityAfterJump = ghost.getVelocity().y;
      expect(velocityAfterJump).toBeLessThan(velocityBeforeJump);
    });
  });

  describe('state transitions', () => {
    it('should properly handle menu to playing transition', () => {
      // Start in menu state
      gameEngine.forceStateTransition(GameState.MENU, 'test');
      expect(gameEngine.getCurrentState()).toBe(GameState.MENU);
      
      // Transition to playing
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
      
      // Ghost should be alive and at starting position
      const ghost = gameEngine.getGhost();
      expect(ghost.getIsAlive()).toBe(true);
      expect(ghost.getPosition().x).toBe(DEFAULT_CONFIG.gameplay.startingPosition.x);
      expect(ghost.getPosition().y).toBe(DEFAULT_CONFIG.gameplay.startingPosition.y);
    });

    it('should handle game over to playing transition', () => {
      const ghost = gameEngine.getGhost();
      
      // Kill ghost and go to game over
      ghost.kill();
      gameEngine.forceStateTransition(GameState.GAME_OVER, 'test');
      expect(ghost.getIsAlive()).toBe(false);
      
      // Restart game
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Ghost should be alive again
      expect(ghost.getIsAlive()).toBe(true);
      expect(gameEngine.getCurrentState()).toBe(GameState.PLAYING);
    });
  });
});