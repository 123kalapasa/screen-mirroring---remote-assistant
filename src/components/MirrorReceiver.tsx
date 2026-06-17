import React, { useState, useEffect, useRef } from 'react';
import { Monitor, Cpu, ChevronRight, Zap, RefreshCw, Layers, Sliders, Smartphone, AlertTriangle } from 'lucide-react';
import { TelemetryStats } from '../types';

interface MirrorReceiverProps {
  roomCode: string;
  socket: WebSocket | null;
  socketConnected: boolean;
  onAddLog: (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'command') => void;
}

export default function MirrorReceiver({ roomCode, socket, socketConnected, onAddLog }: MirrorReceiverProps) {
  const [activeFrame, setActiveFrame] = useState<string | null>(null);
  const [lastFrameTime, setLastFrameTime] = useState<number>(0);
  
  // Real-time telemetry specs
  const [stats, setStats] = useState<TelemetryStats>({
    fps: 0,
    latencyMs: 0,
    bitrateMbps: 0,
    packetsLost: 0,
    resolution: "320x480",
    audioDelayMs: 45,
    codec: "AV1 / H.264 Low Latency"
  });

  const [activeSenderDevice, setActiveSenderDevice] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [hudCoords, setHudCoords] = useState({ x: 0, y: 0 });

  // Stream signal rate states for low latency micro-graphs
  const [latencyHistory, setLatencyHistory] = useState<number[]>([12, 14, 11, 15, 12, 10, 13, 11, 14, 12, 13]);

  useEffect(() => {
    if (!socket) return;

    const handleRoomMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        const { type, payload } = data;

        if (type === 'stream-frame') {
          setActiveFrame(payload.frame);
          setLastFrameTime(payload.timestamp);
          
          if (payload.stats) {
            setStats(payload.stats);
            // Append newest latency to graph queue
            setLatencyHistory(prev => {
              const next = [...prev.slice(-15), payload.stats.latencyMs];
              return next;
            });
          }
        } else if (type === 'sender-connected') {
          setActiveSenderDevice(payload.senderInfo?.name || "Premium Client Streamer");
          onAddLog(`Remote sender device joined room: ${payload.senderInfo?.name || 'Device'}`, 'success');
        } else if (type === 'sender-disconnected') {
          setActiveSenderDevice(null);
          setActiveFrame(null);
          onAddLog('Remote sender device left the room.', 'warning');
        } else if (type === 'stats-update') {
          setStats(p => ({ ...p, ...payload }));
        }
      } catch (err) {}
    };

    socket.addEventListener('message', handleRoomMessage);
    return () => {
      socket.removeEventListener('message', handleRoomMessage);
    };
  }, [socket]);

  // Translate clicks on mirroring target monitor back to Sender device
  const handleDisplayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeFrame || !socket || socket.readyState !== WebSocket.OPEN) return;

    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert to percentage parameters
    const pctX = Math.round((clickX / rect.width) * 100);
    const pctY = Math.round((clickY / rect.height) * 100);

    onAddLog(`Remote gesture gesture injected: click at [x:${pctX}%, y:${pctY}%]`, 'info');

    // Transfer action back to Sender to coordinate
    const actionPacket = {
      type: 'control-gesture',
      roomCode: roomCode,
      role: 'receiver',
      payload: {
        type: 'click',
        x: pctX,
        y: pctY,
        timestamp: Date.now()
      }
    };
    socket.send(JSON.stringify(actionPacket));
  };

  // Tracking mouse movement within receiver monitor to display interactive telemetry HUD
  const handleDisplayMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left));
    const y = Math.round((e.clientY - rect.top));
    setHudCoords({ x, y });
  };

  return (
    <div id="mirror-receiver-container" className="bg-black/40 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col justify-between h-full backdrop-blur-md">
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h2 className="text-base font-sans font-semibold text-white flex items-center gap-2">
              <Monitor className="w-5 h-5 text-[#F27D26]" /> Remote Mirror Display Monitor
            </h2>
            <p className="text-xs text-white/40 mt-0.5 font-sans">Displays low-latency frames synced via network rooms</p>
          </div>

          <div className="flex items-center bg-black/60 px-2.5 py-1 rounded-lg border border-white/5 text-[10px] font-mono text-white/40">
            <span>PAIRING ROOM: </span>
            <span className="text-[#F27D26] font-bold ml-1">{roomCode}</span>
          </div>
        </div>

        {/* Live Video Monitor Frame */}
        <div className="relative flex items-center justify-center bg-black/60 rounded-xl border border-white/5 overflow-hidden p-2 min-h-[300px]">
          {activeFrame ? (
            <div 
              onMouseMove={handleDisplayMouseMove}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              onClick={handleDisplayClick}
              className="relative cursor-crosshair group max-w-[320px] w-full aspect-[2/3] max-h-[360px]"
            >
              <img
                src={activeFrame}
                alt="Mirrored Stream Frame"
                className="w-full h-full object-contain rounded-lg border border-white/10"
              />

              {/* Dynamic HUD Grid Hover Elements */}
              {isHovered && (
                <div className="absolute inset-0 bg-transparent pointer-events-none select-none">
                  {/* Scope lines */}
                  <div className="absolute left-[2px] right-[2px] bg-[#F27D26]/20 h-[1px]" style={{ top: `${hudCoords.y}px` }}></div>
                  <div className="absolute top-[2px] bottom-[2px] bg-[#F27D26]/20 w-[1px]" style={{ left: `${hudCoords.x}px` }}></div>
                  
                  {/* Coords overlay badge */}
                  <span className="absolute bg-[#F27D26] text-black font-mono text-[9px] font-bold px-1.5 py-0.5 rounded shadow-lg" style={{ left: `${hudCoords.x + 8}px`, top: `${hudCoords.y + 8}px` }}>
                    [{Math.round(hudCoords.x)}, {Math.round(hudCoords.y)}]
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center text-white/40 space-y-4">
              <div className="p-3 bg-black/40 border border-white/5 rounded-full animate-pulse">
                <Smartphone className="w-8 h-8 text-[#F27D26]" />
              </div>
              <div className="space-y-1 max-w-[260px]">
                <h3 className="text-xs font-sans font-semibold text-white/80">Awaiting Screen Signal</h3>
                <p className="text-[11px] text-white/40 leading-relaxed font-sans">
                  Open another tab, join room **{roomCode}** as a "Sender", and click "Establish Screen Mirror Connection".
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-white/40 bg-black/40 px-2.5 py-1 rounded border border-white/5 font-mono">
                <RefreshCw className="w-3 h-3 text-[#F27D26] animate-spin" /> Live Discovery Signal Scanning
              </div>
            </div>
          )}
        </div>

        {/* Telemetry diagnostics panel */}
        <div className="bg-black/60 border border-white/5 p-4 rounded-xl space-y-3">
          <h3 className="text-xs font-sans font-semibold text-white flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-[#F27D26]" /> Live Stream Telemetry & Performance
          </h3>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-black/40 p-2.5 rounded-lg border border-white/5">
              <span className="text-[10px] text-white/30 block uppercase font-mono mb-1">FPS Rate</span>
              <span className="font-mono text-white font-bold">{activeFrame ? stats.fps : '0'} Hz</span>
            </div>
            
            <div className="bg-black/40 p-2.5 rounded-lg border border-white/5">
              <span className="text-[10px] text-white/30 block uppercase font-mono mb-1">Mirror Latency</span>
              <span className="font-mono text-[#F27D26] font-bold">{activeFrame ? stats.latencyMs : '0'} ms</span>
            </div>

            <div className="bg-black/40 p-2.5 rounded-lg border border-white/5">
              <span className="text-[10px] text-white/30 block uppercase font-mono mb-1">Network Bitrate</span>
              <span className="font-mono text-amber-500 font-bold">{activeFrame ? stats.bitrateMbps : '0.0'} Mbps</span>
            </div>

            <div className="bg-black/40 p-2.5 rounded-lg border border-white/5">
              <span className="text-[10px] text-white/30 block uppercase font-mono mb-1">Resolution</span>
              <span className="font-mono text-white/75 font-medium">{activeFrame ? stats.resolution : '0x0'}</span>
            </div>
          </div>

          {/* Latency History Graph */}
          {activeFrame && (
            <div className="pt-2 border-t border-white/5">
              <div className="flex justify-between items-center text-[10px] text-white/40 font-sans mb-1.5">
                <span>Latency Timeline Indicator (Jitter Buffer):</span>
                <span className="text-[#F27D26] font-mono">Max: 15ms | Latency: {stats.latencyMs}ms</span>
              </div>
              {/* Draw custom micro stream bars chart */}
              <div className="flex items-end gap-1.5 h-10 px-1 bg-black/40 border border-white/5 rounded-lg pt-2 select-none">
                {latencyHistory.map((v, i) => (
                  <div
                    key={i}
                    style={{ height: `${Math.max(10, Math.min(100, (v / 25) * 100))}%` }}
                    className="flex-1 bg-[#F27D26]/20 hover:bg-[#F27D26] rounded-t border-t border-[#F27D26]/50 transition-all"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-white/5 mt-6 text-[10px] text-white/30 flex flex-col sm:flex-row items-center justify-between gap-2 select-none">
        <span className="flex items-center gap-1">
          <Zap className="text-[#F27D26] w-3 h-3 animate-pulse" /> Codec: {stats.codec}
        </span>
        <span>Packets Dropped: {stats.packetsLost}</span>
      </div>
    </div>
  );
}
