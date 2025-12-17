/**
 * Base Component class for the component-based architecture
 * Follows the game coding standards for component systems
 */
export abstract class Component {
  protected isEnabled: boolean = true;
  
  constructor() {
    // Base constructor
  }
  
  /**
   * Updates the component - implemented by derived classes
   */
  abstract update(deltaTime: number): void;
  
  /**
   * Enables or disables the component
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }
  
  /**
   * Gets the enabled state of the component
   */
  getEnabled(): boolean {
    return this.isEnabled;
  }
  
  /**
   * Optional dispose method for cleanup
   */
  dispose?(): void;
}