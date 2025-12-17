/**
 * ResponsiveManager handles canvas scaling, aspect ratio maintenance, and browser compatibility
 * Requirements: 7.1, 7.2, 7.5 - Browser compatibility, responsive scaling, memory management
 */

import { GameConfig } from '../types/GameConfig.js';

export interface ViewportInfo {
  width: number;
  height: number;
  devicePixelRatio: number;
  aspectRatio: number;
}

export interface ScaleInfo {
  scaleX: number;
  scaleY: number;
  uniformScale: number;
  offsetX: number;
  offsetY: number;
}

export interface ResponsiveConfig {
  /** Target aspect ratio (width/height) */
  targetAspectRatio: number;
  /** Minimum canvas width */
  minWidth: number;
  /** Maximum canvas width */
  maxWidth: number;
  /** Minimum canvas height */
  minHeight: number;
  /** Maximum canvas height */
  maxHeight: number;
  /** Whether to maintain aspect ratio */
  maintainAspectRatio: boolean;
  /** Whether to use device pixel ratio for crisp rendering */
  useDevicePixelRatio: boolean;
  /** Padding around canvas in viewport */
  viewportPadding: number;
}

/**
 * Manages responsive canvas scaling and browser compatibility
 */
export class ResponsiveManager {
  private canvas: HTMLCanvasElement;
  private context: CanvasRenderingContext2D;
  private config: GameConfig;
  private responsiveConfig: ResponsiveConfig;
  
  private currentScale: ScaleInfo;
  private currentViewport: ViewportInfo;
  private resizeObserver?: ResizeObserver;
  private resizeTimeout?: number;
  
  // Browser compatibility flags
  private browserSupport = {
    resizeObserver: typeof ResizeObserver !== 'undefined',
    requestAnimationFrame: typeof requestAnimationFrame !== 'undefined',
    devicePixelRatio: typeof window.devicePixelRatio !== 'undefined',
    canvas2d: true // Will be checked during initialization
  };

  constructor(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, config: GameConfig) {
    this.canvas = canvas;
    this.context = context;
    this.config = config;
    
    // Initialize responsive configuration
    this.responsiveConfig = {
      targetAspectRatio: config.rendering.canvasWidth / config.rendering.canvasHeight,
      minWidth: 400,
      maxWidth: 1200,
      minHeight: 300,
      maxHeight: 900,
      maintainAspectRatio: true,
      useDevicePixelRatio: true,
      viewportPadding: 40
    };
    
    // Initialize scale and viewport info
    this.currentScale = {
      scaleX: 1,
      scaleY: 1,
      uniformScale: 1,
      offsetX: 0,
      offsetY: 0
    };
    
    this.currentViewport = this.getCurrentViewportInfo();
    
    this.checkBrowserCompatibility();
    this.setupResponsiveHandling();
    this.updateCanvasSize();
    
    console.log('📱 ResponsiveManager initialized');
    console.log(`  Target aspect ratio: ${this.responsiveConfig.targetAspectRatio.toFixed(2)}`);
    console.log(`  Browser support:`, this.browserSupport);
  }

  /**
   * Checks browser compatibility and sets up fallbacks
   * Requirements: 7.1 - Cross-browser compatibility with HTML5 Canvas API
   */
  private checkBrowserCompatibility(): void {
    // Check Canvas 2D support
    try {
      const testCanvas = document.createElement('canvas');
      const testContext = testCanvas.getContext('2d');
      this.browserSupport.canvas2d = testContext !== null;
    } catch (error) {
      this.browserSupport.canvas2d = false;
      console.error('Canvas 2D not supported:', error);
    }

    // Check requestAnimationFrame support
    if (!this.browserSupport.requestAnimationFrame) {
      // Polyfill for older browsers
      (window as any).requestAnimationFrame = 
        (window as any).webkitRequestAnimationFrame ||
        (window as any).mozRequestAnimationFrame ||
        (window as any).oRequestAnimationFrame ||
        (window as any).msRequestAnimationFrame ||
        function(callback: FrameRequestCallback) {
          return window.setTimeout(callback, 1000 / 60);
        };
      
      (window as any).cancelAnimationFrame = 
        (window as any).webkitCancelAnimationFrame ||
        (window as any).mozCancelAnimationFrame ||
        (window as any).oCancelAnimationFrame ||
        (window as any).msCancelAnimationFrame ||
        function(id: number) {
          window.clearTimeout(id);
        };
      
      this.browserSupport.requestAnimationFrame = true;
      console.log('📱 RequestAnimationFrame polyfill applied');
    }

    // Check device pixel ratio support
    if (!this.browserSupport.devicePixelRatio) {
      (window as any).devicePixelRatio = 1;
      this.browserSupport.devicePixelRatio = true;
    }

    // Log compatibility status
    const unsupportedFeatures = Object.entries(this.browserSupport)
      .filter(([_, supported]) => !supported)
      .map(([feature, _]) => feature);
    
    if (unsupportedFeatures.length > 0) {
      console.warn('⚠️ Unsupported browser features:', unsupportedFeatures);
    } else {
      console.log('✅ All browser features supported');
    }
  }

  /**
   * Sets up responsive handling with resize observers and event listeners
   * Requirements: 7.2 - Handle browser window resize events properly
   */
  private setupResponsiveHandling(): void {
    // Use ResizeObserver if available, otherwise fall back to window resize events
    if (this.browserSupport.resizeObserver) {
      this.resizeObserver = new ResizeObserver((_entries) => {
        this.handleResize();
      });
      
      // Observe the canvas container or body
      const container = this.canvas.parentElement || document.body;
      this.resizeObserver.observe(container);
      
      console.log('📱 Using ResizeObserver for responsive handling');
    } else {
      // Fallback to window resize events
      window.addEventListener('resize', this.handleResizeThrottled);
      window.addEventListener('orientationchange', this.handleResizeThrottled);
      
      console.log('📱 Using window resize events for responsive handling');
    }

    // Handle visibility changes for memory optimization
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    
    // Handle focus/blur for performance optimization
    window.addEventListener('focus', this.handleFocus);
    window.addEventListener('blur', this.handleBlur);
  }

  /**
   * Throttled resize handler to prevent excessive updates
   */
  private handleResizeThrottled = (): void => {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    
    this.resizeTimeout = window.setTimeout(() => {
      this.handleResize();
    }, 100); // 100ms throttle
  };

  /**
   * Handles resize events and updates canvas dimensions
   * Requirements: 7.2 - Maintain proper aspect ratio and scaling
   */
  private handleResize = (): void => {
    console.log('📱 Handling resize event');
    
    // Update viewport information
    this.currentViewport = this.getCurrentViewportInfo();
    
    // Update canvas size and scaling
    this.updateCanvasSize();
    
    // Trigger a custom resize event for the game engine
    this.dispatchResizeEvent();
  };

  /**
   * Gets current viewport information (private method)
   */
  private getCurrentViewportInfo(): ViewportInfo {
    const width = window.innerWidth || document.documentElement.clientWidth;
    const height = window.innerHeight || document.documentElement.clientHeight;
    const devicePixelRatio = this.responsiveConfig.useDevicePixelRatio 
      ? (window.devicePixelRatio || 1) 
      : 1;
    
    return {
      width,
      height,
      devicePixelRatio,
      aspectRatio: width / height
    };
  }

  /**
   * Updates canvas size and scaling based on viewport
   * Requirements: 7.2 - Canvas responsive scaling
   */
  private updateCanvasSize(): void {
    const viewport = this.currentViewport;
    const config = this.responsiveConfig;
    
    // Calculate available space (minus padding)
    const availableWidth = viewport.width - (config.viewportPadding * 2);
    const availableHeight = viewport.height - (config.viewportPadding * 2);
    
    let canvasWidth: number;
    let canvasHeight: number;
    
    if (config.maintainAspectRatio) {
      // Maintain aspect ratio - fit within available space
      const targetRatio = config.targetAspectRatio;
      const availableRatio = availableWidth / availableHeight;
      
      if (availableRatio > targetRatio) {
        // Limited by height
        canvasHeight = Math.min(availableHeight, config.maxHeight);
        canvasHeight = Math.max(canvasHeight, config.minHeight);
        canvasWidth = canvasHeight * targetRatio;
      } else {
        // Limited by width
        canvasWidth = Math.min(availableWidth, config.maxWidth);
        canvasWidth = Math.max(canvasWidth, config.minWidth);
        canvasHeight = canvasWidth / targetRatio;
      }
    } else {
      // Fill available space without maintaining aspect ratio
      canvasWidth = Math.min(Math.max(availableWidth, config.minWidth), config.maxWidth);
      canvasHeight = Math.min(Math.max(availableHeight, config.minHeight), config.maxHeight);
    }
    
    // Apply device pixel ratio for crisp rendering
    const displayWidth = Math.round(canvasWidth);
    const displayHeight = Math.round(canvasHeight);
    const pixelWidth = Math.round(displayWidth * viewport.devicePixelRatio);
    const pixelHeight = Math.round(displayHeight * viewport.devicePixelRatio);
    
    // Update canvas dimensions
    this.canvas.width = pixelWidth;
    this.canvas.height = pixelHeight;
    this.canvas.style.width = `${displayWidth}px`;
    this.canvas.style.height = `${displayHeight}px`;
    
    // Scale the context to match device pixel ratio
    if (viewport.devicePixelRatio !== 1) {
      this.context.scale(viewport.devicePixelRatio, viewport.devicePixelRatio);
    }
    
    // Calculate scaling information for game coordinate system
    const originalWidth = this.config.rendering.canvasWidth;
    const originalHeight = this.config.rendering.canvasHeight;
    
    this.currentScale = {
      scaleX: displayWidth / originalWidth,
      scaleY: displayHeight / originalHeight,
      uniformScale: Math.min(displayWidth / originalWidth, displayHeight / originalHeight),
      offsetX: (displayWidth - (originalWidth * this.currentScale.uniformScale)) / 2,
      offsetY: (displayHeight - (originalHeight * this.currentScale.uniformScale)) / 2
    };
    
    // Update game config to reflect new dimensions
    this.config.rendering.canvasWidth = displayWidth;
    this.config.rendering.canvasHeight = displayHeight;
    
    console.log(`📱 Canvas resized: ${displayWidth}x${displayHeight} (${pixelWidth}x${pixelHeight} pixels)`);
    console.log(`📱 Scale: ${this.currentScale.uniformScale.toFixed(2)}x, DPR: ${viewport.devicePixelRatio}`);
  }

  /**
   * Dispatches a custom resize event for the game engine
   */
  private dispatchResizeEvent(): void {
    const resizeEvent = new CustomEvent('gameResize', {
      detail: {
        viewport: this.currentViewport,
        scale: this.currentScale,
        canvasWidth: this.canvas.width,
        canvasHeight: this.canvas.height
      }
    });
    
    this.canvas.dispatchEvent(resizeEvent);
  }

  /**
   * Handles visibility change for memory optimization
   * Requirements: 7.5 - Optimize memory usage and prevent browser slowdown
   */
  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      console.log('📱 Page hidden - optimizing for background');
      this.optimizeForBackground();
    } else {
      console.log('📱 Page visible - restoring full performance');
      this.restoreFullPerformance();
    }
  };

  /**
   * Handles window focus for performance optimization
   */
  private handleFocus = (): void => {
    console.log('📱 Window focused - restoring full performance');
    this.restoreFullPerformance();
  };

  /**
   * Handles window blur for performance optimization
   */
  private handleBlur = (): void => {
    console.log('📱 Window blurred - optimizing performance');
    this.optimizeForBackground();
  };

  /**
   * Optimizes performance when page is in background
   * Requirements: 7.5 - Prevent browser slowdown
   */
  private optimizeForBackground(): void {
    // Dispatch event to game engine to reduce frame rate or pause
    const optimizeEvent = new CustomEvent('gameOptimize', {
      detail: { type: 'background' }
    });
    this.canvas.dispatchEvent(optimizeEvent);
  }

  /**
   * Restores full performance when page is active
   */
  private restoreFullPerformance(): void {
    // Dispatch event to game engine to restore normal frame rate
    const optimizeEvent = new CustomEvent('gameOptimize', {
      detail: { type: 'foreground' }
    });
    this.canvas.dispatchEvent(optimizeEvent);
  }

  /**
   * Converts screen coordinates to game coordinates
   */
  public screenToGameCoordinates(screenX: number, screenY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const canvasX = screenX - rect.left;
    const canvasY = screenY - rect.top;
    
    // Account for scaling and offset
    const gameX = (canvasX - this.currentScale.offsetX) / this.currentScale.uniformScale;
    const gameY = (canvasY - this.currentScale.offsetY) / this.currentScale.uniformScale;
    
    return { x: gameX, y: gameY };
  }

  /**
   * Converts game coordinates to screen coordinates
   */
  public gameToScreenCoordinates(gameX: number, gameY: number): { x: number; y: number } {
    const screenX = (gameX * this.currentScale.uniformScale) + this.currentScale.offsetX;
    const screenY = (gameY * this.currentScale.uniformScale) + this.currentScale.offsetY;
    
    return { x: screenX, y: screenY };
  }

  /**
   * Gets current scale information
   */
  public getScaleInfo(): ScaleInfo {
    return { ...this.currentScale };
  }

  /**
   * Gets current viewport information
   */
  public getViewportInfo(): ViewportInfo {
    return { ...this.currentViewport };
  }

  /**
   * Gets browser compatibility information
   */
  public getBrowserSupport(): typeof this.browserSupport {
    return { ...this.browserSupport };
  }

  /**
   * Updates responsive configuration
   */
  public updateResponsiveConfig(newConfig: Partial<ResponsiveConfig>): void {
    this.responsiveConfig = { ...this.responsiveConfig, ...newConfig };
    this.updateCanvasSize();
  }

  /**
   * Forces a resize update
   */
  public forceResize(): void {
    this.handleResize();
  }

  /**
   * Checks if the current browser is mobile
   */
  public isMobile(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  /**
   * Checks if the current browser is touch-enabled
   */
  public isTouchEnabled(): boolean {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  /**
   * Gets performance information
   */
  public getPerformanceInfo(): {
    memoryUsage?: number;
    isLowPowerMode: boolean;
    recommendedFrameRate: number;
  } {
    // Check for memory usage (Chrome only)
    const memoryUsage = (performance as any).memory?.usedJSHeapSize;
    
    // Detect low power mode indicators
    const isLowPowerMode = this.isMobile() || 
                          navigator.hardwareConcurrency <= 2 ||
                          this.currentViewport.devicePixelRatio < 1.5;
    
    // Recommend frame rate based on device capabilities
    const recommendedFrameRate = isLowPowerMode ? 30 : 60;
    
    return {
      memoryUsage,
      isLowPowerMode,
      recommendedFrameRate
    };
  }

  /**
   * Disposes of the responsive manager and cleans up resources
   */
  public dispose(): void {
    // Clean up resize observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    
    // Clean up event listeners
    window.removeEventListener('resize', this.handleResizeThrottled);
    window.removeEventListener('orientationchange', this.handleResizeThrottled);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('focus', this.handleFocus);
    window.removeEventListener('blur', this.handleBlur);
    
    // Clear timeout
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    
    console.log('📱 ResponsiveManager disposed');
  }
}