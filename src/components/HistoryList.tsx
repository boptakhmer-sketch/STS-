import React from 'react';
import { ProcessingResult } from '../types';
import { Clock, Trash2, ArrowUpRight, FileVideo, FileAudio } from 'lucide-react';

interface HistoryListProps {
  history: ProcessingResult[];
  onSelectHistory: (item: ProcessingResult) => void;
  onClearHistory: () => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({
  history,
  onSelectHistory,
  onClearHistory,
}) => {
  if (!history || history.length === 0) return null;

  return (
    <div className="bg-slate-800/90 rounded-2xl p-5 border border-slate-700/80 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-400" />
          ប្រវត្តិការបង្កើត SRT មុនៗ (Processing History)
        </h3>
        <button
          onClick={onClearHistory}
          className="text-xs text-rose-400 hover:text-rose-300 transition flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>លុបប្រវត្តិ</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {history.map((item, idx) => (
          <div
            key={idx}
            onClick={() => onSelectHistory(item)}
            className="p-3.5 bg-slate-900/80 rounded-xl border border-slate-700/70 hover:border-indigo-500/80 cursor-pointer transition flex items-start justify-between group"
          >
            <div className="flex items-start gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                {item.mediaType === 'audio' ? <FileAudio className="w-4 h-4" /> : <FileVideo className="w-4 h-4" />}
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-indigo-300">
                  {item.fileName || ` transcription_${idx + 1}`}
                </p>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {item.summary?.substring(0, 40)}...
                </p>
                <p className="text-[10px] text-slate-500 mt-1">
                  {item.processedAt ? new Date(item.processedAt).toLocaleTimeString() : 'កាលបរិច្ឆេទថ្មីៗ'}
                </p>
              </div>
            </div>

            <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
};
