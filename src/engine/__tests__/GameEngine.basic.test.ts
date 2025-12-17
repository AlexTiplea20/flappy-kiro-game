/**
 * Basic tests for GameEngine class
 * Simple tests to verify core functionality
 */

import { GameEngine, GameState } from '../GameEngine';
import { DEFAULT_CONFIG } from '../../types/GameConfig';

// Mock canvas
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
    fillText: jest.fn(),
    strokeText: jest.fn(),
    createLinearGradient: jest.fn(() => ({
      addColorStop: jest.fn()
    })),
    imageSmoothingEnabled: false,
    textAlign: 'left',
    textBaseline: 'top'
  }))
} as any;

// Mock document
Object.defineProperty(document, 'addEventListener', {
  value: jest.fn()
});

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(() => null),
  setItem: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('GameEngine Basic Tests', () => {
  let gameEngine: GameEngine;
  
  beforeEach(() => {
    jest.clearAllMocks();
    gameEngine = new GameEngine(mockCanvas, DEFAULT_CONFIG);
  });
  
  afterEach(() => {
    if (gameEngine) {
      gameEngine.stop();
    }
  });
  
  it('should create GameEngine instance', () => {
    expect(gameEngine).toBeInstanceOf(GameEngine);
  });
  
  it('should initialize in LOADING state', () => {
    expect(gameEngine.getCurrentState()).toBe(GameState.LOADING);
  });
  
  it('should have initial game state data', () => {
    const gameData = gameEngine.getGameStateData();
    expect(gameData.currentScore).toBe(0);
    expect(gameData.highScore).toBe(0);
    expect(gameData.gameTime).toBe(0);
  });
  
  it('should set canvas dimensions', () => {
    expect(mockCanvas.width).toBe(DEFAULT_CONFIG.rendering.canvasWidth);
    expect(mockCanvas.height).toBe(DEFAULT_CONFIG.rendering.canvasHeight);
  });
});