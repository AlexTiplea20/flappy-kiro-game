/**
 * Sprite Management System for Flappy Kiro
 * Handles efficient sprite rendering, caching, and fallback rendering
 */

import { Vector2D } from '../utils/Vector2D.js';

export interface SpriteFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpriteDefinition {
  name: string;
  image: HTMLImageElement;
  frames: Map<string, SpriteFrame>;
  defaultFrame: string;
}

export interface RenderOptions {
  rotation?: number;
  scale?: number;
  opacity?: number;
  flipX?: boolean;
  flipY?: boolean;
}

export class SpriteManager {
  private sprites: Map<string, SpriteDefinition> = new Map();
  private context: CanvasRenderingContext2D;
  private fallbackEnabled: boolean = true;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D rendering context');
    }
    this.context = context;
  }

  /**
   * Registers a sprite with the manager
   */
  public registerSprite(
    name: string, 
    image: HTMLImageElement, 
    frames: Map<string, SpriteFrame> = new Map(),
    defaultFrame: string = 'default'
  ): void {
    // If no frames provided, create a default frame for the entire image
    if (frames.size === 0) {
      frames.set('default', {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height
      });
    }

    const sprite: SpriteDefinition = {
      name,
      image,
      frames,
      defaultFrame
    };

    this.sprites.set(name, sprite);
    console.log(`Registered sprite: ${name} (${image.width}x${image.height})`);
  }

  /**
   * Renders a sprite at the specified position
   */
  public renderSprite(
    spriteName: string,
    position: Vector2D,
    frameName?: string,
    options: RenderOptions = {}
  ): boolean {
    const sprite = this.sprites.get(spriteName);
    if (!sprite) {
      console.warn(`Sprite not found: ${spriteName}`);
      this.renderFallback(position, options);
      return false;
    }

    const frame = sprite.frames.get(frameName || sprite.defaultFrame);
    if (!frame) {
      console.warn(`Frame not found: ${frameName} for sprite ${spriteName}`);
      this.renderFallback(position, options);
      return false;
    }

    try {
      this.renderSpriteFrame(sprite, frame, position, options);
      return true;
    } catch (error) {
      console.error(`Error rendering sprite ${spriteName}:`, error);
      this.renderFallback(position, options);
      return false;
    }
  }

  /**
   * Renders a sprite frame with transformation options
   */
  private renderSpriteFrame(
    sprite: SpriteDefinition,
    frame: SpriteFrame,
    position: Vector2D,
    options: RenderOptions
  ): void {
    const {
      rotation = 0,
      scale = 1,
      opacity = 1,
      flipX = false,
      flipY = false
    } = options;

    // Save current context state
    this.context.save();

    // Apply transformations
    this.context.translate(position.x, position.y);
    
    if (rotation !== 0) {
      this.context.rotate(rotation);
    }
    
    if (scale !== 1) {
      this.context.scale(scale, scale);
    }
    
    if (flipX || flipY) {
      this.context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    }
    
    if (opacity !== 1) {
      this.context.globalAlpha = opacity;
    }

    // Calculate render position (centered)
    const renderX = -frame.width / 2;
    const renderY = -frame.height / 2;

    // Render the sprite frame
    this.context.drawImage(
      sprite.image,
      frame.x, frame.y, frame.width, frame.height,
      renderX, renderY, frame.width, frame.height
    );

    // Restore context state
    this.context.restore();
  }

  /**
   * Renders a fallback shape when sprite loading fails
   */
  private renderFallback(position: Vector2D, options: RenderOptions = {}): void {
    if (!this.fallbackEnabled) {
      return;
    }

    const {
      scale = 1,
      opacity = 1
    } = options;

    this.context.save();

    // Set fallback style
    this.context.globalAlpha = opacity;
    this.context.fillStyle = '#FFFFFF';
    this.context.strokeStyle = '#000000';
    this.context.lineWidth = 2;

    // Draw a simple circle as fallback for ghost
    const radius = 16 * scale;
    this.context.beginPath();
    this.context.arc(position.x, position.y, radius, 0, Math.PI * 2);
    this.context.fill();
    this.context.stroke();

    this.context.restore();
  }

  /**
   * Gets sprite information
   */
  public getSpriteInfo(spriteName: string): SpriteDefinition | null {
    return this.sprites.get(spriteName) || null;
  }

  /**
   * Gets all available frame names for a sprite
   */
  public getFrameNames(spriteName: string): string[] {
    const sprite = this.sprites.get(spriteName);
    return sprite ? Array.from(sprite.frames.keys()) : [];
  }

  /**
   * Checks if a sprite is registered
   */
  public hasSprite(spriteName: string): boolean {
    return this.sprites.has(spriteName);
  }

  /**
   * Gets the dimensions of a sprite frame
   */
  public getFrameDimensions(spriteName: string, frameName?: string): { width: number; height: number } | null {
    const sprite = this.sprites.get(spriteName);
    if (!sprite) {
      return null;
    }

    const frame = sprite.frames.get(frameName || sprite.defaultFrame);
    if (!frame) {
      return null;
    }

    return {
      width: frame.width,
      height: frame.height
    };
  }

  /**
   * Enables or disables fallback rendering
   */
  public setFallbackEnabled(enabled: boolean): void {
    this.fallbackEnabled = enabled;
  }

  /**
   * Clears all registered sprites
   */
  public clear(): void {
    this.sprites.clear();
  }

  /**
   * Gets all registered sprite names
   */
  public getRegisteredSprites(): string[] {
    return Array.from(this.sprites.keys());
  }

  /**
   * Pre-renders sprites to improve performance (optional optimization)
   */
  public preRenderSprites(): void {
    // This could be implemented to pre-render sprites to off-screen canvases
    // for better performance, but it's not necessary for the current scope
    console.log('Pre-rendering sprites (placeholder for future optimization)');
  }

  /**
   * Utility method to create a simple sprite from an image
   */
  public static createSimpleSprite(name: string, image: HTMLImageElement): SpriteDefinition {
    const frames = new Map<string, SpriteFrame>();
    frames.set('default', {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height
    });

    return {
      name,
      image,
      frames,
      defaultFrame: 'default'
    };
  }

  /**
   * Utility method to create a sprite with multiple frames (for future sprite sheets)
   */
  public static createFramedSprite(
    name: string, 
    image: HTMLImageElement, 
    frameWidth: number, 
    frameHeight: number,
    frameNames: string[] = []
  ): SpriteDefinition {
    const frames = new Map<string, SpriteFrame>();
    const cols = Math.floor(image.width / frameWidth);
    const rows = Math.floor(image.height / frameHeight);
    
    let frameIndex = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const frameName = frameNames[frameIndex] || `frame_${frameIndex}`;
        frames.set(frameName, {
          x: col * frameWidth,
          y: row * frameHeight,
          width: frameWidth,
          height: frameHeight
        });
        frameIndex++;
      }
    }

    return {
      name,
      image,
      frames,
      defaultFrame: frameNames[0] || 'frame_0'
    };
  }
}