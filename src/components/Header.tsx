import React from 'react';
import { Sparkles, FileText, Languages, ShieldCheck, Video } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo & Title */}
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-xl">
              <Video className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center sm:justify-start">
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-blue-400 via-indigo-300 to-white bg-clip-text text-transparent">
                  Chinese Speech to SRT Studio
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <Sparkles className="w-3 h-3" /> Gemini 3.6
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                បែងចែក SRT មនុស្សប្រុស និងស្រី (ភាសាចិន) + អត្ថបទសង្ខេបជាភាសាខ្មែរ
              </p>
            </div>
          </div>

          {/* Feature Badges */}
          <div className="flex items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-300">
              <Languages className="w-3.5 h-3.5 text-blue-400" />
              <span>ZH (中文) → KM (ខ្មែរ)</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-300">
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>.SRT Subtitle Export</span>
            </div>
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Server-Side Secured</span>
            </div>
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 transition font-medium"
              title="បើកក្នុង Tab ថ្មីដើម្បីជៀសវាងការរារាំង Cookie នៃ iFrame Preview"
            >
              <span>បើកក្នុង Tab ថ្មី</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
};
