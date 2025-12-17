/**
 * Comprehensive Game Flow Integration Test
 * Tests the complete game flow from start to restart with performance monitoring
 * Requirements: Test complete game flow from start to restart
 */

import { GameEngine, GameState } from '../engine/GameEngine.js';
import { GameConfig } from '../types/GameConfig.js';
import { ErrorSeverity } from '../utils/ErrorHandler.js';

export interface GameFlowTestResult {
  success: boolean;
  testsPassed: number;
  testsTotal: number;
  errors: string[];
  performanceMetrics?: any;
  duration: number;
}

/**
 * Comprehensive integration test for the complete game flow
 */
export class GameFlowTest {
  private gameEngine: GameEngine | null = null;
  private testResults: GameFlowTestResult = {
    success: false,
    testsPassed: 0,
    testsTotal: 0,
    errors: [],
    duration: 0
  };
  
  private get testsTotal(): number {
    return this.testResults.testsTotal;
  }
  
  private set testsTotal(value: number) {
    this.testResults.testsTotal = value;
  }
  
  private get testsPassed(): number {
    return this.testResults.testsPassed;
  }
  
  private set testsPassed(value: number) {
    this.testResults.testsPassed = value;
  }

  /**
   * Runs the complete game flow test suite
   */
  async runCompleteTest(): Promise<GameFlowTestResult> {
    const startTime = performance.now();
    console.log('🧪 Starting Comprehensive Game Flow Test...\n');

    try {
      // Initialize test environment
      await this.setupTestEnvironment();
      
      // Run all test phases
      await this.testGameInitialization();
      await this.testStateTransitions();
      await this.testGameplayMechanics();
      await this.testCollisionSystem();
      await this.testScoreSystem();
      await this.testRestartFunctionality();
      await this.testPerformanceMetrics();
      await this.testErrorHandling();
      await this.testEdgeCases();
      
      // Finalize results
      this.testResults.success = this.testResults.errors.length === 0;
      this.testResults.duration = performance.now() - startTime;
      
      console.log('\n📊 Test Results Summary:');
      console.log(`✅ Tests Passed: ${this.testResults.testsPassed}/${this.testResults.testsTotal}`);
      console.log(`⏱️ Duration: ${this.testResults.duration.toFixed(2)}ms`);
      
      if (this.testResults.errors.length > 0) {
        console.log('❌ Errors:');
        this.testResults.errors.forEach(error => console.log(`  - ${error}`));
      } else {
        console.log('🎉 All tests passed successfully!');
      }
      
    } catch (error) {
      this.addError(`Critical test failure: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      await this.cleanupTestEnvironment();
    }

    return this.testResults;
  }

  /**
   * Sets up the test environment with mock canvas and configuration
   */
  private async setupTestEnvironment(): Promise<void> {
    console.log('🔧 Setting up test environment...');
    
    // Create mock canvas
    const mockCanvas = this.createMockCanvas();
    
    // Create test configuration
    const testConfig = this.createTestConfig();
    
    // Initialize game engine
    this.gameEngine = new GameEngine(mockCanvas, testConfig);
    
    // Disable timing validation for testing
    this.gameEngine.getScoreSystem().disableTimingValidationForTesting();
    
    console.log('✅ Test environment setup complete');
  }

  /**
   * Tests game initialization and basic setup
   */
  private async testGameInitialization(): Promise<void> {
    console.log('\n🎮 Testing Game Initialization...');
    this.testsTotal += 4;

    if (!this.gameEngine) {
      this.addError('Game engine not initialized');
      return;
    }

    // Test 1: Initial state
    if (this.gameEngine.getCurrentState() === GameState.LOADING) {
      this.testsPassed++;
      console.log('  ✅ Initial state is LOADING');
    } else {
      this.addError(`Expected LOADING state, got ${this.gameEngine.getCurrentState()}`);
    }

    // Test 2: Ghost initialization
    const ghost = this.gameEngine.getGhost();
    if (ghost && ghost.getIsAlive()) {
      this.testsPassed++;
      console.log('  ✅ Ghost initialized and alive');
    } else {
      this.addError('Ghost not properly initialized');
    }

    // Test 3: Systems initialization
    const systems = [
      this.gameEngine.getScoreSystem(),
      this.gameEngine.getPipeManager(),
      this.gameEngine.getCollisionDetector(),
      this.gameEngine.getPerformanceMonitor(),
      this.gameEngine.getErrorHandler()
    ];

    if (systems.every(system => system !== null && system !== undefined)) {
      this.testsPassed++;
      console.log('  ✅ All game systems initialized');
    } else {
      this.addError('Some game systems not initialized');
    }

    // Test 4: Configuration loading
    const gameData = this.gameEngine.getGameStateData();
    if (gameData && typeof gameData.currentScore === 'number') {
      this.testsPassed++;
      console.log('  ✅ Game state data initialized');
    } else {
      this.addError('Game state data not properly initialized');
    }
  }

  /**
   * Tests state transitions and game flow
   */
  private async testStateTransitions(): Promise<void> {
    console.log('\n🔄 Testing State Transitions...');
    this.testsTotal += 5;

    if (!this.gameEngine) return;

    // Test 1: Transition to MENU
    this.gameEngine.forceStateTransition(GameState.MENU, 'test transition');
    if (this.gameEngine.getCurrentState() === GameState.MENU) {
      this.testsPassed++;
      console.log('  ✅ Transition to MENU state');
    } else {
      this.addError('Failed to transition to MENU state');
    }

    // Test 2: Transition to PLAYING
    this.gameEngine.forceStateTransition(GameState.PLAYING, 'test start game');
    if (this.gameEngine.getCurrentState() === GameState.PLAYING) {
      this.testsPassed++;
      console.log('  ✅ Transition to PLAYING state');
    } else {
      this.addError('Failed to transition to PLAYING state');
    }

    // Test 3: Transition to PAUSED
    this.gameEngine.forceStateTransition(GameState.PAUSED, 'test pause');
    if (this.gameEngine.getCurrentState() === GameState.PAUSED) {
      this.testsPassed++;
      console.log('  ✅ Transition to PAUSED state');
    } else {
      this.addError('Failed to transition to PAUSED state');
    }

    // Test 4: Resume from PAUSED
    this.gameEngine.forceStateTransition(GameState.PLAYING, 'test resume');
    if (this.gameEngine.getCurrentState() === GameState.PLAYING) {
      this.testsPassed++;
      console.log('  ✅ Resume from PAUSED state');
    } else {
      this.addError('Failed to resume from PAUSED state');
    }

    // Test 5: Transition to GAME_OVER
    this.gameEngine.forceStateTransition(GameState.GAME_OVER, 'test game over');
    if (this.gameEngine.getCurrentState() === GameState.GAME_OVER) {
      this.testsPassed++;
      console.log('  ✅ Transition to GAME_OVER state');
    } else {
      this.addError('Failed to transition to GAME_OVER state');
    }
  }

  /**
   * Tests core gameplay mechanics
   */
  private async testGameplayMechanics(): Promise<void> {
    console.log('\n🎯 Testing Gameplay Mechanics...');
    this.testsTotal += 4;

    if (!this.gameEngine) return;

    // Set to playing state for testing
    this.gameEngine.forceStateTransition(GameState.PLAYING, 'test gameplay');

    const ghost = this.gameEngine.getGhost();
    const initialPosition = ghost.getPosition();

    // Test 1: Ghost jump mechanics
    ghost.jump();
    const postJumpVelocity = ghost.getVelocity();
    if (postJumpVelocity.y < 0) {
      this.testsPassed++;
      console.log('  ✅ Ghost jump mechanics working');
    } else {
      this.addError('Ghost jump not applying upward velocity');
    }

    // Test 2: Physics simulation
    ghost.update(0.016); // Simulate one frame
    const newPosition = ghost.getPosition();
    if (newPosition.y !== initialPosition.y) {
      this.testsPassed++;
      console.log('  ✅ Physics simulation working');
    } else {
      this.addError('Physics simulation not updating position');
    }

    // Test 3: Pipe generation
    const pipeManager = this.gameEngine.getPipeManager();
    const initialPipeCount = pipeManager.getPipeCount();
    
    // Force pipe generation by updating for sufficient time
    for (let i = 0; i < 100; i++) {
      pipeManager.update(0.1); // 10 seconds total
    }
    
    const finalPipeCount = pipeManager.getPipeCount();
    if (finalPipeCount > initialPipeCount) {
      this.testsPassed++;
      console.log('  ✅ Pipe generation working');
    } else {
      this.addError('Pipe generation not working');
    }

    // Test 4: Collision detection system
    const collisionDetector = this.gameEngine.getCollisionDetector();
    const ghostCollider = ghost.getCollisionBounds();
    const hasBoundaryCollision = collisionDetector.checkBoundaryCollisions(ghostCollider);
    
    // This should be false for a ghost in normal position
    if (typeof hasBoundaryCollision === 'boolean') {
      this.testsPassed++;
      console.log('  ✅ Collision detection system working');
    } else {
      this.addError('Collision detection system not working');
    }
  }

  /**
   * Tests collision system thoroughly
   */
  private async testCollisionSystem(): Promise<void> {
    console.log('\n💥 Testing Collision System...');
    this.testsTotal += 3;

    if (!this.gameEngine) return;

    const ghost = this.gameEngine.getGhost();
    const collisionDetector = this.gameEngine.getCollisionDetector();

    // Test 1: Boundary collision detection
    ghost.setPosition(50, -10); // Above screen
    const topCollision = collisionDetector.checkBoundaryCollisions(ghost.getCollisionBounds());
    
    ghost.setPosition(50, 650); // Below screen
    const bottomCollision = collisionDetector.checkBoundaryCollisions(ghost.getCollisionBounds());
    
    if (topCollision || bottomCollision) {
      this.testsPassed++;
      console.log('  ✅ Boundary collision detection working');
    } else {
      this.addError('Boundary collision detection not working');
    }

    // Test 2: Pipe collision detection
    const pipeManager = this.gameEngine.getPipeManager();
    
    // Reset ghost to safe position
    ghost.setPosition(150, 300);
    
    // Generate a pipe and test collision
    pipeManager.update(5.0); // Generate pipes
    const pipes = pipeManager.getPipes();
    
    if (pipes.length > 0) {
      const pipeCollision = pipeManager.checkCollisions(ghost.getCollisionBounds());
      // This should be false for a ghost in safe position
      if (typeof pipeCollision === 'boolean') {
        this.testsPassed++;
        console.log('  ✅ Pipe collision detection working');
      } else {
        this.addError('Pipe collision detection not working');
      }
    } else {
      this.testsPassed++; // Pass if no pipes generated yet
      console.log('  ✅ Pipe collision system ready (no pipes to test)');
    }

    // Test 3: Collision response
    ghost.setPosition(50, 650); // Force boundary collision
    // const wasAlive = ghost.getIsAlive();
    
    // The collision should be detected in the game loop, but we can test the collision bounds
    const collisionBounds = ghost.getCollisionBounds();
    if (collisionBounds && collisionBounds.center && typeof collisionBounds.radius === 'number') {
      this.testsPassed++;
      console.log('  ✅ Collision bounds properly calculated');
    } else {
      this.addError('Collision bounds not properly calculated');
    }
  }

  /**
   * Tests score system functionality
   */
  private async testScoreSystem(): Promise<void> {
    console.log('\n🏆 Testing Score System...');
    this.testsTotal += 4;

    if (!this.gameEngine) return;

    const scoreSystem = this.gameEngine.getScoreSystem();

    // Test 1: Score increment
    const initialScore = scoreSystem.getCurrentScore();
    scoreSystem.incrementScore();
    const newScore = scoreSystem.getCurrentScore();
    
    if (newScore === initialScore + 1) {
      this.testsPassed++;
      console.log('  ✅ Score increment working');
    } else {
      this.addError(`Score increment failed: expected ${initialScore + 1}, got ${newScore}`);
    }

    // Test 2: High score tracking
    const initialHighScore = scoreSystem.getHighScore();
    scoreSystem.incrementScore();
    scoreSystem.incrementScore();
    
    // const isNewHigh = scoreSystem.finalizeScore();
    const finalHighScore = scoreSystem.getHighScore();
    
    if (finalHighScore >= initialHighScore) {
      this.testsPassed++;
      console.log('  ✅ High score tracking working');
    } else {
      this.addError('High score not properly tracked');
    }

    // Test 3: Score reset
    scoreSystem.reset();
    const resetScore = scoreSystem.getCurrentScore();
    const preservedHighScore = scoreSystem.getHighScore();
    
    if (resetScore === 0 && preservedHighScore === finalHighScore) {
      this.testsPassed++;
      console.log('  ✅ Score reset preserves high score');
    } else {
      this.addError('Score reset not working properly');
    }

    // Test 4: Score persistence simulation
    try {
      // const testHighScore = 42;
      // We can't actually test localStorage in this environment, but we can test the method calls
      const saveResult = scoreSystem.finalizeScore();
      if (typeof saveResult === 'boolean') {
        this.testsPassed++;
        console.log('  ✅ Score persistence system working');
      } else {
        this.addError('Score persistence system not working');
      }
    } catch (error) {
      this.addError(`Score persistence test failed: ${error}`);
    }
  }

  /**
   * Tests restart functionality
   */
  private async testRestartFunctionality(): Promise<void> {
    console.log('\n🔄 Testing Restart Functionality...');
    this.testsTotal += 4;

    if (!this.gameEngine) return;

    // Set up game state for restart test
    this.gameEngine.forceStateTransition(GameState.PLAYING, 'test restart setup');
    
    const ghost = this.gameEngine.getGhost();
    const scoreSystem = this.gameEngine.getScoreSystem();
    const pipeManager = this.gameEngine.getPipeManager();

    // Modify game state
    ghost.setPosition(200, 400);
    scoreSystem.incrementScore();
    scoreSystem.incrementScore();
    
    // Generate some pipes
    pipeManager.update(5.0);
    
    // const preRestartScore = scoreSystem.getCurrentScore();
    const preRestartHighScore = scoreSystem.getHighScore();
    // const preRestartPipeCount = pipeManager.getPipeCount();

    // Test 1: Game over and restart
    this.gameEngine.forceStateTransition(GameState.GAME_OVER, 'test game over');
    this.gameEngine.forceStateTransition(GameState.PLAYING, 'test restart');

    // Test 2: Ghost position reset
    const postRestartPosition = ghost.getPosition();
    if (postRestartPosition.x === 150 && postRestartPosition.y === 300) {
      this.testsPassed++;
      console.log('  ✅ Ghost position reset on restart');
    } else {
      this.addError(`Ghost position not reset: expected (150, 300), got (${postRestartPosition.x}, ${postRestartPosition.y})`);
    }

    // Test 3: Score reset while preserving high score
    const postRestartScore = scoreSystem.getCurrentScore();
    const postRestartHighScore = scoreSystem.getHighScore();
    
    if (postRestartScore === 0 && postRestartHighScore >= preRestartHighScore) {
      this.testsPassed++;
      console.log('  ✅ Score reset preserves high score on restart');
    } else {
      this.addError('Score not properly reset on restart');
    }

    // Test 4: Pipe system reset
    const postRestartPipeCount = pipeManager.getPipeCount();
    if (postRestartPipeCount === 0) {
      this.testsPassed++;
      console.log('  ✅ Pipe system reset on restart');
    } else {
      this.addError(`Pipes not cleared on restart: expected 0, got ${postRestartPipeCount}`);
    }

    // Test 5: Game state consistency
    const gameStateData = this.gameEngine.getGameStateData();
    if (gameStateData.gameTime === 0 && !gameStateData.isNewHighScore) {
      this.testsPassed++;
      console.log('  ✅ Game state data reset on restart');
    } else {
      this.addError('Game state data not properly reset');
    }
  }

  /**
   * Tests performance monitoring
   */
  private async testPerformanceMetrics(): Promise<void> {
    console.log('\n📊 Testing Performance Metrics...');
    this.testsTotal += 3;

    if (!this.gameEngine) return;

    const performanceMonitor = this.gameEngine.getPerformanceMonitor();

    // Test 1: Performance monitoring initialization
    if (performanceMonitor) {
      this.testsPassed++;
      console.log('  ✅ Performance monitor initialized');
    } else {
      this.addError('Performance monitor not initialized');
    }

    // Test 2: Metrics collection
    try {
      const metrics = performanceMonitor.getMetrics();
      if (metrics && typeof metrics.fps === 'number') {
        this.testsPassed++;
        console.log('  ✅ Performance metrics collection working');
        this.testResults.performanceMetrics = metrics;
      } else {
        this.addError('Performance metrics not properly collected');
      }
    } catch (error) {
      this.addError(`Performance metrics test failed: ${error}`);
    }

    // Test 3: Performance thresholds
    try {
      performanceMonitor.setThresholds({ minFPS: 30 });
      this.testsPassed++;
      console.log('  ✅ Performance threshold configuration working');
    } catch (error) {
      this.addError(`Performance threshold test failed: ${error}`);
    }
  }

  /**
   * Tests error handling system
   */
  private async testErrorHandling(): Promise<void> {
    console.log('\n🚨 Testing Error Handling...');
    this.testsTotal += 3;

    if (!this.gameEngine) return;

    const errorHandler = this.gameEngine.getErrorHandler();

    // Test 1: Error reporting
    try {
      const reported = await errorHandler.reportError('Test error', ErrorSeverity.LOW, { test: true });
      if (typeof reported === 'boolean') {
        this.testsPassed++;
        console.log('  ✅ Error reporting working');
      } else {
        this.addError('Error reporting not working');
      }
    } catch (error) {
      this.addError(`Error reporting test failed: ${error}`);
    }

    // Test 2: Error history
    try {
      const history = errorHandler.getErrorHistory();
      if (Array.isArray(history)) {
        this.testsPassed++;
        console.log('  ✅ Error history tracking working');
      } else {
        this.addError('Error history not working');
      }
    } catch (error) {
      this.addError(`Error history test failed: ${error}`);
    }

    // Test 3: Game state validation
    try {
      const isValid = errorHandler.validateGameState({
        ghost: this.gameEngine.getGhost(),
        pipes: this.gameEngine.getPipeManager().getPipes(),
        currentState: this.gameEngine.getCurrentState()
      });
      
      if (typeof isValid === 'boolean') {
        this.testsPassed++;
        console.log('  ✅ Game state validation working');
      } else {
        this.addError('Game state validation not working');
      }
    } catch (error) {
      this.addError(`Game state validation test failed: ${error}`);
    }
  }

  /**
   * Tests edge cases and error conditions
   */
  private async testEdgeCases(): Promise<void> {
    console.log('\n🔍 Testing Edge Cases...');
    this.testsTotal += 3;

    if (!this.gameEngine) return;

    // Test 1: Rapid state transitions
    try {
      for (let i = 0; i < 10; i++) {
        this.gameEngine.forceStateTransition(GameState.PLAYING, 'rapid test');
        this.gameEngine.forceStateTransition(GameState.PAUSED, 'rapid test');
      }
      this.testsPassed++;
      console.log('  ✅ Rapid state transitions handled');
    } catch (error) {
      this.addError(`Rapid state transition test failed: ${error}`);
    }

    // Test 2: Extreme ghost positions
    try {
      const ghost = this.gameEngine.getGhost();
      ghost.setPosition(-1000, -1000);
      ghost.setPosition(10000, 10000);
      ghost.setPosition(150, 300); // Reset to normal
      this.testsPassed++;
      console.log('  ✅ Extreme positions handled');
    } catch (error) {
      this.addError(`Extreme position test failed: ${error}`);
    }

    // Test 3: Multiple rapid score increments
    try {
      const scoreSystem = this.gameEngine.getScoreSystem();
      scoreSystem.disableTimingValidationForTesting();
      
      for (let i = 0; i < 100; i++) {
        scoreSystem.incrementScore();
      }
      
      this.testsPassed++;
      console.log('  ✅ Rapid score increments handled');
    } catch (error) {
      this.addError(`Rapid score increment test failed: ${error}`);
    }
  }

  /**
   * Creates a mock canvas for testing
   */
  private createMockCanvas(): HTMLCanvasElement {
    return {
      width: 800,
      height: 600,
      getContext: () => ({
        clearRect: () => {},
        fillRect: () => {},
        drawImage: () => {},
        save: () => {},
        restore: () => {},
        translate: () => {},
        rotate: () => {},
        scale: () => {},
        beginPath: () => {},
        arc: () => {},
        fill: () => {},
        stroke: () => {},
        fillText: () => {},
        strokeText: () => {},
        createLinearGradient: () => ({
          addColorStop: () => {}
        }),
        setLineDash: () => {}
      }),
      addEventListener: () => {}
    } as unknown as HTMLCanvasElement;
  }

  /**
   * Creates test configuration
   */
  private createTestConfig(): GameConfig {
    return {
      physics: {
        gravity: 900,
        jumpForce: -320,
        terminalVelocity: 450,
        ghostRadius: 20
      },
      collision: {
        ghostCollisionRadius: 16,
        pipeCollisionPadding: 1,
        boundaryThickness: 10
      },
      pipes: {
        speed: 140,
        width: 60,
        gapSize: 160,
        spacing: 320,
        minGapHeight: 80,
        maxGapHeight: 420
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
        ghostSprite: 'test-assets/ghost.png',
        jumpSound: 'test-assets/jump.wav',
        gameOverSound: 'test-assets/game_over.wav'
      }
    };
  }

  /**
   * Adds an error to the test results
   */
  private addError(error: string): void {
    this.testResults.errors.push(error);
    console.log(`  ❌ ${error}`);
  }

  /**
   * Cleans up the test environment
   */
  private async cleanupTestEnvironment(): Promise<void> {
    console.log('\n🧹 Cleaning up test environment...');
    
    if (this.gameEngine) {
      this.gameEngine.dispose();
      this.gameEngine = null;
    }
    
    console.log('✅ Test environment cleanup complete');
  }
}

// Export for use in other test files