import React from 'react';
import { User, Users, PieChart } from 'lucide-react';

interface SpeakerStatsProps {
  stats?: {
    male_utterances: number;
    female_utterances: number;
    dominant_gender: string;
  };
  maleCount: number;
  femaleCount: number;
}

export const SpeakerStatsCard: React.FC<SpeakerStatsProps> = ({
  stats,
  maleCount,
  femaleCount,
}) => {
  const mLines = stats?.male_utterances || maleCount || 0;
  const fLines = stats?.female_utterances || femaleCount || 0;
  const total = mLines + fLines || 1;

  const malePercent = Math.round((mLines / total) * 100);
  const femalePercent = Math.round((fLines / total) * 100);

  return (
    <div className="bg-slate-800/90 rounded-2xl p-5 border border-slate-700/80 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <PieChart className="w-4 h-4 text-indigo-400" />
          ស្ថិតិនៃការនិយាយតាមភេទ (Speaker Breakdown)
        </h3>
        <span className="text-xs bg-slate-700/80 text-slate-300 px-2.5 py-1 rounded-full border border-slate-600">
          សរុប៖ {mLines + fLines} ឃ្លា
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        {/* Male Speaker Card */}
        <div className="bg-slate-900/80 rounded-xl p-3.5 border border-indigo-500/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-indigo-300 font-medium">មនុស្សប្រុស (Male SRT)</p>
            <p className="text-lg font-bold text-white">{mLines} <span className="text-xs font-normal text-slate-400">ឃ្លា ({malePercent}%)</span></p>
          </div>
        </div>

        {/* Female Speaker Card */}
        <div className="bg-slate-900/80 rounded-xl p-3.5 border border-pink-500/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-600/20 border border-pink-500/40 flex items-center justify-center text-pink-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-pink-300 font-medium">មនុស្សស្រី (Female SRT)</p>
            <p className="text-lg font-bold text-white">{fLines} <span className="text-xs font-normal text-slate-400">ឃ្លា ({femalePercent}%)</span></p>
          </div>
        </div>
      </div>

      {/* Progress Bar Visualizer */}
      <div className="space-y-1.5">
        <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden flex">
          <div
            style={{ width: `${malePercent}%` }}
            className="bg-indigo-500 transition-all duration-500"
            title={`Male: ${malePercent}%`}
          />
          <div
            style={{ width: `${femalePercent}%` }}
            className="bg-pink-500 transition-all duration-500"
            title={`Female: ${femalePercent}%`}
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-400 font-medium">
          <span className="text-indigo-400">♂ មនុស្សប្រុស: {malePercent}%</span>
          <span className="text-pink-400">♀ មនុស្សស្រី: {femalePercent}%</span>
        </div>
      </div>
    </div>
  );
};
