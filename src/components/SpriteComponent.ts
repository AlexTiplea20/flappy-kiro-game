import { Component } from '../engine/Component.js';

/**
 * Sprite component for rendering visual assets
 * Follows the component-based architecture pattern
 */
export class SpriteComponent extends Component {
  public sprite?: HTMLImageElement;
  public width: number = 32;
  public height: number = 32;
  public offsetX: number = 0;
  public offsetY: number = 0;
  public visible: boolean = true;
  
  constructor() {
    super();
  }
  
  /**
   * Updates the sprite component
   */
  update(_deltaTime: number): void {
    // Sprite components typically don't need frame updates
    // Animation logic is handled by the entity itself
  }
  
  /**
   * Sets the sprite image
   */
  setSprite(sprite: HTMLImageElement): void {
    this.sprite = sprite;
  }
  
  /**
   * Sets sprite dimensions
   */
  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }
  
  /**
   * Sets sprite offset for fine positioning
   */
  setOffset(x: number, y: number): void {
    this.offsetX = x;
    this.offsetY = y;
  }
  
  /**
   * Shows or hides the sprite
   */
  setVisible(visible: boolean): void {
    this.visible = visible;
  }
  
  /**
   * Checks if sprite is ready for rendering
   */
  isReady(): boolean {
    return this.sprite !== undefined && this.visible;
  }
}