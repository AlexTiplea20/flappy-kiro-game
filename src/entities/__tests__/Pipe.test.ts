import { Pipe } from '../Pipe';
import { DEFAULT_CONFIG } from '../../types/GameConfig';
import { Vector2D } from '../../utils/Vector2D';

describe('Pipe', () => {
  let pipe: Pipe;
  const config = DEFAULT_CONFIG;
  
  beforeEach(() => {
    pipe = new Pipe(config, 800, 300);
  });
  
  afterEach(() => {
    pipe.dispose();
  });
  
  describe('initialization', () => {
    it('should initialize with correct properties', () => {
      expect(pipe.width).toBe(config.pipes.width);
      expect(pipe.gapSize).toBe(config.pipes.gapSize);
      expect(pipe.gapPosition).toBe(300);
      expect(pipe.speed).toBe(config.pipes.speed);
      expect(pipe.hasPassed).toBe(false);
      expect(pipe.isOffScreen).toBe(false);
    });
    
    it('should create collision bounds', () => {
      expect(pipe.upperPipeCollider).toBeDefined();
      expect(pipe.lowerPipeCollider).toBeDefined();
      expect(pipe.upperPipeCollider.width).toBe(config.pipes.width + config.collision.pipeCollisionPadding * 2);
      expect(pipe.lowerPipeCollider.width).toBe(config.pipes.width + config.collision.pipeCollisionPadding * 2);
    });
  });
  
  describe('movement', () => {
    it('should move left when updated', () => {
      const initialX = pipe.getX();
      pipe.update(1); // 1 second
      
      const expectedX = initialX - config.pipes.speed;
      expect(pipe.getX()).toBeCloseTo(expectedX, 1);
    });
    
    it('should update collision bounds when moving', () => {
      const initialUpperX = pipe.upperPipeCollider.position.x;
      pipe.update(1);
      
      expect(pipe.upperPipeCollider.position.x).toBeLessThan(initialUpperX);
      expect(pipe.lowerPipeCollider.position.x).toBeLessThan(initialUpperX);
    });
    
    it('should mark as off-screen when moved far left', () => {
      // Move pipe far to the left
      pipe.reset(-200, 300);
      pipe.update(0.1);
      
      expect(pipe.isOffScreen).toBe(true);
    });
  });
  
  describe('gap properties', () => {
    it('should return correct gap bounds', () => {
      const gapBounds = pipe.getGapBounds();
      const expectedTop = 300 - (config.pipes.gapSize / 2);
      const expectedBottom = 300 + (config.pipes.gapSize / 2);
      
      expect(gapBounds.top).toBe(expectedTop);
      expect(gapBounds.bottom).toBe(expectedBottom);
    });
    
    it('should return correct upper pipe bounds', () => {
      const upperBounds = pipe.getUpperPipeBounds();
      const expectedHeight = 300 - (config.pipes.gapSize / 2);
      
      expect(upperBounds.x).toBe(800);
      expect(upperBounds.y).toBe(0);
      expect(upperBounds.width).toBe(config.pipes.width);
      expect(upperBounds.height).toBe(expectedHeight);
    });
    
    it('should return correct lower pipe bounds', () => {
      const lowerBounds = pipe.getLowerPipeBounds();
      const expectedY = 300 + (config.pipes.gapSize / 2);
      const expectedHeight = config.rendering.canvasHeight - expectedY;
      
      expect(lowerBounds.x).toBe(800);
      expect(lowerBounds.y).toBe(expectedY);
      expect(lowerBounds.width).toBe(config.pipes.width);
      expect(lowerBounds.height).toBe(expectedHeight);
    });
  });
  
  describe('ghost passage detection', () => {
    it('should detect when ghost passes through', () => {
      const ghostPosition = new Vector2D(900, 300); // Past the pipe
      const passed = pipe.checkGhostPassage(ghostPosition);
      
      expect(passed).toBe(true);
      expect(pipe.hasPassed).toBe(true);
    });
    
    it('should not detect passage when ghost is before pipe', () => {
      const ghostPosition = new Vector2D(700, 300); // Before the pipe
      const passed = pipe.checkGhostPassage(ghostPosition);
      
      expect(passed).toBe(false);
      expect(pipe.hasPassed).toBe(false);
    });
    
    it('should not detect passage twice', () => {
      const ghostPosition = new Vector2D(900, 300);
      
      // First passage
      const firstPass = pipe.checkGhostPassage(ghostPosition);
      expect(firstPass).toBe(true);
      
      // Second check should return false
      const secondPass = pipe.checkGhostPassage(ghostPosition);
      expect(secondPass).toBe(false);
    });
  });
  
  describe('collision detection', () => {
    it('should detect collision with upper pipe', () => {
      const ghostCollider = {
        center: new Vector2D(830, 50), // In upper pipe area
        radius: 20
      };
      
      const collision = pipe.checkCollisionWithGhost(ghostCollider);
      expect(collision).toBe(true);
    });
    
    it('should detect collision with lower pipe', () => {
      const ghostCollider = {
        center: new Vector2D(830, 500), // In lower pipe area
        radius: 20
      };
      
      const collision = pipe.checkCollisionWithGhost(ghostCollider);
      expect(collision).toBe(true);
    });
    
    it('should not detect collision in gap area', () => {
      const ghostCollider = {
        center: new Vector2D(830, 300), // In gap area
        radius: 20
      };
      
      const collision = pipe.checkCollisionWithGhost(ghostCollider);
      expect(collision).toBe(false);
    });
  });
  
  describe('reset functionality', () => {
    it('should reset pipe state correctly', () => {
      // Modify pipe state
      pipe.hasPassed = true;
      pipe.update(5); // Move it
      
      // Reset
      pipe.reset(1000, 250);
      
      expect(pipe.getX()).toBe(1000);
      expect(pipe.getGapCenterY()).toBe(250);
      expect(pipe.hasPassed).toBe(false);
      expect(pipe.isOffScreen).toBe(false);
    });
  });
});