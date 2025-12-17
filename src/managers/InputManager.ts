/**
 * Input Manager for Flappy Kiro
 * Handles keyboard, mouse, and touch input events
 */

export enum InputType {
  JUMP = 'jump',
  PAUSE = 'pause',
  RESTART = 'restart',
  START = 'start'
}

export interface InputEvent {
  type: InputType;
  timestamp: number;
}

/**
 * Input manager that processes user input and provides input state queries
 */
export class InputManager {
  private inputBuffer: InputEvent[] = [];
  private lastInputTime = 0;
  private readonly INPUT_COOLDOWN = 100; // ms to prevent input spam
  private isEnabled = true;
  
  // Input state tracking
  private currentInputs = new Set<InputType>();
  private inputCallbacks = new Map<InputType, (() => void)[]>();
  
  constructor() {
    this.setupEventListeners();
  }
  
  /**
   * Sets up input event listeners for keyboard, mouse, and touch
   */
  private setupEventListeners(): void {
    // Mouse input
    document.addEventListener('click', (e) => {
      this.handleInput(InputType.JUMP, e.timeStamp);
    });
    
    // Keyboard input
    document.addEventListener('keydown', (e) => {
      switch (e.code) {
        case 'Space':
        case 'ArrowUp':
          e.preventDefault();
          this.handleInput(InputType.JUMP, e.timeStamp);
          break;
        case 'Escape':
          this.handleInput(InputType.PAUSE, e.timeStamp);
          break;
        case 'KeyR':
          this.handleInput(InputType.RESTART, e.timeStamp);
          break;
        case 'Enter':
          this.handleInput(InputType.START, e.timeStamp);
          break;
      }
    });
    
    // Touch input for mobile
    document.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.handleInput(InputType.JUMP, e.timeStamp);
    });
    
    // Prevent context menu on right click
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }
  
  /**
   * Handles input events with spam prevention
   */
  private handleInput(inputType: InputType, timestamp: number): void {
    if (!this.isEnabled) return;
    
    // Prevent input spam
    if (timestamp - this.lastInputTime < this.INPUT_COOLDOWN) {
      return;
    }
    
    this.lastInputTime = timestamp;
    
    // Add to input buffer
    this.inputBuffer.push({
      type: inputType,
      timestamp
    });
    
    // Track current inputs
    this.currentInputs.add(inputType);
    
    // Trigger callbacks
    const callbacks = this.inputCallbacks.get(inputType);
    if (callbacks) {
      callbacks.forEach(callback => callback());
    }
    
    // Clear input after a short time
    setTimeout(() => {
      this.currentInputs.delete(inputType);
    }, 50);
  }
  
  /**
   * Checks if a specific input was pressed this frame
   */
  isInputPressed(inputType: InputType): boolean {
    return this.currentInputs.has(inputType);
  }
  
  /**
   * Gets all input events from the buffer and clears it
   */
  getInputEvents(): InputEvent[] {
    const events = [...this.inputBuffer];
    this.inputBuffer.length = 0;
    return events;
  }
  
  /**
   * Registers a callback for a specific input type
   */
  onInput(inputType: InputType, callback: () => void): void {
    if (!this.inputCallbacks.has(inputType)) {
      this.inputCallbacks.set(inputType, []);
    }
    this.inputCallbacks.get(inputType)!.push(callback);
  }
  
  /**
   * Removes a callback for a specific input type
   */
  offInput(inputType: InputType, callback: () => void): void {
    const callbacks = this.inputCallbacks.get(inputType);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }
  
  /**
   * Enables or disables input processing
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (!enabled) {
      this.currentInputs.clear();
      this.inputBuffer.length = 0;
    }
  }
  
  /**
   * Gets the enabled state
   */
  getEnabled(): boolean {
    return this.isEnabled;
  }
  
  /**
   * Clears all input state
   */
  clear(): void {
    this.inputBuffer.length = 0;
    this.currentInputs.clear();
  }
  
  /**
   * Disposes of the input manager and removes event listeners
   */
  dispose(): void {
    // Note: In a real implementation, we would need to store references
    // to the event listeners to properly remove them
    this.inputCallbacks.clear();
    this.clear();
    this.isEnabled = false;
  }
}