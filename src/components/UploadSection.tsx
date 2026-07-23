import React, { useRef, useState } from 'react';
import { Upload, FileAudio, FileVideo, Play, CheckCircle2, AlertCircle, Loader2, Sparkles, Layers } from 'lucide-react';

interface UploadSectionProps {
  onProcessFile: (file: File) => void;
  onProcessSample: (sampleType: string) => void;
  isProcessing: boolean;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  filePreviewUrl: string | null;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onProcessFile,
  onProcessSample,
  isProcessing,
  selectedFile,
  setSelectedFile,
  filePreviewUrl
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type.startsWith('video/') || droppedFile.type.startsWith('audio/')) {
        setSelectedFile(droppedFile);
      } else {
        alert('សូមជ្រើសរើសប្រភេទឯកសារ Video ឬ Audio (MP4, MKV, MP3, WAV...)');
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="bg-slate-800/90 rounded-2xl p-6 border border-slate-700/80 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-400" />
            ជ្រើសរើសឯកសារវីដេអូ ឬសំឡេង (Upload Media File)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            គាំទ្រប្រភេទ MP4, MKV, MOV, MP3, WAV, M4A ភាសាចិន
          </p>
        </div>

        {/* Quick Sample Selector */}
        <div className="hidden sm:flex items-center gap-2">
          <span className="text-xs text-slate-400">ទិន្នន័យគំរូ (Samples):</span>
          <button
            onClick={() => onProcessSample('business')}
            disabled={isProcessing}
            className="text-xs bg-slate-700/70 hover:bg-slate-700 text-blue-300 hover:text-white px-2.5 py-1 rounded-md border border-slate-600 transition flex items-center gap-1 disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            ជំនួបពាណិជ្ជកម្ម
          </button>
          <button
            onClick={() => onProcessSample('interview')}
            disabled={isProcessing}
            className="text-xs bg-slate-700/70 hover:bg-slate-700 text-indigo-300 hover:text-white px-2.5 py-1 rounded-md border border-slate-600 transition flex items-center gap-1 disabled:opacity-50"
          >
            <Layers className="w-3 h-3 text-pink-400" />
            កិច្ចសម្ភាសន៍
          </button>
        </div>
      </div>

      {/* Drag & Drop Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition relative overflow-hidden group ${
          dragActive
            ? 'border-blue-500 bg-blue-500/10'
            : selectedFile
            ? 'border-emerald-500/50 bg-emerald-950/20'
            : 'border-slate-600/80 hover:border-blue-500/80 bg-slate-900/40 hover:bg-slate-900/70'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="video/*,audio/*"
          className="hidden"
        />

        {selectedFile ? (
          <div className="flex flex-col items-center justify-center py-2">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
              {selectedFile.type.startsWith('video/') ? (
                <FileVideo className="w-7 h-7" />
              ) : (
                <FileAudio className="w-7 h-7" />
              )}
            </div>

            <p className="text-base font-semibold text-emerald-300 max-w-md truncate">
              {selectedFile.name}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              ទំហំ៖ {formatFileSize(selectedFile.size)} • ប្រភេទ៖ {selectedFile.type || 'Media File'}
            </p>

            <span className="mt-3 text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full font-medium inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> រួចរាល់សម្រាប់ដំណើរការ (Ready to Process)
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3 group-hover:scale-110 transition">
              <Upload className="w-8 h-8" />
            </div>
            <p className="text-base font-medium text-slate-200 mb-1">
              ទម្លាក់វីដេអូ/សំឡេងទីនេះ ឬ ចុចទីនេះដើម្បី Upload
            </p>
            <p className="text-xs text-slate-400 max-w-sm">
              អូស & ទម្លាក់ ឬ ជ្រើសរើសឯកសារ MP4, MKV, MOV, MP3, WAV, AAC (អតិបរមា <strong className="text-blue-400">1 GB</strong>)
            </p>
            <p className="text-[11px] text-amber-400/80 mt-1">
              ⚡ ប្រព័ន្ធនឹងបកប្រែកូដសំឡេង Client-side ដោយស្វ័យប្រវត្តិកាត់បន្ថយទំហំពី 1GB មកត្រឹម ~20MB ដើម្បី Upload បានលឿនបំផុត!
            </p>
          </div>
        )}
      </div>

      {/* Local Video Preview if available */}
      {filePreviewUrl && selectedFile && (
        <div className="mt-4 p-3 bg-slate-900/60 rounded-xl border border-slate-700/60">
          <p className="text-xs text-slate-400 mb-2 font-medium flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5 text-blue-400" />
            ការមើលជាមុន (Media Preview):
          </p>
          {selectedFile.type.startsWith('video/') ? (
            <video
              src={filePreviewUrl}
              controls
              className="w-full max-h-56 rounded-lg bg-black/80"
            />
          ) : (
            <audio src={filePreviewUrl} controls className="w-full" />
          )}
        </div>
      )}

      {/* Submit Action Buttons */}
      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
        <button
          onClick={() => selectedFile && onProcessFile(selectedFile)}
          disabled={!selectedFile || isProcessing}
          className="w-full sm:flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3.5 px-6 rounded-xl transition shadow-lg shadow-blue-600/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-white" />
              <span>កំពុងវិភាគសំឡេងចិន និងបែងចែក SRT...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-amber-300" />
              <span>ដំណើរការវីដេអូ / Audio (Process Media)</span>
            </>
          )}
        </button>

        {/* Mobile Sample Shortcuts */}
        <div className="flex sm:hidden w-full items-center justify-between gap-2 pt-2 border-t border-slate-700/60">
          <span className="text-xs text-slate-400">ឬសាកល្បង Demo:</span>
          <div className="flex gap-2">
            <button
              onClick={() => onProcessSample('business')}
              disabled={isProcessing}
              className="text-xs bg-slate-700 text-blue-300 px-3 py-1.5 rounded-lg border border-slate-600"
            >
              ជំនួបពាណិជ្ជកម្ម
            </button>
            <button
              onClick={() => onProcessSample('interview')}
              disabled={isProcessing}
              className="text-xs bg-slate-700 text-indigo-300 px-3 py-1.5 rounded-lg border border-slate-600"
            >
              កិច្ចសម្ភាសន៍
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
