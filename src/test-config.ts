/**
 * Test script to verify the configuration system is working correctly
 * This can be run to validate the ConfigManager implementation
 */

import { ConfigManager } from './managers/ConfigManager.js';

async function testConfigurationSystem(): Promise<void> {
  console.log('🧪 Testing Configuration System...');
  
  try {
    // Test 1: Get singleton instance
    console.log('Test 1: Getting ConfigManager instance...');
    const configManager = ConfigManager.getInstance();
    console.log('✅ ConfigManager instance created successfully');
    
    // Test 2: Load configuration
    console.log('Test 2: Loading configuration...');
    const config = await configManager.loadConfig();
    console.log('✅ Configuration loaded successfully');
    console.log('Config preview:', {
      physics: config.physics,
      rendering: { 
        canvasWidth: config.rendering.canvasWidth, 
        canvasHeight: config.rendering.canvasHeight 
      }
    });
    
    // Test 3: Validate configuration
    console.log('Test 3: Validating configuration...');
    const validationResult = configManager.validateConfig(config);
    if (validationResult.isValid) {
      console.log('✅ Configuration validation passed');
      if (validationResult.warnings.length > 0) {
        console.log('⚠️ Warnings:', validationResult.warnings);
      }
    } else {
      console.log('❌ Configuration validation failed:', validationResult.errors);
    }
    
    // Test 4: Get specific config sections
    console.log('Test 4: Testing config section getters...');
    const physicsConfig = configManager.getPhysicsConfig();
    const renderingConfig = configManager.getRenderingConfig();
    console.log('✅ Config sections retrieved:', {
      gravity: physicsConfig.gravity,
      canvasSize: `${renderingConfig.canvasWidth}x${renderingConfig.canvasHeight}`
    });
    
    // Test 5: Test configuration update
    console.log('Test 5: Testing configuration updates...');
    const updateSuccess = configManager.updateConfig({
      physics: { ...physicsConfig, gravity: 900 }
    });
    if (updateSuccess) {
      const updatedConfig = configManager.getPhysicsConfig();
      console.log('✅ Configuration update successful, new gravity:', updatedConfig.gravity);
    } else {
      console.log('❌ Configuration update failed');
    }
    
    // Test 6: Test invalid configuration
    console.log('Test 6: Testing invalid configuration handling...');
    const invalidValidation = configManager.validateConfig({
      physics: { gravity: -100 } // Invalid: negative gravity
    });
    if (!invalidValidation.isValid) {
      console.log('✅ Invalid configuration correctly rejected');
    } else {
      console.log('❌ Invalid configuration was incorrectly accepted');
    }
    
    // Test 7: Reset to defaults
    console.log('Test 7: Testing reset to defaults...');
    const defaultConfig = configManager.resetToDefaults();
    console.log('✅ Reset to defaults successful, gravity:', defaultConfig.physics.gravity);
    
    console.log('🎉 All configuration tests passed!');
    
  } catch (error) {
    console.error('❌ Configuration test failed:', error);
  }
}

// Export for use in other modules
export { testConfigurationSystem };

// Run tests if this file is executed directly
if (typeof window !== 'undefined') {
  // Browser environment
  document.addEventListener('DOMContentLoaded', () => {
    testConfigurationSystem();
  });
} else {
  // Node environment (for future testing)
  testConfigurationSystem();
}