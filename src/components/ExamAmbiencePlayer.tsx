/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Headphones, 
  Sliders, 
  Sparkles,
  Info
} from 'lucide-react';

interface ExamAmbiencePlayerProps {
  videoId?: string;
  className?: string;
}

function ExamAmbiencePlayerComponent({ 
  videoId = 'y0xURGIe0ao',
  className = '' 
}: ExamAmbiencePlayerProps) {
  // Read initial preferences from localStorage
  const [isEnabled, setIsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('rbi_ambient_audio_enabled');
      return saved === 'true';
    } catch {
      return false;
    }
  });

  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('rbi_ambient_audio_volume');
      return saved ? Math.min(100, Math.max(5, parseInt(saved, 10))) : 65;
    } catch {
      return 65;
    }
  });

  const [showSettings, setShowSettings] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isIframeLoaded, setIsIframeLoaded] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSettings(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('rbi_ambient_audio_enabled', isEnabled.toString());
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [isEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('rbi_ambient_audio_volume', volume.toString());
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [volume]);

  // Send postMessage to YouTube IFrame API
  const sendYouTubeCommand = (func: string, args: any[] = []) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({
            event: 'command',
            func,
            args
          }),
          '*'
        );
      } catch (err) {
        console.warn('YouTube postMessage error:', err);
      }
    }
  };

  // Control playback when isEnabled or isIframeLoaded changes
  useEffect(() => {
    if (isEnabled) {
      setIsPlaying(true);
      sendYouTubeCommand('setVolume', [volume]);
      sendYouTubeCommand('playVideo');
      sendYouTubeCommand('unMute');
    } else {
      setIsPlaying(false);
      sendYouTubeCommand('pauseVideo');
    }
  }, [isEnabled, isIframeLoaded]);

  // Update volume
  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    sendYouTubeCommand('setVolume', [newVolume]);
  };

  // Toggle button handler
  const handleToggle = () => {
    const nextState = !isEnabled;
    setIsEnabled(nextState);
    if (nextState) {
      setIsPlaying(true);
      sendYouTubeCommand('setVolume', [volume]);
      sendYouTubeCommand('playVideo');
      sendYouTubeCommand('unMute');
    } else {
      setIsPlaying(false);
      sendYouTubeCommand('pauseVideo');
    }
  };

  return (
    <div ref={containerRef} className={`relative inline-flex items-center select-none ${className}`}>
      
      {/* 100% Completely Hidden Background YouTube Audio IFrame */}
      <div 
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: '-9999px',
          left: '-9999px',
          width: '1px',
          height: '1px',
          opacity: 0,
          pointerEvents: 'none',
          visibility: 'hidden',
          zIndex: -1
        }}
      >
        <iframe
          ref={iframeRef}
          id="ambient-exam-yt-player"
          title="Exam Ambient Sound Player"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&autoplay=${isEnabled ? 1 : 0}&loop=1&playlist=${videoId}&controls=0&modestbranding=1&playsinline=1`}
          allow="autoplay; encrypted-media"
          onLoad={() => {
            setIsIframeLoaded(true);
            if (isEnabled) {
              sendYouTubeCommand('setVolume', [volume]);
              sendYouTubeCommand('playVideo');
              sendYouTubeCommand('unMute');
            }
          }}
        />
      </div>

      {/* Main Ambience Control Pill Button */}
      <div className="flex items-center rounded-xs shadow-2xs border overflow-hidden transition-all bg-white text-slate-800 border-slate-300">
        
        {/* Toggle Play / Pause Button */}
        <button
          type="button"
          onClick={handleToggle}
          id="exam-ambience-toggle-btn"
          className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold font-mono transition-all cursor-pointer ${
            isEnabled 
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-inner' 
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
          title={isEnabled ? "Click to mute background exam ambience" : "Click to enable background exam hall typing sounds"}
        >
          <Headphones className={`w-3.5 h-3.5 ${isEnabled ? 'text-white animate-bounce' : 'text-slate-500'}`} />
          
          <span className="tracking-tight">
            {isEnabled ? 'Exam Sound: ON' : 'Exam Sound: OFF'}
          </span>

          {/* Animated Equalizer Waveform Bars when Active */}
          {isEnabled && (
            <div className="flex items-end gap-0.5 h-3 ml-0.5" aria-hidden="true">
              <span className="w-0.5 bg-amber-300 rounded-full animate-pulse h-2" style={{ animationDuration: '0.4s' }}></span>
              <span className="w-0.5 bg-emerald-200 rounded-full animate-pulse h-3" style={{ animationDuration: '0.6s' }}></span>
              <span className="w-0.5 bg-white rounded-full animate-pulse h-1.5" style={{ animationDuration: '0.3s' }}></span>
              <span className="w-0.5 bg-amber-200 rounded-full animate-pulse h-2.5" style={{ animationDuration: '0.5s' }}></span>
            </div>
          )}
        </button>

        {/* Settings / Volume Quick Dropdown Trigger */}
        <button
          type="button"
          onClick={() => setShowSettings(!showSettings)}
          className={`px-1.5 py-1 text-slate-600 hover:text-slate-900 border-l border-slate-300 transition-colors cursor-pointer ${
            isEnabled ? 'bg-emerald-700 text-white hover:bg-emerald-800' : 'bg-slate-100 hover:bg-slate-200'
          }`}
          title="Exam Sound Volume & Settings"
        >
          {isEnabled && volume > 0 ? (
            <Volume2 className="w-3 h-3" />
          ) : (
            <VolumeX className="w-3 h-3" />
          )}
        </button>
      </div>

      {/* Volume & Settings Floating Panel Popover */}
      {showSettings && (
        <div className="absolute right-0 top-full mt-1.5 w-64 bg-slate-900 text-white border border-slate-700 rounded-xs shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-1 text-xs">
          
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2.5">
            <div className="flex items-center gap-1.5">
              <Headphones className="w-4 h-4 text-emerald-400" />
              <span className="font-bold font-mono uppercase text-[11px] text-slate-200">
                Exam Hall Ambience
              </span>
            </div>
            <button
              onClick={() => setShowSettings(false)}
              className="text-slate-400 hover:text-white font-mono text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3">
            
            {/* Status Summary */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Background Audio:</span>
              <span className={`font-mono font-bold px-1.5 py-0.5 rounded-2xs text-[10px] ${
                isEnabled ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' : 'bg-slate-800 text-slate-400'
              }`}>
                {isEnabled ? '● PLAYING (AUDIO ONLY)' : 'MUTED'}
              </span>
            </div>

            {/* Volume Control */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-300">
                <span className="flex items-center gap-1">
                  <Sliders className="w-3 h-3 text-slate-400" /> Ambience Volume
                </span>
                <span className="text-amber-400 font-bold">{volume}%</span>
              </div>
              
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={volume}
                onChange={(e) => handleVolumeChange(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Quick Level Presets */}
            <div className="grid grid-cols-3 gap-1 pt-1">
              <button
                type="button"
                onClick={() => handleVolumeChange(25)}
                className={`py-1 rounded-2xs text-[10px] font-mono border transition-all cursor-pointer ${
                  volume === 25 ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                }`}
              >
                Low (25%)
              </button>
              <button
                type="button"
                onClick={() => handleVolumeChange(60)}
                className={`py-1 rounded-2xs text-[10px] font-mono border transition-all cursor-pointer ${
                  volume === 60 ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                }`}
              >
                Med (60%)
              </button>
              <button
                type="button"
                onClick={() => handleVolumeChange(90)}
                className={`py-1 rounded-2xs text-[10px] font-mono border transition-all cursor-pointer ${
                  volume === 90 ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
                }`}
              >
                High (90%)
              </button>
            </div>

            {/* Explanatory Info Card */}
            <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-2xs flex items-start gap-2 text-[10px] text-slate-400 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
              <span>
                Plays authentic mechanical keyboard typing & exam center room ambience in the background to build real test resilience. Video stream is disabled.
              </span>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}

const ExamAmbiencePlayer = React.memo(ExamAmbiencePlayerComponent);
export default ExamAmbiencePlayer;
