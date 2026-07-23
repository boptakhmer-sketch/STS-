export interface SRTEntry {
  id: number;
  startTime: string; // "00:00:01,000"
  endTime: string;   // "00:00:04,000"
  startSeconds: number; // 1.0
  endSeconds: number;   // 4.0
  text: string;     // Chinese Simplified text
  gender: 'male' | 'female';
  khmerTranslation?: string;
}

export interface ProcessingResult {
  summary: string;
  key_topics?: string[];
  male_srt: string;
  female_srt: string;
  speaker_stats?: {
    male_utterances: number;
    female_utterances: number;
    dominant_gender: string;
  };
  fileName?: string;
  fileSize?: string;
  mediaType?: 'video' | 'audio';
  processedAt?: string;
}

export interface SampleMedia {
  id: string;
  title: string;
  description: string;
  duration: string;
  audioUrl?: string;
}
