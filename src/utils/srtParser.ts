import { SRTEntry } from '../types';

/**
 * Parses SRT string format into structured array of SRTEntry
 */
export function parseSRT(srtString: string, gender: 'male' | 'female'): SRTEntry[] {
  if (!srtString || typeof srtString !== 'string') return [];

  // Normalize line breaks
  const normalized = srtString.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.trim().split(/\n\s*\n/);

  const entries: SRTEntry[] = [];

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length < 2) continue;

    let idIndex = 0;
    let timeIndex = 1;

    // First line might be index or time
    if (!lines[0].includes('-->') && lines.length >= 3) {
      idIndex = 0;
      timeIndex = 1;
    } else if (lines[0].includes('-->')) {
      timeIndex = 0;
    }

    const timeLine = lines[timeIndex];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [startStr, endStr] = timeLine.split('-->').map(s => s.trim());
    const textLines = lines.slice(timeIndex + 1).join('\n');

    const startSeconds = srtTimeToSeconds(startStr);
    const endSeconds = srtTimeToSeconds(endStr);

    entries.push({
      id: entries.length + 1,
      startTime: startStr,
      endTime: endStr,
      startSeconds,
      endSeconds,
      text: textLines,
      gender,
    });
  }

  return entries;
}

/**
 * Converts HH:MM:SS,mmm string to total seconds (float)
 */
export function srtTimeToSeconds(timeStr: string): number {
  if (!timeStr) return 0;
  try {
    // Standard format 00:01:23,456 or 00:01:23.456
    const cleanStr = timeStr.replace('.', ',');
    const [hms, ms] = cleanStr.split(',');
    const parts = hms.split(':').map(Number);
    
    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (parts.length === 3) {
      [hours, minutes, seconds] = parts;
    } else if (parts.length === 2) {
      [minutes, seconds] = parts;
    } else if (parts.length === 1) {
      seconds = parts[0];
    }

    const milliseconds = ms ? parseInt(ms.padEnd(3, '0').substring(0, 3), 10) : 0;

    return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
  } catch {
    return 0;
  }
}

/**
 * Formats seconds to SRT time string "00:01:23,456"
 */
export function secondsToSrtTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00:00,000';

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  const pad = (n: number, z = 2) => String(n).padStart(z, '0');
  const padMs = (n: number) => String(n).padStart(3, '0');

  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${padMs(ms)}`;
}

/**
 * Reconstructs SRT string from array of SRTEntry
 */
export function stringifySRT(entries: SRTEntry[]): string {
  return entries
    .map((entry, index) => {
      return `${index + 1}\n${entry.startTime} --> ${entry.endTime}\n${entry.text}`;
    })
    .join('\n\n');
}

/**
 * Combines male and female SRT entries into chronological order
 */
export function mergeSRTEntries(maleEntries: SRTEntry[], femaleEntries: SRTEntry[]): SRTEntry[] {
  const combined = [...maleEntries, ...femaleEntries];
  combined.sort((a, b) => a.startSeconds - b.startSeconds);
  return combined.map((entry, idx) => ({ ...entry, id: idx + 1 }));
}
