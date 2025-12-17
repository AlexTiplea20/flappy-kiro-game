import { CollisionDetector, GameBoundaries, CircleCollider, RectangleCollider } from '../CollisionSystem';
import { Vector2D } from '../../utils/Vector2D';
import { DEFAULT_CONFIG } from '../../types/GameConfig';

describe('CollisionSystem', () => {
  describe('CircleCollider and RectangleCollider interfaces', () => {
    it('should create valid circle collider', () => {
      const circle: CircleCollider = {
        center: new Vector2D(100, 100),
        radius: 20
      };
      
      expect(circle.center.x).toBe(100);
      expect(circle.center.y).toBe(100);
      expect(circle.radius).toBe(20);
    });

    it('should create valid rectangle collider', () => {
      const rect: RectangleCollider = {
        position: new Vector2D(50, 50),
        width: 100,
        height: 200
      };
      
      expect(rect.position.x).toBe(50);
      expect(rect.position.y).toBe(50);
      expect(rect.width).toBe(100);
      expect(rect.height).toBe(200);
    });
  });

  describe('CollisionDetector', () => {

    describe('circleRectangleCollision', () => {
      it('should detect collision when circle overlaps rectangle', () => {
        const circle: CircleCollider = {
          center: new Vector2D(100, 100),
          radius: 20
        };
        
        const rect: RectangleCollider = {
          position: new Vector2D(90, 90),
          width: 50,
          height: 50
        };
        
        expect(CollisionDetector.circleRectangleCollision(circle, rect)).toBe(true);
      });

      it('should not detect collision when circle is far from rectangle', () => {
        const circle: CircleCollider = {
          center: new Vector2D(100, 100),
          radius: 20
        };
        
        const rect: RectangleCollider = {
          position: new Vector2D(200, 200),
          width: 50,
          height: 50
        };
        
        expect(CollisionDetector.circleRectangleCollision(circle, rect)).toBe(false);
      });

      it('should detect collision when circle center is inside rectangle', () => {
        const circle: CircleCollider = {
          center: new Vector2D(100, 100),
          radius: 10
        };
        
        const rect: RectangleCollider = {
          position: new Vector2D(90, 90),
          width: 50,
          height: 50
        };
        
        expect(CollisionDetector.circleRectangleCollision(circle, rect)).toBe(true);
      });
    });

    describe('createGhostCollider', () => {
      it('should create ghost collider with correct properties', () => {
        const position = new Vector2D(150, 300);
        const radius = 18;
        
        const collider = CollisionDetector.createGhostCollider(position, radius);
        
        expect(collider.center.x).toBe(150);
        expect(collider.center.y).toBe(300);
        expect(collider.radius).toBe(18);
      });
    });

    describe('createPipeCollider', () => {
      it('should create pipe collider with correct dimensions', () => {
        const position = new Vector2D(400, 100);
        const width = 60;
        const height = 200;
        
        const collider = CollisionDetector.createPipeCollider(position, width, height);
        
        expect(collider.position.x).toBe(400);
        expect(collider.position.y).toBe(100);
        expect(collider.width).toBe(60);
        expect(collider.height).toBe(200);
      });

      it('should create pipe collider with padding', () => {
        const position = new Vector2D(400, 100);
        const width = 60;
        const height = 200;
        const padding = 2;
        
        const collider = CollisionDetector.createPipeCollider(position, width, height, padding);
        
        expect(collider.position.x).toBe(398); // 400 - 2
        expect(collider.position.y).toBe(98);  // 100 - 2
        expect(collider.width).toBe(64);       // 60 + 4
        expect(collider.height).toBe(204);     // 200 + 4
      });
    });
  });

  describe('GameBoundaries', () => {
    let boundaries: GameBoundaries;
    const canvasWidth = 800;
    const canvasHeight = 600;
    const boundaryThickness = 10;

    beforeEach(() => {
      boundaries = new GameBoundaries(canvasWidth, canvasHeight, boundaryThickness);
    });

    it('should create ground boundary at bottom of screen', () => {
      expect(boundaries.ground.position.x).toBe(0);
      expect(boundaries.ground.position.y).toBe(590); // 600 - 10
      expect(boundaries.ground.width).toBe(800);
      expect(boundaries.ground.height).toBe(10);
    });

    it('should create ceiling boundary at top of screen', () => {
      expect(boundaries.ceiling.position.x).toBe(0);
      expect(boundaries.ceiling.position.y).toBe(0);
      expect(boundaries.ceiling.width).toBe(800);
      expect(boundaries.ceiling.height).toBe(10);
    });

    it('should create left wall boundary', () => {
      expect(boundaries.leftWall.position.x).toBe(0);
      expect(boundaries.leftWall.position.y).toBe(0);
      expect(boundaries.leftWall.width).toBe(10);
      expect(boundaries.leftWall.height).toBe(600);
    });

    it('should create right wall boundary', () => {
      expect(boundaries.rightWall.position.x).toBe(790); // 800 - 10
      expect(boundaries.rightWall.position.y).toBe(0);
      expect(boundaries.rightWall.width).toBe(10);
      expect(boundaries.rightWall.height).toBe(600);
    });

    it('should return all boundaries as array', () => {
      const allBoundaries = boundaries.getAllBoundaries();
      expect(allBoundaries).toHaveLength(4);
      expect(allBoundaries).toContain(boundaries.ground);
      expect(allBoundaries).toContain(boundaries.ceiling);
      expect(allBoundaries).toContain(boundaries.leftWall);
      expect(allBoundaries).toContain(boundaries.rightWall);
    });

    it('should update boundaries when canvas size changes', () => {
      const newWidth = 1024;
      const newHeight = 768;
      const newThickness = 15;
      
      boundaries.updateBoundaries(newWidth, newHeight, newThickness);
      
      expect(boundaries.ground.position.y).toBe(753); // 768 - 15
      expect(boundaries.ground.width).toBe(1024);
      expect(boundaries.ceiling.width).toBe(1024);
      expect(boundaries.rightWall.position.x).toBe(1009); // 1024 - 15
    });
  });

  describe('Boundary collision detection', () => {
    let detector: CollisionDetector;

    beforeEach(() => {
      detector = new CollisionDetector(DEFAULT_CONFIG);
    });

    it('should detect collision with ground boundary', () => {
      const ghostCollider: CircleCollider = {
        center: new Vector2D(400, 590), // Near bottom of screen
        radius: 18
      };
      
      expect(detector.checkBoundaryCollisions(ghostCollider)).toBe(true);
    });

    it('should detect collision with ceiling boundary', () => {
      const ghostCollider: CircleCollider = {
        center: new Vector2D(400, 10), // Near top of screen
        radius: 18
      };
      
      expect(detector.checkBoundaryCollisions(ghostCollider)).toBe(true);
    });

    it('should not detect collision when ghost is in safe area', () => {
      const ghostCollider: CircleCollider = {
        center: new Vector2D(400, 300), // Middle of screen
        radius: 18
      };
      
      expect(detector.checkBoundaryCollisions(ghostCollider)).toBe(false);
    });
  });

  describe('Pipe collision detection', () => {
    it('should detect collision with upper pipe', () => {
      const ghostCollider: CircleCollider = {
        center: new Vector2D(400, 100),
        radius: 18
      };
      
      const upperPipe: RectangleCollider = {
        position: new Vector2D(390, 50),
        width: 60,
        height: 100
      };
      
      const lowerPipe: RectangleCollider = {
        position: new Vector2D(390, 300),
        width: 60,
        height: 200
      };
      
      const detector = new CollisionDetector(DEFAULT_CONFIG);
      expect(detector.checkPipeCollisions(ghostCollider, upperPipe, lowerPipe)).toBe(true);
    });

    it('should detect collision with lower pipe', () => {
      const ghostCollider: CircleCollider = {
        center: new Vector2D(400, 350),
        radius: 18
      };
      
      const upperPipe: RectangleCollider = {
        position: new Vector2D(390, 0),
        width: 60,
        height: 100
      };
      
      const lowerPipe: RectangleCollider = {
        position: new Vector2D(390, 300),
        width: 60,
        height: 200
      };
      
      const detector = new CollisionDetector(DEFAULT_CONFIG);
      expect(detector.checkPipeCollisions(ghostCollider, upperPipe, lowerPipe)).toBe(true);
    });

    it('should not detect collision when ghost passes through gap', () => {
      const ghostCollider: CircleCollider = {
        center: new Vector2D(400, 200), // In the gap between pipes
        radius: 18
      };
      
      const upperPipe: RectangleCollider = {
        position: new Vector2D(390, 0),
        width: 60,
        height: 100
      };
      
      const lowerPipe: RectangleCollider = {
        position: new Vector2D(390, 300),
        width: 60,
        height: 200
      };
      
      const detector = new CollisionDetector(DEFAULT_CONFIG);
      expect(detector.checkPipeCollisions(ghostCollider, upperPipe, lowerPipe)).toBe(false);
    });
  });
});