// scripts/youtube/engine/gemini-tts.mjs
/**
 * Lifelike Neural Speech Synthesis via Google Gemini Speech Engine
 * Models: gemini-3.1-flash-tts-preview / gemini-3.8-flash-tts
 * Provides natural human breathing, authentic inflection, and conversational pacing.
 */

import fs from 'fs';
import path from 'path';
import { execSync, execFileSync } from 'child_process';
import { getFfmpegBinaryPath } from './video-composer.mjs';

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env.local');
  }
} catch (_) {}

const GEMINI_TTS_MODELS = [
  'gemini-3.1-flash-tts-preview',
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts'
];

// Prebuilt voices mapping
export const VOICE_PROFILES = {
  karthik: {
    voiceName: 'Puck', // Energetic, curious, grounded male tone
    description: 'Investigative male reporter'
  },
  kavitha: {
    voiceName: 'Aoede', // Authoritative, clear, professional female tone
    description: 'Legal & systems researcher'
  },
  alert: {
    voiceName: 'Kore', // High urgency, crisp news announcer tone
    description: 'Civic alert narrator'
  }
};

/**
 * Synthesizes spoken Tamil text to a high-fidelity audio file using Gemini TTS
 *
 * @param {string} text - Spoken text in Tamil
 * @param {string} outputPath - Output file path (.mp3 or .wav)
 * @param {Object} options - { voice: 'karthik'|'kavitha'|'alert'|'Puck'|'Aoede', model: string }
 * @returns {Promise<string>} Path to generated audio file
 */
export async function synthesizeGeminiSpeech(text, outputPath, options = {}) {
  const apiKeys = [...new Set([
    options.apiKey,
    process.env.NEW_GEMINI_API_KEY,
    process.env.NEW2_GEMINI_API_KEY,
    process.env.YOUTUBE_GEMINI_API_KEY,
    process.env.GEMINI_API_KEY,
  ].filter(Boolean))];
  if (apiKeys.length === 0) {
    throw new Error('[GeminiTTS] No GEMINI API key configured in environment.');
  }

  const voiceKey = options.voice || 'alert';
  let voiceName = VOICE_PROFILES[voiceKey]?.voiceName;
  if (!voiceName) {
    if (typeof voiceKey === 'string' && voiceKey.toLowerCase().includes('valluvar')) {
      voiceName = 'Puck';
    } else if (typeof voiceKey === 'string' && (voiceKey.toLowerCase().includes('pallavi') || voiceKey.toLowerCase().includes('female'))) {
      voiceName = 'Aoede';
    } else if (['Puck', 'Aoede', 'Charon', 'Fenrir', 'Kore'].includes(voiceKey)) {
      voiceName = voiceKey;
    } else {
      voiceName = 'Aoede';
    }
  }

  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  let audioBuffer = null;

  keyLoop:
  for (const apiKey of apiKeys) {
    for (const model of GEMINI_TTS_MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({
            contents: [{ parts: [{ text }] }],
            generationConfig: {
              responseModalities: ['audio'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: voiceName
                  }
                }
              }
            }
          })
        });

        if (!res.ok) {
          const errText = await res.text();
          console.warn(`[GeminiTTS] Model ${model} returned HTTP ${res.status}: ${errText.slice(0, 90)}`);
          continue;
        }

        const data = await res.json();
        const inlineData = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;

        if (inlineData && inlineData.data) {
          audioBuffer = Buffer.from(inlineData.data, 'base64');
          break keyLoop;
        }
      } catch (fetchErr) {
        console.warn(`[GeminiTTS] Attempt with ${model} failed: ${fetchErr.message}`);
      }
    }
  }

  if (!audioBuffer) {
    throw new Error('[GeminiTTS] Failed to synthesize audio across all Gemini API keys and TTS models.');
  }

  // Write temporary raw audio file
  const tempRawFile = path.join(dir, `_temp_gemini_raw_${Date.now()}_${Math.random().toString(36).substring(7)}.raw`);
  fs.writeFileSync(tempRawFile, audioBuffer);

  try {
    const ffmpeg = getFfmpegBinaryPath();
    // Gemini returns raw PCM (audio/l16; rate=24000; channels=1)
    const cmd = `"${ffmpeg}" -y -f s16le -ar 24000 -ac 1 -i "${tempRawFile}" -af "volume=1.2" -ar 44100 -ac 2 -b:a 192k "${outputPath}"`;
    execSync(cmd, { stdio: 'pipe', timeout: 30000 });
  } catch (ffmpegErr) {
    throw new Error(`[GeminiTTS] FFmpeg PCM conversion failed: ${ffmpegErr.message}`);
  } finally {
    if (fs.existsSync(tempRawFile)) {
      try { fs.unlinkSync(tempRawFile); } catch {}
    }
  }

  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
    throw new Error(`[GeminiTTS] Output audio file was not written to: ${outputPath}`);
  }

  return outputPath;
}

function findPythonBinary() {
  for (const bin of ['python', 'python3']) {
    try {
      const ver = execSync(`${bin} --version`, { stdio: 'pipe', timeout: 5000 }).toString().trim();
      if (ver.startsWith('Python')) return bin;
    } catch {}
  }
  return 'python';
}

function synthesizeEdgeNormalized(text, outputPath, { edgeVoice = 'ta-IN-ValluvarNeural', rate = '+5%' } = {}) {
  const cleanText = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const python = findPythonBinary();
  const ffmpeg = getFfmpegBinaryPath();
  const tempTextFile = path.join(dir, `tts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.txt`);
  const tempEdgeRaw = path.join(dir, `edge_raw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.mp3`);
  fs.writeFileSync(tempTextFile, cleanText, 'utf-8');

  try {
    execFileSync(python, [
      '-m', 'edge_tts',
      '--voice', edgeVoice,
      '--rate', rate,
      '--file', tempTextFile,
      '--write-media', tempEdgeRaw,
    ], { stdio: 'pipe', timeout: 30000 });

    // Normalize Edge-TTS (24kHz mono) -> 44100 Hz stereo 192kbps with crisp vocal level + 200ms tail pad
    execFileSync(ffmpeg, [
      '-y', '-i', tempEdgeRaw,
      '-af', 'aformat=sample_rates=44100:channel_layouts=stereo,apad=pad_dur=0.18,volume=1.25',
      '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k',
      outputPath,
    ], { stdio: 'pipe', timeout: 30000 });
  } finally {
    for (const tmp of [tempTextFile, tempEdgeRaw]) {
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    }
  }
  return outputPath;
}

/**
 * Synthesizes ALL beats of a single video with ONE consistent voice engine (never mixing Gemini + Edge mid-video)
 * and uniform 44100 Hz stereo 192kbps audio so scene cuts never sound scattered.
 *
 * @param {Array<{ text: string, outputPath: string }>} items
 * @param {Object} options - { geminiVoice: 'karthik'|'kavitha', edgeVoice: 'ta-IN-ValluvarNeural'|'ta-IN-PallaviNeural', rate: '+5%' }
 */
export async function synthesizeConsistentSpeechBatch(items, {
  geminiVoice = 'karthik',
  edgeVoice = 'ta-IN-ValluvarNeural',
  rate = '+5%',
} = {}) {
  const results = [];
  let useEdgeForAll = false;

  for (const item of items) {
    if (useEdgeForAll) break;
    try {
      await synthesizeGeminiSpeech(item.text, item.outputPath, { voice: geminiVoice });
      results.push({ outputPath: item.outputPath, engine: 'gemini' });
    } catch (err) {
      console.warn(`[CONSISTENT TTS] Switching entire batch to single consistent Edge-TTS (${edgeVoice}) so voice never changes mid-video: ${err.message}`);
      useEdgeForAll = true;
      break;
    }
  }

  if (useEdgeForAll) {
    for (const item of items) {
      synthesizeEdgeNormalized(item.text, item.outputPath, { edgeVoice, rate });
    }
    return { engine: 'edge-tts', voice: edgeVoice };
  }

  return { engine: 'gemini', voice: geminiVoice };
}
