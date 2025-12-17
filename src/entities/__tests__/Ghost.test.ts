/**
 * Tests for Ghost entity
 * Validates physics, input handling, and collision bounds
 */

import { Ghost } from '../Ghost';
import { GameConfig, DEFAULT_CONFIG } from '../../types/GameConfig';

describe('Ghost', () => {
  let ghost: Ghost;
  let config: GameConfig;

  beforeEach(() => {
    config = { ...DEFAULT_CONFIG };
    ghost = new Ghost(config);
  });

  afterEach(() => {
    ghost.dispose();
  });

  describe('initialization', () => {
    it('should initialize with correct starting position', () => {
      const position = ghost.getPosition();
      expect(position.x).toBe(config.gameplay.startingPosition.x);
      expect(position.y).toBe(config.gameplay.startingPosition.y);
    });

    it('should initialize as alive', () => {
      expect(ghost.getIsAlive()).toBe(true);
    });

    it('should initialize with zero velocity', () => {
      const velocity = ghost.getVelocity();
      expect(velocity.x).toBe(0);
      expect(velocity.y).toBe(0);
    });

    it('should have correct collision bounds', () => {
      const bounds = ghost.getCollisionBounds();
      expect(bounds.radius).toBe(config.collision.ghostCollisionRadius);
      expect(bounds.center.x).toBe(config.gameplay.startingPosition.x);
      expect(bounds.center.y).toBe(config.gameplay.startingPosition.y);
    });
  });

  describe('physics', () => {
    it('should apply gravity when updated without input', () => {
      const initialVelocity = ghost.getVelocity().y;
      
      // Update without input (gravity should apply)
      ghost.update(1/60, false); // 1 frame at 60fps
      
      const newVelocity = ghost.getVelocity().y;
      expect(newVelocity).toBeGreaterThan(initialVelocity);
    });

    it('should move downward due to gravity over time', () => {
      const initialPosition = ghost.getPosition().y;
      
      // Update multiple frames to see movement
      for (let i = 0; i < 10; i++) {
        ghost.update(1/60, false);
      }
      
      const newPosition = ghost.getPosition().y;
      expect(newPosition).toBeGreaterThan(initialPosition);
    });

    it('should maintain horizontal position during gameplay', () => {
      const initialX = ghost.getPosition().x;
      
      // Update multiple frames
      for (let i = 0; i < 10; i++) {
        ghost.update(1/60, false);
      }
      
      const newX = ghost.getPosition().x;
      expect(newX).toBe(initialX);
    });

    it('should respect terminal velocity', () => {
      // Apply gravity for many frames to reach terminal velocity
      for (let i = 0; i < 1000; i++) {
        ghost.update(1/60, false);
      }
      
      const velocity = ghost.getVelocity().y;
      expect(velocity).toBeLessThanOrEqual(config.physics.terminalVelocity);
    });
  });

  describe('input handling', () => {
    it('should apply upward force when jump input is received', () => {
      // Let ghost fall a bit first
      ghost.update(1/60, false);
      const velocityBeforeJump = ghost.getVelocity().y;
      
      // Apply jump input
      ghost.update(1/60, true);
      
      const velocityAfterJump = ghost.getVelocity().y;
      expect(velocityAfterJump).toBeLessThan(velocityBeforeJump);
      // The velocity should be close to jump force (gravity is applied in same frame)
      const expectedVelocity = config.physics.jumpForce + (config.physics.gravity * (1/60));
      expect(velocityAfterJump).toBeCloseTo(expectedVelocity, 1);
    });

    it('should not respond to input when dead', () => {
      ghost.kill();
      
      ghost.update(1/60, true);
      
      // Velocity should not change to jump force when dead
      expect(ghost.getVelocity().y).not.toBe(config.physics.jumpForce);
    });
  });

  describe('state management', () => {
    it('should reset to initial state when reset is called', () => {
      // Modify ghost state
      ghost.update(1/60, false); // Apply gravity
      ghost.jump(); // Apply jump
      ghost.kill(); // Kill ghost
      
      // Reset ghost
      ghost.reset();
      
      // Check that state is reset
      expect(ghost.getIsAlive()).toBe(true);
      expect(ghost.getPosition().x).toBe(config.gameplay.startingPosition.x);
      expect(ghost.getPosition().y).toBe(config.gameplay.startingPosition.y);
      expect(ghost.getVelocity().x).toBe(0);
      expect(ghost.getVelocity().y).toBe(0);
    });

    it('should transition to death state when killed', () => {
      ghost.kill();
      expect(ghost.getIsAlive()).toBe(false);
    });
  });

  describe('collision bounds', () => {
    it('should update collision bounds when position changes', () => {
      const initialBounds = ghost.getCollisionBounds();
      
      // Move ghost
      ghost.setPosition(200, 400);
      
      const newBounds = ghost.getCollisionBounds();
      expect(newBounds.center.x).toBe(200);
      expect(newBounds.center.y).toBe(400);
      expect(newBounds.radius).toBe(initialBounds.radius);
    });
  });
});