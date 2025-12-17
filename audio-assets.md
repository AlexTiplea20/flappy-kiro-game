# Audio Assets Specification

## Overview

Flappy Kiro uses a minimal audio design approach with carefully crafted sound effects that enhance gameplay without overwhelming the retro aesthetic. This document defines the technical and creative specifications for all audio assets in the game.

## Audio Architecture

### File Format Requirements
- **Primary Format**: WAV (uncompressed, high quality)
- **Fallback Format**: MP3 (for broader browser support)
- **Sample Rate**: 44.1 kHz
- **Bit Depth**: 16-bit
- **Channels**: Mono (single channel for smaller file size)

### Audio System Integration
- **Web Audio API**: Primary audio engine for modern browsers
- **HTML5 Audio**: Fallback for older browsers
- **Simultaneous Playback**: Support multiple sound instances
- **Volume Control**: Master volume and individual sound levels

## Sound Effect Specifications

### 1. Flap Sound (Jump Action)
- **Description**: Short whoosh sound when ghost jumps
- **Duration**: 0.1 seconds
- **Frequency Range**: 200-800 Hz (mid-range whoosh)
- **Volume**: Medium (0.7 relative to master)
- **Characteristics**: 
  - Quick attack (0.01s)
  - Smooth decay (0.09s)
  - Airy, wind-like texture
  - No reverb (dry sound)

**Existing Asset**: `kiro-introduction-starter-kit/assets/jump.wav`
**Trigger**: When player provides input (click/keypress)
**Frequency**: High (multiple times per second possible)

### 2. Score Sound (Point Achievement)
- **Description**: Pleasant chime when passing through pipes
- **Duration**: 0.2 seconds
- **Frequency Range**: 800-2000 Hz (bright, clear tone)
- **Volume**: Medium-High (0.8 relative to master)
- **Characteristics**:
  - Bell-like timbre
  - Clear attack (0.02s)
  - Natural decay (0.18s)
  - Slight reverb for warmth
  - Positive, rewarding feel

**Status**: New asset needed
**Trigger**: When ghost successfully passes through pipe gap
**Frequency**: Moderate (once per pipe passage)

### 3. Collision Sound (Game Over)
- **Description**: Soft thud when collision occurs
- **Duration**: 0.3 seconds
- **Frequency Range**: 100-400 Hz (low, muffled impact)
- **Volume**: High (0.9 relative to master)
- **Characteristics**:
  - Muffled impact sound
  - Quick attack (0.05s)
  - Extended decay (0.25s)
  - Low-pass filtered
  - Not harsh or jarring

**Existing Asset**: `kiro-introduction-starter-kit/assets/game_over.wav`
**Trigger**: When collision is detected
**Frequency**: Low (once per game session)

## Audio Implementation

### Sound Manager Interface
```typescript
interface AudioManager {
  // Core playback methods
  playFlap(): void;
  playScore(): void;
  playCollision(): void;
  
  // Volume control
  setMasterVolume(volume: number): void;
  setSoundVolume(soundType: SoundType, volume: number): void;
  
  // State management
  mute(): void;
  unmute(): void;
  isMuted(): boolean;
}

enum SoundType {
  FLAP = 'flap',
  SCORE = 'score', 
  COLLISION = 'collision'
}
```

### Audio Asset Loading
```typescript
interface AudioAsset {
  name: string;
  url: string;
  buffer?: AudioBuffer;
  element?: HTMLAudioElement;
  volume: number;
  duration: number;
}

const audioAssets: AudioAsset[] = [
  {
    name: 'flap',
    url: 'kiro-introduction-starter-kit/assets/jump.wav',
    volume: 0.7,
    duration: 0.1
  },
  {
    name: 'score',
    url: 'assets/score.wav', // New asset needed
    volume: 0.8,
    duration: 0.2
  },
  {
    name: 'collision',
    url: 'kiro-introduction-starter-kit/assets/game_over.wav',
    volume: 0.9,
    duration: 0.3
  }
];
```

## Performance Considerations

### Memory Management
- **Preload All Assets**: Load during game initialization
- **Audio Buffer Caching**: Keep decoded audio in memory
- **Instance Pooling**: Reuse audio nodes for frequent sounds
- **Cleanup**: Properly dispose of audio contexts

### Playback Optimization
- **Overlap Prevention**: Don't restart flap sound if already playing
- **Volume Ramping**: Smooth volume changes to prevent clicks
- **Context Management**: Handle audio context suspension/resume
- **Error Handling**: Graceful fallback when audio fails

### Browser Compatibility
```typescript
class AudioManager {
  private useWebAudio: boolean;
  private audioContext?: AudioContext;
  private audioElements: Map<string, HTMLAudioElement>;
  
  constructor() {
    this.useWebAudio = this.detectWebAudioSupport();
    this.initializeAudioSystem();
  }
  
  private detectWebAudioSupport(): boolean {
    return !!(window.AudioContext || window.webkitAudioContext);
  }
}
```

## Audio Configuration

### Volume Levels (game-config.json)
```json
{
  "audio": {
    "masterVolume": 0.8,
    "soundVolumes": {
      "flap": 0.7,
      "score": 0.8,
      "collision": 0.9
    },
    "enableAudio": true,
    "useWebAudio": true
  }
}
```

### User Controls
- **Master Volume Slider**: 0-100% control
- **Mute Toggle**: Quick audio disable/enable
- **Individual Sound Controls**: Fine-tune each sound type
- **Audio Enable/Disable**: Complete audio system toggle

## Sound Design Guidelines

### Retro Aesthetic Principles
- **Simple Waveforms**: Avoid complex synthesis
- **Clean Attacks**: Crisp sound initiation
- **Natural Decay**: Organic sound endings
- **Minimal Processing**: Light effects only
- **Consistent Style**: Cohesive audio palette

### Gameplay Integration
- **Non-Intrusive**: Sounds enhance, don't distract
- **Clear Feedback**: Immediate audio response to actions
- **Emotional Cues**: Positive/negative audio associations
- **Frequency Balance**: Avoid audio masking between sounds

## Asset Creation Requirements

### New Asset Needed: Score Sound
**Specifications for score.wav:**
- Duration: 0.2 seconds
- Sample Rate: 44.1 kHz, 16-bit, Mono
- Frequency: Bright chime (800-2000 Hz)
- Envelope: Quick attack (0.02s), natural decay (0.18s)
- Timbre: Bell-like, pleasant, rewarding
- Processing: Light reverb, no compression

**Creation Method:**
1. Synthesize bell tone at ~1200 Hz fundamental
2. Add harmonic overtones for richness
3. Apply gentle reverb (0.5s decay)
4. Normalize to -6dB peak
5. Export as 44.1kHz/16-bit WAV

## Testing and Quality Assurance

### Audio Testing Checklist
- [ ] All sounds load without errors
- [ ] Proper volume levels relative to each other
- [ ] No audio clipping or distortion
- [ ] Smooth playback across different browsers
- [ ] Graceful handling of audio context suspension
- [ ] Mute/unmute functionality works correctly
- [ ] Volume controls respond appropriately
- [ ] No memory leaks during extended play

### Browser Testing Matrix
- Chrome (Web Audio API)
- Firefox (Web Audio API)
- Safari (Web Audio API with quirks)
- Edge (Web Audio API)
- Mobile browsers (HTML5 Audio fallback)

## Implementation Priority

### Phase 1: Core Audio System
1. Implement AudioManager class
2. Load existing assets (jump.wav, game_over.wav)
3. Basic playback functionality
4. Volume and mute controls

### Phase 2: Enhanced Features
1. Create score.wav asset
2. Implement score sound playback
3. Add audio configuration system
4. Browser compatibility testing

### Phase 3: Polish
1. Audio performance optimization
2. Advanced volume controls
3. Audio preferences persistence
4. Accessibility features (visual audio indicators)