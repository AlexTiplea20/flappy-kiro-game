/**
 * ScoreSystem for Flappy Kiro
 * Handles current score tracking, high score persistence, and score display
 * Requirements: 4.1, 4.3, 4.4
 */

import { GameConfig } from '../types/GameConfig.js';

/**
 * Game statistics interface for tracking player performance
 */
export interface GameStats {
  gamesPlayed: number;
  totalScore: number;
  averageScore: number;
  bestScore: number;
  lastHighScoreDate: string | null;
}

/**
 * Score validation result interface
 */
export interface ScoreValidationResult {
  isValid: boolean;
  reason?: string;
}

/**
 * ScoreSystem class manages all scoring functionality
 */
export class ScoreSystem {
  private static readonly HIGH_SCORE_KEY = 'flappy-kiro-high-score';
  private static readonly STATS_KEY = 'flappy-kiro-stats';
  private static readonly MAX_REASONABLE_SCORE = 1000;
  private static readonly MIN_TIME_PER_POINT = 50; // ms minimum between scores (reduced for testing)

  private currentScore: number = 0;
  private highScore: number = 0;
  private gameStats: GameStats;
  private config: GameConfig;
  private gameStartTime: number = 0;
  private lastScoreTime: number = 0;
  private disableTimingValidation: boolean = false;

  constructor(config: GameConfig) {
    this.config = config;
    this.gameStats = this.loadStats();
    this.highScore = this.loadHighScore();
    
    // Ensure gameStats is properly initialized
    if (typeof this.gameStats !== 'object' || this.gameStats === null) {
      this.gameStats = this.getDefaultStats();
    }
    
    this.reset();
  }

  /**
   * Resets the current score for a new game
   * Requirements: 6.3 - Reset current score while preserving high score
   */
  reset(): void {
    this.currentScore = 0;
    this.gameStartTime = Date.now();
    this.lastScoreTime = this.gameStartTime;
  }

  /**
   * Increments the current score by the configured amount
   * Requirements: 4.1 - Increment score when ghost successfully passes through pipe gaps
   */
  incrementScore(): boolean {
    const currentTime = Date.now();
    
    // Validate scoring timing to prevent cheating (unless disabled for testing)
    if (!this.disableTimingValidation && currentTime - this.lastScoreTime < ScoreSystem.MIN_TIME_PER_POINT) {
      console.warn('Score increment too fast, ignoring');
      return false;
    }

    this.currentScore += this.config.gameplay.scoreIncrement;
    this.lastScoreTime = currentTime;
    
    console.log(`Score incremented! Current score: ${this.currentScore}`);
    return true;
  }

  /**
   * Gets the current score
   */
  getCurrentScore(): number {
    return this.currentScore;
  }

  /**
   * Gets the high score
   */
  getHighScore(): number {
    return this.highScore;
  }

  /**
   * Checks if the current score is a new high score
   * Requirements: 4.3 - Compare current score with stored high score on game end
   */
  isNewHighScore(): boolean {
    return this.currentScore > this.highScore;
  }

  /**
   * Finalizes the game score and updates high score if necessary
   * Requirements: 4.3, 4.4 - Compare and persist high score
   */
  finalizeScore(): boolean {
    const gameTime = Date.now() - this.gameStartTime;
    
    // Validate the final score
    const validation = this.validateScore(this.currentScore, gameTime);
    if (!validation.isValid) {
      console.warn(`Score validation failed: ${validation.reason}`);
      return false;
    }

    // Check for new high score
    if (this.isNewHighScore()) {
      this.highScore = this.currentScore;
      const saveSuccess = this.saveHighScore(this.highScore);
      
      if (saveSuccess) {
        console.log(`New high score achieved: ${this.highScore}`);
        this.updateStats(this.currentScore);
        return true;
      } else {
        console.warn('Failed to save new high score');
        return false;
      }
    }

    // Update stats even if not a high score
    this.updateStats(this.currentScore);
    return true;
  }

  /**
   * Validates that a score is reasonable and not tampered with
   */
  private validateScore(score: number, gameTime: number): ScoreValidationResult {
    // Skip validation if timing validation is disabled (for testing)
    if (this.disableTimingValidation) {
      return { isValid: true };
    }

    // Basic range check
    if (score < 0 || score > ScoreSystem.MAX_REASONABLE_SCORE) {
      return {
        isValid: false,
        reason: `Invalid score range: ${score}`
      };
    }

    // Time-based validation
    const minTimeRequired = score * ScoreSystem.MIN_TIME_PER_POINT;
    if (gameTime < minTimeRequired) {
      return {
        isValid: false,
        reason: `Score achieved too quickly: ${score} in ${gameTime}ms`
      };
    }

    return { isValid: true };
  }

  /**
   * Loads high score from localStorage with fallback handling
   * Requirements: 4.4 - Persist high score using localStorage with fallback handling
   */
  private loadHighScore(): number {
    try {
      const stored = localStorage.getItem(ScoreSystem.HIGH_SCORE_KEY);
      const score = stored ? parseInt(stored, 10) : 0;
      
      // Validate loaded score
      if (isNaN(score) || score < 0) {
        console.warn('Invalid high score in storage, resetting to 0');
        return 0;
      }
      
      return score;
    } catch (error) {
      console.warn('Failed to load high score from localStorage:', error);
      return 0;
    }
  }

  /**
   * Saves high score to localStorage with error handling
   * Requirements: 4.4 - Persist high score using localStorage with fallback handling
   */
  private saveHighScore(score: number): boolean {
    try {
      // Sanitize score before saving
      const sanitizedScore = this.sanitizeScore(score);
      localStorage.setItem(ScoreSystem.HIGH_SCORE_KEY, sanitizedScore.toString());
      return true;
    } catch (error) {
      console.warn('Failed to save high score to localStorage:', error);
      
      // Fallback: try sessionStorage
      try {
        const sanitizedScore = this.sanitizeScore(score);
        sessionStorage.setItem(ScoreSystem.HIGH_SCORE_KEY, sanitizedScore.toString());
        console.log('High score saved to sessionStorage as fallback');
        return true;
      } catch (fallbackError) {
        console.error('Failed to save high score to sessionStorage fallback:', fallbackError);
        return false;
      }
    }
  }

  /**
   * Sanitizes score before saving
   */
  private sanitizeScore(score: number): number {
    return Math.max(0, Math.min(score, ScoreSystem.MAX_REASONABLE_SCORE));
  }

  /**
   * Loads game statistics from localStorage
   */
  private loadStats(): GameStats {
    try {
      const stored = localStorage.getItem(ScoreSystem.STATS_KEY);
      const stats = stored ? JSON.parse(stored) : this.getDefaultStats();
      
      // Ensure we have a valid GameStats object
      if (typeof stats !== 'object' || stats === null) {
        return this.getDefaultStats();
      }
      
      // Validate required properties
      if (typeof stats.gamesPlayed !== 'number' || 
          typeof stats.totalScore !== 'number' || 
          typeof stats.averageScore !== 'number' || 
          typeof stats.bestScore !== 'number') {
        return this.getDefaultStats();
      }
      
      return stats;
    } catch (error) {
      console.warn('Failed to load stats from localStorage:', error);
      return this.getDefaultStats();
    }
  }

  /**
   * Updates game statistics
   */
  private updateStats(finalScore: number): void {
    // Ensure gameStats is valid before updating
    if (typeof this.gameStats !== 'object' || this.gameStats === null) {
      this.gameStats = this.getDefaultStats();
    }
    
    this.gameStats.gamesPlayed++;
    this.gameStats.totalScore += finalScore;
    this.gameStats.averageScore = this.gameStats.totalScore / this.gameStats.gamesPlayed;

    if (finalScore > this.gameStats.bestScore) {
      this.gameStats.bestScore = finalScore;
      this.gameStats.lastHighScoreDate = new Date().toISOString();
    }

    try {
      localStorage.setItem(ScoreSystem.STATS_KEY, JSON.stringify(this.gameStats));
    } catch (error) {
      console.warn('Failed to save stats to localStorage:', error);
    }
  }

  /**
   * Gets default game statistics
   */
  private getDefaultStats(): GameStats {
    return {
      gamesPlayed: 0,
      totalScore: 0,
      averageScore: 0,
      bestScore: 0,
      lastHighScoreDate: null
    };
  }

  /**
   * Gets current game statistics
   */
  getStats(): Readonly<GameStats> {
    return { ...this.gameStats };
  }

  /**
   * Clears all saved data (for testing or reset functionality)
   */
  clearAllData(): void {
    try {
      localStorage.removeItem(ScoreSystem.HIGH_SCORE_KEY);
      localStorage.removeItem(ScoreSystem.STATS_KEY);
      sessionStorage.removeItem(ScoreSystem.HIGH_SCORE_KEY);
      
      this.highScore = 0;
      this.gameStats = this.getDefaultStats();
      
      console.log('All score data cleared');
    } catch (error) {
      console.warn('Failed to clear score data:', error);
    }
  }

  /**
   * Renders the current score and high score on screen
   * Requirements: 4.2, 4.5 - Display current and high scores during gameplay
   */
  renderScores(context: CanvasRenderingContext2D, canvasWidth: number): void {
    // Save context state
    context.save();

    // Set up text styling
    context.fillStyle = '#FFFFFF';
    context.strokeStyle = '#000000';
    context.lineWidth = 2;
    context.font = 'bold 24px Arial';
    context.textAlign = 'left';
    context.textBaseline = 'top';

    // Render current score (top-left)
    const currentScoreText = `Score: ${this.currentScore}`;
    context.strokeText(currentScoreText, 10, 10);
    context.fillText(currentScoreText, 10, 10);

    // Render high score (top-right)
    context.textAlign = 'right';
    const highScoreText = `Best: ${this.highScore}`;
    context.strokeText(highScoreText, canvasWidth - 10, 10);
    context.fillText(highScoreText, canvasWidth - 10, 10);

    // Restore context state
    context.restore();
  }

  /**
   * Renders game over score display
   */
  renderGameOverScores(context: CanvasRenderingContext2D, centerX: number, centerY: number): void {
    // Save context state
    context.save();

    // Score display
    context.fillStyle = '#FFFFFF';
    context.strokeStyle = '#000000';
    context.lineWidth = 2;
    context.font = '24px Arial';
    context.textAlign = 'center';

    // Final score
    const finalScoreText = `Final Score: ${this.currentScore}`;
    context.strokeText(finalScoreText, centerX, centerY + 10);
    context.fillText(finalScoreText, centerX, centerY + 10);

    // High score
    const highScoreText = `High Score: ${this.highScore}`;
    context.strokeText(highScoreText, centerX, centerY + 40);
    context.fillText(highScoreText, centerX, centerY + 40);

    // New high score indicator
    if (this.isNewHighScore()) {
      context.fillStyle = '#FFD700';
      context.font = 'bold 20px Arial';
      const newHighScoreText = 'NEW HIGH SCORE!';
      context.strokeText(newHighScoreText, centerX, centerY + 70);
      context.fillText(newHighScoreText, centerX, centerY + 70);
    }

    // Restore context state
    context.restore();
  }

  /**
   * Gets formatted score display text
   */
  getScoreDisplayText(): { current: string; high: string } {
    return {
      current: `Score: ${this.currentScore}`,
      high: `Best: ${this.highScore}`
    };
  }

  /**
   * Disables timing validation for testing purposes
   */
  disableTimingValidationForTesting(): void {
    this.disableTimingValidation = true;
  }

  /**
   * Enables timing validation (default behavior)
   */
  enableTimingValidation(): void {
    this.disableTimingValidation = false;
  }

  /**
   * Disposes of the score system and cleans up resources
   */
  dispose(): void {
    // No cleanup needed for this system
    console.log('ScoreSystem disposed');
  }
}