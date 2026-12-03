// scripts/youtube/pipelines/generate-current-affairs-shorts.mjs
/**
 * VizhiTN Daily Current Affairs Exam Shorts Pipeline (9:16 Portrait)
 * Extracts today's top 3 exam facts and compiles a rapid 45-55 second Short.
 */

import fs from 'fs';
import path from 'path';
import { execSync, execFileSync } from 'child_process';

import { getDailyCurrentAffairsPackage, getWeeklyCurrentAffairsPackage } from '../engine/live-current-affairs-fetcher.mjs';
import { buildShortsScript } from '../engine/bulletin-script-builder.mjs';
import { renderHtmlToImage } from '../engine/frame-renderer.mjs';
import { assembleMultiSceneShortsVideo, getAudioDuration } from '../engine/video-composer.mjs';
import { uploadToYouTube } from '../engine/youtube-client.mjs';
import { synthesizeConsistentSpeechBatch } from '../engine/gemini-tts.mjs';
import { ensureEngagementBadgesExist } from '../engine/engagement-badges.mjs';
import { renderHighCtrMetaCover } from '../engine/meta-cover-generator.mjs';
import { crossPostVideoToMetaSocials, resolveAndValidatePublishResult } from '../engine/meta-video-poster.mjs';
import { isBroadcastCompletedToday, recordBroadcastSuccess } from '../engine/broadcast-logger.mjs';
import { getTodayIst } from '../engine/calendar-reader.mjs';

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env.local');
  }
} catch (_) { }

function getPythonBinary() {
  for (const bin of ['python', 'python3']) {
    try {
      const ver = execSync(`${bin} --version`, { stdio: 'pipe', timeout: 5000 }).toString().trim();
      if (ver.startsWith('Python')) return bin;
    } catch { }
  }
  return 'python';
}

async function synthesizeSpeech(text, outputPath, voice = 'ta-IN-PallaviNeural') {
  const cleanText = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // 1. Prioritize Google Gemini Lifelike Neural Voice (via NEW_GEMINI_API_KEY)
  const geminiKey = process.env.NEW_GEMINI_API_KEY || process.env.YOUTUBE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      console.log(`[SHORTS TTS] Synthesizing via Google Gemini Lifelike Voice for: "${cleanText.slice(0, 40)}..."`);
      await synthesizeGeminiSpeech(cleanText, outputPath, { voice: 'kavitha' });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 1000) {
        console.log(`[SHORTS TTS ✓] Gemini speech generated successfully: ${path.basename(outputPath)}`);
        return outputPath;
      }
    } catch (geminiErr) {
      console.warn(`[SHORTS TTS WARN] Gemini TTS unavailable (${geminiErr.message}). Seamlessly falling back to Edge-TTS...`);
    }
  }

  // 2. Safe Fallback to Microsoft Edge-TTS
  const python = getPythonBinary();
  const tempTextFile = path.join(dir, `tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.txt`);
  fs.writeFileSync(tempTextFile, cleanText, 'utf-8');

  try {
    const args = ['-m', 'edge_tts', '--voice', voice, '--rate=+6%', '--file', tempTextFile, '--write-media', outputPath];
    execFileSync(python, args, { stdio: 'pipe', timeout: 45000, windowsHide: true });
    console.log(`[SHORTS TTS ✓] Edge-TTS speech generated: ${path.basename(outputPath)}`);
  } finally {
    try { if (fs.existsSync(tempTextFile)) fs.unlinkSync(tempTextFile); } catch (_) { }
  }

  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
    throw new Error(`TTS synthesis failed to write file: ${outputPath}`);
  }
  return outputPath;
}

function buildShortSlideHtml(event, index, total, tamilDate, isWeekly = false) {
  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@800;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: radial-gradient(circle at 50% 20%, #1e1b4b 0%, #09090b 80%);
      font-family: 'Noto Sans Tamil', system-ui, sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 100px 70px;
      color: #fff;
      position: relative;
    }
    .top-badge {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .pill {
      background: #ef4444;
      color: #fff;
      font-weight: 900;
      font-size: 30px;
      padding: 12px 32px;
      border-radius: 9999px;
    }
    .date {
      background: #eab308;
      color: #000;
      font-weight: 900;
      font-size: 32px;
      padding: 12px 32px;
      border-radius: 16px;
    }
    .content-box {
      display: flex;
      flex-direction: column;
      gap: 40px;
    }
    .item-num {
      color: #38bdf8;
      font-size: 40px;
      font-weight: 900;
      letter-spacing: 2px;
    }
    .headline {
      font-size: 68px;
      font-weight: 900;
      line-height: 1.25;
      color: #fef08a;
      border-left: 10px solid #eab308;
      padding-left: 30px;
    }
    .pointer-box {
      background: rgba(15, 23, 42, 0.9);
      border: 2px solid #6366f1;
      border-radius: 24px;
      padding: 40px;
    }
    .pointer-label {
      font-size: 32px;
      font-weight: 900;
      color: #a5b4fc;
      margin-bottom: 16px;
    }
    .pointer-text {
      font-size: 42px;
      font-weight: 800;
      color: #f8fafc;
      line-height: 1.45;
    }
    .footer {
      background: rgba(2, 6, 23, 0.9);
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 20px;
      padding: 30px;
      text-align: center;
      font-size: 34px;
      font-weight: 900;
      color: #fde047;
    }
  </style>
</head>
<body>
  <div class="top-badge">
    <div class="pill">${isWeekly ? '📅 WEEKLY TN & EXAM ROUNDUP' : '🎯 TNPSC & SI EXAM GK'}</div>
    <div class="date">📅 ${tamilDate}</div>
  </div>

  <div class="content-box">
    <div class="item-num">${isWeekly ? 'வாராந்திர நடப்பு நிகழ்வு' : 'TNPSC நடப்பு நிகழ்வு'} ${index} / ${total}</div>
    <h1 class="headline">${event.headline_ta}</h1>
    <div class="pointer-box">
      <div class="pointer-label">⭐ தேர்வுக்கு முக்கியக் குறிப்பு (EXAM POINTER)</div>
      <p class="pointer-text">${event.exam_pointer_ta}</p>
    </div>
  </div>

  <div class="footer">
    ${index === total ? '❓ கேள்விக்கு கமெண்ட்டில் விடையளிக்கவும்!' : '📲 அடுத்த செய்திக்கு Swipe செய்யவும்!'}
  </div>
</body>
</html>`;
}

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const metaOnly = process.argv.includes('--meta-only');
  const isWeekly = process.argv.includes('--weekly');
  const skipUpload = isDryRun || process.argv.includes('--skip-upload');
  const formatKey = isWeekly ? 'ca-weekly-shorts' : 'ca-shorts';
  const todayIst = getTodayIst();
  const timeIst = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });

  console.log('====================================================');
  console.log(`VizhiTN Pillar A: ${isWeekly ? 'Weekly 90-Sec Current Affairs Roundup' : 'Daily 3-Fact TN Current Affairs Shorts'}`);
  console.log(`Execution Mode: ${isDryRun ? 'DRY RUN' : (metaOnly ? 'META ONLY (IG+FB)' : 'FULL (YT + META)')}`);
  console.log('====================================================');

  if (!isDryRun) {
    const check = await isBroadcastCompletedToday(formatKey, todayIst);
    if (check.published) {
      console.log(`[CA SHORTS SKIP ✓] Already published today (${todayIst}).`);
      return;
    }
  }

  let pkg = null;
  try {
    pkg = isWeekly ? await getWeeklyCurrentAffairsPackage() : await getDailyCurrentAffairsPackage();
  } catch (err) {
    console.log(`[CA SHORTS SKIP ✓] Live RSS/verification unavailable (${err.message}). Zero fake content uploaded.`);
    return;
  }

  if (!pkg || !Array.isArray(pkg.events) || pkg.events.length < 3) {
    console.log(`[CA SHORTS SKIP ✓] Fewer than 3 verified live TN current affairs events (${pkg?.events?.length || 0}). Skipping slot.`);
    return;
  }

  const shortsData = buildShortsScript(pkg);
  const maxEvents = isWeekly ? 6 : 3;
  const topEvents = pkg.events.slice(0, maxEvents);
  const title = isWeekly
    ? `இந்த வார டாப் ${topEvents.length} TNPSC நடப்பு நிகழ்வுகள் (${pkg.tamilDate}) | Weekly Revision`
    : shortsData.title;

  console.log(`[SHORTS SCRIPT OK] Title: ${title} | Events: ${topEvents.length}`);
  const sessionDir = path.resolve(`scripts/youtube/assets/shorts_${Date.now()}`);
  if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

  const { metaBadgePath, ytBadgePath } = ensureEngagementBadgesExist();
  const STICKMAN_DIR = path.resolve('scripts/youtube/assets/stickman');
  const POSES_DIR = path.join(STICKMAN_DIR, 'poses');

  const spokenItems = topEvents.map((event, i) => {
    const isLast = i === topEvents.length - 1;
    const shortHeadline = String(event.headline_ta || '').slice(0, 90);
    const shortPointer = String(event.exam_pointer_ta || '').slice(0, 100);
    const introPrefix = i === 0 && isWeekly ? 'இந்த வாரத்தின் முக்கிய நடப்பு நிகழ்வுகள்! ' : '';
    const spokenText = isLast
      ? `${introPrefix}${i + 1}: ${shortHeadline}. ${shortPointer}. இந்த வார கேள்வி: ${event.recall_question_ta}. கமெண்ட் செய்து சேவ் பண்ணுங்க!`
      : `${introPrefix}${i + 1}: ${shortHeadline}. ${shortPointer}.`;
    return {
      text: spokenText,
      outputPath: path.join(sessionDir, `short_audio_${i + 1}.mp3`),
    };
  });

  const ttsInfo = await synthesizeConsistentSpeechBatch(spokenItems, {
    geminiVoice: 'kavitha',
    edgeVoice: 'ta-IN-PallaviNeural',
    rate: isWeekly ? '+10%' : '+6%',
  });
  console.log(`[CA VOICE ✓] Uniform ${ttsInfo.engine} (${ttsInfo.voice}) @ 44.1kHz stereo`);

  const scenes = [];
  const metaScenes = [];

  for (let i = 0; i < topEvents.length; i++) {
    const event = topEvents[i];
    const isLast = i === topEvents.length - 1;
    const slideHtml = buildShortSlideHtml(event, i + 1, topEvents.length, shortsData.tamilDate, isWeekly);
    const slidePath = path.join(sessionDir, `short_slide_${i + 1}.png`);
    renderHtmlToImage(slideHtml, slidePath, { width: 1080, height: 1920 });

    const audioPath = spokenItems[i].outputPath;
    const duration = Math.max(5, Math.ceil(getAudioDuration(audioPath) + 0.25));

    const lastOverlaysYT = isLast
      ? [
          { path: path.join(POSES_DIR, 'pose-celebrating-halo.png'), height: 220, x: '815', y: '1495 + 10*sin(2*PI*t/1.5)', slideInBottom: true },
          { path: ytBadgePath, width: 510, x: '(W-w)/2', y: '1555 + 8*sin(2*PI*t/1.4)', slideInBottom: true },
        ]
      : [];
    const lastOverlaysMeta = isLast
      ? [
          { path: path.join(POSES_DIR, 'pose-celebrating-halo.png'), height: 220, x: '815', y: '1495 + 10*sin(2*PI*t/1.5)', slideInBottom: true },
          { path: metaBadgePath, width: 640, x: '(W-w)/2', y: '1555 + 8*sin(2*PI*t/1.4)', slideInBottom: true },
        ]
      : [];

    scenes.push({ imagePath: slidePath, slidePath, audioPath, durationSec: duration, overlays: lastOverlaysYT });
    metaScenes.push({ imagePath: slidePath, slidePath, audioPath, durationSec: duration, overlays: lastOverlaysMeta });
  }

  const outputVideoPath = path.join(sessionDir, `TNPSC_Exam_CA_${pkg.date}.mp4`);
  const metaVideoPath = path.join(sessionDir, `TNPSC_Exam_CA_${pkg.date}_meta.mp4`);
  if (!metaOnly) {
    console.log('[COMPOSING SHORTS] Assembling 9:16 portrait YouTube video...');
    assembleMultiSceneShortsVideo({ scenes, outputPath: outputVideoPath });
  }
  console.log('[COMPOSING REELS] Assembling 9:16 portrait Meta Reels video...');
  assembleMultiSceneShortsVideo({ scenes: metaScenes, outputPath: metaVideoPath });

  const metaCoverPath = path.join(sessionDir, `cover_ca_${pkg.date}.png`);
  renderHighCtrMetaCover({
    outputPath: metaCoverPath,
    badgeText: isWeekly ? `WEEKLY TOP ${topEvents.length} NEWS` : 'TN CURRENT AFFAIRS',
    headlineTa: isWeekly ? `இந்த வார முக்கிய நடப்பு நிகழ்வுகள் (${pkg.tamilDate})` : title,
    subTa: 'TNPSC Revision-க்கு உடனே Save பண்ணுங்க! 🔖',
    accentColor: '#38BDF8',
    bgStart: '#09090B',
    bgEnd: '#1E1B4B',
  });

  if (skipUpload) {
    console.log('\n--- [DRY RUN PREVIEW] ---');
    console.log(`Title: ${title}`);
    if (!metaOnly) console.log(`YouTube Video: ${outputVideoPath}`);
    console.log(`Meta Video: ${metaVideoPath}`);
    console.log(`Meta Cover: ${metaCoverPath}`);
    console.log('[SUCCESS ✓] Current Affairs pipeline verified cleanly.');
    return;
  }

  const headlinesSummary = topEvents.map((e, i) => `${i + 1}. ${e.headline_ta}`).join('\n');
  const captionText = isWeekly
    ? `📅 வாராந்திர TNPSC & SI நடப்பு நிகழ்வுகள் (${shortsData.tamilDate}):\n\n${headlinesSummary}\n\n💬 கடைசி கேள்விக்கு கமெண்ட் செய்து ரிவிஷனுக்கு Save பண்ணுங்க!\n\n#WeeklyCurrentAffairs #TNPSCGroup4 #TNPSC #CurrentAffairsTamil #TamilNaduGK #VizhiTN`
    : `🎯 இன்றைய முக்கிய ${topEvents.length} TNPSC & SI தேர்வு நடப்பு நிகழ்வுகள் (${shortsData.tamilDate}).\n\n🔖 Group 1, 2, 4 & SI ரிவிஷனுக்கு உடனே Save பண்ணி வச்சுக்கோங்க!\n\n#TNPSC #TNPSCGroup4 #CurrentAffairsTamil #TNPSCExam #SamacheerKalvi #VizhiTN`;

  let ytRes = { videoId: null, videoUrl: null };
  if (!metaOnly) {
    console.log('[YOUTUBE] Uploading Short...');
    ytRes = await uploadToYouTube({
      videoFilePath: outputVideoPath,
      title,
      description: captionText,
      tags: ['TNPSC Current Affairs Tamil', 'TNPSC Group 4', 'TNPSC Group 2', 'SI Exam Tamil', 'Samacheer Kalvi', 'Shorts'],
      categoryId: '25',
      privacyStatus: 'public',
      isShort: true,
      autoShareToWhatsApp: false,
    });
    console.log(`[SHORTS PUBLISHED ✓] Live: ${ytRes.videoUrl}`);
  } else {
    console.log('[META-ONLY] Skipped YouTube upload.');
  }

  const metaRes = await crossPostVideoToMetaSocials({
    videoFilePath: metaVideoPath,
    thumbnailFilePath: metaCoverPath,
    title,
    caption: captionText,
    isReel: true,
    isDryRun: false,
  });

  const verifiedIds = resolveAndValidatePublishResult({ ytRes, metaRes, metaOnly });

  await recordBroadcastSuccess({
    broadcastDate: todayIst,
    format: formatKey,
    timeIst,
    title,
    youtubeVideoId: verifiedIds.youtubeVideoId,
    youtubeUrl: verifiedIds.youtubeUrl,
    metaVideoId: verifiedIds.metaVideoId,
    metaReelId: verifiedIds.metaReelId,
    metadata: { topicId: `ca-${isWeekly ? 'weekly-' : ''}${todayIst}`, pillar: isWeekly ? 'weekly-current-affairs' : 'current-affairs', eventCount: topEvents.length, metaOnly },
  });
}

main().catch(err => {
  console.error('[FATAL SHORTS ERROR]:', err);
  process.exit(1);
});
