// scripts/youtube/pipelines/generate-samacheer-reels.mjs
/**
 * VizhiTN Unified TNPSC Study Reel Pipeline (9:16 Portrait)
 * Two High-Save / High-Rewatch Exam Formats:
 *   1. --mode=samacheer-box     : 6th-12th Samacheer "உங்களுக்குத் தெரியுமா?" Box Facts
 *   2. --mode=confusion-buster  : "90% தவறு செய்யும் Pair" Lookalike Comparison Traps
 */

import fs from 'fs';
import path from 'path';
import { execSync, execFileSync } from 'child_process';

import { getSamacheerExamTopic } from '../engine/samacheer-exam-catalog.mjs';
import { renderHtmlToImage } from '../engine/frame-renderer.mjs';
import { assembleMultiSceneShortsVideo, getAudioDuration } from '../engine/video-composer.mjs';
import { getBrandLogoDataUri } from '../engine/brand-assets.mjs';
import { uploadToYouTube } from '../engine/youtube-client.mjs';
import { synthesizeConsistentSpeechBatch } from '../engine/gemini-tts.mjs';
import { ensureEngagementBadgesExist } from '../engine/engagement-badges.mjs';
import { renderHighCtrMetaCover } from '../engine/meta-cover-generator.mjs';
import { crossPostVideoToMetaSocials, resolveAndValidatePublishResult } from '../engine/meta-video-poster.mjs';
import {
  isBroadcastCompletedToday,
  getRecentlyUsedTopicIds,
  recordBroadcastSuccess,
} from '../engine/broadcast-logger.mjs';
import { getTodayIst } from '../engine/calendar-reader.mjs';

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env.local');
  }
} catch (_) {}

function getPythonBinary() {
  for (const bin of ['python', 'python3']) {
    try {
      const ver = execSync(`${bin} --version`, { stdio: 'pipe', timeout: 5000 }).toString().trim();
      if (ver.startsWith('Python')) return bin;
    } catch {}
  }
  return 'python';
}

async function synthesizeSpeech(text, outputPath, voice = 'ta-IN-PallaviNeural') {
  const cleanText = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const geminiKey = process.env.NEW_GEMINI_API_KEY || process.env.YOUTUBE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      console.log(`[SAMACHEER TTS] Gemini voice: "${cleanText.slice(0, 42)}..."`);
      await synthesizeGeminiSpeech(cleanText, outputPath, { voice: 'kavitha' });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 1000) {
        return outputPath;
      }
    } catch (err) {
      console.warn(`[SAMACHEER TTS WARN] Gemini unavailable (${err.message}). Falling back to Edge-TTS...`);
    }
  }

  const python = getPythonBinary();
  const tempTextFile = path.join(dir, `tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.txt`);
  fs.writeFileSync(tempTextFile, cleanText, 'utf-8');
  try {
    execFileSync(python, ['-m', 'edge_tts', '--voice', voice, '--rate=+6%', '--file', tempTextFile, '--write-media', outputPath], {
      stdio: 'pipe',
      timeout: 30000,
    });
  } finally {
    try { if (fs.existsSync(tempTextFile)) fs.unlinkSync(tempTextFile); } catch {}
  }
  return outputPath;
}

function buildSamacheerBoxSlideHtml({ item, step, brandLogoDataUri }) {
  const showFact = step >= 2;
  const showExam = step >= 3;
  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@500;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1080px; height: 1920px;
      background: #FEFCE8;
      background-image: radial-gradient(#FDE047 1.5px, transparent 1.5px);
      background-size: 28px 28px;
      color: #0F172A;
      font-family: 'Noto Sans Tamil', system-ui, sans-serif;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 68px 54px 125px 54px;
      overflow: hidden;
    }
    .main-stack { display: flex; flex-direction: column; gap: 24px; }
    .top-bar { display: flex; justify-content: space-between; align-items: center; }
    .brand-pill {
      display: flex; align-items: center; gap: 12px;
      background: #FFFFFF; border: 3px solid #E2E8F0; border-radius: 50px; padding: 10px 24px;
    }
    .brand-logo { height: 40px; border-radius: 50%; }
    .brand-name { font-size: 26px; font-weight: 900; color: #0F172A; }
    .unit-badge {
      background: #1D4ED8; color: #FFFFFF; font-size: 24px; font-weight: 900;
      padding: 12px 26px; border-radius: 50px;
    }
    .book-strip {
      display: inline-flex; align-items: center; gap: 12px; align-self: flex-start;
      background: #F59E0B; color: #111827; font-size: 26px; font-weight: 900;
      padding: 12px 28px; border-radius: 16px;
      box-shadow: 0 6px 18px rgba(245, 158, 11, 0.25);
    }
    .hook-card {
      background: #0F172A; color: #FEF08A; border-radius: 28px; padding: 38px 40px;
      font-size: 46px; font-weight: 900; line-height: 1.32;
      border-left: 12px solid #FACC15;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
    }
    .teaser-card {
      background: linear-gradient(135deg, #1E3A8A, #1E40AF);
      border: 4px solid #3B82F6; border-radius: 30px; padding: 48px 40px;
      text-align: center; box-shadow: 0 16px 35px rgba(30, 58, 138, 0.2);
    }
    .teaser-title { font-size: 40px; font-weight: 900; color: #FFFFFF; margin-bottom: 16px; }
    .teaser-sub { font-size: 32px; font-weight: 800; color: #FDE047; line-height: 1.4; }
    .box-card {
      background: #FFFFFF; border: 4px solid #FACC15; border-radius: 28px; padding: 34px 38px;
      box-shadow: 0 14px 35px rgba(202, 138, 4, 0.14);
    }
    .box-tag {
      display: inline-block; background: #FEF08A; color: #854D0E;
      font-size: 24px; font-weight: 900; padding: 8px 20px; border-radius: 12px;
      margin-bottom: 14px; border: 2px solid #FACC15;
    }
    .box-headline { font-size: 36px; font-weight: 900; color: #1E3A8A; line-height: 1.35; margin-bottom: 14px; }
    .box-body { font-size: 31px; font-weight: 700; color: #1E293B; line-height: 1.46; }
    .exam-card {
      background: linear-gradient(135deg, #ECFDF5, #D1FAE5);
      border: 4px solid #10B981; border-radius: 26px; padding: 28px 34px;
    }
    .exam-text { font-size: 29px; font-weight: 900; color: #064E3B; line-height: 1.42; }
    .cta-box {
      background: #FFFFFF; border: 3px dashed #2563EB; border-radius: 22px; padding: 22px 28px;
      font-size: 28px; font-weight: 900; color: #1D4ED8; text-align: center;
    }
    .footer-bar {
      background: #0F172A; border-radius: 22px; padding: 20px 30px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .footer-left { font-size: 24px; font-weight: 800; color: #FDE047; }
    .footer-right { background: #10B981; color: #052E16; font-size: 23px; font-weight: 900; padding: 8px 20px; border-radius: 12px; flex-shrink: 0; }
  </style>
</head>
<body>
  <div class="main-stack">
    <div class="top-bar">
      <div class="brand-pill">
        ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
        <span class="brand-name">விழி தமிழ்நாடு</span>
      </div>
      <div class="unit-badge">${item.unitTag}</div>
    </div>

    <div class="book-strip">📚 உங்களுக்குத் தெரியுமா? | ${item.bookRef}</div>

    <div class="hook-card">${item.hookTa}</div>

    ${showFact ? `
      <div class="box-card">
        <div class="box-tag">💡 சமச்சீர் பாடநூல் பாக்ஸ் குறிப்பு</div>
        <div class="box-headline">${item.headlineTa}</div>
        <div class="box-body">${item.boxFactTa}</div>
      </div>
    ` : `
      <div class="teaser-card">
        <div class="teaser-title">💡 சமச்சீர் பாடநூல் பாக்ஸ் தகவல்</div>
        <div class="teaser-sub">இந்தக் கேள்விக்கான 100% தேர்வுப் பதில் இதோ வருகிறது... ⏱️</div>
      </div>
    `}

    ${showExam ? `
      <div class="exam-card">
        <div class="exam-text">🎯 ${item.examPointTa}</div>
      </div>
      <div class="cta-box">💬 ${item.ctaQuestionTa}</div>
    ` : ''}
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔖 எக்ஸாம் ரிவிஷனுக்கு இப்போதே Save பண்ணுங்க!</div>
    <div class="footer-right">SAVE + FOLLOW</div>
  </div>
</body>
</html>`;
}

function buildConfusionBusterSlideHtml({ item, step, brandLogoDataUri }) {
  const showCompare = step >= 2;
  const showTip = step >= 3;
  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@500;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1080px; height: 1920px;
      background: linear-gradient(175deg, #090D16 0%, #111827 60%, #1E1B4B 100%);
      color: #F8FAFC;
      font-family: 'Noto Sans Tamil', system-ui, sans-serif;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 68px 54px 125px 54px;
      overflow: hidden;
    }
    .main-stack { display: flex; flex-direction: column; gap: 20px; }
    .top-bar { display: flex; justify-content: space-between; align-items: center; }
    .brand-pill {
      display: flex; align-items: center; gap: 12px;
      background: rgba(15, 23, 42, 0.92); border: 2px solid #475569; border-radius: 50px; padding: 10px 24px;
    }
    .brand-logo { height: 40px; border-radius: 50%; }
    .brand-name { font-size: 26px; font-weight: 900; color: #F8FAFC; }
    .trap-pill {
      background: #DC2626; color: #FFFFFF; font-size: 24px; font-weight: 900;
      padding: 12px 26px; border-radius: 50px;
    }
    .hook-card {
      background: rgba(245, 158, 11, 0.16); border: 3px solid #F59E0B; border-radius: 28px;
      padding: 30px 34px;
    }
    .subject-sub { font-size: 23px; font-weight: 900; color: #FBBF24; margin-bottom: 10px; }
    .hook-text { font-size: 42px; font-weight: 900; color: #FEF08A; line-height: 1.32; }
    .teaser-card {
      background: rgba(30, 41, 59, 0.95); border: 3px solid #38BDF8; border-radius: 28px;
      padding: 50px 36px; text-align: center;
    }
    .teaser-title { font-size: 38px; font-weight: 900; color: #7DD3FC; margin-bottom: 14px; }
    .teaser-sub { font-size: 30px; font-weight: 800; color: #FFFFFF; line-height: 1.4; }
    .pair-card {
      border-radius: 26px; padding: 28px 34px;
    }
    .pair-left { background: rgba(239, 68, 68, 0.16); border: 4px solid #EF4444; }
    .pair-right { background: rgba(16, 185, 129, 0.16); border: 4px solid #10B981; }
    .pair-head-l { font-size: 26px; font-weight: 900; color: #FCA5A5; margin-bottom: 10px; }
    .pair-head-r { font-size: 26px; font-weight: 900; color: #6EE7B7; margin-bottom: 10px; }
    .pair-val { font-size: 32px; font-weight: 800; color: #FFFFFF; line-height: 1.4; }
    .vs-badge {
      align-self: center; background: #FACC15; color: #0F172A; font-size: 28px; font-weight: 900;
      padding: 6px 32px; border-radius: 999px; margin: -6px 0;
    }
    .bonus-box {
      background: rgba(59, 130, 246, 0.18); border: 3px solid #60A5FA; border-radius: 22px;
      padding: 24px 30px; font-size: 27px; font-weight: 800; color: #DBEAFE; line-height: 1.4;
    }
    .cta-box {
      background: rgba(255, 255, 255, 0.10); border: 3px dashed #FACC15; border-radius: 22px;
      padding: 20px 26px; font-size: 27px; font-weight: 900; color: #FDE047; text-align: center;
    }
    .footer-bar {
      background: #020617; border: 2px solid #334155; border-radius: 22px; padding: 20px 30px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .footer-left { font-size: 24px; font-weight: 800; color: #FDE047; }
    .footer-right { background: #2563EB; color: #FFFFFF; font-size: 23px; font-weight: 900; padding: 8px 20px; border-radius: 12px; flex-shrink: 0; }
  </style>
</head>
<body>
  <div class="main-stack">
    <div class="top-bar">
      <div class="brand-pill">
        ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
        <span class="brand-name">விழி தமிழ்நாடு</span>
      </div>
      <div class="trap-pill">⚠️ 90% MISTAKE TRAP</div>
    </div>

    <div class="hook-card">
      <div class="subject-sub">${item.subjectTag} • ${item.titleTa}</div>
      <div class="hook-text">${item.hookTa}</div>
    </div>

    ${showCompare ? `
      <div class="pair-card pair-left">
        <div class="pair-head-l">🔴 1. ${item.leftLabel}</div>
        <div class="pair-val">${item.leftValue}</div>
      </div>

      <div class="vs-badge">VS</div>

      <div class="pair-card pair-right">
        <div class="pair-head-r">🟢 2. ${item.rightLabel}</div>
        <div class="pair-val">${item.rightValue}</div>
      </div>
    ` : `
      <div class="teaser-card">
        <div class="teaser-title">⚖️ நேரடி ஒப்பீடு (Side-by-Side Comparison)</div>
        <div class="teaser-sub">15 நொடியில் குழப்பம் இல்லாத சரியான வேறுபாடு இதோ! 👇</div>
      </div>
    `}

    ${showTip ? `
      <div class="bonus-box">⚡ ${item.bonusTipTa}</div>
      <div class="cta-box">💬 ${item.ctaQuestionTa}</div>
    ` : ''}
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔁 குழப்பம் இல்லாமல் படிக்க Save பண்ணுங்க!</div>
    <div class="footer-right">SAVE IT</div>
  </div>
</body>
</html>`;
}

async function main() {
  const modeArg = process.argv.find(a => a.startsWith('--mode='))?.split('=')[1] || 'samacheer-box';
  const mode = modeArg === 'confusion-buster' ? 'confusion-buster' : 'samacheer-box';
  const isDryRun = process.argv.includes('--dry-run');
  const metaOnly = process.argv.includes('--meta-only');
  const skipUpload = isDryRun || process.argv.includes('--skip-upload');
  const formatKey = mode === 'confusion-buster' ? 'confusion-buster-shorts' : 'samacheer-box-shorts';
  const todayIst = getTodayIst();
  const timeIst = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });

  console.log('====================================================');
  console.log(`VizhiTN TNPSC Reel Pipeline | Mode: ${mode.toUpperCase()}`);
  console.log(`Execution Mode: ${isDryRun ? 'DRY RUN' : (metaOnly ? 'META ONLY (IG+FB)' : 'FULL (YT + META)')}`);
  console.log('====================================================');

  if (!isDryRun) {
    const check = await isBroadcastCompletedToday(formatKey, todayIst);
    if (check.published) {
      console.log(`[${mode.toUpperCase()} SKIP ✓] Already published today (${todayIst}).`);
      return;
    }
  }

  const usedTopics = await getRecentlyUsedTopicIds(60);
  const item = getSamacheerExamTopic(mode, { excludeIds: usedTopics, targetDateIst: todayIst });
  console.log(`[TOPIC SELECTED ✓] ${item.id} | ${item.headlineTa || item.titleTa}`);

  const brandLogoDataUri = getBrandLogoDataUri();
  const sessionDir = path.resolve(`scripts/youtube/assets/${mode}_${Date.now()}`);
  if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

  const renderSlide = mode === 'confusion-buster' ? buildConfusionBusterSlideHtml : buildSamacheerBoxSlideHtml;
  const beats = mode === 'confusion-buster'
    ? [
        { step: 1, spoken: item.spokenHook },
        { step: 2, spoken: item.spokenCompare },
        { step: 3, spoken: `${item.spokenTip} இன்றைய கேள்வி: ${item.ctaQuestionTa}` },
      ]
    : [
        { step: 1, spoken: item.spokenHook },
        { step: 2, spoken: item.spokenFact },
        { step: 3, spoken: `${item.spokenExam} இன்றைய கேள்வி: ${item.ctaQuestionTa}` },
      ];

  const { ytBadgePath, metaBadgePath } = ensureEngagementBadgesExist();
  const STICKMAN_DIR = path.resolve('scripts/youtube/assets/stickman');
  const POSES_DIR = path.join(STICKMAN_DIR, 'poses');
  const getOverlaysForStep = (step, badgePath, isMetaBadge) => {
    const badgeWidth = isMetaBadge ? 640 : 510;
    const badgeOverlay = { path: badgePath, width: badgeWidth, x: '(W-w)/2', y: '1555 + 8*sin(2*PI*t/1.4)', slideInBottom: true };

    if (mode === 'confusion-buster') {
      if (step === 1) {
        return [
          { path: path.join(POSES_DIR, 'pose-shocked-halo.png'), height: 390, x: '175', y: '1080 + 14*sin(2*PI*t/1.4)', slideInBottom: true },
          { path: path.join(STICKMAN_DIR, 'idea-bulb-crayon.png'), height: 220, x: '660', y: '1155 + 12*cos(2*PI*t/1.8)', slideInBottom: true },
        ];
      }
      if (step === 2) {
        return [
          { path: path.join(POSES_DIR, 'pose-explaining-halo.png'), height: 300, x: '240', y: '1210 + 12*sin(2*PI*t/1.7)', slideInBottom: true },
          { path: path.join(STICKMAN_DIR, 'check-crayon.png'), height: 170, x: '650', y: '1265 + 10*cos(2*PI*t/1.5)', slideInBottom: true },
          badgeOverlay,
        ];
      }
      return [
        { path: path.join(STICKMAN_DIR, 'sparkle-star-crayon.png'), height: 95, x: '60', y: '1555 + 8*sin(2*PI*t/1.5)' },
        badgeOverlay,
      ];
    }

    // Samacheer Box (light cream background)
    if (step === 1) {
      return [
        { path: path.join(POSES_DIR, 'pose-thinking.png'), height: 390, x: '190', y: '1085 + 14*sin(2*PI*t/1.7)', slideInBottom: true },
        { path: path.join(STICKMAN_DIR, 'book-study-crayon.png'), height: 240, x: '615', y: '1175 + 12*cos(2*PI*t/1.9)', slideInBottom: true },
      ];
    }
    if (step === 2) {
      return [
        { path: path.join(POSES_DIR, 'pose-celebrating.png'), height: 310, x: '220', y: '1165 + 14*sin(2*PI*t/1.5)', slideInBottom: true },
        { path: path.join(STICKMAN_DIR, 'idea-bulb-crayon.png'), height: 185, x: '655', y: '1220 + 12*cos(2*PI*t/1.8)', slideInBottom: true },
        badgeOverlay,
      ];
    }
    return [
      { path: path.join(STICKMAN_DIR, 'sparkle-star-crayon.png'), height: 90, x: '55', y: '1560 + 8*sin(2*PI*t/1.5)' },
      badgeOverlay,
    ];
  };

  // Synthesize ALL beats with ONE single consistent voice engine + stereo 44.1kHz audio
  const speechItems = beats.map(b => ({
    text: b.spoken,
    outputPath: path.join(sessionDir, `audio_${b.step}.mp3`),
  }));
  const ttsInfo = await synthesizeConsistentSpeechBatch(speechItems, {
    geminiVoice: 'kavitha',
    edgeVoice: 'ta-IN-PallaviNeural',
    rate: '+5%',
  });
  console.log(`[SAMACHEER VOICE ✓] All beats locked to uniform ${ttsInfo.engine} (${ttsInfo.voice}) @ 44.1kHz stereo`);

  const scenes = [];
  const metaScenes = [];
  for (const beat of beats) {
    const slidePath = path.join(sessionDir, `slide_${beat.step}.png`);
    renderHtmlToImage(renderSlide({ item, step: beat.step, brandLogoDataUri }), slidePath, { width: 1080, height: 1920 });

    const audioPath = path.join(sessionDir, `audio_${beat.step}.mp3`);
    const dur = Math.max(4, Math.ceil(getAudioDuration(audioPath) + 0.3));
    scenes.push({
      imagePath: slidePath,
      slidePath,
      audioPath,
      durationSec: dur,
      overlays: getOverlaysForStep(beat.step, ytBadgePath, false),
    });
    metaScenes.push({
      imagePath: slidePath,
      slidePath,
      audioPath,
      durationSec: dur,
      overlays: getOverlaysForStep(beat.step, metaBadgePath, true),
    });
  }

  const outputPath = path.join(sessionDir, `VizhiTN_${mode}_${todayIst}.mp4`);
  const metaOutputPath = path.join(sessionDir, `VizhiTN_${mode}_${todayIst}_meta.mp4`);
  if (!metaOnly) {
    assembleMultiSceneShortsVideo({ scenes, outputPath });
  }
  assembleMultiSceneShortsVideo({ scenes: metaScenes, outputPath: metaOutputPath });

  const thumbPath = path.join(sessionDir, 'thumb_cover.png');
  renderHighCtrMetaCover({
    outputPath: thumbPath,
    badgeText: mode === 'confusion-buster' ? '90% TRAP BUSTER' : 'SAMACHEER BOX FACT',
    headlineTa: item.headlineTa || item.titleTa,
    subTa: item.ctaQuestionTa || 'Exam ரிவிஷனுக்கு உடனே Save பண்ணுங்க! 🔖',
    accentColor: '#FACC15',
    bgStart: '#1E293B',
    bgEnd: '#1E3A8A',
  });

  const cleanTitle = mode === 'confusion-buster'
    ? `${item.titleTa} | 90% தவறு செய்யும் TNPSC Trap #Shorts`
    : `${item.headlineTa} | சமச்சீர் Box Question #Shorts`;

  if (skipUpload) {
    console.log('\n--- [DRY RUN PREVIEW] ---');
    console.log(`Title: ${cleanTitle}`);
    if (!metaOnly) console.log(`YouTube Video: ${outputPath}`);
    console.log(`Meta Reels Video: ${metaOutputPath}`);
    console.log('[SUCCESS ✓] Samacheer study reel verified successfully.');
    return;
  }

  const tagsJoined = (item.tags || ['TNPSC', 'SamacheerKalvi', 'TNPSCGroup4']).map(t => `#${t.replace(/^#/, '')}`).join(' ');
  const caption = mode === 'confusion-buster'
    ? `⚠️ ${item.hookTa}\n\n🔴 ${item.leftLabel}: ${item.leftValue}\n🟢 ${item.rightLabel}: ${item.rightValue}\n\n⚡ ${item.bonusTipTa}\n\n${tagsJoined} #VizhiTN`
    : `📚 ${item.bookRef} (${item.unitTag}) — ${item.headlineTa}\n\n${item.boxFactTa}\n\n🎯 ${item.examPointTa}\n\n💬 ${item.ctaQuestionTa}\n\n${tagsJoined} #VizhiTN`;

  let ytRes = { videoId: null, videoUrl: null };
  if (!metaOnly) {
    console.log('[YOUTUBE] Uploading Study Short...');
    ytRes = await uploadToYouTube({
      videoFilePath: outputPath,
      title: cleanTitle,
      description: caption,
      tags: item.tags || ['TNPSC', 'SamacheerKalvi', 'TNPSCGroup4', 'TamilNadu', 'Shorts'],
      categoryId: '27',
      privacyStatus: 'public',
      isShort: true,
      autoShareToWhatsApp: false,
    });
    console.log(`[YOUTUBE PUBLISHED ✓] ${ytRes.videoUrl}`);
  } else {
    console.log('[META-ONLY] Skipped YouTube upload.');
  }

  const metaRes = await crossPostVideoToMetaSocials({
    videoFilePath: metaOutputPath,
    thumbnailFilePath: thumbPath,
    title: cleanTitle.replace(/#Shorts/gi, '').trim(),
    caption,
    isReel: true,
    isDryRun: false,
  });

  const verifiedIds = resolveAndValidatePublishResult({ ytRes, metaRes, metaOnly });

  await recordBroadcastSuccess({
    broadcastDate: todayIst,
    format: formatKey,
    timeIst,
    title: cleanTitle,
    youtubeVideoId: verifiedIds.youtubeVideoId,
    youtubeUrl: verifiedIds.youtubeUrl,
    metaVideoId: verifiedIds.metaVideoId,
    metaReelId: verifiedIds.metaReelId,
    metadata: { topicId: item.id, pillar: mode, metaOnly },
  });
}

main().catch(err => {
  console.error('[FATAL SAMACHEER REEL ERROR]:', err);
  process.exit(1);
});
