import React, { useState } from 'react';
import { Terminal, Usb, Wifi, ShieldAlert, CheckCircle2, Play, AlertCircle, Copy, Check } from 'lucide-react';
import { TerminalLog } from '../types';

interface SetupGuidesProps {
  onAddLog: (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'command') => void;
  pairingCode: string;
}

export default function SetupGuides({ onAddLog, pairingCode }: SetupGuidesProps) {
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'wireless'>('android');
  const [copiedCode, setCopiedCode] = useState(false);
  
  // ADB Simulation terminal state
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([
    { id: '1', timestamp: '11:02:40', message: 'System initialization complete.', type: 'info' },
    { id: '2', timestamp: '11:02:42', message: 'Ready to bridge ADB remote daemon host.', type: 'info' }
  ]);
  const [currentCmd, setCurrentCmd] = useState('');

  const runSimulatedAdb = (cmdText: string) => {
    const time = new Date().toLocaleTimeString();
    const newLogs: TerminalLog[] = [
      ...terminalLogs,
      { id: Math.random().toString(), timestamp: time, message: `$ ${cmdText}`, type: 'command' }
    ];

    onAddLog(`ADB command simulated: ${cmdText}`, 'command');

    setTimeout(() => {
      let response: string = '';
      let type: 'info' | 'success' | 'warning' | 'error' = 'info';

      if (cmdText === 'adb devices') {
        response = 'List of devices attached\n988b4c484f50435f    device usb:337641472X product:beyond1qlteue model:SM-G973U (Galaxy S10)';
        type = 'success';
      } else if (cmdText === 'adb tcpip 5555') {
        response = 'restarting in TCP mode port: 5555';
        type = 'success';
      } else if (cmdText.startsWith('adb connect')) {
        const ip = cmdText.split(' ')[2] || '192.168.1.100';
        response = `connected to ${ip}:5555`;
        type = 'success';
      } else if (cmdText === 'scrcpy --max-fps 60') {
        response = 'INFO: scrcpy 2.1 <https://github.com/Genymobile/scrcpy>\nINFO: Device: samsung SM-G973U (Android 12)\nINFO: Renderer: WebGL low-latency hardware-accelerated pipeline started.\nINFO: Low latency audio transmission running (48000Hz PCM Stereo).';
        type = 'success';
      } else if (cmdText === 'adb shell getprop ro.build.version.release') {
        response = '12';
        type = 'info';
      } else if (cmdText === 'clear') {
        setTerminalLogs([]);
        return;
      } else {
        response = `Error: unknown command '${cmdText}'. Supported commands: adb devices, adb tcpip 5555, adb connect <ip>, scrcpy --max-fps 60, clear`;
        type = 'error';
      }

      setTerminalLogs(prev => [
        ...newLogs,
        { id: Math.random().toString(), timestamp: time, message: response, type }
      ]);
      onAddLog(response.split('\n')[0], type);
    }, 450);

    setCurrentCmd('');
  };

  const copyPairingCode = () => {
    navigator.clipboard.writeText(pairingCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    onAddLog(`Copied pairing code: ${pairingCode}`, 'success');
  };

  const adbPresets = [
    'adb devices',
    'adb tcpip 5555',
    'scrcpy --max-fps 60',
  ];

  return (
    <div id="setup-guides-container" className="bg-black/40 border border-white/10 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-xl font-sans font-semibold tracking-tight text-white flex items-center gap-2">
            <Usb className="w-5 h-5 text-[#F27D26]" /> Connection & Setup Guides
          </h2>
          <p className="text-xs text-white/40 font-sans mt-0.5">High-fidelity cross-platform streaming guidelines</p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-black/60 p-1 rounded-lg border border-white/5">
          <button
            onClick={() => setActiveTab('android')}
            className={`px-3 py-1.5 text-xs font-sans font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'android' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'
            }`}
          >
            <Usb className="w-3.5 h-3.5" /> Android USB
          </button>
          <button
            onClick={() => setActiveTab('ios')}
            className={`px-3 py-1.5 text-xs font-sans font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'ios' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" /> iOS Audio Link
          </button>
          <button
            onClick={() => setActiveTab('wireless')}
            className={`px-3 py-1.5 text-xs font-sans font-medium rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'wireless' ? 'bg-[#F27D26]/15 text-[#F27D26] font-semibold' : 'text-white/40 hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" /> AirCast Wireless
          </button>
        </div>
      </div>

      {/* Android USB Section */}
      {activeTab === 'android' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-black/60 p-4 rounded-xl border border-white/5 space-y-3">
                <span className="text-xs font-mono px-2 py-0.5 bg-[#F27D26]/15 text-[#F27D26] rounded font-bold">PREREQUISITES</span>
                <ul className="text-xs text-white/70 font-sans space-y-2.5">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F27D26] mt-0.5 shrink-0" />
                    <span>Enable **Developer Options** (Tap Build Number 7 times in Android Settings)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F27D26] mt-0.5 shrink-0" />
                    <span>Turn on **USB Debugging** inside Developer Settings</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#F27D26] mt-0.5 shrink-0" />
                    <span>Plug device into computer & trust the computer RSA Key prompt</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <span className="text-xs text-white/40 font-sans font-medium">Quick Connection Presets:</span>
                <div className="flex flex-wrap gap-2">
                  {adbPresets.map((preset) => (
                    <button
                      key={preset}
                      onClick={() => runSimulatedAdb(preset)}
                      className="px-2.5 py-1.5 bg-black/60 border border-white/5 text-white/80 font-mono text-xs rounded-lg hover:border-[#F27D26]/45 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3 h-3 text-[#F27D26]" /> {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Simulated Terminal */}
            <div className="bg-black/60 border border-white/5 rounded-xl overflow-hidden flex flex-col h-64">
              <div className="bg-[#0a0a0a] px-4 py-2 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500/85"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500/85"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500/85"></div>
                  <span className="text-[10px] font-mono text-white/40 ml-2">ADB Interactive Daemon Console</span>
                </div>
                <button 
                  onClick={() => runSimulatedAdb('clear')}
                  className="text-[10px] font-mono text-white/40 hover:text-white underline cursor-pointer"
                >
                  Clear Console
                </button>
              </div>
              <div className="p-3 flex-1 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-2 scrollbar-none">
                {terminalLogs.map((log) => (
                  <div key={log.id} className="flex gap-2">
                    <span className="text-white/30 shrink-0">[{log.timestamp}]</span>
                    <span className={
                      log.type === 'command' ? 'text-[#F27D26]' :
                      log.type === 'success' ? 'text-emerald-450' :
                      log.type === 'error' ? 'text-rose-450' : 'text-white/70'
                    }>
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (currentCmd.trim()) runSimulatedAdb(currentCmd.trim());
                }}
                className="border-t border-white/5 flex bg-[#0a0a0a]"
              >
                <span className="pl-3 py-2 text-[#F27D26] font-mono text-xs select-none">$</span>
                <input
                  type="text"
                  value={currentCmd}
                  onChange={(e) => setCurrentCmd(e.target.value)}
                  placeholder="Type an ADB command (e.g. adb devices)"
                  className="w-full bg-transparent px-2 py-2 text-xs font-mono text-white placeholder-white/30 focus:outline-none focus:ring-0"
                />
              </form>
            </div>
          </div>
        </div>
      )}

      {/* iOS USB Audio Link Section */}
      {activeTab === 'ios' && (
        <div className="space-y-4">
          <div className="bg-black/60 p-5 rounded-xl border border-white/5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#F27D26]/15 rounded-lg">
                <ShieldAlert className="w-5 h-5 text-[#F27D26]" />
              </div>
              <div>
                <h3 className="font-sans font-semibold text-sm text-white">Apple Core Audio Driver Configuration</h3>
                <p className="text-xs text-white/40 font-sans">Required steps to mirror iPad/iPhone Audio seamlessly</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans mt-2">
              <div className="bg-black/40 border border-white/5 p-3 rounded-lg space-y-1.5">
                <span className="text-[#F27D26] font-bold font-sans">01 / Connection</span>
                <p className="text-white/70 leading-relaxed">Connect your iPhone or iPad using a high-quality USB to Lightning or USB-C cable directly to the receiver host device.</p>
              </div>
              <div className="bg-black/40 border border-white/5 p-3 rounded-lg space-y-1.5">
                <span className="text-[#F27D26] font-bold font-sans">02 / Trust Authentication</span>
                <p className="text-white/70 leading-relaxed">Tap **"Trust This Computer"** on the iOS devices passcode prompt to unlock secure streaming access and frame capturing.</p>
              </div>
              <div className="bg-black/40 border border-white/5 p-3 rounded-lg space-y-1.5">
                <span className="text-[#F27D26] font-bold font-sans">03 / Audio MIDI Setup</span>
                <p className="text-white/70 leading-relaxed">Open **Audio MIDI Setup** on macOS, locate your device in the side bar, and click **"Enable"** to activate the core USB Audio stream.</p>
              </div>
            </div>

            <div className="bg-black/40 border border-[#F27D26]/20 p-4 rounded-lg flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#F27D26] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-sans font-semibold text-white">iOS Audio Subsystem Integration Warning</h4>
                <p className="text-[11px] text-white/40 leading-relaxed">
                  iOS restricts audio forwarding to receiver interfaces except under trusted CoreAudio profiles. 
                  If using wireless streaming, activate our **"iOS Audio Cast Loopback Helper"** inside the **Audio Presets** panel to pipe audio over raw socket channels.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wireless Section */}
      {activeTab === 'wireless' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-black/60 p-5 rounded-xl border border-white/5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#F27D26]/15 rounded-lg">
                  <Wifi className="w-5 h-5 text-[#F27D26]" />
                </div>
                <div>
                  <h3 className="font-sans font-semibold text-sm text-white">AirCast Wireless Direct Link</h3>
                  <p className="text-xs text-white/40 font-sans">Connect using local network pairing code</p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between bg-black/40 p-3 rounded-lg border border-white/5">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-white/30 uppercase font-mono tracking-wider">Your Device IP Access</span>
                    <p className="text-xs text-white/80 font-mono">192.168.1.185 (Connected Wi-Fi)</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-sans">ACTIVE LOCAL PORT</span>
                </div>

                <div className="flex items-center justify-between bg-[#F27D26]/5 p-4 rounded-xl border border-[#F27D26]/20">
                  <div>
                    <span className="text-[10px] text-[#F27D26] font-sans font-semibold uppercase tracking-wider block">Receiver Connection Code</span>
                    <span className="text-2xl font-mono text-white font-bold tracking-widest">{pairingCode}</span>
                  </div>
                  <button
                    onClick={copyPairingCode}
                    className="p-2.5 bg-[#F27D26]/10 border border-[#F27D26]/25 rounded-lg hover:bg-[#F27D26]/20 text-[#F27D26] transition cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-4 h-4 text-emerald-450" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive instructions card */}
            <div className="bg-black/60 p-5 rounded-xl border border-white/5 flex flex-col justify-between">
              <div className="space-y-3">
                <h4 className="text-xs font-sans font-semibold text-white/80">How to establish low-latency screen-mirroring:</h4>
                <ol className="text-xs text-white/40 font-sans space-y-2.5 list-decimal list-inside pl-1">
                  <li>Ensure sender (e.g. mobile client App) and receiver are on the **SAME** local Wi-Fi router.</li>
                  <li>In another browser tab click **"Cast Screen (Sender)"** to active transmitter mode.</li>
                  <li>Enter the unique receiver pin code shown left into the sender login field.</li>
                  <li>Accept media security permission window to start streaming live.</li>
                </ol>
              </div>

              <div className="border-t border-white/5 pt-3 mt-4 flex items-center justify-between text-[11px] text-white/30">
                <span>Signal rate: ~40ms - 60ms</span>
                <span>WebRTC: Enabled H.264 profiles</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
