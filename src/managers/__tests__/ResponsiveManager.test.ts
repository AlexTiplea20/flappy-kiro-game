/**
 * ResponsiveManager tests
 * Tests responsive design and browser compatibility functionality
 * Requirements: 7.1, 7.2, 7.5 - Browser compatibility, responsive scaling, memory management
 */

import { ResponsiveManager } from '../ResponsiveManager';
import { GameConfig } from '../../types/GameConfig';

// Mock canvas and context for testing
const createMockCanvas = () => {
  const canvas = {
    width: 800,
    height: 600,
    style: { width: '800px', height: '600px' },
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
    getBoundingClientRect: jest.fn(() => ({
      left: 0,
      top: 0,
      width: 800,
      height: 600
    })),
    parentElement: null,
    getContext: jest.fn(() => null) // Return null to simulate test environment
  } as any;
  
  return canvas;
};

const createMockContext = () => ({
  scale: jest.fn(),
  clearRect: jest.fn(),
  drawImage: jest.fn()
} as any);

const createTestConfig = (): GameConfig => ({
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
    width: 80,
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
});

describe('ResponsiveManager', () => {
  let canvas: HTMLCanvasElement;
  let context: CanvasRenderingContext2D;
  let config: GameConfig;
  let responsiveManager: ResponsiveManager;

  beforeEach(() => {
    canvas = createMockCanvas();
    context = createMockContext();
    config = createTestConfig();
    
    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (responsiveManager) {
      responsiveManager.dispose();
    }
  });

  describe('initialization', () => {
    it('should initialize with correct configuration', () => {
      expect(() => {
        responsiveManager = new ResponsiveManager(canvas, context, config);
      }).not.toThrow();
      
      expect(responsiveManager).toBeDefined();
      expect(responsiveManager.getScaleInfo()).toBeDefined();
      expect(responsiveManager.getViewportInfo()).toBeDefined();
    });

    it('should check browser compatibility on initialization', () => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
      
      const browserSupport = responsiveManager.getBrowserSupport();
      expect(browserSupport).toHaveProperty('canvas2d');
      expect(browserSupport).toHaveProperty('requestAnimationFrame');
      expect(browserSupport).toHaveProperty('devicePixelRatio');
      expect(browserSupport).toHaveProperty('resizeObserver');
    });

    it('should set up responsive handling', () => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
      
      // Should have initialized properly
      expect(responsiveManager).toBeDefined();
      expect(responsiveManager.getBrowserSupport()).toBeDefined();
    });
  });

  describe('coordinate conversion', () => {
    beforeEach(() => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
    });

    it('should convert screen coordinates to game coordinates', () => {
      const screenCoords = { x: 400, y: 300 };
      const gameCoords = responsiveManager.screenToGameCoordinates(screenCoords.x, screenCoords.y);
      
      expect(gameCoords).toHaveProperty('x');
      expect(gameCoords).toHaveProperty('y');
      expect(typeof gameCoords.x).toBe('number');
      expect(typeof gameCoords.y).toBe('number');
    });

    it('should convert game coordinates to screen coordinates', () => {
      const gameCoords = { x: 200, y: 150 };
      const screenCoords = responsiveManager.gameToScreenCoordinates(gameCoords.x, gameCoords.y);
      
      expect(screenCoords).toHaveProperty('x');
      expect(screenCoords).toHaveProperty('y');
      expect(typeof screenCoords.x).toBe('number');
      expect(typeof screenCoords.y).toBe('number');
    });

    it('should maintain coordinate consistency in round-trip conversion', () => {
      const originalGame = { x: 100, y: 200 };
      
      // Convert game -> screen -> game
      const screen = responsiveManager.gameToScreenCoordinates(originalGame.x, originalGame.y);
      const backToGame = responsiveManager.screenToGameCoordinates(screen.x, screen.y);
      
      // Should be approximately equal (allowing for floating point precision)
      expect(Math.abs(backToGame.x - originalGame.x)).toBeLessThan(1);
      expect(Math.abs(backToGame.y - originalGame.y)).toBeLessThan(1);
    });
  });

  describe('device detection', () => {
    beforeEach(() => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
    });

    it('should detect mobile devices', () => {
      const isMobile = responsiveManager.isMobile();
      expect(typeof isMobile).toBe('boolean');
    });

    it('should detect touch capability', () => {
      const isTouchEnabled = responsiveManager.isTouchEnabled();
      expect(typeof isTouchEnabled).toBe('boolean');
    });
  });

  describe('performance information', () => {
    beforeEach(() => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
    });

    it('should provide performance information', () => {
      const perfInfo = responsiveManager.getPerformanceInfo();
      
      expect(perfInfo).toHaveProperty('isLowPowerMode');
      expect(perfInfo).toHaveProperty('recommendedFrameRate');
      expect(typeof perfInfo.isLowPowerMode).toBe('boolean');
      expect(typeof perfInfo.recommendedFrameRate).toBe('number');
      expect(perfInfo.recommendedFrameRate).toBeGreaterThan(0);
    });

    it('should recommend appropriate frame rates', () => {
      const perfInfo = responsiveManager.getPerformanceInfo();
      
      // Should recommend either 30 or 60 FPS
      expect([30, 60]).toContain(perfInfo.recommendedFrameRate);
    });
  });

  describe('configuration updates', () => {
    beforeEach(() => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
    });

    it('should allow responsive configuration updates', () => {
      const newConfig = {
        targetAspectRatio: 16/9,
        minWidth: 320,
        maxWidth: 1920
      };
      
      expect(() => {
        responsiveManager.updateResponsiveConfig(newConfig);
      }).not.toThrow();
    });

    it('should force resize when requested', () => {
      expect(() => {
        responsiveManager.forceResize();
      }).not.toThrow();
    });
  });

  describe('cleanup', () => {
    it('should dispose properly', () => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
      
      expect(() => {
        responsiveManager.dispose();
      }).not.toThrow();
      
      // Should have disposed properly
      expect(responsiveManager).toBeDefined();
    });
  });

  describe('browser compatibility', () => {
    it('should handle canvas context errors gracefully', () => {
      // Mock document.createElement to return a canvas that fails getContext
      const originalCreateElement = document.createElement;
      document.createElement = jest.fn((tagName: string) => {
        if (tagName === 'canvas') {
          return {
            getContext: () => {
              throw new Error('Canvas not supported');
            }
          } as any;
        }
        return originalCreateElement.call(document, tagName);
      });
      
      expect(() => {
        responsiveManager = new ResponsiveManager(canvas, context, config);
      }).not.toThrow();
      
      const browserSupport = responsiveManager.getBrowserSupport();
      expect(browserSupport.canvas2d).toBe(false);
      
      // Restore original createElement
      document.createElement = originalCreateElement;
    });

    it('should initialize even with limited browser support', () => {
      expect(() => {
        responsiveManager = new ResponsiveManager(canvas, context, config);
      }).not.toThrow();
      
      // Should still provide basic functionality
      expect(responsiveManager.getScaleInfo()).toBeDefined();
      expect(responsiveManager.getViewportInfo()).toBeDefined();
    });
  });

  describe('Requirements validation', () => {
    beforeEach(() => {
      responsiveManager = new ResponsiveManager(canvas, context, config);
    });

    // Requirements: 7.1 - Cross-browser compatibility with HTML5 Canvas API
    it('should ensure cross-browser compatibility', () => {
      const browserSupport = responsiveManager.getBrowserSupport();
      
      // Should check all required browser features
      expect(browserSupport).toHaveProperty('canvas2d');
      expect(browserSupport).toHaveProperty('requestAnimationFrame');
      expect(browserSupport).toHaveProperty('devicePixelRatio');
      expect(browserSupport).toHaveProperty('resizeObserver');
    });

    // Requirements: 7.2 - Handle browser window resize events properly
    it('should handle resize events properly', () => {
      // Should provide coordinate conversion for different screen sizes
      const coords = responsiveManager.screenToGameCoordinates(100, 100);
      expect(coords).toHaveProperty('x');
      expect(coords).toHaveProperty('y');
      
      // Should handle resize properly
      expect(() => {
        (responsiveManager as any).handleResize();
      }).not.toThrow();
    });

    // Requirements: 7.5 - Optimize memory usage and prevent browser slowdown
    it('should optimize memory usage', () => {
      // Should provide performance information
      const perfInfo = responsiveManager.getPerformanceInfo();
      expect(perfInfo.isLowPowerMode).toBeDefined();
      expect(perfInfo.recommendedFrameRate).toBeDefined();
      
      // Should handle visibility changes for optimization
      expect(() => {
        (responsiveManager as any).handleVisibilityChange();
      }).not.toThrow();
      
      // Should clean up properly
      responsiveManager.dispose();
      expect(responsiveManager).toBeDefined();
    });
  });
});