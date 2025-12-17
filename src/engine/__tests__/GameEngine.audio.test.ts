/**
 * Tests for GameEngine audio integration
 * Validates that audio plays correctly during game events
 */

import { GameEngine, GameState } from '../GameEngine';
import { GameConfig } from '../../types/GameConfig';


// Mock canvas
class MockCanvas {
  public width = 800;
  public height = 600;
  public style = {
    width: '',
    height: '',
    position: '',
    top: '',
    left: '',
    zIndex: '',
    display: '',
    backgroundColor: ''
  };
  
  addEventListener = jest.fn();
  removeEventListener = jest.fn();
  
  getContext() {
    return {
      clearRect: jest.fn(),
      fillRect: jest.fn(),
      drawImage: jest.fn(),
      save: jest.fn(),
      restore: jest.fn(),
      translate: jest.fn(),
      rotate: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      stroke: jest.fn(),
      strokeRect: jest.fn(),
      fillText: jest.fn(),
      strokeText: jest.fn(),
      createLinearGradient: jest.fn(() => ({
        addColorStop: jest.fn()
      })),
      setLineDash: jest.fn(),
      // Add missing properties
      fillStyle: '#000000',
      strokeStyle: '#000000',
      lineWidth: 1,
      font: '12px Arial',
      textAlign: 'left',
      textBaseline: 'top',
      imageSmoothingEnabled: true
    };
  }
}

// Mock Image
class MockImage {
  public width = 32;
  public height = 32;
  public complete = true;
  public src = '';
  public onload: (() => void) | null = null;
  public onerror: (() => void) | null = null;
}

// Mock Audio
class MockAudio {
  public duration = 0.1;
  public volume = 1.0;
  public paused = true;
  public ended = false;
  public currentTime = 0;
  public playbackRate = 1.0;
  public loop = false;
  public preload = 'auto';
  public readyState = 4; // HAVE_ENOUGH_DATA

  public play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }

  public pause(): void {
    this.paused = true;
  }

  public load(): void {
    // Mock load
  }

  public cloneNode(): MockAudio {
    return new MockAudio();
  }

  public addEventListener(event: string, callback: () => void): void {
    if (event === 'canplay' && this.readyState >= 3) {
      setTimeout(callback, 0);
    }
  }

  public removeEventListener(): void {
    // Mock remove
  }
}

// Mock global objects
(global as any).Image = MockImage;
(global as any).Audio = MockAudio;
(global as any).HTMLCanvasElement = MockCanvas;
(global as any).HTMLImageElement = MockImage;
(global as any).HTMLAudioElement = MockAudio;

// Mock fetch for configuration loading
(global as any).fetch = jest.fn(() =>
  Promise.resolve({
    ok: false,
    status: 404,
    json: () => Promise.resolve({})
  })
);

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(() => null),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};
(global as any).localStorage = localStorageMock;

describe('GameEngine Audio Integration', () => {
  let gameEngine: GameEngine;
  let canvas: MockCanvas;
  let config: GameConfig;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);

    // Create mock canvas
    canvas = new MockCanvas();

    // Create test configuration
    config = {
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

    // Create game engine
    gameEngine = new GameEngine(canvas as any, config);
  });

  afterEach(() => {
    if (gameEngine) {
      gameEngine.dispose();
    }
  });

  describe('audio manager integration', () => {
    it('should have no audio manager initially', () => {
      const audioManager = gameEngine.getAudioManager();
      expect(audioManager).toBeNull();
    });

    it('should have access to audio manager after asset manager is set', () => {
      // Create a mock asset manager with audio manager
      const mockAudioManager = {
        hasAudio: jest.fn().mockReturnValue(true),
        playSound: jest.fn().mockReturnValue(true),
        setMasterVolume: jest.fn(),
        getMasterVolume: jest.fn().mockReturnValue(1.0),
        mute: jest.fn(),
        unmute: jest.fn(),
        isMuted: jest.fn().mockReturnValue(false),
        clear: jest.fn()
      };

      const mockAssetManager = {
        getAudioManager: jest.fn().mockReturnValue(mockAudioManager),
        getSpriteManager: jest.fn().mockReturnValue({
          hasSprite: jest.fn().mockReturnValue(false)
        })
      };

      gameEngine.setAssetManager(mockAssetManager as any);
      
      const audioManager = gameEngine.getAudioManager();
      expect(audioManager).toBeDefined();
      expect(audioManager).not.toBeNull();
    });
  });

  describe('jump sound integration', () => {
    it('should play jump sound when ghost jumps during gameplay', () => {
      // Create a mock audio manager
      const mockAudioManager = {
        hasAudio: jest.fn().mockReturnValue(true),
        playSound: jest.fn().mockReturnValue(true),
        setMasterVolume: jest.fn(),
        getMasterVolume: jest.fn().mockReturnValue(1.0),
        mute: jest.fn(),
        unmute: jest.fn(),
        isMuted: jest.fn().mockReturnValue(false),
        clear: jest.fn()
      };

      const mockAssetManager = {
        getAudioManager: jest.fn().mockReturnValue(mockAudioManager),
        getSpriteManager: jest.fn().mockReturnValue({
          hasSprite: jest.fn().mockReturnValue(false)
        })
      };

      gameEngine.setAssetManager(mockAssetManager as any);
      
      // Set game to playing state
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Simulate jump input by calling the private handleInput method
      const inputManager = gameEngine.getInputManager();
      (inputManager as any).handleInput('jump', Date.now());
      
      // Verify jump sound was played
      expect(mockAudioManager.playSound).toHaveBeenCalledWith('jump', { volume: 0.7 });
    });

  });

  describe('game over sound integration', () => {
    it('should play game over sound when collision occurs', () => {
      // Create a mock audio manager
      const mockAudioManager = {
        hasAudio: jest.fn().mockReturnValue(true),
        playSound: jest.fn().mockReturnValue(true),
        setMasterVolume: jest.fn(),
        getMasterVolume: jest.fn().mockReturnValue(1.0),
        mute: jest.fn(),
        unmute: jest.fn(),
        isMuted: jest.fn().mockReturnValue(false),
        clear: jest.fn()
      };

      const mockAssetManager = {
        getAudioManager: jest.fn().mockReturnValue(mockAudioManager),
        getSpriteManager: jest.fn().mockReturnValue({
          hasSprite: jest.fn().mockReturnValue(false)
        })
      };

      gameEngine.setAssetManager(mockAssetManager as any);
      
      // Set game to playing state
      gameEngine.forceStateTransition(GameState.PLAYING, 'test');
      
      // Move ghost to boundary to trigger collision
      const ghost = gameEngine.getGhost();
      ghost.setPosition(150, -10); // Above screen boundary
      
      // Update game to trigger collision detection
      gameEngine['update'](0.016); // 16ms frame
      
      // Verify game over sound was played
      expect(mockAudioManager.playSound).toHaveBeenCalledWith('gameOver', { volume: 0.9 });
      
      // Verify game state changed to game over
      expect(gameEngine.getCurrentState()).toBe(GameState.GAME_OVER);
    });
  });

  describe('audio fallback behavior', () => {
    it('should handle missing audio gracefully', () => {
      // Engine without asset manager should not throw when trying to play sounds
      expect(() => {
        gameEngine.forceStateTransition(GameState.PLAYING, 'test');
        const inputManager = gameEngine.getInputManager();
        (inputManager as any).handleInput('jump', Date.now());
      }).not.toThrow();
    });
  });


});