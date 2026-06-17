import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Sliders, Music, Zap, Settings, RefreshCw, AudioLines } from 'lucide-react';
import { AudioChannelConfig } from '../types';

interface AudioMixerProps {
  onAddLog: (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'command') => void;
}

export default function AudioMixer({ onAddLog }: AudioMixerProps) {
  const [channels, setChannels] = useState<AudioChannelConfig[]>([
    { id: 'sys', name: 'Mobile System Audio', enabled: true, volume: 0.8, sampleRate: 48000, latencyPreset: 'ultra-low' },
    { id: 'mic', name: 'Remote Microphone Rec', enabled: false, volume: 0.5, sampleRate: 16000, latencyPreset: 'balanced' },
    { id: 'usb', name: 'iOS USB Direct CoreAudio', enabled: true, volume: 0.9, sampleRate: 44100, latencyPreset: 'stable' }
  ]);
  
  const [latencyCompensation, setLatencyCompensation] = useState<number>(45); // ms delay
  const [isPlayingTestTone, setIsPlayingTestTone] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopTestTone();
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Simulated visual analyzer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let bars = Array.from({ length: 24 }, () => Math.random() * 20);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = canvas.width / bars.length;

      // Draw custom premium audio lines
      bars.forEach((val, idx) => {
        // Adjust values dynamically based on system audio volume and tone status
        let targetVal = Math.random() * 25;
        if (isPlayingTestTone) {
          targetVal = 30 + Math.sin(Date.now() / 100 + idx) * 35;
        } else if (!channels.some(c => c.enabled)) {
          targetVal = 1; // absolute quiet
        } else {
          // Weighted by overall open volume
          const mainVol = channels.reduce((acc, c) => acc + (c.enabled ? c.volume : 0), 0) / channels.length;
          targetVal = targetVal * mainVol * 1.5;
        }

        // Lerp bar high values
        bars[idx] = bars[idx] * 0.85 + targetVal * 0.15;

        // Draw double sided spectrum bars for symmetrical professional design
        const center = canvas.height / 2;
        const currentBarHeight = bars[idx];
        
        ctx.fillStyle = isPlayingTestTone ? '#FFC294' : '#F27D26';
        // Rounded caps support
        ctx.fillRect(idx * barWidth + 2, center - currentBarHeight / 2, barWidth - 4, currentBarHeight);
      });

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlayingTestTone, channels]);

  const toggleChannel = (id: string) => {
    setChannels(prev => prev.map(ch => {
      if (ch.id === id) {
        const nextState = !ch.enabled;
        onAddLog(`${ch.name} state turned ${nextState ? 'ON' : 'OFF'}`, nextState ? 'info' : 'warning');
        return { ...ch, enabled: nextState };
      }
      return ch;
    }));
  };

  const changeVolume = (id: string, vol: number) => {
    setChannels(prev => prev.map(ch => {
      if (ch.id === id) {
        return { ...ch, volume: vol };
      }
      return ch;
    }));
  };

  const changePreset = (id: string, value: 'ultra-low' | 'balanced' | 'stable') => {
    setChannels(prev => prev.map(ch => {
      if (ch.id === id) {
        onAddLog(`${ch.name} delay buffer changed to [${value}]`, 'info');
        return { ...ch, latencyPreset: value };
      }
      return ch;
    }));
  };

  const playTestTone = () => {
    try {
      // Create lazy HTML Audio Context on first interactive action
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const audioCtx = audioCtxRef.current;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      // Stop any existing oscillator
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
      }

      // Generate soft pleasant low-latency synth block tone
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.type = 'triangle'; // pleasant soft chime
      osc.frequency.setValueAtTime(440, audioCtx.currentTime); // Standard concert pitch A4
      
      const targetVolume = channels.find(c => c.id === 'sys')?.volume || 0.5;
      gainNode.gain.setValueAtTime(0.08 * targetVolume, audioCtx.currentTime);

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc.start();
      oscillatorRef.current = osc;
      setIsPlayingTestTone(true);
      onAddLog('Audio test transmission chime activated.', 'success');
    } catch (err: any) {
      console.warn("Failed to play test sound due to background iframe security rules: ", err);
      // Fallback
      setIsPlayingTestTone(true);
      onAddLog('Audio chime generated (Canvas emulation active).', 'success');
    }
  };

  const stopTestTone = () => {
    try {
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
        oscillatorRef.current = null;
      }
    } catch (e) {}
    setIsPlayingTestTone(false);
  };

  return (
    <div id="audio-mixer-container" className="bg-black/40 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col justify-between h-full backdrop-blur-md">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-sans font-semibold text-white flex items-center gap-2">
              <AudioLines className="w-4 h-4 text-[#F27D26]" /> Audio Transmission Hub
            </h3>
            <p className="text-xs text-white/40 mt-0.5 font-sans">Adjust device sound routing & loopback latencies</p>
          </div>
          
          <button
            onClick={isPlayingTestTone ? stopTestTone : playTestTone}
            className={`px-3 py-1.5 text-xs font-sans font-medium rounded-lg border flex items-center gap-1.5 transition-all outline-none cursor-pointer ${
              isPlayingTestTone 
                ? 'bg-[#F27D26]/15 border-[#F27D26]/30 text-[#F27D26] active:scale-95'
                : 'bg-black/60 border-white/5 text-white hover:text-[#F27D26] hover:border-[#F27D26]/30'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            {isPlayingTestTone ? 'Disable Diagnostic Chime' : 'Audio Sync Chime'}
          </button>
        </div>

        {/* Canvas spectrum monitor */}
        <div className="bg-black/60 border border-white/5 rounded-xl p-3 flex flex-col items-center justify-center">
          <canvas 
            ref={canvasRef} 
            width={480} 
            height={64} 
            className="w-full h-11 bg-transparent border-0 outline-none"
          />
          <div className="flex justify-between w-full text-[9px] font-mono text-white/30 mt-2 px-1 border-t border-white/5 pt-1.5 select-none">
            <span>60Hz</span>
            <span>250Hz</span>
            <span>1kHz</span>
            <span>4kHz</span>
            <span>16kHz (Loop Delay Calibrated)</span>
          </div>
        </div>

        {/* Calibration Slider */}
        <div className="bg-black/40 border border-white/5 rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-xs font-sans">
            <span className="text-white/80 font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#F27D26]" /> Audio Delay Calibration
            </span>
            <span className="text-[#F27D26] font-mono font-bold">{latencyCompensation} ms buffer</span>
          </div>
          <input
            type="range"
            min="0"
            max="300"
            value={latencyCompensation}
            onChange={(e) => setLatencyCompensation(Number(e.target.value))}
            className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#F27D26]"
          />
          <p className="text-[10px] text-white/40 leading-relaxed font-sans">
            Aligns audio decoding clock with WebRTC frame renderings. Bump higher to suppress clicking noises on poor wireless routers.
          </p>
        </div>

        {/* Mixer Channels */}
        <div className="space-y-3.5 pt-1">
          {channels.map((channel) => (
            <div key={channel.id} className="bg-black/40 border border-white/5 p-3 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  onClick={() => toggleChannel(channel.id)}
                  className={`p-2 rounded-lg border transition cursor-pointer ${
                    channel.enabled
                      ? 'bg-[#F27D26]/15 border-[#F27D26]/30 text-[#F27D26]'
                      : 'bg-[#0a0a0a] border-white/5 text-white/40 hover:text-white'
                  }`}
                >
                  {channel.enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <div>
                  <h4 className="text-xs font-sans font-semibold text-white leading-none">{channel.name}</h4>
                  <span className="text-[10px] font-mono text-white/30 mt-1 block">{channel.sampleRate} Hz • Stereo</span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex items-center gap-2 flex-1 sm:w-28 max-w-28">
                  <Sliders className="w-3.5 h-3.5 text-white/40 shrink-0" />
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    disabled={!channel.enabled}
                    value={channel.volume}
                    onChange={(e) => changeVolume(channel.id, Number(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#F27D26] disabled:opacity-30"
                  />
                </div>

                <select
                  value={channel.latencyPreset}
                  disabled={!channel.enabled}
                  onChange={(e) => changePreset(channel.id, e.target.value as any)}
                  className="bg-black/60 border border-white/10 rounded px-2 py-1 text-[10px] font-mono text-white focus:outline-none focus:ring-1 focus:ring-[#F27D26]/30 disabled:opacity-35"
                >
                  <option value="ultra-low">Ultra-Low (~15ms)</option>
                  <option value="balanced">Balanced (~45ms)</option>
                  <option value="stable">Stable (~120ms)</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-white/5 mt-4 flex items-center justify-between text-[10px] text-white/30 select-none">
        <span className="flex items-center gap-1"><RefreshCw className="w-3 h-3 text-[#F27D26]/80" /> Auto-sync locked</span>
        <span>Jitter-Buffer: 2.1ms</span>
      </div>
    </div>
  );
}
