/**
 * Tests for ScoreSystem
 * Validates scoring functionality, high score persistence, and score display
 */

import { ScoreSystem } from '../ScoreSystem';
import { DEFAULT_CONFIG } from '../../types/GameConfig';

// Mock localStorage for testing
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('ScoreSystem', () => {
  let scoreSystem: ScoreSystem;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorageMock.clear();
    scoreSystem = new ScoreSystem(DEFAULT_CONFIG);
  });

  afterEach(() => {
    scoreSystem.dispose();
  });

  describe('Score Management', () => {
    it('should initialize with zero current score', () => {
      expect(scoreSystem.getCurrentScore()).toBe(0);
    });

    it('should increment score correctly', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      const success = scoreSystem.incrementScore();
      
      expect(success).toBe(true);
      expect(scoreSystem.getCurrentScore()).toBe(DEFAULT_CONFIG.gameplay.scoreIncrement);
    });

    it('should increment score multiple times', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      
      expect(scoreSystem.getCurrentScore()).toBe(DEFAULT_CONFIG.gameplay.scoreIncrement * 3);
    });

    it('should reset current score', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      scoreSystem.incrementScore();
      expect(scoreSystem.getCurrentScore()).toBeGreaterThan(0);
      
      scoreSystem.reset();
      expect(scoreSystem.getCurrentScore()).toBe(0);
    });
  });

  describe('High Score Management', () => {
    it('should initialize with zero high score when no saved data', () => {
      expect(scoreSystem.getHighScore()).toBe(0);
    });

    it('should detect new high score', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      // Set current score higher than high score
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      
      expect(scoreSystem.isNewHighScore()).toBe(true);
    });

    it('should not detect new high score when current is lower', () => {
      // Set a high score first
      localStorageMock.setItem('flappy-kiro-high-score', '10');
      const scoreSystemWithHighScore = new ScoreSystem(DEFAULT_CONFIG);
      scoreSystemWithHighScore.disableTimingValidationForTesting();
      
      // Current score is 0, high score is 10
      expect(scoreSystemWithHighScore.isNewHighScore()).toBe(false);
      
      scoreSystemWithHighScore.dispose();
    });

    it('should finalize and save new high score', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      // Increment score
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      
      const success = scoreSystem.finalizeScore();
      
      expect(success).toBe(true);
      expect(scoreSystem.getHighScore()).toBe(scoreSystem.getCurrentScore());
      
      // Verify it was saved to localStorage
      const savedHighScore = localStorageMock.getItem('flappy-kiro-high-score');
      expect(savedHighScore).toBe(scoreSystem.getCurrentScore().toString());
    });

    it('should load existing high score from localStorage', () => {
      const existingHighScore = 42;
      localStorageMock.setItem('flappy-kiro-high-score', existingHighScore.toString());
      
      const newScoreSystem = new ScoreSystem(DEFAULT_CONFIG);
      
      expect(newScoreSystem.getHighScore()).toBe(existingHighScore);
      
      newScoreSystem.dispose();
    });
  });

  describe('Score Validation', () => {
    it('should prevent rapid score increments with timing validation enabled', async () => {
      // Timing validation is enabled by default
      // Wait a bit first to ensure we're not blocked by constructor timing
      await new Promise(resolve => setTimeout(resolve, 60));
      
      const firstIncrement = scoreSystem.incrementScore();
      const secondIncrement = scoreSystem.incrementScore(); // Should be blocked due to timing
      
      expect(firstIncrement).toBe(true);
      expect(secondIncrement).toBe(false);
      expect(scoreSystem.getCurrentScore()).toBe(DEFAULT_CONFIG.gameplay.scoreIncrement);
    });

    it('should allow rapid increments when timing validation is disabled', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      const firstIncrement = scoreSystem.incrementScore();
      const secondIncrement = scoreSystem.incrementScore();
      
      expect(firstIncrement).toBe(true);
      expect(secondIncrement).toBe(true);
      expect(scoreSystem.getCurrentScore()).toBe(DEFAULT_CONFIG.gameplay.scoreIncrement * 2);
    });
  });

  describe('Game Statistics', () => {
    it('should initialize with default stats', () => {
      const stats = scoreSystem.getStats();
      
      expect(stats.gamesPlayed).toBe(0);
      expect(stats.totalScore).toBe(0);
      expect(stats.averageScore).toBe(0);
      expect(stats.bestScore).toBe(0);
      expect(stats.lastHighScoreDate).toBeNull();
    });

    it('should update stats when finalizing score', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      // Play a game
      scoreSystem.incrementScore();
      scoreSystem.incrementScore();
      const finalScore = scoreSystem.getCurrentScore();
      
      scoreSystem.finalizeScore();
      
      const stats = scoreSystem.getStats();
      expect(stats.gamesPlayed).toBe(1);
      expect(stats.totalScore).toBe(finalScore);
      expect(stats.averageScore).toBe(finalScore);
      expect(stats.bestScore).toBe(finalScore);
      expect(stats.lastHighScoreDate).toBeTruthy();
    });
  });

  describe('Score Display', () => {
    it('should provide formatted score display text', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      scoreSystem.incrementScore();
      const currentScore = scoreSystem.getCurrentScore();
      const highScore = scoreSystem.getHighScore();
      
      const displayText = scoreSystem.getScoreDisplayText();
      
      expect(displayText.current).toBe(`Score: ${currentScore}`);
      expect(displayText.high).toBe(`Best: ${highScore}`);
    });
  });

  describe('Data Management', () => {
    it('should clear all saved data', () => {
      scoreSystem.disableTimingValidationForTesting();
      
      // Set up some data
      scoreSystem.incrementScore();
      scoreSystem.finalizeScore();
      
      // Verify data exists
      expect(scoreSystem.getHighScore()).toBeGreaterThan(0);
      expect(scoreSystem.getStats().gamesPlayed).toBeGreaterThan(0);
      
      // Clear all data
      scoreSystem.clearAllData();
      
      // Verify data is cleared
      expect(scoreSystem.getHighScore()).toBe(0);
      expect(scoreSystem.getStats().gamesPlayed).toBe(0);
    });

    it('should handle localStorage errors gracefully', () => {
      // Mock both localStorage and sessionStorage to throw errors
      const originalSetItem = localStorageMock.setItem;
      const originalSessionStorage = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
      
      localStorageMock.setItem = () => {
        throw new Error('Storage quota exceeded');
      };
      
      // Mock sessionStorage to also fail
      Object.defineProperty(window, 'sessionStorage', {
        value: {
          setItem: () => {
            throw new Error('Session storage also failed');
          }
        }
      });
      
      scoreSystem.disableTimingValidationForTesting();
      scoreSystem.incrementScore();
      
      // Should not throw error, should return false when both storages fail
      const success = scoreSystem.finalizeScore();
      expect(success).toBe(false);
      
      // Restore original methods
      localStorageMock.setItem = originalSetItem;
      if (originalSessionStorage) {
        Object.defineProperty(window, 'sessionStorage', originalSessionStorage);
      }
    });
  });

  describe('Canvas Rendering', () => {
    it('should provide score display text for rendering', () => {
      scoreSystem.disableTimingValidationForTesting();
      scoreSystem.incrementScore();
      
      const displayText = scoreSystem.getScoreDisplayText();
      
      expect(displayText.current).toContain('Score:');
      expect(displayText.high).toContain('Best:');
    });
  });
});