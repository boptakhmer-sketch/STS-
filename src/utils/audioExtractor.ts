/**
 * Client-side Audio Extraction Utility using Web Audio API
 * Converts heavy video/audio files into lightweight 16kHz Mono PCM WAV audio
 * optimized for speech transcription with Gemini File API.
 */

export async function extractAudioFromMedia(
  file: File,
  onProgress?: (percent: number, statusText: string) => void
): Promise<{ blob: Blob; filename: string }> {
  // If file is already a small audio file (< 10MB), no conversion needed
  if (file.type.startsWith('audio/') && file.size < 10 * 1024 * 1024) {
    return { blob: file, filename: file.name };
  }

  if (onProgress) onProgress(15, 'កំពុងអានទិន្នន័យឯកសារ Media...');

  const arrayBuffer = await file.arrayBuffer();

  if (onProgress) onProgress(35, 'កំពុងបកប្រែកូដសំឡេង (Decoding Audio Track)...');

  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) {
    return { blob: file, filename: file.name };
  }

  const audioCtx = new AudioCtx();

  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  } catch (e) {
    console.warn("Audio decoding failed or unsupported format, using original file:", e);
    return { blob: file, filename: file.name };
  } finally {
    try {
      await audioCtx.close();
    } catch {}
  }

  if (onProgress) onProgress(65, 'កំពុង Compress សំឡេងឱ្យស្រាល (16kHz Mono WAV)...');

  // Target 16,000 Hz mono PCM for speech AI
  const targetSampleRate = 16000;
  const numChannels = 1;
  const totalLength = Math.ceil(audioBuffer.duration * targetSampleRate);

  // Limit audio length to max 30 minutes to stay within browser memory limits
  const maxSamples = targetSampleRate * 1800; // 30 mins
  const samplesToRender = Math.min(totalLength, maxSamples);

  const offlineCtx = new OfflineAudioContext(numChannels, samplesToRender, targetSampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  const renderedBuffer = await offlineCtx.startRendering();

  if (onProgress) onProgress(85, 'កំពុងបង្កើតឯកសារ .WAV...');

  const wavBlob = audioBufferToWav(renderedBuffer);
  const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || 'media';
  const newFileName = `${baseName}_audio.wav`;

  if (onProgress) onProgress(100, 'រៀបចំសំឡេងរួចរាល់សម្រាប់ Gemini AI!');

  return { blob: wavBlob, filename: newFileName };
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const channelData = buffer.getChannelData(0);
  const samples = channelData.length;

  const bufferLength = 44 + samples * 2;
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);

  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* RIFF chunk length */
  view.setUint32(4, 36 + samples * 2, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw) */
  view.setUint16(20, format, true);
  /* channel count */
  view.setUint16(22, numChannels, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, numChannels * (bitDepth / 8), true);
  /* bits per sample */
  view.setUint16(34, bitDepth, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* data chunk length */
  view.setUint32(40, samples * 2, true);

  // Write PCM 16-bit samples
  let offset = 44;
  for (let i = 0; i < samples; i++) {
    const s = Math.max(-1, Math.min(1, channelData[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
