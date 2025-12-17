/**
 * Performance Monitor for Flappy Kiro
 * Tracks and optimizes game performance for smooth 60 FPS gameplay
 * Requirements: 7.5 - Optimize memory usage and prevent browser slowdown
 */

export interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  memoryUsage?: number | undefined;
  renderTime: number;
  updateTime: number;
  totalObjects: number;
}

export interface PerformanceThresholds {
  minFPS: number;
  maxFrameTime: number;
  maxMemoryMB: number;
  maxRenderTime: number;
}

/**
 * Performance monitoring and optimization system
 */
export class PerformanceMonitor {
  private frameCount: number = 0;
  private lastFPSUpdate: number = 0;
  private currentFPS: number = 60;
  private frameTimeHistory: number[] = [];
  private renderTimeHistory: number[] = [];
  private updateTimeHistory: number[] = [];
  
  private readonly HISTORY_SIZE = 60; // Keep 1 second of history at 60fps
  private readonly FPS_UPDATE_INTERVAL = 1000; // Update FPS every second
  
  private thresholds: PerformanceThresholds = {
    minFPS: 45,
    maxFrameTime: 20, // ms
    maxMemoryMB: 100,
    maxRenderTime: 10 // ms
  };
  
  private performanceCallbacks: Array<(metrics: PerformanceMetrics) => void> = [];
  
  /**
   * Records frame timing information
   */
  recordFrame(frameTime: number, renderTime: number, updateTime: number, objectCount: number): void {
    this.frameCount++;
    
    // Update frame time history
    this.frameTimeHistory.push(frameTime);
    if (this.frameTimeHistory.length > this.HISTORY_SIZE) {
      this.frameTimeHistory.shift();
    }
    
    // Update render time history
    this.renderTimeHistory.push(renderTime);
    if (this.renderTimeHistory.length > this.HISTORY_SIZE) {
      this.renderTimeHistory.shift();
    }
    
    // Update update time history
    this.updateTimeHistory.push(updateTime);
    if (this.updateTimeHistory.length > this.HISTORY_SIZE) {
      this.updateTimeHistory.shift();
    }
    
    // Update FPS calculation
    const now = performance.now();
    if (now - this.lastFPSUpdate >= this.FPS_UPDATE_INTERVAL) {
      this.currentFPS = Math.round(this.frameCount * 1000 / (now - this.lastFPSUpdate));
      this.frameCount = 0;
      this.lastFPSUpdate = now;
      
      // Check performance and trigger callbacks if needed
      this.checkPerformance(objectCount);
    }
  }
  
  /**
   * Gets current performance metrics
   */
  getMetrics(): PerformanceMetrics {
    const avgFrameTime = this.getAverage(this.frameTimeHistory);
    const avgRenderTime = this.getAverage(this.renderTimeHistory);
    const avgUpdateTime = this.getAverage(this.updateTimeHistory);
    
    return {
      fps: this.currentFPS,
      frameTime: avgFrameTime,
      memoryUsage: this.getMemoryUsage(),
      renderTime: avgRenderTime,
      updateTime: avgUpdateTime,
      totalObjects: 0 // Will be set by caller
    };
  }
  
  /**
   * Checks if performance is within acceptable thresholds
   */
  private checkPerformance(objectCount: number): void {
    const metrics = this.getMetrics();
    metrics.totalObjects = objectCount;
    
    // Check if performance is degraded
    const isPerformancePoor = (
      metrics.fps < this.thresholds.minFPS ||
      metrics.frameTime > this.thresholds.maxFrameTime ||
      metrics.renderTime > this.thresholds.maxRenderTime ||
      (metrics.memoryUsage && metrics.memoryUsage > this.thresholds.maxMemoryMB)
    );
    
    if (isPerformancePoor) {
      console.warn('Performance degradation detected:', {
        fps: metrics.fps,
        frameTime: metrics.frameTime.toFixed(2),
        renderTime: metrics.renderTime.toFixed(2),
        memoryUsage: metrics.memoryUsage?.toFixed(2)
      });
      
      // Trigger performance callbacks
      this.performanceCallbacks.forEach(callback => callback(metrics));
    }
  }
  
  /**
   * Gets memory usage if available
   */
  private getMemoryUsage(): number | undefined {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return memory.usedJSHeapSize / (1024 * 1024); // Convert to MB
    }
    return undefined;
  }
  
  /**
   * Calculates average of an array
   */
  private getAverage(array: number[]): number {
    if (array.length === 0) return 0;
    return array.reduce((sum, val) => sum + val, 0) / array.length;
  }
  
  /**
   * Registers a callback for performance issues
   */
  onPerformanceIssue(callback: (metrics: PerformanceMetrics) => void): void {
    this.performanceCallbacks.push(callback);
  }
  
  /**
   * Updates performance thresholds
   */
  setThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }
  
  /**
   * Resets performance history
   */
  reset(): void {
    this.frameCount = 0;
    this.lastFPSUpdate = performance.now();
    this.currentFPS = 60;
    this.frameTimeHistory = [];
    this.renderTimeHistory = [];
    this.updateTimeHistory = [];
  }
  
  /**
   * Gets performance recommendations based on current metrics
   */
  getOptimizationRecommendations(): string[] {
    const metrics = this.getMetrics();
    const recommendations: string[] = [];
    
    if (metrics.fps < this.thresholds.minFPS) {
      recommendations.push('Consider reducing visual effects or object count');
    }
    
    if (metrics.renderTime > this.thresholds.maxRenderTime) {
      recommendations.push('Optimize rendering operations or reduce draw calls');
    }
    
    if (metrics.memoryUsage && metrics.memoryUsage > this.thresholds.maxMemoryMB) {
      recommendations.push('Check for memory leaks or reduce object pooling size');
    }
    
    if (metrics.frameTime > this.thresholds.maxFrameTime) {
      recommendations.push('Optimize game logic or physics calculations');
    }
    
    return recommendations;
  }
}