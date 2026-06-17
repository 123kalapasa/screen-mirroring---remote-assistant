export type DevicePlatform = 'android' | 'ios' | 'windows' | 'macos' | 'linux';

export type ConnectionMode = 'wireless' | 'usb';

export type MirrorStatus = 'disconnected' | 'pairing' | 'connected' | 'reconnecting';

export interface MirrorDevice {
  id: string;
  name: string;
  platform: DevicePlatform;
  ipAddress?: string;
  isConnected: boolean;
  resolution: string;
  fps: number;
  batteryLevel?: number;
}

export interface TelemetryStats {
  fps: number;
  latencyMs: number;
  bitrateMbps: number;
  packetsLost: number;
  resolution: string;
  audioDelayMs: number;
  codec: string;
}

export interface TerminalLog {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'command';
}

export interface ControlGesture {
  type: 'click' | 'swipe' | 'keydown' | 'keyup' | 'macro';
  x?: number; // 0-100 percentage
  y?: number; // 0-100 percentage
  endX?: number;
  endY?: number;
  key?: string;
  timestamp: number;
}

export interface AudioChannelConfig {
  id: string;
  name: string;
  enabled: boolean;
  volume: number; // 0-1
  sampleRate: number; // Hz
  latencyPreset: 'ultra-low' | 'balanced' | 'stable';
}

export interface PairingCodeInfo {
  code: string;
  createdAt: number;
  expiresAt: number;
}
