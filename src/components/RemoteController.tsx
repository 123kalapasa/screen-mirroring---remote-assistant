import React, { useState } from 'react';
import { Sliders, Keyboard, Play, Compass, Trash2, Plus, Smartphone, ChevronLeft, Home, Menu, Square, RotateCcw, Gamepad, Target, Zap } from 'lucide-react';

interface RemoteControllerProps {
  roomCode: string;
  socket: WebSocket | null;
  onAddLog: (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'command') => void;
}

interface MacroStep {
  id: string;
  type: 'tap' | 'swipe' | 'key' | 'delay';
  params: string;
}

export default function RemoteController({ roomCode, socket, onAddLog }: RemoteControllerProps) {
  const [activeTab, setActiveTab] = useState<'adb' | 'keymap' | 'macro'>('adb');
  const [selectedGame, setSelectedGame] = useState<'freefire' | 'pubg' | 'codm' | 'mlbb'>('freefire');
  const [macroSteps, setMacroSteps] = useState<MacroStep[]>([
    { id: '1', type: 'tap', params: 'x:50, y:30' },
    { id: '2', type: 'delay', params: '1000ms' },
    { id: '3', type: 'key', params: 'KEYCODE_HOME' }
  ]);
  const [nextStepType, setNextStepType] = useState<'tap' | 'swipe' | 'key' | 'delay'>('tap');
  const [nextStepParams, setNextStepParams] = useState('');

  const sendRemoteCommand = (action: string, metadata?: any) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      onAddLog('Failed to send remote control: WebSocket not established.', 'error');
      return;
    }

    onAddLog(`Dispatched remote action: ${action}${metadata ? ' ' + JSON.stringify(metadata) : ''}`, 'info');

    const controlPacket = {
      type: 'control-gesture',
      roomCode: roomCode,
      role: 'receiver',
      payload: {
        action,
        metadata,
        timestamp: Date.now()
      }
    };
    socket.send(JSON.stringify(controlPacket));
  };

  const addMacroStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextStepParams.trim()) return;

    setMacroSteps(prev => [
      ...prev,
      {
        id: Math.random().toString(),
        type: nextStepType,
        params: nextStepParams.trim()
      }
    ]);
    setNextStepParams('');
  };

  const deleteMacroStep = (id: string) => {
    setMacroSteps(prev => prev.filter(st => st.id !== id));
  };

  const runMacroSequence = () => {
    onAddLog(`Executing continuous macro sequence (${macroSteps.length} instructions) over stream room...`, 'success');
    
    macroSteps.forEach((step, index) => {
      setTimeout(() => {
        sendRemoteCommand(`macro-execution: [Step ${index+1}] ${step.type}`, { params: step.params });
      }, index * 1200);
    });
  };

  return (
    <div id="remote-controller-container" className="bg-black/40 border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col justify-between h-full backdrop-blur-md">
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div>
            <h3 className="text-sm font-sans font-semibold text-white flex items-center gap-2">
              <Keyboard className="w-4 h-4 text-[#F27D26]" /> Premium Control & Interaction
            </h3>
            <p className="text-xs text-white/40 mt-0.5 font-sans">Automate mouse touch mappings and ADB virtual keys</p>
          </div>

          <div className="flex bg-black/60 p-1 rounded-lg border border-white/5">
            <button
              onClick={() => setActiveTab('adb')}
              className={`px-2.5 py-1 text-[10px] font-sans font-medium rounded transition cursor-pointer ${
                activeTab === 'adb' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'
              }`}
            >
              ADB Actions
            </button>
            <button
              onClick={() => setActiveTab('keymap')}
              className={`px-2.5 py-1 text-[10px] font-sans font-medium rounded transition cursor-pointer ${
                activeTab === 'keymap' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'
              }`}
            >
              Keymaps
            </button>
            <button
              onClick={() => setActiveTab('macro')}
              className={`px-2.5 py-1 text-[10px] font-sans font-medium rounded transition cursor-pointer ${
                activeTab === 'macro' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'
              }`}
            >
              Macro Recorder
            </button>
          </div>
        </div>

        {/* ADB Controls Layout */}
        {activeTab === 'adb' && (
          <div className="space-y-4">
            <p className="text-xs text-white/40 leading-relaxed font-sans">
              Simulates raw ADB shell inputs using custom remote key injections:
            </p>

            {/* Virtual Device Interface Keys */}
            <div className="grid grid-cols-2 gap-3.5 pt-1">
              <button
                onClick={() => sendRemoteCommand('keyevent_back', { eventCode: 4 })}
                className="py-2.5 bg-black/40 hover:bg-black/60 border border-white/5 rounded-xl text-xs font-sans text-white/80 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-[#F27D26]" /> Back Button
              </button>
              
              <button
                onClick={() => sendRemoteCommand('keyevent_home', { eventCode: 3 })}
                className="py-2.5 bg-black/40 hover:bg-black/60 border border-white/5 rounded-xl text-xs font-sans text-white/80 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
              >
                <Home className="w-4 h-4 text-[#F27D26]" /> Home Screen
              </button>

              <button
                onClick={() => sendRemoteCommand('keyevent_app_switch', { eventCode: 187 })}
                className="py-2.5 bg-black/40 hover:bg-black/60 border border-white/5 rounded-xl text-xs font-sans text-white/80 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
              >
                <Menu className="w-4 h-4 text-[#F27D26]" /> Recent App Switch
              </button>

              <button
                onClick={() => sendRemoteCommand('keyevent_power', { eventCode: 26 })}
                className="py-2.5 bg-black/40 hover:bg-black/60 border border-white/5 rounded-xl text-xs font-sans text-white/80 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 text-[#F27D26]" /> Power Toggle
              </button>
            </div>

            <div className="bg-black/40 border border-white/5 p-3.5 rounded-xl flex items-center justify-between text-xs font-sans">
              <span className="text-white/60">Rotate Screen Orientation</span>
              <button
                onClick={() => sendRemoteCommand('orientation_rotate_tilt', { orientationMode: 'landscape' })}
                className="px-3 py-1.5 bg-[#F27D26]/10 hover:bg-[#F27D26]/20 border border-[#F27D26]/25 text-[#F27D26] text-[11px] font-sans font-semibold rounded-lg transition"
              >
                Rotate Landscape
              </button>
            </div>
          </div>
        )}

        {/* Keymaps tab */}
        {activeTab === 'keymap' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-white/40 font-sans">Active Game Preset Profiles:</span>
              <select
                value={selectedGame}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setSelectedGame(val);
                  onAddLog(`Swapped game keymapping preset to: ${val.toUpperCase()} Pro`, 'success');
                }}
                className="bg-black/60 border border-[#F27D26]/30 rounded px-2 py-1 text-xs font-sans text-white focus:outline-none focus:ring-1 focus:ring-[#F27D26]"
              >
                <option value="freefire">🎮 Free Fire (FF)</option>
                <option value="pubg">🎯 PUBG Mobile / BGMI</option>
                <option value="codm">🔫 Call of Duty Mobile</option>
                <option value="mlbb">🌟 Mobile Legends (MLBB)</option>
              </select>
            </div>

            {/* Displaying detailed premium coordinate mapping based on selected game */}
            <div className="bg-black/60 border border-white/5 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-1 text-[11px] font-sans font-bold text-[#F27D26] uppercase tracking-wider pb-1 border-b border-white/5">
                <Gamepad className="w-4 h-4" /> {selectedGame.toUpperCase()} Pro Touch Keymaps
              </div>
              
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {selectedGame === 'freefire' && (
                  <>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">WASD keys → Joystick</span>
                      <span className="text-white font-bold ml-1">Move (X:30, Y:75)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Left Click → Shoot</span>
                      <span className="text-white font-bold ml-1">Fire (X:92, Y:70)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Spacebar → Jump</span>
                      <span className="text-white font-bold ml-1">Trigger (X:90, Y:50)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Key [ 3 ] → Gloo Wall</span>
                      <span className="text-[#F27D26] font-bold ml-1">Shield (X:12, Y:78)</span>
                    </div>
                  </>
                )}
                {selectedGame === 'pubg' && (
                  <>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">WASD keys → D-Pad Move</span>
                      <span className="text-white font-bold ml-1">Step (X:20, Y:80)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Left Clck → Fire Bullet</span>
                      <span className="text-white font-bold ml-1">Bullet (X:92, Y:70)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Right Click → Scope In</span>
                      <span className="text-white font-bold ml-1">Sight (X:92, Y:45)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Key [ Z ] → Go Prone</span>
                      <span className="text-[#F27D26] font-bold ml-1">Lay (X:85, Y:88)</span>
                    </div>
                  </>
                )}
                {selectedGame === 'codm' && (
                  <>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">W + Speed Swipe</span>
                      <span className="text-white font-bold ml-1">Sprint (X:50, Y:20)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Left Click → Shoot/Aim</span>
                      <span className="text-white font-bold ml-1">Fire (X:90, Y:70)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Key [ C ] → Slid / Crouch</span>
                      <span className="text-white font-bold ml-1">Slide (X:88, Y:80)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Spacebar → Jump Cancel</span>
                      <span className="text-[#F27D26] font-bold ml-1">Hop (X:88, Y:60)</span>
                    </div>
                  </>
                )}
                {selectedGame === 'mlbb' && (
                  <>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">WASD keys → Joystick Navigate</span>
                      <span className="text-white font-bold ml-1">Turn (X:25, Y:75)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Key [ H ] → Skill 1 Dash</span>
                      <span className="text-white font-bold ml-1">Sp-1 (X:78, Y:65)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Key [ J ] → Skill 2 Stun</span>
                      <span className="text-white font-bold ml-1">Sp-2 (X:76, Y:48)</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white/60">Key [ K ] → Ultimate Burst</span>
                      <span className="text-[#F27D26] font-bold ml-1">Ulti (X:88, Y:35)</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Quick Macro Preset Injection */}
            <div className="p-3 bg-[#F27D26]/5 border border-[#F27D26]/20 rounded-xl space-y-2">
              <div className="flex items-center gap-1 text-[11px] font-sans font-bold text-white uppercase">
                <Zap className="w-3.5 h-3.5 text-[#F27D26] animate-pulse" /> Inject Premium Pro-Player Macro
              </div>
              <p className="text-[10px] text-white/50 leading-relaxed font-sans">
                Instantly load and bundle rapid multithreaded keystrokes & taps to perform high-tier gaming moves without manual delays.
              </p>
              
              <button
                onClick={() => {
                  let newSteps: MacroStep[] = [];
                  if (selectedGame === 'freefire') {
                    newSteps = [
                      { id: Math.random().toString(), type: 'tap', params: 'x:12, y:78' },
                      { id: Math.random().toString(), type: 'delay', params: '80ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:50, y:85' },
                      { id: Math.random().toString(), type: 'delay', params: '100ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:92, y:70' },
                    ];
                    onAddLog('Injected Free Fire "Quick Gloo Wall Placement" macro sequence into pipeline!', 'success');
                  } else if (selectedGame === 'pubg') {
                    newSteps = [
                      { id: Math.random().toString(), type: 'tap', params: 'x:85, y:88' },
                      { id: Math.random().toString(), type: 'delay', params: '120ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:92, y:45' },
                      { id: Math.random().toString(), type: 'delay', params: '150ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:92, y:70' },
                    ];
                    onAddLog('Injected PUBG "Instant Crouch-Drop-Shot" macro sequence into pipeline!', 'success');
                  } else if (selectedGame === 'codm') {
                    newSteps = [
                      { id: Math.random().toString(), type: 'swipe', params: 'x:50 y:50 -> x:50 y:20' },
                      { id: Math.random().toString(), type: 'delay', params: '100ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:88, y:80' },
                      { id: Math.random().toString(), type: 'delay', params: '200ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:88, y:60' },
                    ];
                    onAddLog('Injected Call of Duty "Slide & Jump Glide Dodge" macro sequence into pipeline!', 'success');
                  } else if (selectedGame === 'mlbb') {
                    newSteps = [
                      { id: Math.random().toString(), type: 'tap', params: 'x:78, y:65' },
                      { id: Math.random().toString(), type: 'delay', params: '50ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:76, y:48' },
                      { id: Math.random().toString(), type: 'delay', params: '100ms' },
                      { id: Math.random().toString(), type: 'tap', params: 'x:88, y:35' },
                    ];
                    onAddLog('Injected Mobile Legends "Ultimate Fast Burst Combo" macro sequence into pipeline!', 'success');
                  }
                  setMacroSteps(prev => [...prev, ...newSteps]);
                  setActiveTab('macro');
                }}
                className="w-full py-1.5 bg-[#F27D26] hover:bg-[#d66718] text-black font-extrabold text-[11px] rounded-lg transition duration-200 cursor-pointer flex items-center justify-center gap-1 shadow-lg shadow-[#F27D26]/10 uppercase tracking-wider"
              >
                🎮 Inject "{selectedGame === 'freefire' ? 'FF Fast Gloo Wall' : selectedGame === 'pubg' ? 'PUBG Drop-Shot' : selectedGame === 'codm' ? 'CODM Slide-Jump' : 'MLBB Fast Burst'}" Preset
              </button>
            </div>
          </div>
        )}

        {/* Macro Builder tab */}
        {activeTab === 'macro' && (
          <div className="space-y-4">
            <p className="text-xs text-white/40 leading-relaxed font-sans">
              Sequence of queued interactions for fast remote diagnostics and automated testing:
            </p>

            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {macroSteps.map((step) => (
                <div key={step.id} className="bg-black/40 border border-white/5 px-3 py-2 rounded-lg flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-[#F27D26]/10 border border-[#F27D26]/20 text-[#F27D26] rounded text-[9px] font-mono font-bold uppercase">{step.type}</span>
                    <span className="font-mono text-white/60 text-[11px]">{step.params}</span>
                  </div>
                  <button
                    onClick={() => deleteMacroStep(step.id)}
                    className="p-1 text-white/40 hover:text-rose-450/80 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={addMacroStep} className="flex gap-2">
              <select
                value={nextStepType}
                onChange={(e) => setNextStepType(e.target.value as any)}
                className="bg-black/60 border border-white/10 rounded px-2 py-1 text-[11px] text-white focus:outline-none"
              >
                <option value="tap">Tap</option>
                <option value="swipe">Swipe</option>
                <option value="key">Key</option>
                <option value="delay">Delay</option>
              </select>

              <input
                type="text"
                placeholder="e.g. x:45, y:80"
                value={nextStepParams}
                onChange={(e) => setNextStepParams(e.target.value)}
                className="bg-black/60 border border-white/10 rounded px-3 py-1 flex-1 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#F27D26]/40"
              />

              <button
                type="submit"
                className="px-2.5 py-1.5 bg-[#F27D26] hover:bg-[#d66718] text-black font-extrabold rounded-lg hover:shadow-lg hover:shadow-[#F27D26]/10 text-xs transition active:scale-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/5 mt-6 md:mt-2">
        {activeTab === 'macro' && (
          <button
            onClick={runMacroSequence}
            className="w-full py-2.5 bg-[#F27D26]/10 border border-[#F27D26]/25 text-[#F27D26] font-sans font-semibold text-xs rounded-xl hover:bg-[#F27D26]/20 flex items-center justify-center gap-2 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Execute Automation Sequence
          </button>
        )}
        {activeTab !== 'macro' && (
          <div className="flex items-center justify-between text-[10px] text-white/30 select-none">
            <span className="flex items-center gap-1"><Compass className="w-3 h-3 text-[#F27D26]/80" /> Mapping API active</span>
            <span>Response delay: &lt; 2ms</span>
          </div>
        )}
      </div>
    </div>
  );
}
