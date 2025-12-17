/**
 * Unit tests for Vector2D utility class
 * Tests mathematical operations and utility functions
 */

import { Vector2D } from '../Vector2D';

describe('Vector2D', () => {
  describe('Constructor and Basic Operations', () => {
    it('should create vector with default values', () => {
      const vector = new Vector2D();
      expect(vector.x).toBe(0);
      expect(vector.y).toBe(0);
    });
    
    it('should create vector with specified values', () => {
      const vector = new Vector2D(3, 4);
      expect(vector.x).toBe(3);
      expect(vector.y).toBe(4);
    });
    
    it('should set values correctly', () => {
      const vector = new Vector2D();
      vector.set(5, 6);
      expect(vector.x).toBe(5);
      expect(vector.y).toBe(6);
    });
    
    it('should clone vector correctly', () => {
      const original = new Vector2D(1, 2);
      const clone = original.clone();
      expect(clone.x).toBe(1);
      expect(clone.y).toBe(2);
      expect(clone).not.toBe(original);
    });
  });
  
  describe('Mathematical Operations', () => {
    it('should add vectors correctly', () => {
      const v1 = new Vector2D(1, 2);
      const v2 = new Vector2D(3, 4);
      v1.add(v2);
      expect(v1.x).toBe(4);
      expect(v1.y).toBe(6);
    });
    
    it('should subtract vectors correctly', () => {
      const v1 = new Vector2D(5, 7);
      const v2 = new Vector2D(2, 3);
      v1.subtract(v2);
      expect(v1.x).toBe(3);
      expect(v1.y).toBe(4);
    });
    
    it('should multiply by scalar correctly', () => {
      const vector = new Vector2D(2, 3);
      vector.multiply(2);
      expect(vector.x).toBe(4);
      expect(vector.y).toBe(6);
    });
    
    it('should calculate magnitude correctly', () => {
      const vector = new Vector2D(3, 4);
      expect(vector.magnitude()).toBe(5);
    });
    
    it('should calculate squared magnitude correctly', () => {
      const vector = new Vector2D(3, 4);
      expect(vector.magnitudeSquared()).toBe(25);
    });
    
    it('should normalize vector correctly', () => {
      const vector = new Vector2D(3, 4);
      vector.normalize();
      expect(vector.magnitude()).toBeCloseTo(1, 5);
    });
    
    it('should calculate distance correctly', () => {
      const v1 = new Vector2D(0, 0);
      const v2 = new Vector2D(3, 4);
      expect(v1.distanceTo(v2)).toBe(5);
    });
    
    it('should calculate squared distance correctly', () => {
      const v1 = new Vector2D(0, 0);
      const v2 = new Vector2D(3, 4);
      expect(v1.distanceSquaredTo(v2)).toBe(25);
    });
    
    it('should zero vector correctly', () => {
      const vector = new Vector2D(5, 10);
      vector.zero();
      expect(vector.x).toBe(0);
      expect(vector.y).toBe(0);
    });
  });
  
  describe('Edge Cases', () => {
    it('should handle zero vector normalization', () => {
      const vector = new Vector2D(0, 0);
      vector.normalize();
      expect(vector.x).toBe(0);
      expect(vector.y).toBe(0);
    });
    
    it('should return correct string representation', () => {
      const vector = new Vector2D(1.234, 5.678);
      expect(vector.toString()).toBe('Vector2D(1.23, 5.68)');
    });
  });
});