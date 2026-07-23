import React, { useState } from 'react';
import { FileText, Volume2, Copy, Check, Sparkles, Tag } from 'lucide-react';

interface SummaryCardProps {
  summary: string;
  keyTopics?: string[];
  fileName?: string;
  processedAt?: string;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  summary,
  keyTopics = [],
  fileName,
  processedAt
}) => {
  const [copied, setCopied] = useState(false);
  const [isPlayingTTS, setIsPlayingTTS] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (isPlayingTTS) {
        setIsPlayingTTS(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(summary);
      // Try finding Khmer or default voice
      const voices = window.speechSynthesis.getVoices();
      const kmVoice = voices.find(v => v.lang.includes('km') || v.lang.includes('kh'));
      if (kmVoice) utterance.voice = kmVoice;

      utterance.onstart = () => setIsPlayingTTS(true);
      utterance.onend = () => setIsPlayingTTS(false);
      utterance.onerror = () => setIsPlayingTTS(false);

      window.speechSynthesis.speak(utterance);
    } else {
      alert('កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រ Text-to-Speech ឡើយ');
    }
  };

  return (
    <div className="bg-slate-800/90 rounded-2xl p-6 border border-slate-700/80 shadow-xl backdrop-blur-sm relative overflow-hidden">
      {/* Decorative gradient top bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-blue-500" />

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-emerald-400 flex items-center gap-1.5">
              សង្ខេបខ្លឹមសារវីដេអូ (Khmer Summary)
            </h3>
            {fileName && (
              <p className="text-xs text-slate-400">
                ឯកសារ៖ {fileName} {processedAt && `• ${new Date(processedAt).toLocaleTimeString()}`}
              </p>
            )}
          </div>
        </div>

        {/* Top Control Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSpeak}
            title="អានខ្លឹមសារសង្ខេប (Audio Read-Aloud)"
            className={`p-2 rounded-lg border text-xs font-medium transition flex items-center gap-1.5 ${
              isPlayingTTS
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                : 'bg-slate-700/60 hover:bg-slate-700 text-slate-300 border-slate-600'
            }`}
          >
            <Volume2 className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">{isPlayingTTS ? 'កំពុងអាន...' : 'អានសំឡេង'}</span>
          </button>

          <button
            onClick={handleCopy}
            title="ចម្លងអត្ថបទសង្ខេប"
            className="p-2 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 border border-slate-600 text-xs font-medium transition flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">បានចម្លង!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-blue-400" />
                <span className="hidden sm:inline">ចម្លង</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Khmer Summary Text Box */}
      <div className="bg-slate-900/80 rounded-xl p-5 border border-slate-700/60 shadow-inner">
        <p className="text-slate-200 text-sm sm:text-base leading-relaxed whitespace-pre-line font-khmer">
          {summary || "គ្មានទិន្នន័យអត្ថបទសង្ខេបឡើយ..."}
        </p>
      </div>

      {/* Key Topics Tags */}
      {keyTopics && keyTopics.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-700/60 flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
            <Tag className="w-3.5 h-3.5 text-blue-400" /> ប្រធានបទសំខាន់ៗ៖
          </span>
          {keyTopics.map((topic, index) => (
            <span
              key={index}
              className="text-xs bg-blue-500/10 text-blue-300 border border-blue-500/20 px-2.5 py-1 rounded-full font-medium"
            >
              #{topic}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
