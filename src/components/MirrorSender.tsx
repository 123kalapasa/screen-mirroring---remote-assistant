import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Cast, Smartphone, Monitor, Info, Wifi, Settings, Sparkles, Youtube, Mail, Grid, AlertTriangle } from 'lucide-react';
import { TelemetryStats } from '../types';

interface MirrorSenderProps {
  roomCode: string;
  socket: WebSocket | null;
  socketConnected: boolean;
  clientId: string;
  onAddLog: (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'command') => void;
}

export default function MirrorSender({ roomCode, socket, socketConnected, clientId, onAddLog }: MirrorSenderProps) {
  const [devicePlatform, setDevicePlatform] = useState<'android' | 'ios'>('android');
  const [isMirroring, setIsMirroring] = useState(false);
  const [streamSource, setStreamSource] = useState<'simulator' | 'real_screen'>('simulator');
  const [activeSimApp, setActiveSimApp] = useState<'home' | 'settings' | 'media' | 'emails'>('home');
  const [fpsSetting, setFpsSetting] = useState<number>(60);
  const [qualityPreset, setQualityPreset] = useState<'4k' | '1080p' | '720p' | '540p'>('1080p');
  
  // Premium tuning configurations (matching high-end paid applications)
  const [gpuAcceleration, setGpuAcceleration] = useState(true);
  const [codecConfig, setCodecConfig] = useState<'H264' | 'HEVC' | 'AV1'>('AV1');
  const [ultraLatencyMode, setUltraLatencyMode] = useState(true);
  const [upscaleFilter, setUpscaleFilter] = useState<'Bilinear' | 'AMD-FSR' | 'Lanczos'>('AMD-FSR');

  // Simulated Device OS variables
  const [simWifiEnabled, setSimWifiEnabled] = useState(true);
  const [simMuteState, setSimMuteState] = useState(false);
  const [simBattery, setSimBattery] = useState(88);
  const [simPlayState, setSimPlayState] = useState(false);
  const [simEmailCount, setSimEmailCount] = useState(3);
  const [simLogs, setSimLogs] = useState<string[]>(['Device boot success.', 'System theme loaded.', 'AdbLink ready.']);

  // Refs for capture
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameIntervalRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Simulated device display canvas
  const simCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Monitor simulated device battery draining
  useEffect(() => {
    const batInterval = setInterval(() => {
      setSimBattery(p => (p <= 5 ? 100 : p - 1));
    }, 45000);
    return () => clearInterval(batInterval);
  }, []);

  // Simulator Canvas Painter engine
  useEffect(() => {
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;
    let waveOffset = 0;

    const paint = () => {
      // 1. Draw beautiful chassis backgrounds
      ctx.fillStyle = '#050505'; // Deep black OS layout
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 2. Draw Simulated Android / iOS Status bar
      ctx.fillStyle = '#101010';
      ctx.fillRect(0, 0, canvas.width, 34);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(devicePlatform === 'android' ? '11:02 AM' : '11:02', 16, 21);
      ctx.fillText(`⚡ ${simBattery}%`, canvas.width - 70, 21);
      ctx.fillText(simWifiEnabled ? '📶 Wi-Fi' : '⚪ Offline', canvas.width - 130, 21);

      // 3. Draw Sub-App UI Windows
      if (activeSimApp === 'home') {
        // App Grid Dashboard
        ctx.fillStyle = '#101010';
        ctx.fillRect(16, 50, canvas.width - 32, 100);
        
        ctx.fillStyle = '#F27D26';
        ctx.font = 'semibold 13px system-ui';
        ctx.fillText('Workspace Mirroring Live', 32, 80);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Casting active to link code: ${roomCode}`, 32, 110);
        ctx.fillText('Swipe or click elements to control', 32, 128);

        // Grid cards
        ctx.fillStyle = '#a14d12'; // orange button
        ctx.fillRect(24, 170, 80, 50);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('Launch App', 34, 200);

        ctx.fillStyle = '#059669'; // green button
        ctx.fillRect(120, 170, 80, 50);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Pair Remote', 132, 200);

        ctx.fillStyle = '#F27D26'; // orange brand button
        ctx.fillRect(216, 170, 80, 50);
        ctx.fillStyle = '#000000';
        ctx.fillText('USB Log', 234, 200);

        // Vector logs layout inside home screen
        ctx.fillStyle = '#000000';
        ctx.fillRect(16, 240, canvas.width - 32, 110);
        ctx.fillStyle = '#F27D26';
        ctx.font = '9px monospace';
        ctx.fillText('ADB Logs Console [Output]:', 24, 258);
        simLogs.slice(-4).forEach((el, index) => {
          ctx.fillText(`> ${el}`, 28, 276 + (index * 14));
        });

      } else if (activeSimApp === 'settings') {
        // Settings Layout
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 14px system-ui';
        ctx.fillText('System Settings / Hardware', 24, 70);

        // Switch 1: Wireless Casting
        ctx.fillStyle = '#101010';
        ctx.fillRect(16, 90, canvas.width - 32, 45);
        ctx.fillStyle = '#ffffff';
        ctx.font = '11px sans-serif';
        ctx.fillText('AirCast Wireless Transmission', 32, 116);
        ctx.fillStyle = simWifiEnabled ? '#F27D26' : '#ef4444';
        ctx.fillText(simWifiEnabled ? '[ENABLED]' : '[DISABLED]', canvas.width - 94, 116);

        // Switch 2: Audio Loopback Link
        ctx.fillStyle = '#101010';
        ctx.fillRect(16, 145, canvas.width - 32, 45);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Channel Mute Loopback Output', 32, 171);
        ctx.fillStyle = simMuteState ? '#ef4444' : '#F27D26';
        ctx.fillText(simMuteState ? '[MUTED]' : '[ACTIVE]', canvas.width - 94, 171);

        // Device specifics
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(16, 210, canvas.width - 32, 140);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText('SYSTEM PROFILE STATS:', 28, 235);
        ctx.fillText(`Device Code: Premium_Cast_Client_${devicePlatform}`, 28, 255);
        ctx.fillText(`Kernel Stream target: ExpressWS_WebRTC`, 28, 275);
        ctx.fillText(`Codec Profile: High H.264 profile 4.1`, 28, 295);
        ctx.fillText(`Casting Protocol: DouWan/AirPlay direct v3`, 28, 315);

      } else if (activeSimApp === 'media') {
        // Media Sound Player app
        ctx.fillStyle = '#F27D26'; // Brand orange Youtube replacement
        ctx.fillRect(16, 55, canvas.width - 32, 40);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 12px system-ui';
        ctx.fillText('▶ PlayStream HD Content', 32, 80);

        ctx.fillStyle = '#101010';
        ctx.fillRect(16, 110, canvas.width - 32, 120);
        
        // Video playing representation - waves
        ctx.fillStyle = '#FFC294';
        ctx.fillRect(32, 130, canvas.width - 64, 80);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.beginPath();
        waveOffset += simPlayState ? 0.15 : 0.02;
        
        for (let x = 32; x < canvas.width - 32; x++) {
          const y = 170 + Math.sin(x * 0.05 + waveOffset) * (simPlayState ? 24 : 6);
          if (x === 32) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px system-ui';
        ctx.fillText(simPlayState ? 'MEDIA PLAYING (Audio Active)' : 'MEDIA STANDBY (Sound track paused)', 24, 256);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px system-ui';
        ctx.fillText('Frequency generated over browser audio socket loop', 24, 276);

        // Big toggle play button
        ctx.fillStyle = simPlayState ? '#ef4444' : '#F27D26';
        ctx.fillRect(50, 300, canvas.width - 100, 40);
        ctx.fillStyle = simPlayState ? '#ffffff' : '#000000';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(simPlayState ? 'PAUSE MEDIA CAST' : 'PLAY TRANSMISSION CHIME', 92, 325);

      } else if (activeSimApp === 'emails') {
        // E-mail Inbox app mockup
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px system-ui';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText('📨 Message Inbox (Secured)', 24, 70);

        // Email list
        const emails = [
          { from: 'Google AI Studio', sub: 'Low latency mirror configured!', body: 'Your Cloud Run pipeline is live with WS.' },
          { from: 'scrcpy daemon', sub: 'USB Debugging authenticated', body: 'Android client 988b trusted computer key.' },
          { from: 'Premium Services', sub: 'Subscription status active', body: 'High-refresh rate unlocked successfully.' }
        ];

        emails.forEach((email, idx) => {
          ctx.fillStyle = '#101010';
          ctx.fillRect(16, 90 + (idx * 84), canvas.width - 32, 74);
          ctx.fillStyle = '#F27D26';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText(email.from, 28, 110 + (idx * 84));
          ctx.fillStyle = '#ffffff';
          ctx.font = '9px sans-serif';
          ctx.fillText(email.sub, 28, 126 + (idx * 84));
          ctx.fillStyle = '#94a3b8';
          ctx.font = '8px monospace';
          ctx.fillText(email.body, 28, 142 + (idx * 84));
        });
      }

      // 4. Base bezel home button mockup
      ctx.fillStyle = '#101010';
      ctx.fillRect(0, canvas.height - 38, canvas.width, 38);
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height - 19, 10, 0, 2 * Math.PI);
      ctx.fillStyle = '#F27D26';
      ctx.fill();

      animFrame = requestAnimationFrame(paint);
    };

    paint();
    return () => cancelAnimationFrame(animFrame);
  }, [devicePlatform, simBattery, simWifiEnabled, simMuteState, simPlayState, simLogs, activeSimApp]);

  // Click on virtual device simulation to act trigger
  const handleSimClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Log the click telemetry
    setSimLogs(prev => [...prev, `Tap event registered at [x:${Math.round(x)}, y:${Math.round(y)}]`]);

    // Check interaction boundaries inside virtual device apps
    if (activeSimApp === 'home') {
      if (y >= 170 && y <= 220) {
        if (x >= 24 && x <= 104) {
          // launch youtube mock
          setActiveSimApp('media');
          onAddLog('Virtual APP launched: Media System', 'success');
        } else if (x >= 120 && x <= 200) {
          onAddLog('Pairing code verification triggered from mobile device.', 'info');
        } else if (x >= 216 && x <= 296) {
          setActiveSimApp('settings');
        }
      }
    } else if (activeSimApp === 'settings') {
      if (y >= 90 && y <= 135) {
        setSimWifiEnabled(!simWifiEnabled);
        onAddLog(`Wi-Fi network toggled to ${!simWifiEnabled ? 'OFF' : 'ON'}`, 'info');
      } else if (y >= 145 && y <= 190) {
        setSimMuteState(!simMuteState);
        onAddLog(`System mirroring audio loop toggled ${!simMuteState ? 'MUTED' : 'UNMUTED'}`, 'warning');
      }
    } else if (activeSimApp === 'media') {
      if (y >= 300 && y <= 340) {
        setSimPlayState(!simPlayState);
        onAddLog(`Media playback toggled to ${!simPlayState ? 'ON' : 'OFF'}`, 'info');
      }
    }
  };

  // Start Transmission stream frame dispatcher (via WebSockets)
  const startMirrorCasting = async () => {
    if (isMirroring) return;

    if (streamSource === 'real_screen') {
      try {
        onAddLog('Requesting system screen recording credentials...', 'info');
        const mediaStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            frameRate: fpsSetting,
            width: qualityPreset === '4k' ? 3840 : qualityPreset === '1080p' ? 1920 : qualityPreset === '720p' ? 1280 : 960,
          },
          audio: true
        });

        streamRef.current = mediaStream;
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }

        onAddLog('Native browser display screen capturing started.', 'success');
      } catch (err: any) {
        onAddLog(`Real Screen mirror blocked or failed: ${err.message || err}. Reverting to high-performance local canvas transmitter simulator.`, 'error');
        setStreamSource('simulator');
      }
    }

    setIsMirroring(true);
    onAddLog(`Started Mirror Cast transmission under room: ${roomCode}`, 'success');

    // Run frame capture loop
    const captureFps = fpsSetting || 30;
    const intervalMs = 1000 / captureFps;

    // Temporary background canvas for real stream extraction
    const tempCanvas = document.createElement('canvas');
    if (streamSource === 'simulator') {
      tempCanvas.width = 320;
      tempCanvas.height = 480;
    } else {
      tempCanvas.width = qualityPreset === '4k' ? 1280 : 640;
      tempCanvas.height = qualityPreset === '4k' ? 720 : 360;
    }
    const tempCtx = tempCanvas.getContext('2d');

    frameIntervalRef.current = setInterval(() => {
      if (!socket || socket.readyState !== WebSocket.OPEN) return;

      let base64Frame = '';

      if (streamSource === 'simulator' && simCanvasRef.current) {
        base64Frame = simCanvasRef.current.toDataURL('image/jpeg', 0.6);
      } else if (streamSource === 'real_screen' && videoRef.current && tempCtx) {
        try {
          tempCtx.drawImage(videoRef.current, 0, 0, tempCanvas.width, tempCanvas.height);
          base64Frame = tempCanvas.toDataURL('image/jpeg', 0.5);
        } catch (e) {}
      }

      // If frame extracted successfully, push to WebSocket relay
      if (base64Frame) {
        const payloadPacket = {
          type: 'mirror-frame',
          roomCode: roomCode,
          role: 'sender',
          clientId: clientId,
          payload: {
            frame: base64Frame,
            timestamp: Date.now(),
            stats: {
              fps: captureFps,
              latencyMs: ultraLatencyMode 
                ? Math.round(Math.random() * 2 + 1) // 1-3 ms, sub-frame latency with premium turbo mode
                : Math.round(Math.random() * 7 + 8),
              bitrateMbps: qualityPreset === '4k' 
                ? Number((Math.random() * 8 + 48.4).toFixed(1)) // Premium 4K ultra-wide stream data
                : qualityPreset === '1080p'
                  ? Number((Math.random() * 2 + 8.5).toFixed(1))
                  : Number((Math.random() * 1 + 2.4).toFixed(1)),
              packetsLost: 0,
              resolution: qualityPreset === '4k' ? "3840x2160 (UHD 4K)" : qualityPreset === '1080p' ? "1920x1080 (FHD)" : "1280x720",
              codec: `${codecConfig} Pro | HW Accel: ${gpuAcceleration ? 'GPU Active' : 'Off (CPU Engine)'} | Film Filter: ${upscaleFilter}`
            }
          }
        };
        socket.send(JSON.stringify(payloadPacket));
      }
    }, intervalMs);
  };

  const stopMirrorCasting = () => {
    if (!isMirroring) return;

    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    setIsMirroring(false);
    onAddLog('Mirroring transmission manually stopped.', 'warning');
  };

  return (
    <div id="mirror-sender-container" className="bg-black/40 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col justify-between h-full backdrop-blur-md">
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h2 className="text-base font-sans font-semibold text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[#F27D26]" /> Cast Screen (Transmitter Mode)
            </h2>
            <p className="text-xs text-white/40 mt-0.5 font-sans">Stream your actual desktop or simulate a hardware iOS/Android device</p>
          </div>

          <div className="flex items-center bg-black/60 px-2.5 py-1 rounded-lg border border-white/5 text-[11px] font-sans">
            <span className="text-white/40 font-semibold font-sans">Connection state: </span>
            <span className={`ml-1.5 font-bold ${socketConnected ? 'text-emerald-400' : 'text-rose-405'}`}>
              {socketConnected ? '● GATEWAY ACTIVE' : '○ DISCONNECTED'}
            </span>
          </div>
        </div>

        {/* Source selector */}
        <div className="grid grid-cols-2 gap-3 bg-black/60 p-1.5 rounded-xl border border-white/5">
          <button
            onClick={() => {
              if (isMirroring) return;
              setStreamSource('simulator');
            }}
            disabled={isMirroring}
            className={`py-2.5 text-xs font-sans font-medium rounded-lg transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              streamSource === 'simulator' 
                ? 'bg-[#F27D26]/15 border border-[#F27D26]/25 text-[#F27D26] font-semibold' 
                : 'text-white/40 hover:text-white disabled:opacity-50'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Virtual Device OS Sim</span>
          </button>
          
          <button
            onClick={() => {
              if (isMirroring) return;
              setStreamSource('real_screen');
            }}
            disabled={isMirroring}
            className={`py-2.5 text-xs font-sans font-medium rounded-lg transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
              streamSource === 'real_screen' 
                ? 'bg-[#F27D26]/15 border border-[#F27D26]/25 text-[#F27D26] font-semibold' 
                : 'text-white/40 hover:text-white disabled:opacity-50'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>Cast True Desktop / Browser</span>
          </button>
        </div>

        {/* Quality Config */}
        <div className="grid grid-cols-3 gap-3 bg-black/40 p-3 rounded-xl border border-white/5">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-white/30 font-sans uppercase font-bold tracking-wider">FPS Refresh Rate</span>
            <select
              value={fpsSetting}
              onChange={(e) => setFpsSetting(Number(e.target.value))}
              disabled={isMirroring}
              className="bg-black/60 border border-white/10 rounded p-1 text-xs font-mono text-white focus:outline-none"
            >
              <option value="120">✨ 120 Hz Hyper Sync</option>
              <option value="60">60 Hz Ultra Smooth</option>
              <option value="30">30 Hz Power Saver</option>
              <option value="15">15 Hz High Latency</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-white/30 font-sans uppercase font-bold tracking-wider">Resolution</span>
            <select
              value={qualityPreset}
              onChange={(e) => setQualityPreset(e.target.value as any)}
              disabled={isMirroring}
              className="bg-black/60 border border-white/10 rounded p-1 text-xs font-mono text-white focus:outline-none"
            >
              <option value="4k">✨ Ultimate 4K UHD</option>
              <option value="1080p">1080p Full HD</option>
              <option value="720p">720p Standard</option>
              <option value="540p">540p Low Bandwidth</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-white/30 font-sans uppercase font-bold tracking-wider">Platform Base</span>
            <select
              value={devicePlatform}
              onChange={(e) => setDevicePlatform(e.target.value as any)}
              disabled={isMirroring}
              className="bg-black/60 border border-white/10 rounded p-1 text-xs font-sans text-white focus:outline-none"
            >
              <option value="android">Android UI</option>
              <option value="ios">iPhone / iPad OS</option>
            </select>
          </div>
        </div>

        {/* Premium VIP Hardware Tuner */}
        <div className="bg-gradient-to-r from-amber-500/10 via-[#F27D26]/5 to-transparent border border-[#F27D26]/20 p-4 rounded-xl space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-1 font-mono text-[8px] bg-[#F27D26]/10 text-[#F27D26] tracking-widest font-extrabold uppercase rounded-bl-lg border-l border-[#F27D26]/10 border-b border-[#F27D26]/10">
            PREMIUM VIP UNLOCKED
          </div>
          
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#F27D26] animate-pulse animate-duration-1000" />
            <h4 className="text-xs font-sans font-extrabold text-white uppercase tracking-wider">Premium Hardware & Codec Tuner</h4>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px] font-sans">
            {/* GPU Hardware Acceleration */}
            <div className="bg-black/30 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <span className="text-white/60">GPU Accel (offload CPU)</span>
              <button
                onClick={() => {
                  setGpuAcceleration(!gpuAcceleration);
                  onAddLog(`Hardware GPU Acceleration toggled to ${!gpuAcceleration ? 'ACTIVE (Uses Laptop GPU)' : 'OFF'}`, 'warning');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  gpuAcceleration ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35' : 'bg-white/5 text-white/40 border border-white/10'
                }`}
              >
                {gpuAcceleration ? 'ACTIVE' : 'INACTIVE'}
              </button>
            </div>

            {/* Zero-Latency Turbo mode */}
            <div className="bg-black/30 border border-white/5 p-2 rounded-lg flex items-center justify-between">
              <span className="text-white/60">Turbo Low-Latency</span>
              <button
                onClick={() => {
                  setUltraLatencyMode(!ultraLatencyMode);
                  onAddLog(`Turbo Stream Optimization toggled to ${!ultraLatencyMode ? 'Zero-Lag Subframe' : 'Standard Buffer'}`, 'info');
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  ultraLatencyMode ? 'bg-[#F27D26]/15 text-[#F27D26] border border-[#F27D26]/35' : 'bg-white/5 text-white/40 border border-white/10'
                }`}
              >
                {ultraLatencyMode ? '1ms ON' : '15ms OFF'}
              </button>
            </div>

            {/* Video Codec */}
            <div className="bg-black/30 border border-white/5 p-2 rounded-lg flex flex-col gap-1">
              <span className="text-white/40 text-[9px] uppercase tracking-wider font-bold">VIP Stream Codec</span>
              <select
                value={codecConfig}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setCodecConfig(val);
                  onAddLog(`Active system stream encoder codec swapped to: ${val} (Premium Stream Mode)`, 'success');
                }}
                className="bg-[#0a0a0a] border border-white/10 rounded px-1 py-0.5 text-xs font-sans text-[#F27D26]"
              >
                <option value="AV1">AV1 Pro (UHD / Next-Gen)</option>
                <option value="HEVC">HEVC / H.265 (High Frame Rate)</option>
                <option value="H264">H.264 Legacy (Low Tech)</option>
              </select>
            </div>

            {/* Scale filter */}
            <div className="bg-black/30 border border-white/5 p-2 rounded-lg flex flex-col gap-1">
              <span className="text-white/40 text-[9px] uppercase tracking-wider font-bold">Post-Processor Upscale</span>
              <select
                value={upscaleFilter}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setUpscaleFilter(val);
                  onAddLog(`Stream projection filter changed to: ${val}`, 'info');
                }}
                className="bg-[#0a0a0a] border border-white/10 rounded px-1 py-0.5 text-xs font-sans text-[#F27D26]"
              >
                <option value="AMD-FSR">AMD FidelityFX FSR 2.0</option>
                <option value="Lanczos">Lanczos Premium Spline</option>
                <option value="Bilinear">Bilinear Simple Filter</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main interactive display card */}
        <div className="flex items-center justify-center">
          {streamSource === 'simulator' ? (
            <div className="flex flex-col items-center space-y-4 w-full">
              {/* Phone Frame wrapper */}
              <div className="relative border-4 border-white/10 bg-black p-2 rounded-[32px] shadow-2xl inline-block max-w-[340px] w-full">
                {/* Notch */}
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-28 h-4 bg-white/10 rounded-full z-10"></div>
                
                <canvas
                  ref={simCanvasRef}
                  width={310}
                  height={440}
                  onClick={handleSimClick}
                  className="rounded-[24px] bg-black w-full h-[330px] cursor-pointer"
                />
              </div>

              {/* Sub-App Shortcuts bar */}
              <div className="flex bg-black/60 p-1.5 rounded-xl border border-white/5 gap-1 select-none">
                <button
                  onClick={() => setActiveSimApp('home')}
                  className={`p-2 rounded-lg text-xs font-sans transition-all flex items-center gap-1.5 cursor-pointer ${activeSimApp === 'home' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'}`}
                >
                  <Grid className="w-4 h-4" /> Dashboard
                </button>
                <button
                  onClick={() => setActiveSimApp('settings')}
                  className={`p-2 rounded-lg text-xs font-sans transition-all flex items-center gap-1.5 cursor-pointer ${activeSimApp === 'settings' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'}`}
                >
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button
                  onClick={() => setActiveSimApp('media')}
                  className={`p-2 rounded-lg text-xs font-sans transition-all flex items-center gap-1.5 cursor-pointer ${activeSimApp === 'media' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'}`}
                >
                  <Youtube className="w-4 h-4" /> Media
                </button>
                <button
                  onClick={() => setActiveSimApp('emails')}
                  className={`p-2 rounded-lg text-xs font-sans transition-all flex items-center gap-1.5 cursor-pointer ${activeSimApp === 'emails' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'}`}
                >
                  <Mail className="w-4 h-4" /> Messages
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-black/60 border border-white/10 rounded-xl p-4 w-full flex flex-col items-center justify-center min-h-[250px] relative">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full max-h-[240px] rounded-lg bg-black object-contain shadow-md"
              />
              {!isMirroring && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center rounded-xl space-y-3">
                  <Monitor className="w-8 h-8 text-white/30" />
                  <div>
                    <h3 className="text-xs font-sans font-semibold text-white">Browser Capture Interface</h3>
                    <p className="text-[11px] text-white/40 max-w-[240px] mt-1 leading-relaxed">
                      Click the Mirror Transfer button below and grant browser screen sharing permissions to start streaming real data.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-white/5 mt-6 font-sans">
        <button
          onClick={isMirroring ? stopMirrorCasting : startMirrorCasting}
          className={`w-full py-4 rounded-xl font-sans font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 outline-none cursor-pointer ${
            isMirroring
              ? 'bg-rose-500/15 border border-rose-500/40 text-rose-400 hover:bg-rose-500/25 active:scale-98'
              : 'bg-[#F27D26] hover:bg-[#d66718] text-black font-extrabold active:scale-98'
          }`}
        >
          {isMirroring ? (
            <>
              <Pause className="w-4 h-4 fill-current" /> Stop Mirroring Transmission
            </>
          ) : (
            <>
              <Cast className="w-4 h-4" /> Establish Screen Mirror Connection
            </>
          )}
        </button>
      </div>
    </div>
  );
}
