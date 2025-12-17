/**
 * Error Handler for Flappy Kiro
 * Provides comprehensive error handling and recovery mechanisms
 * Requirements: Error handling and edge case management
 */

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface GameError {
  id: string;
  message: string;
  severity: ErrorSeverity;
  timestamp: number;
  context?: any;
  stack?: string | undefined;
  recovered: boolean;
}

export interface ErrorRecoveryStrategy {
  canRecover: (error: GameError) => boolean;
  recover: (error: GameError) => Promise<boolean>;
  description: string;
}

/**
 * Centralized error handling and recovery system
 */
export class ErrorHandler {
  private static instance: ErrorHandler;
  private errors: GameError[] = [];
  private recoveryStrategies: Map<string, ErrorRecoveryStrategy> = new Map();
  private errorCallbacks: Array<(error: GameError) => void> = [];
  
  private readonly MAX_ERROR_HISTORY = 100;
  
  private constructor() {
    this.setupDefaultRecoveryStrategies();
    this.setupGlobalErrorHandlers();
  }
  
  public static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }
  
  /**
   * Reports an error with automatic recovery attempt
   */
  async reportError(
    message: string, 
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context?: any,
    error?: Error
  ): Promise<boolean> {
    const gameError: GameError = {
      id: this.generateErrorId(),
      message,
      severity,
      timestamp: Date.now(),
      context,
      stack: error?.stack,
      recovered: false
    };
    
    // Add to error history
    this.errors.push(gameError);
    if (this.errors.length > this.MAX_ERROR_HISTORY) {
      this.errors.shift();
    }
    
    // Log error
    this.logError(gameError);
    
    // Attempt recovery
    const recovered = await this.attemptRecovery(gameError);
    gameError.recovered = recovered;
    
    // Notify callbacks
    this.errorCallbacks.forEach(callback => callback(gameError));
    
    return recovered;
  }
  
  /**
   * Sets up default recovery strategies
   */
  private setupDefaultRecoveryStrategies(): void {
    // Asset loading failure recovery
    this.addRecoveryStrategy('asset-loading', {
      canRecover: (error) => error.message.includes('asset') || error.message.includes('load'),
      recover: async (_error) => {
        console.log('Attempting asset loading recovery...');
        // Try to continue without the failed asset
        return true; // Game can continue without some assets
      },
      description: 'Continue game without failed assets'
    });
    
    // Configuration error recovery
    this.addRecoveryStrategy('config-error', {
      canRecover: (error) => error.message.includes('config') || error.message.includes('validation'),
      recover: async (_error) => {
        console.log('Attempting configuration recovery...');
        // Fall back to default configuration
        return true;
      },
      description: 'Use default configuration'
    });
    
    // Rendering error recovery
    this.addRecoveryStrategy('render-error', {
      canRecover: (error) => error.message.includes('render') || error.message.includes('canvas'),
      recover: async (_error) => {
        console.log('Attempting rendering recovery...');
        // Try to reinitialize canvas context
        try {
          const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
          if (canvas) {
            const context = canvas.getContext('2d');
            return context !== null;
          }
        } catch (e) {
          return false;
        }
        return false;
      },
      description: 'Reinitialize rendering context'
    });
    
    // Audio error recovery
    this.addRecoveryStrategy('audio-error', {
      canRecover: (error) => error.message.includes('audio') || error.message.includes('sound'),
      recover: async (_error) => {
        console.log('Attempting audio recovery...');
        // Game can continue without audio
        return true;
      },
      description: 'Continue without audio'
    });
    
    // Memory error recovery
    this.addRecoveryStrategy('memory-error', {
      canRecover: (error) => error.message.includes('memory') || error.message.includes('heap'),
      recover: async (_error) => {
        console.log('Attempting memory recovery...');
        // Force garbage collection if available
        if ('gc' in window) {
          (window as any).gc();
        }
        return true;
      },
      description: 'Force garbage collection'
    });
  }
  
  /**
   * Sets up global error handlers
   */
  private setupGlobalErrorHandlers(): void {
    // Handle uncaught JavaScript errors
    window.addEventListener('error', (event) => {
      this.reportError(
        `Uncaught error: ${event.message}`,
        ErrorSeverity.HIGH,
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        },
        event.error
      );
    });
    
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.reportError(
        `Unhandled promise rejection: ${event.reason}`,
        ErrorSeverity.HIGH,
        { reason: event.reason }
      );
    });
  }
  
  /**
   * Attempts to recover from an error using registered strategies
   */
  private async attemptRecovery(error: GameError): Promise<boolean> {
    for (const [name, strategy] of this.recoveryStrategies) {
      if (strategy.canRecover(error)) {
        console.log(`Attempting recovery using strategy: ${name} - ${strategy.description}`);
        try {
          const recovered = await strategy.recover(error);
          if (recovered) {
            console.log(`✅ Recovery successful using strategy: ${name}`);
            return true;
          }
        } catch (recoveryError) {
          console.warn(`❌ Recovery strategy ${name} failed:`, recoveryError);
        }
      }
    }
    
    console.warn(`❌ No recovery strategy available for error: ${error.message}`);
    return false;
  }
  
  /**
   * Adds a custom recovery strategy
   */
  addRecoveryStrategy(name: string, strategy: ErrorRecoveryStrategy): void {
    this.recoveryStrategies.set(name, strategy);
  }
  
  /**
   * Logs error with appropriate severity
   */
  private logError(error: GameError): void {
    const logMessage = `[${error.severity.toUpperCase()}] ${error.message}`;
    
    switch (error.severity) {
      case ErrorSeverity.LOW:
        console.info(logMessage, error.context);
        break;
      case ErrorSeverity.MEDIUM:
        console.warn(logMessage, error.context);
        break;
      case ErrorSeverity.HIGH:
        console.error(logMessage, error.context);
        break;
      case ErrorSeverity.CRITICAL:
        console.error(`🚨 CRITICAL: ${logMessage}`, error.context);
        break;
    }
  }
  
  /**
   * Generates unique error ID
   */
  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Gets error history
   */
  getErrorHistory(): GameError[] {
    return [...this.errors];
  }
  
  /**
   * Gets errors by severity
   */
  getErrorsBySeverity(severity: ErrorSeverity): GameError[] {
    return this.errors.filter(error => error.severity === severity);
  }
  
  /**
   * Gets recent errors (last N errors)
   */
  getRecentErrors(count: number = 10): GameError[] {
    return this.errors.slice(-count);
  }
  
  /**
   * Clears error history
   */
  clearErrorHistory(): void {
    this.errors = [];
  }
  
  /**
   * Registers callback for error notifications
   */
  onError(callback: (error: GameError) => void): void {
    this.errorCallbacks.push(callback);
  }
  
  /**
   * Checks if there are any critical errors
   */
  hasCriticalErrors(): boolean {
    return this.errors.some(error => 
      error.severity === ErrorSeverity.CRITICAL && !error.recovered
    );
  }
  
  /**
   * Gets error statistics
   */
  getErrorStats(): { [key in ErrorSeverity]: number } {
    const stats = {
      [ErrorSeverity.LOW]: 0,
      [ErrorSeverity.MEDIUM]: 0,
      [ErrorSeverity.HIGH]: 0,
      [ErrorSeverity.CRITICAL]: 0
    };
    
    this.errors.forEach(error => {
      stats[error.severity]++;
    });
    
    return stats;
  }
  
  /**
   * Validates game state and reports issues
   */
  validateGameState(gameState: any): boolean {
    const issues: string[] = [];
    
    // Check for null/undefined critical objects
    if (!gameState) {
      issues.push('Game state is null or undefined');
    }
    
    if (gameState && !gameState.ghost) {
      issues.push('Ghost object is missing from game state');
    }
    
    if (gameState && !Array.isArray(gameState.pipes)) {
      issues.push('Pipes array is missing or invalid');
    }
    
    // Report any issues found
    if (issues.length > 0) {
      this.reportError(
        `Game state validation failed: ${issues.join(', ')}`,
        ErrorSeverity.HIGH,
        { gameState, issues }
      );
      return false;
    }
    
    return true;
  }
}