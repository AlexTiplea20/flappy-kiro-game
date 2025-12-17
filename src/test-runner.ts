/**
 * Test Runner for Flappy Kiro Integration Tests
 * Executes comprehensive game flow tests and reports results
 */

import { GameFlowTest } from './integration/GameFlowTest.js';

/**
 * Main test runner function
 */
async function runTests(): Promise<void> {
  console.log('🚀 Starting Flappy Kiro Integration Test Suite\n');
  console.log('=' .repeat(60));
  
  try {
    // Run comprehensive game flow test
    const gameFlowTest = new GameFlowTest();
    const results = await gameFlowTest.runCompleteTest();
    
    console.log('\n' + '='.repeat(60));
    console.log('📋 FINAL TEST REPORT');
    console.log('='.repeat(60));
    
    console.log(`🎯 Overall Success: ${results.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`📊 Tests Passed: ${results.testsPassed}/${results.testsTotal}`);
    console.log(`⏱️ Total Duration: ${results.duration.toFixed(2)}ms`);
    
    if (results.performanceMetrics) {
      console.log('\n📈 Performance Metrics:');
      console.log(`  FPS: ${results.performanceMetrics.fps}`);
      console.log(`  Frame Time: ${results.performanceMetrics.frameTime?.toFixed(2)}ms`);
      console.log(`  Render Time: ${results.performanceMetrics.renderTime?.toFixed(2)}ms`);
      console.log(`  Memory Usage: ${results.performanceMetrics.memoryUsage?.toFixed(2)}MB`);
    }
    
    if (results.errors.length > 0) {
      console.log('\n❌ Test Failures:');
      results.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
    }
    
    console.log('\n' + '='.repeat(60));
    
    if (results.success) {
      console.log('🎉 All integration tests completed successfully!');
      console.log('✅ Game is ready for production deployment.');
    } else {
      console.log('⚠️ Some tests failed. Please review and fix issues before deployment.');
    }
    
  } catch (error) {
    console.error('💥 Critical test runner failure:', error);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(error => {
    console.error('Test runner crashed:', error);
    process.exit(1);
  });
}

export { runTests };