import React, { useState } from 'react';
import { SRTEntry } from '../types';
import { parseSRT, mergeSRTEntries, stringifySRT } from '../utils/srtParser';
import { Download, Copy, Check, Edit2, Languages, Search, Sparkles, User, RefreshCw } from 'lucide-react';

interface SRTViewerProps {
  maleSrtRaw: string;
  femaleSrtRaw: string;
  onUpdateMaleSrt: (newRaw: string) => void;
  onUpdateFemaleSrt: (newRaw: string) => void;
  onSeekTo?: (seconds: number) => void;
  currentTime?: number;
}

export const SRTViewer: React.FC<SRTViewerProps> = ({
  maleSrtRaw,
  femaleSrtRaw,
  onUpdateMaleSrt,
  onUpdateFemaleSrt,
  onSeekTo,
  currentTime = 0,
}) => {
  const [activeTab, setActiveTab] = useState<'male' | 'female' | 'combined'>('male');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [copiedTab, setCopiedTab] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [loadingTranslateId, setLoadingTranslateId] = useState<number | null>(null);

  // Parsed entries
  const maleEntries = parseSRT(maleSrtRaw, 'male');
  const femaleEntries = parseSRT(femaleSrtRaw, 'female');
  const combinedEntries = mergeSRTEntries(maleEntries, femaleEntries);

  const getCurrentEntries = (): SRTEntry[] => {
    if (activeTab === 'male') return maleEntries;
    if (activeTab === 'female') return femaleEntries;
    return combinedEntries;
  };

  const currentEntries = getCurrentEntries();

  const filteredEntries = currentEntries.filter(entry =>
    entry.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.startTime.includes(searchQuery) ||
    entry.endTime.includes(searchQuery)
  );

  // Download helper for SRT file
  const downloadSRT = (gender: 'male' | 'female' | 'combined') => {
    let content = '';
    let filename = '';

    if (gender === 'male') {
      content = stringifySRT(maleEntries);
      filename = 'male_subtitle_chinese.srt';
    } else if (gender === 'female') {
      content = stringifySRT(femaleEntries);
      filename = 'female_subtitle_chinese.srt';
    } else {
      content = stringifySRT(combinedEntries);
      filename = 'all_subtitle_chinese.srt';
    }

    if (!content.trim()) {
      alert('គ្មានទិន្នន័យ SRT សម្រាប់ទាញយកឡើយ!');
      return;
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Copy active tab content
  const handleCopyCurrentTab = () => {
    const rawContent = stringifySRT(currentEntries);
    navigator.clipboard.writeText(rawContent);
    setCopiedTab(true);
    setTimeout(() => setCopiedTab(false), 2000);
  };

  // Inline editing handler
  const handleStartEdit = (entry: SRTEntry) => {
    setEditingId(entry.id);
    setEditText(entry.text);
  };

  const handleSaveEdit = (entry: SRTEntry) => {
    if (entry.gender === 'male') {
      const updated = maleEntries.map(e => e.id === entry.id ? { ...e, text: editText } : e);
      onUpdateMaleSrt(stringifySRT(updated));
    } else {
      const updated = femaleEntries.map(e => e.id === entry.id ? { ...e, text: editText } : e);
      onUpdateFemaleSrt(stringifySRT(updated));
    }
    setEditingId(null);
  };

  // Translate sentence to Khmer
  const handleTranslateLine = async (entry: SRTEntry) => {
    const key = `${entry.gender}_${entry.id}`;
    if (translations[key]) return; // already translated

    setLoadingTranslateId(entry.id);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: entry.text, targetLang: 'khmer' }),
      });
      const data = await res.json();
      if (data.translation) {
        setTranslations(prev => ({ ...prev, [key]: data.translation }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTranslateId(null);
    }
  };

  return (
    <div className="bg-slate-800/90 rounded-2xl p-6 border border-slate-700/80 shadow-xl backdrop-blur-sm">
      {/* Header & Main Download Action Row */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-700/80">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Languages className="w-6 h-6 text-indigo-400" />
            ទាញយក និងគ្រប់គ្រង SRT Subtitles (Chinese SRT Export)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            បែងចែកតាមភេទមនុស្សប្រុស និងស្រីដោយឡែក ឬមើលទិន្នន័យរួមគ្នា
          </p>
        </div>

        {/* Requirements #4: Download Buttons for male, female, combined */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            onClick={() => downloadSRT('male')}
            className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 px-4 rounded-xl text-sm transition shadow-md shadow-indigo-600/20 active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>ទាញយក SRT (ប្រុស)</span>
          </button>

          <button
            onClick={() => downloadSRT('female')}
            className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-500 text-white font-medium py-2.5 px-4 rounded-xl text-sm transition shadow-md shadow-pink-600/20 active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>ទាញយក SRT (ស្រី)</span>
          </button>

          <button
            onClick={() => downloadSRT('combined')}
            className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-4 rounded-xl text-sm transition shadow-md shadow-emerald-600/20 active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>ទាញយក SRT (រួម)</span>
          </button>
        </div>
      </div>

      {/* Tabs & Search controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-4">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1.5 rounded-xl border border-slate-700/80">
          <button
            onClick={() => setActiveTab('male')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'male'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <User className="w-3.5 h-3.5 text-indigo-300" />
            <span>👨 មនុស្សប្រុស ({maleEntries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('female')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'female'
                ? 'bg-pink-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <User className="w-3.5 h-3.5 text-pink-300" />
            <span>👩 មនុស្សស្រី ({femaleEntries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('combined')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'combined'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <span>👫 រួមបញ្ចូល ({combinedEntries.length})</span>
          </button>
        </div>

        {/* Search Bar & Copy Action */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកអត្ថបទ..."
              className="w-full bg-slate-900/90 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 border border-slate-700 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            onClick={handleCopyCurrentTab}
            className="p-2.5 rounded-xl bg-slate-700/80 hover:bg-slate-700 border border-slate-600 text-slate-300 text-xs font-medium transition flex items-center gap-1.5"
            title="Copy RAW SRT text"
          >
            {copiedTab ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-blue-400" />}
            <span className="hidden sm:inline">{copiedTab ? 'ចម្លងរួច!' : 'Copy SRT'}</span>
          </button>
        </div>
      </div>

      {/* Subtitles List Display */}
      <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1 custom-scrollbar">
        {filteredEntries.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/40 rounded-xl border border-dashed border-slate-700 text-slate-400">
            <p className="text-sm font-medium">គ្មានទិន្នន័យ SRT ត្រូវបានរកឃើញឡើយ</p>
            <p className="text-xs mt-1 text-slate-500">សូម Upload វីដេអូ ឬ Audio ភាសាចិនដើម្បីដំណើរការ</p>
          </div>
        ) : (
          filteredEntries.map((entry, index) => {
            const isMale = entry.gender === 'male';
            const isActivePlaying =
              currentTime >= entry.startSeconds && currentTime <= entry.endSeconds;
            const translationKey = `${entry.gender}_${entry.id}`;
            const translationText = translations[translationKey];

            return (
              <div
                key={`${entry.gender}_${entry.id}_${index}`}
                className={`p-4 rounded-xl border transition relative ${
                  isActivePlaying
                    ? 'bg-indigo-950/40 border-indigo-500 shadow-lg ring-1 ring-indigo-500/50'
                    : 'bg-slate-900/80 border-slate-700/70 hover:border-slate-600'
                }`}
              >
                {/* Entry Top Header Row */}
                <div className="flex items-center justify-between mb-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-500 font-semibold">#{entry.id}</span>
                    <span
                      onClick={() => onSeekTo && onSeekTo(entry.startSeconds)}
                      className={`font-mono px-2 py-0.5 rounded cursor-pointer transition ${
                        isActivePlaying
                          ? 'bg-indigo-500/30 text-indigo-300 font-bold'
                          : 'bg-slate-800 text-slate-400 hover:text-indigo-300'
                      }`}
                      title="ចុចដើម្បីលេងពីត្រង់នេះ"
                    >
                      ⏱ {entry.startTime} → {entry.endTime}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        isMale
                          ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                          : 'bg-pink-500/10 text-pink-400 border border-pink-500/20'
                      }`}
                    >
                      {isMale ? '♂ ប្រុស' : '♀ ស្រី'}
                    </span>

                    {/* Action buttons */}
                    <button
                      onClick={() => handleTranslateLine(entry)}
                      disabled={loadingTranslateId === entry.id}
                      className="text-xs text-indigo-400 hover:text-indigo-300 p-1 hover:bg-slate-800 rounded transition flex items-center gap-1"
                      title="បកប្រែជាភាសាខ្មែរ"
                    >
                      {loadingTranslateId === entry.id ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                      ) : (
                        <Languages className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      onClick={() => handleStartEdit(entry)}
                      className="text-xs text-slate-400 hover:text-slate-200 p-1 hover:bg-slate-800 rounded transition"
                      title="កែប្រែអត្ថបទ"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subtitle Content Text */}
                {editingId === entry.id ? (
                  <div className="mt-2 space-y-2">
                    <textarea
                      value={editText}
                      onChange={e => setEditText(e.target.value)}
                      className="w-full bg-slate-950 text-white text-sm p-2 rounded-lg border border-indigo-500 focus:outline-none"
                      rows={2}
                    />
                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 bg-slate-700 text-slate-300 rounded-lg"
                      >
                        បោះបង់
                      </button>
                      <button
                        onClick={() => handleSaveEdit(entry)}
                        className="px-3 py-1 bg-indigo-600 text-white font-semibold rounded-lg"
                      >
                        រក្សាទុក (Save)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-slate-100 text-base font-medium leading-relaxed tracking-wide select-all font-sans">
                      {entry.text}
                    </p>

                    {/* Translation to Khmer if generated */}
                    {translationText && (
                      <p className="mt-2 text-xs text-teal-300 font-khmer bg-slate-950/60 p-2 rounded-lg border border-teal-500/20 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-teal-400 shrink-0" />
                        <span>ខ្មែរ៖ {translationText}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
