import React, { useState, useEffect } from 'react';
import { ProcessingResult } from './types';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { SummaryCard } from './components/SummaryCard';
import { SRTViewer } from './components/SRTViewer';
import { SpeakerStatsCard } from './components/SpeakerStatsCard';
import { MediaPlayerSync } from './components/MediaPlayerSync';
import { HistoryList } from './components/HistoryList';
import { parseSRT } from './utils/srtParser';
import { extractAudioFromMedia } from './utils/audioExtractor';
import { Sparkles, AlertTriangle, ShieldCheck, HeartHandshake, ExternalLink } from 'lucide-react';

export default function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStatus, setProcessingStatus] = useState<string>('កំពុងរៀបចំដំណើរការ...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active Processing Result
  const [resultData, setResultData] = useState<ProcessingResult | null>(null);
  const [maleSrt, setMaleSrt] = useState<string>('');
  const [femaleSrt, setFemaleSrt] = useState<string>('');

  // Media Player seek time synchronization
  const [seekTime, setSeekTime] = useState<number | null>(null);
  const [currentPlaybackTime, setCurrentPlaybackTime] = useState<number>(0);

  // History saved in localStorage
  const [history, setHistory] = useState<ProcessingResult[]>(() => {
    try {
      const saved = localStorage.getItem('srt_processing_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Create local preview URL when selected file changes
  useEffect(() => {
    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      setFilePreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setFilePreviewUrl(null);
    }
  }, [selectedFile]);

  // Save history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('srt_processing_history', JSON.stringify(history));
    } catch (e) {
      console.error("Failed to save history:", e);
    }
  }, [history]);

  // Process uploaded media file
  const handleProcessFile = async (fileToProcess: File) => {
    // 1GB Max Limit Check
    const MAX_1GB = 1024 * 1024 * 1024;
    if (fileToProcess.size > MAX_1GB) {
      setErrorMessage(`ឯកសារមានទំហំធំជាង 1GB (${(fileToProcess.size / (1024 * 1024 * 1024)).toFixed(2)}GB)! សូមជ្រើសរើសឯកសារដែលមានទំហំតូចជាង 1GB។`);
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setProcessingStatus('កំពុងត្រួតពិនិត្យ និង រៀបចំឯកសារ...');

    try {
      let finalUploadFile: File | Blob = fileToProcess;
      let finalFileName = fileToProcess.name;

      // Extract audio track client-side if file is video or large (> 10MB)
      if (fileToProcess.type.startsWith('video/') || fileToProcess.size > 10 * 1024 * 1024) {
        try {
          const extracted = await extractAudioFromMedia(fileToProcess, (pct, statusText) => {
            setProcessingStatus(`${statusText} (${pct}%)`);
          });
          finalUploadFile = extracted.blob;
          finalFileName = extracted.filename;
        } catch (extErr) {
          console.warn("Client-side audio extraction skipped, using original file:", extErr);
          finalUploadFile = fileToProcess;
        }
      }

      setProcessingStatus('កំពុង Upload សំឡេងទៅកាន់ Gemini File API...');

      const formData = new FormData();
      formData.append('video', finalUploadFile, finalFileName);

      const response = await fetch('/api/process-video', {
        method: 'POST',
        body: formData,
      });

      let data: any = {};
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.error('Server non-JSON response status:', response.status, text.substring(0, 300));
        
        if (text.includes('Cookie check') || text.includes('Action required') || text.includes('aistudio_auth')) {
          data = {
            error: 'ការ Upload ត្រូវបានរារាំងដោយ Cookie Check នៃ Browser Preview! សូមចុចប៊ូតុង "បើកក្នុង Tab ថ្មី (Open in new tab)" នៅខាងលើស្ដាំ ឬ ប្រើប្រាស់ទិន្នន័យគំរូ (Demo Sample) ដើម្បីតេស្ត។'
          };
        } else if (response.status === 413 || text.includes('Request Entity Too Large')) {
          data = {
            error: 'ឯកសារមានទំហំធំពេក! ដែនកំណត់អតិបរមានៃ Upload គឺ ២៥MB។ សូមជ្រើសរើសឯកសារ Audio (MP3/WAV) ជំនួសវិញ។'
          };
        } else {
          data = { error: `កំហុសពី Server (${response.status}): មិនអាចដំណើរការបានឡើយ` };
        }
      }

      if (response.ok && data.summary) {
        const result: ProcessingResult = {
          summary: data.summary,
          key_topics: data.key_topics || [],
          male_srt: data.male_srt || '',
          female_srt: data.female_srt || '',
          speaker_stats: data.speaker_stats,
          fileName: data.fileName || fileToProcess.name,
          fileSize: data.fileSize,
          mediaType: data.mediaType || (fileToProcess.type.startsWith('video/') ? 'video' : 'audio'),
          processedAt: new Date().toISOString(),
        };

        setResultData(result);
        setMaleSrt(data.male_srt || '');
        setFemaleSrt(data.female_srt || '');

        // Add to history
        setHistory(prev => [result, ...prev.slice(0, 9)]);
      } else {
        setErrorMessage(data.error || 'មានបញ្ហាក្នុងការដំណើការវីដេអូ ឬ សំឡេង!');
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      setErrorMessage('មិនអាចភ្ជាប់ទៅកាន់ Server បានឡើយ! សូមពិនិត្យមើលអ៊ីនធឺណិត ឬសាកល្បងម្ដងទៀត។');
    } finally {
      setIsProcessing(false);
    }
  };

  // Process preset sample demo (Business / Interview)
  const handleProcessSample = async (sampleType: string) => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/sample-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleType }),
      });

      const data = await response.json();

      if (response.ok) {
        const result: ProcessingResult = {
          summary: data.summary,
          key_topics: data.key_topics || [],
          male_srt: data.male_srt || '',
          female_srt: data.female_srt || '',
          speaker_stats: data.speaker_stats,
          fileName: data.fileName,
          fileSize: data.fileSize,
          mediaType: data.mediaType,
          processedAt: new Date().toISOString(),
        };

        setResultData(result);
        setMaleSrt(data.male_srt || '');
        setFemaleSrt(data.female_srt || '');

        // Set mock preview URL for sample if needed
        setSelectedFile(null);

        // Add to history
        setHistory(prev => [result, ...prev.slice(0, 9)]);
      } else {
        setErrorMessage(data.error || 'មានបញ្ហាក្នុងការទាញយកទិន្នន័យគំរូ!');
      }
    } catch (error) {
      console.error(error);
      setErrorMessage('មិនអាចភ្ជាប់ទៅកាន់ Server បានឡើយ!');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSelectHistory = (item: ProcessingResult) => {
    setResultData(item);
    setMaleSrt(item.male_srt || '');
    setFemaleSrt(item.female_srt || '');
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    if (confirm('តើអ្នកពិតជាចង់លុបប្រវត្តិទាំងអស់មែនទេ?')) {
      setHistory([]);
    }
  };

  const maleParsedCount = parseSRT(maleSrt, 'male').length;
  const femaleParsedCount = parseSRT(femaleSrt, 'female').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Navigation Header */}
      <Header />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Error Alert Message */}
        {errorMessage && (
          <div className="p-4 bg-rose-950/90 border border-rose-500/60 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-rose-200 text-sm shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-rose-100">កើតមានកំហុស (Error)</p>
                <p className="text-xs text-rose-200 mt-0.5 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded-lg transition flex items-center gap-1.5 shadow"
              >
                <span>បើកក្នុង Tab ថ្មី (Open in New Tab)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-xs px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
              >
                បិទ
              </button>
            </div>
          </div>
        )}

        {/* Upload & Setup Section */}
        <UploadSection
          onProcessFile={handleProcessFile}
          onProcessSample={handleProcessSample}
          isProcessing={isProcessing}
          selectedFile={selectedFile}
          setSelectedFile={setSelectedFile}
          filePreviewUrl={filePreviewUrl}
        />

        {/* Processing Indicator Banner */}
        {isProcessing && (
          <div className="bg-slate-900/90 border border-blue-500/30 rounded-2xl p-6 text-center space-y-3 shadow-2xl animate-pulse">
            <div className="inline-block p-3 rounded-full bg-blue-500/20 text-blue-400">
              <Sparkles className="w-8 h-8 animate-spin" />
            </div>
            <h3 className="text-lg font-bold text-white">
              {processingStatus}
            </h3>
            <p className="text-xs text-slate-400 max-w-lg mx-auto">
              Gemini 3.6 AI កំពុងស្តាប់សំឡេង ញែកសម្តីមនុស្សប្រុស និងមនុស្សស្រី បង្កើត SRT (ចិន) និងសរសេរអត្ថបទសង្ខេបជាភាសាខ្មែរ។
            </p>
          </div>
        )}

        {/* Results Section */}
        {resultData && !isProcessing && (
          <div className="space-y-8 animate-fade-in">
            {/* Top Grid: Khmer Summary + Speaker Statistics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <SummaryCard
                  summary={resultData.summary}
                  keyTopics={resultData.key_topics}
                  fileName={resultData.fileName}
                  processedAt={resultData.processedAt}
                />
              </div>

              <div>
                <SpeakerStatsCard
                  stats={resultData.speaker_stats}
                  maleCount={maleParsedCount}
                  femaleCount={femaleParsedCount}
                />
              </div>
            </div>

            {/* Synchronized Media Player (if media file preview exists) */}
            {filePreviewUrl && (
              <MediaPlayerSync
                mediaUrl={filePreviewUrl}
                mediaType={resultData.mediaType}
                maleSrtRaw={maleSrt}
                femaleSrtRaw={femaleSrt}
                onTimeUpdate={time => setCurrentPlaybackTime(time)}
                seekTime={seekTime}
              />
            )}

            {/* SRT Viewer & Download Manager */}
            <SRTViewer
              maleSrtRaw={maleSrt}
              femaleSrtRaw={femaleSrt}
              onUpdateMaleSrt={newRaw => setMaleSrt(newRaw)}
              onUpdateFemaleSrt={newRaw => setFemaleSrt(newRaw)}
              onSeekTo={seconds => setSeekTime(seconds)}
              currentTime={currentPlaybackTime}
            />
          </div>
        )}

        {/* Saved Processing History */}
        <HistoryList
          history={history}
          onSelectHistory={handleSelectHistory}
          onClearHistory={handleClearHistory}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/60 py-6 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="flex items-center gap-1">
            <HeartHandshake className="w-4 h-4 text-rose-400 inline" />
            <span>Chinese Speech to SRT Studio • Powered by Gemini 3.6 Flash</span>
          </p>
          <p className="flex items-center gap-2 text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>សុវត្ថិភាព 100% មិនផ្លាស់ប្តូរទិន្នន័យក្រៅផ្លូវការ</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
