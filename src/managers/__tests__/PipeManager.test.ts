import { PipeManager } from '../PipeManager';
import { DEFAULT_CONFIG } from '../../types/GameConfig';
import { Vector2D } from '../../utils/Vector2D';

describe('PipeManager', () => {
  let pipeManager: PipeManager;
  const config = DEFAULT_CONFIG;
  
  beforeEach(() => {
    pipeManager = new PipeManager(config);
  });
  
  describe('initialization', () => {
    it('should initialize with no pipes', () => {
      expect(pipeManager.getPipeCount()).toBe(0);
      expect(pipeManager.getPipes()).toEqual([]);
    });
  });
  
  describe('pipe generation', () => {
    it('should generate first pipe immediately', () => {
      pipeManager.update(0.1);
      expect(pipeManager.getPipeCount()).toBe(1);
    });
    
    it('should generate pipes with proper spacing', () => {
      // Generate first pipe
      pipeManager.update(0.1);
      expect(pipeManager.getPipeCount()).toBe(1);
      
      // Move pipes to create space for next one
      const moveTime = config.pipes.spacing / config.pipes.speed;
      pipeManager.update(moveTime);
      
      expect(pipeManager.getPipeCount()).toBe(2);
    });
    
    it('should generate pipes with randomized gap positions', () => {
      // Generate multiple pipes
      for (let i = 0; i < 5; i++) {
        pipeManager.update(0.1);
        // Move pipes to trigger next generation
        const moveTime = config.pipes.spacing / config.pipes.speed;
        pipeManager.update(moveTime);
      }
      
      const pipes = pipeManager.getPipes();
      const gapPositions = pipes.map(pipe => pipe.getGapCenterY());
      
      // Check that not all gaps are at the same position
      const uniquePositions = new Set(gapPositions);
      expect(uniquePositions.size).toBeGreaterThan(1);
      
      // Check that all gaps are within bounds
      gapPositions.forEach(gapY => {
        const minY = config.pipes.minGapHeight + (config.pipes.gapSize / 2);
        const maxY = config.pipes.maxGapHeight - (config.pipes.gapSize / 2);
        expect(gapY).toBeGreaterThanOrEqual(minY);
        expect(gapY).toBeLessThanOrEqual(maxY);
      });
    });
  });
  
  describe('pipe cleanup', () => {
    it('should remove off-screen pipes', () => {
      // Generate multiple pipes so cleanup doesn't trigger immediate regeneration
      pipeManager.update(0.1);
      const moveTime = config.pipes.spacing / config.pipes.speed;
      pipeManager.update(moveTime);
      pipeManager.update(moveTime);
      
      const initialCount = pipeManager.getPipeCount();
      expect(initialCount).toBeGreaterThan(1);
      
      const pipes = pipeManager.getPipes();
      const firstPipe = pipes[0]!;
      const initialX = firstPipe.getX();
      
      // Calculate time needed to move first pipe completely off screen
      const distanceToMoveOffScreen = initialX + firstPipe.width + 10;
      const timeToMoveOffScreen = distanceToMoveOffScreen / config.pipes.speed;
      
      // Move pipes
      pipeManager.update(timeToMoveOffScreen);
      
      // First pipe should be cleaned up, but others should remain
      expect(pipeManager.getPipeCount()).toBeLessThan(initialCount);
    });
  });
  
  describe('collision detection', () => {
    it('should detect collisions with pipes', () => {
      // Generate a pipe
      pipeManager.update(0.1);
      
      const pipes = pipeManager.getPipes();
      expect(pipes.length).toBe(1);
      
      const pipe = pipes[0]!;
      const ghostCollider = {
        center: new Vector2D(pipe.getX() + 30, 50), // In upper pipe area
        radius: 20
      };
      
      const collision = pipeManager.checkCollisions(ghostCollider);
      expect(collision).toBe(true);
    });
    
    it('should not detect collisions in gap areas', () => {
      // Generate a pipe
      pipeManager.update(0.1);
      
      const pipes = pipeManager.getPipes();
      const pipe = pipes[0]!;
      const ghostCollider = {
        center: new Vector2D(pipe.getX() + 30, pipe.getGapCenterY()), // In gap
        radius: 20
      };
      
      const collision = pipeManager.checkCollisions(ghostCollider);
      expect(collision).toBe(false);
    });
  });
  
  describe('passage detection', () => {
    it('should detect successful passages and return score', () => {
      // Generate a pipe
      pipeManager.update(0.1);
      
      const pipes = pipeManager.getPipes();
      const pipe = pipes[0]!;
      
      // Ghost passes through pipe
      const ghostPosition = new Vector2D(pipe.getX() + pipe.width + 10, pipe.getGapCenterY());
      const scoreIncrement = pipeManager.checkPassages(ghostPosition);
      
      expect(scoreIncrement).toBe(config.gameplay.scoreIncrement);
      expect(pipe.hasPassed).toBe(true);
    });
    
    it('should not award score for same pipe twice', () => {
      // Generate a pipe
      pipeManager.update(0.1);
      
      const pipes = pipeManager.getPipes();
      const pipe = pipes[0]!;
      const ghostPosition = new Vector2D(pipe.getX() + pipe.width + 10, pipe.getGapCenterY());
      
      // First passage
      const firstScore = pipeManager.checkPassages(ghostPosition);
      expect(firstScore).toBe(config.gameplay.scoreIncrement);
      
      // Second check should return 0
      const secondScore = pipeManager.checkPassages(ghostPosition);
      expect(secondScore).toBe(0);
    });
  });
  
  describe('pipe queries', () => {
    beforeEach(() => {
      // Generate multiple pipes
      for (let i = 0; i < 3; i++) {
        pipeManager.update(0.1);
        const moveTime = config.pipes.spacing / config.pipes.speed;
        pipeManager.update(moveTime);
      }
    });
    
    it('should return passed pipes', () => {
      const pipes = pipeManager.getPipes();
      const ghostPosition = new Vector2D(pipes[0]!.getX() + pipes[0]!.width + 10, 300);
      
      pipeManager.checkPassages(ghostPosition);
      
      const passedPipes = pipeManager.getPassedPipes();
      expect(passedPipes.length).toBe(1);
      expect(passedPipes[0]).toBe(pipes[0]);
    });
    
    it('should return upcoming pipes', () => {
      const upcomingPipes = pipeManager.getUpcomingPipes();
      expect(upcomingPipes.length).toBe(pipeManager.getPipeCount());
    });
    
    it('should return next pipe', () => {
      const nextPipe = pipeManager.getNextPipe();
      expect(nextPipe).toBeDefined();
      
      const pipes = pipeManager.getPipes();
      const leftmostPipe = pipes.reduce((leftmost, current) => 
        current.getX() < leftmost.getX() ? current : leftmost
      );
      
      expect(nextPipe).toBe(leftmostPipe);
    });
  });
  
  describe('reset functionality', () => {
    it('should reset pipe system', () => {
      // Generate pipes
      pipeManager.update(0.1);
      const moveTime = config.pipes.spacing / config.pipes.speed;
      pipeManager.update(moveTime);
      
      expect(pipeManager.getPipeCount()).toBeGreaterThan(0);
      
      // Reset
      pipeManager.reset();
      
      expect(pipeManager.getPipeCount()).toBe(0);
      expect(pipeManager.getPipes()).toEqual([]);
    });
  });
  
  describe('debug information', () => {
    it('should provide debug information', () => {
      // Generate some pipes
      pipeManager.update(0.1);
      
      const debugInfo = pipeManager.getDebugInfo();
      
      expect(debugInfo).toHaveProperty('totalPipes');
      expect(debugInfo).toHaveProperty('passedPipes');
      expect(debugInfo).toHaveProperty('upcomingPipes');
      expect(debugInfo).toHaveProperty('rightmostPipeX');
      expect(debugInfo).toHaveProperty('lastSpawnX');
      
      expect(debugInfo.totalPipes).toBe(1);
      expect(debugInfo.passedPipes).toBe(0);
      expect(debugInfo.upcomingPipes).toBe(1);
    });
  });
});