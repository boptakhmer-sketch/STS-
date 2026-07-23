import React, { useRef, useEffect, useState } from 'react';
import { SRTEntry } from '../types';
import { parseSRT, mergeSRTEntries } from '../utils/srtParser';
import { Play, Pause, Volume2, VolumeX, Maximize, Film } from 'lucide-react';

interface MediaPlayerSyncProps {
  mediaUrl: string | null;
  mediaType?: 'video' | 'audio';
  maleSrtRaw: string;
  femaleSrtRaw: string;
  onTimeUpdate?: (seconds: number) => void;
  seekTime?: number | null;
}

export const MediaPlayerSync: React.FC<MediaPlayerSyncProps> = ({
  mediaUrl,
  mediaType = 'video',
  maleSrtRaw,
  femaleSrtRaw,
  onTimeUpdate,
  seekTime
}) => {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Parse SRT entries
  const maleEntries = parseSRT(maleSrtRaw, 'male');
  const femaleEntries = parseSRT(femaleSrtRaw, 'female');
  const combinedEntries = mergeSRTEntries(maleEntries, femaleEntries);

  // Find active subtitle at currentTime
  const activeSubtitles = combinedEntries.filter(
    e => currentTime >= e.startSeconds && currentTime <= e.endSeconds
  );

  useEffect(() => {
    if (seekTime !== null && seekTime !== undefined && mediaRef.current) {
      mediaRef.current.currentTime = seekTime;
    }
  }, [seekTime]);

  const handleTimeUpdate = () => {
    if (!mediaRef.current) return;
    const time = mediaRef.current.currentTime;
    setCurrentTime(time);
    if (onTimeUpdate) onTimeUpdate(time);
  };

  const handleLoadedMetadata = () => {
    if (!mediaRef.current) return;
    setDuration(mediaRef.current.duration);
  };

  const togglePlay = () => {
    if (!mediaRef.current) return;
    if (isPlaying) {
      mediaRef.current.pause();
    } else {
      mediaRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    if (!mediaRef.current) return;
    mediaRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (mediaRef.current) {
      mediaRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!mediaUrl) return null;

  return (
    <div className="bg-slate-800/90 rounded-2xl p-5 border border-slate-700/80 shadow-xl backdrop-blur-sm overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Film className="w-5 h-5 text-blue-400" />
          អ្នកលេងវីដេអូ និង Subtitle Real-time (Synchronized Player)
        </h3>
        <span className="text-xs bg-blue-500/10 text-blue-300 border border-blue-500/20 px-2.5 py-1 rounded-full font-mono">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      {/* Video Container with Subtitle Overlay */}
      <div className="relative bg-black rounded-xl overflow-hidden aspect-video flex items-center justify-center border border-slate-900 group">
        {mediaType === 'video' ? (
          <video
            ref={el => { mediaRef.current = el; }}
            src={mediaUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={() => setIsPlaying(false)}
            onClick={togglePlay}
            className="w-full h-full object-contain cursor-pointer"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-3 animate-pulse">
              <Film className="w-8 h-8" />
            </div>
            <p className="text-sm font-semibold text-slate-300">Audio Playback Active</p>
            <audio
              ref={el => { mediaRef.current = el; }}
              src={mediaUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
          </div>
        )}

        {/* Subtitle Overlay Box */}
        <div className="absolute bottom-6 left-4 right-4 text-center pointer-events-none flex flex-col items-center gap-2 z-10">
          {activeSubtitles.map((sub, idx) => (
            <div
              key={idx}
              className={`px-4 py-2 rounded-xl text-sm sm:text-lg font-bold shadow-2xl backdrop-blur-md max-w-xl transition-all duration-200 border ${
                sub.gender === 'male'
                  ? 'bg-slate-950/85 text-indigo-300 border-indigo-500/50'
                  : 'bg-slate-950/85 text-pink-300 border-pink-500/50'
              }`}
            >
              <span className="text-xs mr-2 opacity-80 uppercase tracking-wider">
                [{sub.gender === 'male' ? '♂ Male' : '♀ Female'}]
              </span>
              {sub.text}
            </div>
          ))}
        </div>
      </div>

      {/* Custom Player Controls */}
      <div className="mt-3 bg-slate-900/90 rounded-xl p-3 border border-slate-700/60 flex items-center gap-3">
        <button
          onClick={togglePlay}
          className="w-9 h-9 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition shrink-0"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        {/* Timeline Progress Bar */}
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={e => {
            const time = parseFloat(e.target.value);
            setCurrentTime(time);
            if (mediaRef.current) mediaRef.current.currentTime = time;
          }}
          className="flex-1 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />

        {/* Mute & Volume */}
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={toggleMute} className="text-slate-400 hover:text-white">
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-16 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hidden sm:block"
          />
        </div>
      </div>
    </div>
  );
};
