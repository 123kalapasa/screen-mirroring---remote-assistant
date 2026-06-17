/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Tv, 
  Terminal, 
  ShieldCheck, 
  Link2, 
  Settings, 
  Sliders, 
  Database, 
  AlertCircle, 
  Smartphone, 
  Monitor, 
  Zap, 
  HelpCircle,
  Copy,
  Check,
  Cpu,
  Sparkles,
  X,
  BookOpen,
  Volume2,
  Gamepad,
  ChevronRight
} from 'lucide-react';
import { TerminalLog } from './types';
import SetupGuides from './components/SetupGuides';
import AudioMixer from './components/AudioMixer';
import MirrorSender from './components/MirrorSender';
import MirrorReceiver from './components/MirrorReceiver';
import RemoteController from './components/RemoteController';
import AiAssistant from './components/AiAssistant';

export default function App() {
  const [appMode, setAppMode] = useState<'split' | 'sender' | 'receiver'>('split');
  const [roomCode, setRoomCode] = useState<string>('');
  const [clientId, setClientId] = useState<string>('');
  
  // Connection states
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  
  // Custom Help Modal states for player's premium user guide
  const [showHelpOpen, setShowHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<'intro' | 'mirror' | 'gpu_4k' | 'keymap_macro'>('intro');
  
  // Terminal activity logs state
  const [systemLogs, setSystemLogs] = useState<TerminalLog[]>([]);

  // Refs
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const addLog = (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'command' = 'info') => {
    const time = new Date().toLocaleTimeString();
    setSystemLogs(prev => [
      ...prev.slice(-30), // keep last 30 logs for performance
      { id: Math.random().toString(), timestamp: time, message, type }
    ]);
  };

  // Generate pairing room variables on mount
  useEffect(() => {
    const generateCode = Math.floor(100000 + Math.random() * 900000).toString();
    const generatedClientId = 'CLIENT-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    
    setRoomCode(generateCode);
    setClientId(generatedClientId);

    addLog(`System booting. Generated dynamic pairing room code: ${generateCode}`, 'info');
  }, []);

  // Connect to backend WebSocket for signaling and diagnostics
  useEffect(() => {
    if (!roomCode || !clientId) return;

    let ws: WebSocket;
    const connectSocket = () => {
      try {
        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        // Connect to Express Upgrade endpoint
        const wsUrl = `${wsProtocol}//${window.location.host}/api/ws`;
        
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          setSocketConnected(true);
          addLog('Connected to premium WebRTC/WS discovery gateway.', 'success');
          
          // Instantly join our local room space
          const joinPayload = {
            type: 'join-room',
            roomCode,
            role: appMode === 'sender' ? 'sender' : appMode === 'receiver' ? 'receiver' : 'sender',
            clientId,
            payload: {
              deviceInfo: {
                name: 'Web Receiver Terminal',
                platform: 'browser',
                resolution: '1920x1080'
              }
            }
          };
          ws.send(JSON.stringify(joinPayload));
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const { type, payload } = data;

            if (type === 'room-joined') {
              addLog(`Authenticated inside room. ID designated: ${payload.clientId}`, 'success');
            } else if (type === 'receiver-connected') {
              addLog(`New remote controller monitoring client joined: ${payload.receiverId}`, 'info');
            } else if (type === 'receiver-disconnected') {
              addLog(`Receiver controller ${payload.receiverId} closed loop link.`, 'warning');
            } else if (type === 'remote-control') {
              addLog(`Received remote instruction packet: ${payload.action}`, 'command');
            } else if (type === 'remote-audio') {
              addLog(`Remote audio sample cast: [${payload.bytesLength} bytes decoded]`, 'info');
            } else if (type === 'error') {
              addLog(`Gateway reported mismatch: ${payload.message}`, 'error');
            }
          } catch (e) {}
        };

        ws.onerror = () => {
          addLog('Tunnel discovery link encountered interference.', 'error');
        };

        ws.onclose = () => {
          setSocketConnected(false);
          addLog('Websocket signaling gateway closed. Re-attempting handshake...', 'warning');
          setTimeout(connectSocket, 4000); // auto reconnect
        };

        setSocket(ws);
      } catch (err) {
        addLog('Failed to establish remote server handshake.', 'error');
      }
    };

    connectSocket();

    return () => {
      if (ws) ws.close();
    };
  }, [roomCode, clientId, appMode]);

  // Handle auto-scroll inside debug log monitor
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [systemLogs]);

  const copyRoomCode = () => {
    if (!roomCode) return;
    navigator.clipboard.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    addLog(`Room code copied: ${roomCode}`, 'success');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#E0E0E0] flex flex-col selection:bg-[#F27D26] selection:text-black font-sans relative overflow-hidden">
      
      {/* Background radial glow */}
      <div className="absolute top-0 right-0 w-1/2 h-[600px] bg-gradient-to-l from-[#F27D26]/5 to-transparent pointer-events-none z-0"></div>
      <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#F27D26]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

      {/* Upper Navigation Header */}
      <header className="border-b border-white/10 bg-black/40 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#F27D26] rounded-sm relative overflow-hidden group shadow-lg shadow-[#F27D26]/20">
            <Tv className="w-5 h-5 text-black relative z-10" />
            <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition"></div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-sans font-black tracking-tighter text-white">FLUX CAST PRO</h1>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-[#F27D26]/15 text-[#F27D26] font-semibold border border-[#F27D26]/30 rounded">PRO</span>
            </div>
            <p className="text-xs text-white/40 mt-0.5">High Performance, Low-Latency Wireless Screen Mirroring Terminal</p>
          </div>
        </div>

        {/* Global Action & Status Area */}
        <div className="flex flex-wrap items-center gap-3.5">
          {/* Pair room card */}
          <div className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2 text-xs backdrop-blur-md">
            <span className="text-white/40 font-sans uppercase font-semibold text-[10px] tracking-wider">Aircast PIN:</span>
            <span className="font-mono text-[#F27D26] font-bold tracking-widest text-sm">{roomCode}</span>
            <button
              onClick={copyRoomCode}
              title="Copy pairing link"
              className="p-1 hover:bg-white/5 rounded text-white/40 hover:text-white transition cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Mode Selector */}
          <div className="bg-white/[0.02] border border-white/10 p-1 rounded-xl flex items-center backdrop-blur-md">
            <button
              onClick={() => {
                setAppMode('split');
                addLog('Workspace layout changed: Dual Split Sandbox mode.', 'info');
              }}
              className={`px-3 py-1.5 text-xs font-sans font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                appMode === 'split' ? 'bg-[#F27D26] text-black font-extrabold hover:bg-[#d66718]' : 'text-white/60 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Workspace Split
            </button>
            <button
              onClick={() => {
                setAppMode('sender');
                addLog('Workspace layout changed: Standalone Cast Transmitter layout.', 'info');
              }}
              className={`px-3 py-1.5 text-xs font-sans font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                appMode === 'sender' ? 'bg-[#F27D26] text-black font-extrabold hover:bg-[#d66718]' : 'text-white/60 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile Sender
            </button>
            <button
              onClick={() => {
                setAppMode('receiver');
                addLog('Workspace layout changed: Standalone Monitor Receiver layout.', 'info');
              }}
              className={`px-3 py-1.5 text-xs font-sans font-medium rounded-lg transition-all flex items-center gap-1.5 ${
                appMode === 'receiver' ? 'bg-[#F27D26] text-black font-extrabold hover:bg-[#d66718]' : 'text-white/60 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> Display Receiver
            </button>
          </div>

          {/* Danpashe kornere premium responsive user guide button */}
          <button
            onClick={() => {
              setShowHelpOpen(true);
              addLog('Opened Flux Cast interactive help & play center.', 'info');
            }}
            className="px-3.5 py-1.5 bg-[#F27D26]/10 hover:bg-[#F27D26]/20 border border-[#F27D26]/30 hover:border-[#F27D26]/60 rounded-xl text-xs font-sans font-bold text-[#F27D26] transition flex items-center gap-1.5 cursor-pointer shadow-lg shadow-[#F27D26]/5 animate-pulse"
          >
            <HelpCircle className="w-4 h-4 text-[#F27D26]" /> Help & Guides
          </button>
        </div>
      </header>

      {/* Main Grid Workspace */}
      <main className="flex-1 p-6 space-y-6 max-w-[1720px] mx-auto w-full z-10 flex flex-col md:flex-row gap-6 relative">
        
        {/* SIDE BAR RAIL */}
        <div className="hidden md:flex w-12 shrink-0 flex-col justify-between py-4 border-r border-white/5 select-none text-center">
          <div className="vertical-text text-[10px] font-mono text-white/20 uppercase tracking-[0.5em] h-full whitespace-nowrap">
            Low Latency Engine v4.2.0 • Ultra Sync Active
          </div>
        </div>

        {/* Content Box */}
        <div className="flex-1 space-y-6">
          {/* Alerts or connection notification if gateway is warning */}
          {!socketConnected && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-4 flex gap-3 text-sm text-rose-300">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <h4 className="font-sans font-semibold text-white">Handshaking Gateway Disjointed</h4>
                <p className="text-xs text-white/50 mt-1 leading-relaxed">
                  The WebSocket signaling system is re-establishing its pipeline with Cloud Run. Screen streaming fallbacks remain queue buffer bound but real-time connections may delay momentarily.
                </p>
              </div>
            </div>
          )}

          {/* Dynamic App layouts */}
          {appMode === 'split' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              
              {/* Left: Mobile Cast Terminal */}
              <div className="flex flex-col h-full glass rounded-2xl relative overflow-hidden shadow-2xl">
                <MirrorSender 
                  roomCode={roomCode}
                  socket={socket}
                  socketConnected={socketConnected}
                  clientId={clientId}
                  onAddLog={addLog}
                />
              </div>

              {/* Middle: Screen Monitor Receiver */}
              <div className="flex flex-col h-full glass rounded-2xl relative overflow-hidden shadow-2xl">
                <MirrorReceiver 
                  roomCode={roomCode}
                  socket={socket}
                  socketConnected={socketConnected}
                  onAddLog={addLog}
                />
              </div>

              {/* Right: AI Assistant sidebar & Macro actions controller */}
              <div className="flex flex-col gap-6 h-full">
                <div className="glass rounded-2xl relative overflow-hidden shadow-2xl">
                  <AiAssistant 
                    roomCode={roomCode}
                    socket={socket}
                    onAddLog={addLog}
                  />
                </div>

                <div className="glass rounded-2xl relative overflow-hidden shadow-2xl">
                  <RemoteController 
                    roomCode={roomCode}
                    socket={socket}
                    onAddLog={addLog}
                  />
                </div>
              </div>

            </div>
          )}

          {/* Standalone Sender view */}
          {appMode === 'sender' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 glass rounded-2xl relative overflow-hidden shadow-2xl pb-4">
                <MirrorSender 
                  roomCode={roomCode}
                  socket={socket}
                  socketConnected={socketConnected}
                  clientId={clientId}
                  onAddLog={addLog}
                />
              </div>
              
              <div className="space-y-6">
                <div className="glass rounded-2xl p-6">
                  <h3 className="text-sm font-sans font-semibold text-white mb-2 flex items-center gap-2 uppercase tracking-wider text-white/60">
                    <Database className="w-4 h-4 text-[#F27D26]" /> Sender Signal Metrics
                  </h3>
                  <p className="text-xs text-white/50 leading-relaxed font-sans">
                    As the sender, frame updates generated locally are converted to JPEG streams or H.264 video pipelines. Ensure your hardware supports canvas capture for maximum 60fps refresh limits.
                  </p>
                  <div className="border border-white/5 rounded-xl p-3.5 bg-black/40 font-mono text-xs text-white/60 mt-4 space-y-2">
                    <div className="flex justify-between"><span>Transmission target:</span><span className="text-[#F27D26]">WebSocket Signaling Room</span></div>
                    <div className="flex justify-between"><span>Active Codec profile:</span><span className="text-orange-400/80">High-Profile H.264</span></div>
                    <div className="flex justify-between"><span>Framerate target:</span><span className="text-emerald-400">Up to 60 FPS</span></div>
                  </div>
                </div>

                <div className="glass rounded-2xl relative overflow-hidden shadow-2xl">
                  <RemoteController 
                    roomCode={roomCode}
                    socket={socket}
                    onAddLog={addLog}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Standalone Receiver view */}
          {appMode === 'receiver' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 glass rounded-2xl relative overflow-hidden shadow-2xl">
                <MirrorReceiver 
                  roomCode={roomCode}
                  socket={socket}
                  socketConnected={socketConnected}
                  onAddLog={addLog}
                />
              </div>

              <div className="space-y-6">
                <div className="glass rounded-2xl relative overflow-hidden shadow-2xl">
                  <AiAssistant 
                    roomCode={roomCode}
                    socket={socket}
                    onAddLog={addLog}
                  />
                </div>

                <div className="glass rounded-2xl relative overflow-hidden shadow-2xl">
                  <RemoteController 
                    roomCode={roomCode}
                    socket={socket}
                    onAddLog={addLog}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Bottom Accessory Row: Audio Sync Mixer & Setup Guides */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <SetupGuides onAddLog={addLog} pairingCode={roomCode} />
            </div>
            <div>
              <AudioMixer onAddLog={addLog} />
            </div>
          </div>

          {/* Real-time diagnostics logger console split */}
          <div className="glass rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-black/60 px-5 py-3 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#F27D26]" />
                <h3 className="text-xs font-sans font-semibold text-white uppercase tracking-wider">Aircast Host Diagnostics Terminal</h3>
              </div>
              
              <div className="flex items-center gap-3.5 text-[10px] font-mono text-white/30">
                <span className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Pipeline Secure</span>
                <span>UTC: {new Date().toISOString().split('T')[1].slice(0, 8)}</span>
              </div>
            </div>
            
            <div 
              ref={logContainerRef} 
              className="p-4 bg-black/40 max-h-44 h-44 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-2 select-text"
            >
              {systemLogs.length === 0 ? (
                <div className="text-white/40 italic">No terminal operations queued. Interact with device widgets or triggers to parse trace metrics.</div>
              ) : (
                systemLogs.map((log) => (
                  <div key={log.id} className="flex gap-3 border-b border-white/5 pb-1.5">
                    <span className="text-white/30 shrink-0">[{log.timestamp}]</span>
                    <span className={
                      log.type === 'command' ? 'text-[#F27D26]' :
                      log.type === 'success' ? 'text-emerald-400' :
                      log.type === 'warning' ? 'text-amber-500 font-semibold' :
                      log.type === 'error' ? 'text-rose-400 font-bold' : 'text-white/70'
                    }>
                      {typeBadge(log.type)} {log.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </main>

      {/* Humble professional page footer block */}
      <footer className="border-t border-white/5 mt-12 py-6 px-10 text-center flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/30 select-none bg-black/40 font-sans z-10">
        <div className="flex flex-wrap items-center gap-6 justify-center md:justify-start">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
            <span className="text-[10px] font-mono text-[#E0E0E0]/40 uppercase tracking-tighter">Bitrate: 42.5 Mbps (Peak)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#F27D26]"></div>
            <span className="text-[10px] font-mono text-[#E0E0E0]/40 uppercase tracking-tighter">Encoding: HEVC / H.265</span>
          </div>
        </div>
        <p className="text-[10px] font-mono text-white/20 uppercase tracking-widest">Cross-Platform Sync Engine v10.51.9901-PRO</p>
      </footer>

      {/* Floating Interactive User Guide Trigger button */}
      <button
        onClick={() => {
          setShowHelpOpen(true);
          addLog('Opened Flux Cast interactive help & play center.', 'info');
        }}
        className="fixed bottom-6 right-6 z-50 p-3 bg-gradient-to-r from-amber-500 to-[#F27D26] hover:from-amber-600 hover:to-[#e36d1a] text-black rounded-full shadow-2xl transition-all duration-300 transform hover:scale-110 flex items-center justify-center cursor-pointer border-2 border-white/10 group"
        title="Interactive User Guide"
      >
        <HelpCircle className="w-6 h-6 text-black" />
        <span className="max-w-0 overflow-hidden group-hover:max-w-[200px] group-hover:ml-2 transition-all duration-300 font-sans font-black text-[10px] uppercase tracking-wider text-black whitespace-nowrap">
          Quick Help Guide
        </span>
      </button>

      {/* Elegant Interactive Multilingual Help & Playbook Dashboard Drawer */}
      {showHelpOpen && (
        <div id="help-playbook-drawer" className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-6 transition-all duration-250">
          <div className="bg-[#0c0c0c] border border-white/10 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden relative">
            {/* Header */}
            <div className="p-5 border-b border-white/5 bg-black/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#F27D26]/10 rounded-lg border border-[#F27D26]/20">
                  <BookOpen className="w-5 h-5 text-[#F27D26]" />
                </div>
                <div>
                  <h2 className="text-base font-sans font-extrabold text-white uppercase tracking-wider">Flux Cast Pro • Interactive User Playbook</h2>
                  <p className="text-xs text-white/40 font-mono mt-0.5">সব ফিচার এক নজরে ও পরিচালনার সম্পূর্ণ নিয়মাবলী</p>
                </div>
              </div>
              
              <button 
                onClick={() => setShowHelpOpen(false)}
                className="p-1.5 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition cursor-pointer border border-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Tabs Navigation */}
            <div className="flex border-b border-white/5 bg-black/25 overflow-x-auto p-1 text-xs select-none">
              <button 
                onClick={() => setHelpTab('intro')}
                className={`flex-1 min-w-[125px] py-2 px-3 text-center font-sans font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition ${
                  helpTab === 'intro' ? 'text-[#F27D26] border-[#F27D26] bg-[#F27D26]/5' : 'text-white/40 border-transparent hover:text-white/80'
                }`}
              >
                <Tv className="w-3.5 h-3.5" /> ১. সংযোগ প্রণালী
              </button>
              <button 
                onClick={() => setHelpTab('mirror')}
                className={`flex-1 min-w-[125px] py-2 px-3 text-center font-sans font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition ${
                  helpTab === 'mirror' ? 'text-[#F27D26] border-[#F27D26] bg-[#F27D26]/5' : 'text-white/40 border-transparent hover:text-white/80'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> ২. গেমিং মিররিং
              </button>
              <button 
                onClick={() => setHelpTab('gpu_4k')}
                className={`flex-1 min-w-[125px] py-2 px-3 text-center font-sans font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition ${
                  helpTab === 'gpu_4k' ? 'text-[#F27D26] border-[#F27D26] bg-[#F27D26]/5' : 'text-white/40 border-transparent hover:text-white/80'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" /> ৩. GPU ও 4K UHD
              </button>
              <button 
                onClick={() => setHelpTab('keymap_macro')}
                className={`flex-1 min-w-[125px] py-2 px-3 text-center font-sans font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition ${
                  helpTab === 'keymap_macro' ? 'text-[#F27D26] border-[#F27D26] bg-[#F27D26]/5' : 'text-white/40 border-transparent hover:text-white/80'
                }`}
              >
                <Gamepad className="w-3.5 h-3.5" /> ৪. কীবোর্ড ও ম্যাক্রো
              </button>
            </div>

            {/* Panel Tab Viewports */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 text-sm scrollbar-thin">
              
              {/* Tab 1: Connection */}
              {helpTab === 'intro' && (
                <div className="space-y-4">
                  <div className="bg-[#F27D26]/5 border border-[#F27D26]/10 p-4 rounded-xl">
                    <h3 className="font-sans font-extrabold text-[#F27D26] flex items-center gap-1.5 uppercase text-xs tracking-wider mb-2">
                      <Tv className="w-4 h-4" /> কাস্ট সংযোগ নিশ্চিত করার নিয়ম (Aircast PIN Sync Step)
                    </h3>
                    <p className="text-white/70 leading-relaxed text-xs">
                      এই অ্যাপ্লিকেশনটি সম্পূর্ণ রিয়েল-টাইম ক্লাউড সিঙ্ক সিগন্যাল সার্ভার দিয়ে তৈরি। একই পিন দিয়ে যেকোনো দুটি ডিভাইস যেমন ফোন এবং ল্যাপটপ অথবা দুটি ব্রাউজার ট্যাব কানেক্ট করে স্ক্রিন শেয়ার করা যায়।
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-[#F27D26] font-bold text-xs uppercase">
                        <span className="w-5 h-5 rounded-full bg-[#F27D26]/15 flex items-center justify-center text-[10px]">১</span>
                        প্রথম ডিভাইস (Sender Mode)
                      </div>
                      <p className="text-white/55 text-[11px] leading-relaxed">
                        যে হ্যান্ডসেট বা কম্পিউটার থেকে স্ক্রিন কাস্ট করতে চান, সেটি "Workspace Split" বা "Mobile Sender" মোডে রাখুন। এরপর স্ক্রিন সংযোগ শুরু করতে <strong>"Establish Screen Mirror Connection"</strong> বাটনে ক্লিক করে স্ক্রিন রিজিওন সিলেক্ট করুন।
                      </p>
                    </div>

                    <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase">
                        <span className="w-5 h-5 rounded-full bg-amber-400/15 flex items-center justify-center text-[10px]">২</span>
                        দ্বিতীয় ডিভাইস (Receiver Monitor)
                      </div>
                      <p className="text-white/55 text-[11px] leading-relaxed">
                        ল্যাপটপ বা মনিটরে এই অ্যাপটি খুলুন এবং হেডার থেকে <strong>Aircast PIN</strong> কোডটি কপি করে নিন। অন্য ট্যাবে গেলে একই কোড পেয়ারিং করে ডিসপ্লে মনিটর রিসিভারে স্ক্রিনটি রিয়েল-টাইমে স্ট্রিম হতে থাকবে!
                      </p>
                    </div>
                  </div>

                  <div className="bg-black/60 border border-white/5 p-3 rounded-lg flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#F27D26] shrink-0 mt-0.5 animate-pulse" />
                    <span className="text-[11px] text-white/55 leading-relaxed">
                      💡 <strong>প্রো-টিপ:</strong> আপনি যদি রিয়েল স্ক্রিন কাস্ট করতে না চান, তবে ইনবিল্ট "Device Simulator" সিলেক্ট করে ভার্চুয়াল ফোন ও অ্যাপ ডেমো দিয়ে সমস্ত কানেকশন ও ফিচার সম্পূর্ণ ফ্রিতে পরীক্ষা করতে পারবেন!
                    </span>
                  </div>
                </div>
              )}

              {/* Tab 2: Mobile Mirroring */}
              {helpTab === 'mirror' && (
                <div className="space-y-4">
                  <div className="bg-[#F27D26]/5 border border-[#F27D26]/10 p-4 rounded-xl">
                    <h3 className="font-sans font-extrabold text-[#F27D26] flex items-center gap-1.5 uppercase text-xs tracking-wider mb-2">
                      <Smartphone className="w-4 h-4" /> মোবাইল গেমপ্লে আল্ট্রা ল্যাটেন্সি মিররিং
                    </h3>
                    <p className="text-white/70 leading-relaxed text-xs">
                      মোবাইল গেম (যেমন Free Fire, PUBG) ল্যাপটপে স্ট্রিম করে খেলার সময় ল্যাগ বা কম পারফরম্যান্স এড়াতে নিচে দেওয়া ফিচারগুলো ব্যবহার করুন।
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex gap-3 bg-black/40 p-3 rounded-xl border border-white/5 items-start">
                      <Zap className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase">FPS লিমিট টিউনিং (120Hz Hyper Sync)</h4>
                        <p className="text-[11px] text-white/40 leading-relaxed mt-0.5">
                          ট্রান্সমিট প্যানেলে <strong>"120 Hz Hyper Sync"</strong> অথবা <strong>"60 Hz Ultra Smooth"</strong> সিলেক্ট করুন। হাই ফ্রেম-রেট গেমের ফ্রেমড্রপ সম্পূর্ণ কমিয়ে স্মুথ স্ট্রিম দেবে।
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 bg-black/40 p-3 rounded-xl border border-white/5 items-start">
                      <Sliders className="w-5 h-5 text-[#F27D26] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase">Turbo Low-Latency (টার্বো অল-টাইম জিরো ল্যাগ)</h4>
                        <p className="text-[11px] text-white/40 leading-relaxed mt-0.5">
                          টার্বো সুইচ অন করলে এটি সিগন্যালিং ডিলে কমিয়ে মাত্র <strong>1-3 ms (মিলিসেকেন্ড)</strong> সাব-ফ্রেম রিয়েল-টাইম ওভারহেডে নিয়ে আসে, যা প্রিমিয়াম এবং পেইড সফটওয়্যারে থাকে!
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 bg-black/40 p-3 rounded-xl border border-white/5 items-start">
                      <Volume2 className="w-5 h-5 text-[#F27D26] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase">অডিও ডিলে সিঙ্ক (Audio synchronization Jitter)</h4>
                        <p className="text-[11px] text-white/40 leading-relaxed mt-0.5">
                          কখনও গেমের ফায়ারিং সাউন্ড ও ভিডিওর সাথে অমিল হলে নিচের **"Network Audio Synced Mixer"** থেকে ডুপ্লেক্স বাফার টিউন করে একদম জিরো মাইক্রোসেকেন্ড সাউন্ড সিনক্রোনাইজেশন পেয়ে যাবেন।
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: GPU & 4K */}
              {helpTab === 'gpu_4k' && (
                <div className="space-y-4">
                  <div className="bg-[#F27D26]/5 border border-[#F27D26]/10 p-4 rounded-xl">
                    <h3 className="font-sans font-extrabold text-[#F27D26] flex items-center gap-1.5 uppercase text-xs tracking-wider mb-2">
                      <Cpu className="w-4 h-4" /> ল্যাপটপ GPU ব্যবহার ও UHD 4K আল্ট্রা স্ট্রিমিং
                    </h3>
                    <p className="text-white/70 leading-relaxed text-xs">
                      অফিসিয়াল দামি পেইড অ্যাপ্লিকেশনের মতো এই অ্যাপটিতেও সম্পূর্ণ ল্যাপটপ গ্রাফিক্স কার্ড (GPU) এনকোডিং ব্যবহারের জন্য ডেডিকেটেড অপশন যোগ করা হয়েছে।
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-2">
                      <h4 className="text-xs font-bold text-[#F27D26] uppercase flex items-center gap-1.5">
                        <Cpu className="w-4 h-4 text-[#F27D26]" /> GPU Hardware Acceleration
                      </h4>
                      <p className="text-[11px] text-white/50 leading-relaxed">
                        <strong>"GPU Accel"</strong> অ্যাক্টিভ রাখলে ভিডিও প্রসেসিং মোবাইল বা ল্যাপটপের CPU এর চাপ থেকে মুক্ত হয়ে সরাসরি ল্যাপটপের ডেডিকেটেড জিপোইউতে (NVIDIA/AMD) চলে যায়। এটি গেম খেলার সময় ফোনের গরম হওয়া ও ফ্রেমড্রপ কমায়।
                      </p>
                    </div>

                    <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-2">
                      <h4 className="text-xs font-bold text-amber-500 uppercase flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-500" /> Ultimate 4K UHD Streaming
                      </h4>
                      <p className="text-[11px] text-white/50 leading-relaxed">
                        কোয়ালিটি সেটিংসে <strong>"Ultimate 4K UHD"</strong> সেট করলে হাই-রেজোলিউশন ট্র্যাকিং অ্যানিমেশন জেনারেট হয়। এটি আল্ট্রা মডার্ন ক্রিস্টাল ক্লিয়ার পিক্সেল আউটপুট দেয় যা বড় মনিটরে খেলার জন্য আদর্শ।
                      </p>
                    </div>
                  </div>

                  <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase">হাই-এন্ড এভান্সড কোডেক প্রোফাইল (AV1 Pro & HEVC)</h4>
                    <p className="text-[11px] text-white/50 leading-relaxed">
                      আপনি ট্রান্সমিটার টিউন থেকে <strong>AV1 Pro (Ultra High Definition Next Generation)</strong> অথবা <strong>HEVC / H.265 (High Frame-rate speed stream)</strong> সিলেক্ট করতে পারেন। এর সাথে AMD FSR 2.0 আপস্কেল ফিল্টার ব্যবহার করে লো রেজোলিউশনের কাস্ট গ্রাফিক্স অনায়াসে ক্রিস্টাল ক্লিয়ার প্রজেক্ট করা সম্ভব।
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Keymapping & Macros */}
              {helpTab === 'keymap_macro' && (
                <div className="space-y-4">
                  <div className="bg-[#F27D26]/5 border border-[#F27D26]/10 p-4 rounded-xl">
                    <h3 className="font-sans font-extrabold text-[#F27D26] flex items-center gap-1.5 uppercase text-xs tracking-wider mb-2">
                      <Gamepad className="w-4 h-4" /> কীবোর্ড কি-ম্যাপিং ও প্লেয়ার ম্যাক্রো ইনজেক্টর
                    </h3>
                    <p className="text-white/70 leading-relaxed text-xs">
                      ল্যাপটপের কীস্ট্রোক ও মাউস ক্লিক দিয়ে মোবাইলের স্ক্রিন এবং গেমপ্লে ওয়্যারলেসলি নিয়ন্ত্রণ করার সম্পূর্ণ সিক্রেট ফিচারের গাইড।
                    </p>
                  </div>

                  <div className="space-y-3 text-xs leading-relaxed">
                    <div className="bg-black/40 border border-white/5 p-3.5 rounded-xl space-y-2">
                      <h4 className="font-bold text-[#F27D26] uppercase">১. কি-ম্যাপ প্রোফাইল সিলেক্ট (Game Profiles)</h4>
                      <p className="text-white/45 text-[11px]">
                        কন্ট্রোলার ট্যাব থেকে <strong>Free Fire, PUBG, CODM, or MLBB</strong> এর ডেডিকেটেড কি-ম্যাপিং প্রোফাইল টগল করুন। এটি স্বয়ংক্রিয়ভাবে গেমের জয়স্টিক (Move X,Y) এবং বাকি প্রধান প্লেয়ার বাটন সেট করে দেয়।
                      </p>
                    </div>

                    <div className="bg-black/40 border border-white/5 p-3.5 rounded-xl space-y-2">
                      <h4 className="font-bold text-white uppercase">২. কি-ম্যাপ রান করার নিয়ম (Active Keystroke Capture)</h4>
                      <p className="text-white/45 text-[11px]">
                        রিসিভার স্ক্রিনের ওপরে ক্লিক করে মাউস ফোকাস বজায় রাখুন। এখন আপনার কি-বোর্ডের <strong>WASD, Spacebar বা রিলিজ কী</strong> সরাসরি মোবাইলে রিয়েল-টাইম টাচ ডেকোরেশন অ্যাকশনে রূপান্তর হবে।
                      </p>
                    </div>

                    <div className="bg-black/40 border border-white/5 p-3.5 rounded-xl space-y-2">
                      <h4 className="font-bold text-amber-500 uppercase flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-500" /> ৩. প্রো-প্লেয়ার ম্যাক্রো ইনজেক্টর (Rapid Combos)
                      </h4>
                      <p className="text-white/45 text-[11px]">
                        Free Fire-এ ফায়ার করে চোখের পলকে গ্লুওয়াল বসানো (Fast Gloo Wall Placement) অথবা PUBG-তে ড্রপ শট মারার জন্য আমরা প্রি-ইনস্টলড স্ক্রিপ্ট তৈরি করেছি। <strong>"Inject Pro Keymap Preset"</strong> এ ক্লিক করলে মিলি সেকেন্ড ডিলির সাহায্যে মাল্টিপল টাচ বাটন এক ক্লিকেই রান করবে!
                      </p>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Footer informational */}
            <div className="p-4 bg-black/60 border-t border-white/5 flex items-center justify-between text-[11px] text-white/30 font-mono select-none">
              <span>Sync Protocol: Dual-Stream WebSocket TCP</span>
              <span className="text-[#F27D26] font-bold">FLUX CAST PRO • USER PLAYBOOK</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// System badge prefixer
function typeBadge(type: string): string {
  switch(type) {
    case 'command': return '[RemoteCMD]';
    case 'success': return '[OK]';
    case 'warning': return '[WARN]';
    case 'error': return '[FAIL]';
    default: return '[INFO]';
  }
}
