// scripts/youtube/pipelines/generate-psychology-shorts.mjs
/**
 * VizhiTN Viral Spoken-Tamil Human Psychology & Mind Tricks Pipeline (9:16 Portrait)
 * High-retention 3-beat format engineered for YouTube Shorts, Instagram Reels & Facebook Reels:
 *   Beat 1: 0-1.5s Curiosity Hook + Shocked Stickman + Question
 *   Beat 2: Secret Psychology Mechanism + Explaining Stickman
 *   Beat 3: Actionable Takeaway + Comment CTA + Loop Close
 */

import fs from 'fs';
import path from 'path';

import { getPsychologyTopic } from '../engine/psychology-facts-catalog.mjs';
import { renderHtmlToImage } from '../engine/frame-renderer.mjs';
import { assembleMultiSceneShortsVideo, getAudioDuration } from '../engine/video-composer.mjs';
import { getBrandLogoDataUri } from '../engine/brand-assets.mjs';
import { uploadToYouTube } from '../engine/youtube-client.mjs';
import { synthesizeConsistentSpeechBatch } from '../engine/gemini-tts.mjs';
import { ensureEngagementBadgesExist } from '../engine/engagement-badges.mjs';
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

function buildPsychologySlideHtml({ item, step, brandLogoDataUri }) {
  const showSecret = step >= 2;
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
      background: radial-gradient(circle at 50% 18%, #1E1B4B 0%, #090D16 68%, #020617 100%);
      color: #F8FAFC;
      font-family: 'Noto Sans Tamil', system-ui, sans-serif;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 68px 54px 125px 54px;
      overflow: hidden;
    }
    .main-stack { display: flex; flex-direction: column; gap: 24px; }
    .top-bar { display: flex; justify-content: space-between; align-items: center; }
    .brand-pill {
      display: flex; align-items: center; gap: 12px;
      background: rgba(15, 23, 42, 0.9); border: 2px solid #334155; border-radius: 50px; padding: 10px 24px;
    }
    .brand-logo { height: 40px; border-radius: 50%; }
    .brand-name { font-size: 26px; font-weight: 900; color: #F8FAFC; }
    .cat-pill {
      background: linear-gradient(135deg, #EC4899 0%, #BE185D 100%);
      color: #FFFFFF; font-size: 22px; font-weight: 900;
      padding: 12px 26px; border-radius: 50px;
      letter-spacing: 0.8px;
      box-shadow: 0 6px 20px rgba(236, 72, 153, 0.35);
    }
    .hook-card {
      background: linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%);
      border: 4px solid #FACC15;
      border-radius: 30px; padding: 36px 40px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
    }
    .hook-tag {
      display: inline-block; background: #FACC15; color: #0F172A;
      font-size: 22px; font-weight: 900; padding: 6px 18px; border-radius: 10px;
      margin-bottom: 14px;
    }
    .hook-text {
      font-size: 46px; font-weight: 900; color: #FEF08A; line-height: 1.3;
    }
    .teaser-card {
      background: rgba(30, 41, 59, 0.85);
      border: 3px dashed #38BDF8; border-radius: 28px; padding: 48px 36px;
      text-align: center;
    }
    .teaser-title { font-size: 38px; font-weight: 900; color: #FFFFFF; margin-bottom: 14px; }
    .teaser-sub { font-size: 30px; font-weight: 800; color: #38BDF8; line-height: 1.4; }
    .secret-card {
      background: rgba(15, 23, 42, 0.94);
      border: 3px solid #38BDF8; border-left: 12px solid #38BDF8;
      border-radius: 28px; padding: 34px 38px;
      box-shadow: 0 18px 40px rgba(56, 189, 248, 0.14);
    }
    .secret-title {
      font-size: 32px; font-weight: 900; color: #38BDF8; margin-bottom: 14px;
    }
    .secret-body {
      font-size: 33px; font-weight: 700; color: #F8FAFC; line-height: 1.44;
    }
    .why-card {
      background: linear-gradient(135deg, #064E3B 0%, #065F46 100%);
      border: 3px solid #10B981; border-radius: 26px; padding: 28px 34px;
    }
    .why-text {
      font-size: 29px; font-weight: 800; color: #ECFDF5; line-height: 1.42;
    }
    .cta-box {
      background: rgba(30, 41, 59, 0.95);
      border: 3px solid #A855F7; border-radius: 22px; padding: 20px 26px;
      font-size: 27px; font-weight: 900; color: #FDE047; text-align: center;
    }
    .footer-bar {
      background: rgba(15, 23, 42, 0.96); border: 2px solid #334155; border-radius: 22px; padding: 20px 30px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .footer-left { font-size: 24px; font-weight: 800; color: #E2E8F0; }
    .footer-right { background: #EC4899; color: #FFFFFF; font-size: 23px; font-weight: 900; padding: 8px 20px; border-radius: 12px; flex-shrink: 0; }
  </style>
</head>
<body>
  <div class="main-stack">
    <div class="top-bar">
      <div class="brand-pill">
        ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
        <span class="brand-name">விழி தமிழ்நாடு</span>
      </div>
      <div class="cat-pill">🧠 ${item.categoryTag}</div>
    </div>

    <div class="hook-card">
      <div class="hook-tag">⚡ உளவியல் ரகசியம்</div>
      <div class="hook-text">${item.hookTa}</div>
    </div>

    ${showSecret ? `
      <div class="secret-card">
        <div class="secret-title">💡 ${item.titleTa}</div>
        <div class="secret-body">${item.secretTa}</div>
      </div>
    ` : `
      <div class="teaser-card">
        <div class="teaser-title">🧠 மனித மூளையின் ரகசியம்</div>
        <div class="teaser-sub">2 வினாடியில் இதை கவனிச்சுப் பாருங்க... 👇</div>
      </div>
    `}

    ${showTip ? `
      <div class="why-card">
        <div class="why-text">🎯 ஏன் இப்படி நடக்குது? ${item.whyItWorksTa}</div>
      </div>
      <div class="cta-box">💬 ${item.ctaQuestionTa}</div>
    ` : ''}
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔁 நண்பர்களுக்கு Share &amp; Save பண்ணுங்க!</div>
    <div class="footer-right">MIND HACK</div>
  </div>
</body>
</html>`;
}

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const youtubeOnly = process.argv.includes('--youtube-only');
  const metaOnly = !youtubeOnly && process.argv.includes('--meta-only');
  const skipUpload = isDryRun || process.argv.includes('--skip-upload');
  const formatKey = 'psychology-facts';
  const todayIst = getTodayIst();
  const timeIst = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  const modeLabel = isDryRun
    ? 'DRY RUN'
    : (youtubeOnly ? 'YOUTUBE ONLY' : (metaOnly ? 'META ONLY (IG+FB)' : 'FULL (YT + META)'));

  console.log('====================================================');
  console.log('VizhiTN Viral Psychology & Behavior Shorts Pipeline');
  console.log(`Execution Mode: ${modeLabel}`);
  console.log('====================================================');

  if (!isDryRun) {
    const check = await isBroadcastCompletedToday(formatKey, todayIst);
    if (check.published) {
      console.log(`[PSYCHOLOGY SKIP ✓] Already published today (${todayIst}).`);
      return;
    }
  }

  const usedTopics = await getRecentlyUsedTopicIds(60);
  const item = getPsychologyTopic({ excludeIds: usedTopics, targetDateIst: todayIst });
  console.log(`[PSYCHOLOGY SELECTED ✓] ${item.id} | ${item.titleTa}`);

  const brandLogoDataUri = getBrandLogoDataUri();
  const sessionDir = path.resolve(`scripts/youtube/assets/psychology_${Date.now()}`);
  if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

  const beats = [
    { step: 1, spoken: item.spokenHook },
    { step: 2, spoken: item.spokenSecret },
    { step: 3, spoken: `${item.spokenTip} ${item.ctaQuestionTa}` },
  ];

  const { ytBadgePath, metaBadgePath } = ensureEngagementBadgesExist();
  const STICKMAN_DIR = path.resolve('scripts/youtube/assets/stickman');
  const POSES_DIR = path.join(STICKMAN_DIR, 'poses');
  const getOverlaysForStep = (step, badgePath, isMetaBadge) => {
    const badgeWidth = isMetaBadge ? 640 : 510;
    const badgeOverlay = { path: badgePath, width: badgeWidth, x: '(W-w)/2', y: '1555 + 8*sin(2*PI*t/1.4)', slideInBottom: true };

    if (step === 1) {
      return [
        { path: path.join(POSES_DIR, 'pose-shocked-halo.png'), height: 390, x: '175', y: '1080 + 14*sin(2*PI*t/1.4)', slideInBottom: true },
        { path: path.join(STICKMAN_DIR, 'idea-bulb-crayon.png'), height: 220, x: '660', y: '1155 + 12*cos(2*PI*t/1.8)', slideInBottom: true },
      ];
    }
    if (step === 2) {
      return [
        { path: path.join(POSES_DIR, 'pose-explaining-halo.png'), height: 300, x: '235', y: '1210 + 12*sin(2*PI*t/1.7)', slideInBottom: true },
        { path: path.join(STICKMAN_DIR, 'check-crayon.png'), height: 170, x: '655', y: '1265 + 10*cos(2*PI*t/1.5)', slideInBottom: true },
        badgeOverlay,
      ];
    }
    return [
      { path: path.join(STICKMAN_DIR, 'sparkle-star-crayon.png'), height: 95, x: '60', y: '1555 + 8*sin(2*PI*t/1.5)' },
      badgeOverlay,
    ];
  };

  const speechItems = beats.map(b => ({
    text: b.spoken,
    outputPath: path.join(sessionDir, `audio_${b.step}.mp3`),
  }));
  const ttsInfo = await synthesizeConsistentSpeechBatch(speechItems, {
    geminiVoice: 'kavitha',
    edgeVoice: 'ta-IN-PallaviNeural',
    rate: '+6%',
  });
  console.log(`[PSYCHOLOGY VOICE ✓] Uniform ${ttsInfo.engine} (${ttsInfo.voice}) @ 44.1kHz stereo`);

  const scenes = [];
  const metaScenes = [];
  for (const beat of beats) {
    const slidePath = path.join(sessionDir, `slide_${beat.step}.png`);
    renderHtmlToImage(buildPsychologySlideHtml({ item, step: beat.step, brandLogoDataUri }), slidePath, { width: 1080, height: 1920 });

    const audioPath = path.join(sessionDir, `audio_${beat.step}.mp3`);
    const dur = Math.max(4, Math.ceil(getAudioDuration(audioPath) + 0.25));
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

  const outputPath = path.join(sessionDir, `VizhiTN_psychology_${todayIst}.mp4`);
  const metaOutputPath = path.join(sessionDir, `VizhiTN_psychology_${todayIst}_meta.mp4`);
  if (!metaOnly) {
    assembleMultiSceneShortsVideo({ scenes, outputPath });
  }
  if (!youtubeOnly) {
    assembleMultiSceneShortsVideo({ scenes: metaScenes, outputPath: metaOutputPath });
  }

  const thumbPath = path.join(sessionDir, 'thumb_cover.png');
  renderHtmlToImage(buildPsychologySlideHtml({ item, step: 3, brandLogoDataUri }), thumbPath, { width: 1080, height: 1920 });

  const cleanTitle = `${item.titleTa} | உளவியல் ரகசியம் 🧠 #Shorts`;

  if (skipUpload) {
    console.log('\n--- [DRY RUN PREVIEW] ---');
    console.log(`Title: ${cleanTitle}`);
    if (!metaOnly) console.log(`YouTube Video: ${outputPath}`);
    if (!youtubeOnly) console.log(`Meta Reels Video: ${metaOutputPath}`);
    console.log('[SUCCESS ✓] Psychology reel verified cleanly.');
    return;
  }

  const tagsJoined = (item.tags || ['TamilPsychology', 'PsychologyFacts']).map(t => `#${t.replace(/^#/, '')}`).join(' ');
  const caption = `🧠 ${item.hookTa}\n\n💡 ${item.secretTa}\n\n🎯 ${item.whyItWorksTa}\n\n${tagsJoined} #VizhiTN`;

  let ytRes = { videoId: null, videoUrl: null };
  if (!metaOnly) {
    console.log('[YOUTUBE] Uploading Psychology Short...');
    ytRes = await uploadToYouTube({
      videoFilePath: outputPath,
      title: cleanTitle,
      description: caption,
      tags: [...(item.tags || []), 'PsychologyTamil', 'TamilShorts', 'Shorts'],
      categoryId: '27',
      privacyStatus: 'public',
      isShort: true,
      autoShareToWhatsApp: false,
    });
    console.log(`[YOUTUBE PUBLISHED ✓] ${ytRes.videoUrl}`);
  }

  let metaRes = null;
  if (!youtubeOnly) {
    metaRes = await crossPostVideoToMetaSocials({
      videoFilePath: metaOutputPath,
      thumbnailFilePath: thumbPath,
      title: cleanTitle.replace(/#Shorts/gi, '').trim(),
      caption,
      isReel: true,
      isDryRun: false,
    });
  } else {
    console.log('[YOUTUBE-ONLY] Skipped Instagram & Facebook Reels cross-post.');
  }

  const verifiedIds = resolveAndValidatePublishResult({ ytRes, metaRes, metaOnly, youtubeOnly });

  await recordBroadcastSuccess({
    broadcastDate: todayIst,
    format: formatKey,
    timeIst,
    title: cleanTitle,
    youtubeVideoId: verifiedIds.youtubeVideoId,
    youtubeUrl: verifiedIds.youtubeUrl,
    metaVideoId: verifiedIds.metaVideoId,
    metaReelId: verifiedIds.metaReelId,
    metadata: { topicId: item.id, pillar: 'psychology-facts', metaOnly, youtubeOnly },
  });
}

main().catch(err => {
  console.error('[FATAL PSYCHOLOGY REEL ERROR]:', err);
  process.exit(1);
});
