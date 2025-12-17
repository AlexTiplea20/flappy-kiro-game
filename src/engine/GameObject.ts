import { Component } from './Component.js';

/**
 * Base GameObject class implementing component-based architecture
 * Follows the game coding standards for entity management
 */
export class GameObject {
  private components: Map<string, Component> = new Map();
  private isActive: boolean = true;
  
  constructor() {
    // Base constructor
  }
  
  /**
   * Adds a component to this game object
   */
  addComponent<T extends Component>(component: T): T {
    const componentName = component.constructor.name;
    this.components.set(componentName, component);
    return component;
  }
  
  /**
   * Gets a component by type
   */
  getComponent<T extends Component>(type: new() => T): T | null {
    const componentName = type.name;
    return this.components.get(componentName) as T || null;
  }
  
  /**
   * Removes a component by type
   */
  removeComponent<T extends Component>(type: new() => T): boolean {
    const componentName = type.name;
    return this.components.delete(componentName);
  }
  
  /**
   * Checks if this object has a specific component
   */
  hasComponent<T extends Component>(type: new() => T): boolean {
    const componentName = type.name;
    return this.components.has(componentName);
  }
  
  /**
   * Updates all components
   */
  update(deltaTime: number): void {
    if (!this.isActive) return;
    
    this.components.forEach(component => {
      component.update(deltaTime);
    });
  }
  
  /**
   * Sets the active state of this game object
   */
  setActive(active: boolean): void {
    this.isActive = active;
  }
  
  /**
   * Gets the active state of this game object
   */
  getActive(): boolean {
    return this.isActive;
  }
  
  /**
   * Disposes of this game object and all its components
   */
  dispose(): void {
    this.components.forEach(component => {
      component.dispose?.();
    });
    this.components.clear();
    this.isActive = false;
  }
}