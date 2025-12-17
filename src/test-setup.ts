/**
 * Jest test setup file
 * Configures canvas support for JSDOM environment
 */

import { createCanvas } from 'canvas';

// Mock HTMLCanvasElement.getContext to return a working 2D context
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: function(contextType: string) {
    if (contextType === '2d') {
      // Create a canvas instance that works in Node.js
      const canvas = createCanvas(800, 600);
      return canvas.getContext('2d');
    }
    return null;
  },
  writable: true,
});

// Mock canvas style property
Object.defineProperty(HTMLCanvasElement.prototype, 'style', {
  value: {
    width: '',
    height: '',
    position: '',
    top: '',
    left: '',
    zIndex: '',
    display: '',
  },
  writable: true,
});

// Mock other canvas-related methods that might be needed
Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
  value: function() {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  },
  writable: true,
});

// Mock addEventListener and removeEventListener for canvas
Object.defineProperty(HTMLCanvasElement.prototype, 'addEventListener', {
  value: jest.fn(),
  writable: true,
});

Object.defineProperty(HTMLCanvasElement.prototype, 'removeEventListener', {
  value: jest.fn(),
  writable: true,
});

// Mock ResizeObserver for responsive manager tests
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock requestAnimationFrame for game loop tests
global.requestAnimationFrame = (callback: FrameRequestCallback) => {
  return setTimeout(() => callback(Date.now()), 16) as any;
};

global.cancelAnimationFrame = (id: number) => {
  clearTimeout(id);
};

// Mock localStorage for score persistence tests
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock as any;

// Mock Audio for audio manager tests
global.Audio = class Audio {
  src = '';
  volume = 1;
  currentTime = 0;
  duration = 0;
  paused = true;
  
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  
  pause() {
    this.paused = true;
  }
  
  load() {}
  
  addEventListener() {}
  removeEventListener() {}
} as any;

// Mock Image for sprite loading tests
global.Image = class Image {
  src = '';
  width = 0;
  height = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  
  constructor() {
    // Simulate successful image loading after a short delay
    setTimeout(() => {
      this.width = 100;
      this.height = 100;
      if (this.onload) {
        this.onload();
      }
    }, 10);
  }
} as any;