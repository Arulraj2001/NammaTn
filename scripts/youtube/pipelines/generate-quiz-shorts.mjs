// scripts/youtube/pipelines/generate-quiz-shorts.mjs
/**
 * VizhiTN "One-Mark Sure Shot" Interactive Exam Quiz Shorts Engine (9:16 Portrait)
 * Upgraded with Warm Light Studio Canvas, Crayon Props & Stickman Explainer Assets.
 * 
 * Supports 2 Dedicated Modes:
 * 1. --mode=question    : Challenge Card (Unanswered, 5s countdown, drives comments & loop retention)
 * 2. --mode=explanation : Samacheer Masterclass (Reveals answer + Who, When, Which Book, PYQ Reference)
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

import { getQuizQuestionForSlot, getQuizQuestionById, TNPSC_QUIZ_BANK } from '../engine/exam-quiz-catalog.mjs';
import { getMassGkQuestion, MASS_GK_VISUAL_QUIZ_BANK } from '../engine/mass-gk-visual-catalog.mjs';
import { renderHtmlToImage } from '../engine/frame-renderer.mjs';
import { assembleMultiSceneShortsVideo, getAudioDuration } from '../engine/video-composer.mjs';
import { getBrandLogoDataUri, getStickmanAssetDataUri } from '../engine/brand-assets.mjs';
import { uploadToYouTube, postPinnedComment } from '../engine/youtube-client.mjs';
import { synthesizeGeminiSpeech, synthesizeConsistentSpeechBatch } from '../engine/gemini-tts.mjs';
import { ensureEngagementBadgesExist } from '../engine/engagement-badges.mjs';
import { renderHighCtrMetaCover } from '../engine/meta-cover-generator.mjs';
import { crossPostVideoToMetaSocials, resolveAndValidatePublishResult } from '../engine/meta-video-poster.mjs';
import { createCountdownTickClip, mixRevealChimeWithVoice } from '../engine/sfx-generator.mjs';
import { recordBroadcastSuccess, isBroadcastCompletedToday, getRecentlyUsedQuestionIds } from '../engine/broadcast-logger.mjs';
import { getTodayIst, getNowIst } from '../engine/calendar-reader.mjs';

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

async function synthesizeSpeech(text, outputPath, voice = 'ta-IN-ValluvarNeural') {
  const cleanText = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // 1. Google Gemini Lifelike Neural Voice (karthik)
  const geminiKey = process.env.NEW_GEMINI_API_KEY || process.env.YOUTUBE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      console.log(`[QUIZ TTS] Synthesizing via Google Gemini Voice: "${cleanText.slice(0, 40)}..."`);
      await synthesizeGeminiSpeech(cleanText, outputPath, { voice: 'karthik' });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 1000) {
        console.log(`[QUIZ TTS ✓] Gemini speech generated: ${path.basename(outputPath)}`);
        return outputPath;
      }
    } catch (geminiErr) {
      console.warn(`[QUIZ TTS WARN] Gemini TTS unavailable (${geminiErr.message}). Falling back to Edge-TTS...`);
    }
  }

  // 2. Microsoft Edge-TTS Fallback
  const python = getPythonBinary();
  const tempTextFile = path.join(dir, `tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.txt`);
  fs.writeFileSync(tempTextFile, cleanText, 'utf-8');

  try {
    const edgeCmd = `${python} -m edge_tts --voice "${voice}" --file "${tempTextFile}" --write-media "${outputPath}"`;
    execSync(edgeCmd, { stdio: 'pipe', timeout: 30000 });
    return outputPath;
  } finally {
    if (fs.existsSync(tempTextFile)) {
      try { fs.unlinkSync(tempTextFile); } catch {}
    }
  }
}

/**
 * Slide 1 (Question Mode): Question + Options + 5s Countdown Timer
 */
function generateQuestionSlideHtml({
  quiz,
  brandLogoDataUri,
  timerNum = '5',
  timerLabel = 'விநாடி',
  timerProgressPct = null,
  timerAccent = '#EF4444',
  footerPrompt = 'உங்கள் விடை என்ன? உடனே கமெண்ட் பண்ணுங்க!',
  platform = 'youtube'
}) {
  const targetCrayonUri = getStickmanAssetDataUri('target-crayon.png');
  const clockCrayonUri = getStickmanAssetDataUri('clock-crayon.png');
  const bookCrayonUri = getStickmanAssetDataUri('book-study-crayon.png');

  const optionsHtml = quiz.options.map(opt => `
    <div class="opt-box">
      <div class="opt-badge">${opt.key}</div>
      <div class="opt-text">${opt.text}</div>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1080px; height: 1920px;
      overflow: hidden;
      background: #FAF8F5;
      background-image: radial-gradient(#CBD5E1 1.5px, transparent 1.5px);
      background-size: 32px 32px;
      font-family: 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0F172A;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 68px 56px 125px 56px;
    }
    .main-stack { display: flex; flex-direction: column; gap: 24px; }
    .top-bar {
      display: flex; justify-content: space-between; align-items: center;
    }
    .brand-pill {
      display: flex; align-items: center; gap: 14px;
      background: #FFFFFF;
      border: 3px solid #E2E8F0;
      padding: 12px 26px; border-radius: 999px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
    }
    .brand-logo { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; }
    .brand-name { font-size: 26px; font-weight: 900; letter-spacing: 0.5px; color: #0F172A; }
    .category-chip {
      background: ${quiz.subjectColor || '#2563EB'};
      color: #FFFFFF; font-size: 24px; font-weight: 800;
      padding: 12px 28px; border-radius: 999px;
      box-shadow: 0 4px 16px ${quiz.subjectColor || '#2563EB'}44;
    }
    .tag-row {
      display: flex; justify-content: space-between; align-items: center; gap: 16px;
    }
    .challenge-tag {
      display: inline-flex; align-items: center; gap: 12px;
      background: linear-gradient(135deg, #DC2626 0%, #B91C1C 100%);
      color: #FFFFFF; font-size: 26px; font-weight: 900;
      padding: 12px 26px; border-radius: 16px;
      box-shadow: 0 6px 20px rgba(220, 38, 38, 0.25);
    }
    .target-icon { width: 34px; height: 34px; object-fit: contain; }
    .source-tag {
      display: inline-flex; align-items: center; gap: 8px;
      background: #FEF3C7; color: #92400E; font-size: 22px; font-weight: 800;
      padding: 12px 24px; border-radius: 16px;
      border: 2px solid #FDE68A;
    }
    .book-icon { width: 28px; height: 28px; object-fit: contain; }
    .question-card {
      background: #FFFFFF;
      border: 4px solid #E2E8F0;
      border-radius: 30px; padding: ${quiz.visualSvg ? '26px 36px' : '38px 42px'};
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
      display: flex; flex-direction: column; gap: 18px;
    }
    .visual-box {
      display: flex; justify-content: center; align-items: center;
      background: #F8FAFC; border: 2px solid #E2E8F0; border-radius: 20px; padding: 14px;
    }
    .question-title {
      font-size: ${quiz.visualSvg ? '37px' : '44px'}; font-weight: 900; line-height: 1.35; color: #0F172A;
    }
    .timer-area {
      display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 12px;
    }
    .timer-card {
      display: inline-flex; align-items: center; gap: 16px;
      background: #FFFFFF;
      border: 4px solid ${timerAccent};
      border-radius: 999px; padding: 10px 36px;
      box-shadow: 0 8px 30px ${timerAccent}33;
    }
    .clock-icon { width: 42px; height: 42px; object-fit: contain; }
    .timer-num { font-size: 54px; font-weight: 900; color: ${timerAccent}; line-height: 1; min-width: 44px; text-align: center; }
    .timer-label { font-size: 26px; font-weight: 800; color: #334155; }
    .timer-track {
      width: 520px; height: 14px; border-radius: 999px;
      background: #E2E8F0; overflow: hidden;
      border: 2px solid #CBD5E1;
    }
    .timer-fill {
      height: 100%; border-radius: 999px;
      background: linear-gradient(90deg, ${timerAccent}, #F59E0B);
    }
    .options-grid {
      display: flex; flex-direction: column; gap: 18px;
    }
    .opt-box {
      background: #FFFFFF;
      border: 3px solid #E2E8F0;
      border-radius: 22px; padding: 22px 30px;
      display: flex; align-items: center; gap: 22px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04);
    }
    .opt-badge {
      width: 56px; height: 56px; border-radius: 50%;
      background: #EFF6FF; border: 2px solid #BFDBFE;
      display: flex; justify-content: center; align-items: center;
      font-size: 30px; font-weight: 900; color: #2563EB; flex-shrink: 0;
    }
    .opt-text { font-size: 34px; font-weight: 800; color: #1E293B; line-height: 1.3; }
    .footer-bar {
      background: #0F172A;
      border-radius: 24px; padding: 22px 34px;
      display: flex; justify-content: space-between; align-items: center;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.2);
    }
    .footer-left { font-size: 25px; font-weight: 800; color: #FBBF24; }
    .footer-right {
      font-size: 24px; font-weight: 900; color: #FFFFFF;
      background: #2563EB; padding: 8px 22px; border-radius: 12px; flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="main-stack">
    <div class="top-bar">
      <div class="brand-pill">
        ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
        <span class="brand-name">விழி தமிழ்நாடு</span>
      </div>
      <div class="category-chip">${quiz.subjectLabel || 'TNPSC பொது அறிவு'}</div>
    </div>

    <div class="tag-row">
      <div class="challenge-tag">
        ${targetCrayonUri ? `<img src="${targetCrayonUri}" class="target-icon" alt="Target">` : ''}
        <span>${quiz.challengeTagTa || 'ONE-MARK SURE SHOT'}</span>
      </div>
      <div class="source-tag">
        ${bookCrayonUri ? `<img src="${bookCrayonUri}" class="book-icon" alt="Book">` : ''}
        <span>${quiz.sourceTagTa || 'சமச்சீர் கல்வி'}</span>
      </div>
    </div>

    <div class="question-card">
      ${quiz.visualSvg ? `<div class="visual-box">${quiz.visualSvg}</div>` : ''}
      <div class="question-title">${quiz.questionTa}</div>
    </div>

    <div class="timer-area">
      <div class="timer-card">
        ${clockCrayonUri ? `<img src="${clockCrayonUri}" class="clock-icon" alt="Clock">` : ''}
        <span class="timer-num">${timerNum}</span>
        <span class="timer-label">${timerLabel}</span>
      </div>
      ${timerProgressPct !== null ? `
      <div class="timer-track">
        <div class="timer-fill" style="width: ${Math.max(0, Math.min(100, timerProgressPct))}%;"></div>
      </div>` : ''}
    </div>

    <div class="options-grid">
      ${optionsHtml}
    </div>
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔔 ${footerPrompt}</div>
    <div class="footer-right">${platform === 'meta' ? 'Follow' : 'Subscribe'}</div>
  </div>
</body>
</html>`;
}

/**
 * Slide 2 (Question Mode): High-Impact Challenge Card (NO ANSWER REVEALED!)
 */
function generateChallengeSlideHtml({ quiz, brandLogoDataUri, explanationTimeText, platform = 'youtube' }) {
  const targetCrayonUri = getStickmanAssetDataUri('target-crayon.png');
  const ideaNoteUri = getStickmanAssetDataUri('idea-note-crayon.png');
  const isMeta = platform === 'meta';

  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1080px; height: 1920px;
      overflow: hidden;
      background: #FAF8F5;
      background-image: radial-gradient(#CBD5E1 1.5px, transparent 1.5px);
      background-size: 32px 32px;
      font-family: 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0F172A;
      position: relative;
    }
    .top-bar {
      position: absolute; top: 80px; left: 60px; right: 60px;
      display: flex; justify-content: space-between; align-items: center;
      z-index: 10;
    }
    .brand-pill {
      display: flex; align-items: center; gap: 14px;
      background: #FFFFFF;
      border: 3px solid #E2E8F0;
      padding: 12px 26px; border-radius: 999px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
    }
    .brand-logo { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; }
    .brand-name { font-size: 26px; font-weight: 900; color: #0F172A; }
    .category-chip {
      background: ${quiz.subjectColor || '#2563EB'};
      color: #FFFFFF; font-size: 24px; font-weight: 800;
      padding: 12px 28px; border-radius: 999px;
    }

    .center-card {
      position: absolute; top: 260px; left: 60px; right: 60px;
      background: #FFFFFF;
      border: 4px solid #E2E8F0;
      border-radius: 36px; padding: 50px;
      text-align: center;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.08);
      z-index: 10;
    }
    .cta-header {
      font-size: 56px; font-weight: 900; color: #DC2626; line-height: 1.3;
      margin-bottom: 24px;
    }
    .sub-prompt {
      font-size: 38px; font-weight: 800; color: #1E293B; line-height: 1.4;
      margin-bottom: 36px;
    }
    .options-row {
      display: flex; justify-content: center; gap: 24px; margin-bottom: 40px;
    }
    .choice-box {
      width: 120px; height: 120px; border-radius: 28px;
      background: #EFF6FF; border: 4px solid #3B82F6;
      display: flex; justify-content: center; align-items: center;
      font-size: 54px; font-weight: 900; color: #1D4ED8;
      box-shadow: 0 8px 24px rgba(59, 130, 246, 0.25);
    }
    .arrow-down { font-size: 80px; margin: 10px 0; }

    .schedule-box {
      position: absolute; top: 1100px; left: 60px; right: 60px;
      background: #FEF3C7; border: 4px solid #F59E0B;
      border-radius: 28px; padding: 40px;
      display: flex; align-items: center; gap: 28px;
      box-shadow: 0 12px 35px rgba(245, 158, 11, 0.2);
    }
    .schedule-icon { width: 80px; height: 80px; object-fit: contain; }
    .schedule-title { font-size: 34px; font-weight: 900; color: #92400E; margin-bottom: 8px; }
    .schedule-desc { font-size: 30px; font-weight: 700; color: #78350F; line-height: 1.35; }

    .stickman-container {
      position: absolute; bottom: 220px; left: 0; right: 0;
      display: flex; justify-content: center;
    }
    .stickman-img { height: 320px; object-fit: contain; }

    .footer-bar {
      position: absolute; bottom: 70px; left: 60px; right: 60px;
      background: #0F172A;
      border-radius: 24px; padding: 22px 36px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .footer-left { font-size: 26px; font-weight: 800; color: #FBBF24; }
    .footer-right {
      font-size: 26px; font-weight: 900; color: #FFFFFF;
      background: #2563EB; padding: 8px 24px; border-radius: 12px;
    }
  </style>
</head>
<body>
  <div class="top-bar">
    <div class="brand-pill">
      ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
      <span class="brand-name">விழி தமிழ்நாடு</span>
    </div>
    <div class="category-chip">TNPSC நேரலை சவால்</div>
  </div>

  <div class="center-card">
    <div class="cta-header">உங்கள் விடை என்ன?</div>
    <div class="sub-prompt">சரியான விடையை கீழே கமெண்ட் செய்யுங்கள்!</div>
    <div class="options-row">
      <div class="choice-box">A</div>
      <div class="choice-box">B</div>
      <div class="choice-box">C</div>
      <div class="choice-box">D</div>
    </div>
    <div class="arrow-down">👇</div>
  </div>

  <div class="schedule-box">
    ${ideaNoteUri ? `<img src="${ideaNoteUri}" class="schedule-icon" alt="Notes">` : ''}
    <div>
      <div class="schedule-title">📌 சமச்சீர் பாடப்புத்தக குறிப்புகள்</div>
      <div class="schedule-desc">சரியான விடை மற்றும் 4 முக்கியமான தேர்வு குறிப்புகள் ${explanationTimeText} நமது அடுத்த Shorts-ல் வெளியாகும்!</div>
    </div>
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔔 ${isMeta ? 'தினமும் 2 மாதிரி வினா பெற Follow செய்யுங்கள்!' : 'தினமும் 2 வினாடி-வினா பெற Subscribe செய்யுங்கள்!'}</div>
    <div class="footer-right">${isMeta ? 'Follow' : 'Subscribe'}</div>
  </div>
</body>
</html>`;
}

/**
 * Slide 1 (Explanation Mode): The Answer Reveal
 */
function generateAnswerRevealSlideHtml({ quiz, brandLogoDataUri }) {
  const checkCrayonUri = getStickmanAssetDataUri('check-crayon.png');

  const optionsHtml = quiz.options.map(opt => {
    const isCorrect = opt.key === quiz.correctKey;
    const optClass = isCorrect ? 'opt-box opt-correct' : 'opt-box opt-dimmed';
    return `
      <div class="${optClass}">
        <div class="opt-badge">${opt.key}</div>
        <div class="opt-text">${opt.text}</div>
        ${isCorrect && checkCrayonUri ? `<img src="${checkCrayonUri}" class="check-inline" alt="Correct">` : ''}
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1080px; height: 1920px;
      overflow: hidden;
      background: #FAF8F5;
      background-image: radial-gradient(#CBD5E1 1.5px, transparent 1.5px);
      background-size: 32px 32px;
      font-family: 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0F172A;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 68px 56px 125px 56px;
    }
    .main-stack { display: flex; flex-direction: column; gap: 22px; }
    .top-bar {
      display: flex; justify-content: space-between; align-items: center;
    }
    .brand-pill {
      display: flex; align-items: center; gap: 14px;
      background: #FFFFFF; border: 3px solid #E2E8F0;
      padding: 12px 26px; border-radius: 999px;
    }
    .brand-logo { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; }
    .brand-name { font-size: 26px; font-weight: 900; color: #0F172A; }
    .category-chip {
      background: #059669; color: #FFFFFF;
      font-size: 24px; font-weight: 800; padding: 12px 28px; border-radius: 999px;
    }

    .reveal-badge {
      align-self: flex-start;
      display: inline-flex; align-items: center; gap: 14px;
      background: #ECFDF5; border: 4px solid #10B981;
      color: #065F46; font-size: 32px; font-weight: 900;
      padding: 14px 36px; border-radius: 999px;
      box-shadow: 0 8px 30px rgba(16, 185, 129, 0.25);
    }
    .check-icon { width: 42px; height: 42px; object-fit: contain; }

    .question-card {
      background: #FFFFFF; border: 4px solid #E2E8F0;
      border-radius: 30px; padding: 34px 40px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
    }
    .question-title { font-size: 40px; font-weight: 900; line-height: 1.38; color: #0F172A; }

    .options-grid {
      display: flex; flex-direction: column; gap: 18px;
    }
    .opt-box {
      background: #FFFFFF; border: 3px solid #E2E8F0;
      border-radius: 22px; padding: 20px 30px;
      display: flex; align-items: center; gap: 22px;
    }
    .opt-badge {
      width: 56px; height: 56px; border-radius: 50%;
      background: #EFF6FF; border: 2px solid #BFDBFE;
      display: flex; justify-content: center; align-items: center;
      font-size: 30px; font-weight: 900; color: #2563EB; flex-shrink: 0;
    }
    .opt-text { font-size: 34px; font-weight: 800; color: #1E293B; flex: 1; }
    .check-inline { width: 42px; height: 42px; object-fit: contain; }

    .opt-correct {
      background: #ECFDF5 !important; border: 4px solid #10B981 !important;
      box-shadow: 0 10px 30px rgba(16, 185, 129, 0.3) !important;
      transform: scale(1.015);
    }
    .opt-correct .opt-badge { background: #10B981 !important; color: #FFFFFF !important; border-color: #10B981 !important; }
    .opt-correct .opt-text { color: #065F46 !important; font-weight: 900; }
    .opt-dimmed { opacity: 0.4; background: #F8FAFC !important; }

    .next-box {
      background: #EFF6FF; border: 3px solid #93C5FD;
      border-radius: 22px; padding: 22px 32px;
      font-size: 28px; font-weight: 800; color: #1E40AF; text-align: center;
    }

    .footer-bar {
      background: #0F172A; border-radius: 24px; padding: 22px 34px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .footer-left { font-size: 25px; font-weight: 800; color: #FBBF24; }
    .footer-right {
      font-size: 24px; font-weight: 900; color: #FFFFFF;
      background: #2563EB; padding: 8px 22px; border-radius: 12px; flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="main-stack">
    <div class="top-bar">
      <div class="brand-pill">
        ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
        <span class="brand-name">விழி தமிழ்நாடு</span>
      </div>
      <div class="category-chip">சமச்சீர் விடைக்குறிப்பு</div>
    </div>

    <div class="reveal-badge">
      ${checkCrayonUri ? `<img src="${checkCrayonUri}" class="check-icon" alt="Correct">` : ''}
      <span>சரியான விடை: ஆப்ஷன் ${quiz.correctKey}</span>
    </div>

    <div class="question-card">
      <div class="question-title">${quiz.questionTa}</div>
    </div>

    <div class="options-grid">
      ${optionsHtml}
    </div>

    <div class="next-box">
      👉 விரிவான சமச்சீர் குறிப்புகள் அடுத்த பகுதியில்...
    </div>
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔔 அடுத்த கேள்விக்கு இப்போதே பின்தொடருங்கள்!</div>
    <div class="footer-right">VizhiTN</div>
  </div>
</body>
</html>`;
}

/**
 * Slide 2 (Explanation Mode): Deep Samacheer Masterclass (Who, When, Which Book, PYQ Reference)
 */
function generateMasterclassNotesSlideHtml({ quiz, brandLogoDataUri, platform = 'youtube' }) {
  const targetCrayonUri = getStickmanAssetDataUri('target-crayon.png');
  const bookCrayonUri = getStickmanAssetDataUri('book-study-crayon.png');
  const ideaBulbUri = getStickmanAssetDataUri('idea-bulb-crayon.png');
  const isMeta = platform === 'meta';

  const vData = quiz.verifiedData || {
    who: 'வரலாற்றுத் தலைவர் & சமச்சீர் கல்வி',
    when: 'தேர்வுக்கான முக்கியக் காலம்',
    whichBook: 'சமச்சீர் பாடப்புத்தகம்',
    pyqReference: 'டி.என்.பி.எஸ்.சி முக்கிய வினா',
    examPointersTa: [quiz.explanationTa]
  };

  const pointersHtml = (vData.examPointersTa || []).slice(0, 2).map(p => `
    <div class="pointer-item">
      <span class="pointer-bullet">⚡</span>
      <span class="pointer-text">${p}</span>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 1080px; height: 1920px;
      overflow: hidden;
      background: #FAF8F5;
      background-image: radial-gradient(#CBD5E1 1.5px, transparent 1.5px);
      background-size: 32px 32px;
      font-family: 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0F172A;
      display: flex; flex-direction: column; justify-content: space-between;
      padding: 68px 54px 125px 54px;
    }
    .main-stack { display: flex; flex-direction: column; gap: 18px; }
    .top-bar {
      display: flex; justify-content: space-between; align-items: center;
    }
    .brand-pill {
      display: flex; align-items: center; gap: 14px;
      background: #FFFFFF; border: 3px solid #E2E8F0;
      padding: 10px 24px; border-radius: 999px;
    }
    .brand-logo { width: 42px; height: 42px; border-radius: 50%; object-fit: cover; }
    .brand-name { font-size: 25px; font-weight: 900; color: #0F172A; }
    .subject-pill {
      background: ${quiz.subjectColor || '#2563EB'};
      color: #FFFFFF; font-size: 23px; font-weight: 800;
      padding: 10px 26px; border-radius: 999px;
    }

    .header-box {
      background: linear-gradient(135deg, #1E3A8A 0%, #1E40AF 100%);
      color: #FFFFFF; border-radius: 26px; padding: 22px 32px;
      display: flex; align-items: center; justify-content: space-between;
      box-shadow: 0 10px 25px rgba(30, 58, 138, 0.25);
    }
    .header-title { font-size: 32px; font-weight: 900; display: flex; align-items: center; gap: 14px; }
    .header-icon { width: 42px; height: 42px; object-fit: contain; }
    .header-sub { font-size: 21px; font-weight: 700; color: #93C5FD; flex-shrink: 0; }

    /* 4-Pillar Grid: Normal Flexbox flow prevents overlap on long Tamil lines */
    .pillar-grid {
      display: flex; flex-direction: column; gap: 14px;
    }
    .pillar-card {
      background: #FFFFFF; border: 3px solid #E2E8F0;
      border-radius: 22px; padding: 18px 26px;
      display: flex; align-items: center; gap: 20px;
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.04);
    }
    .pillar-icon-box {
      width: 60px; height: 60px; border-radius: 18px;
      display: flex; justify-content: center; align-items: center;
      font-size: 30px; flex-shrink: 0;
    }
    .icon-who { background: #EEF2FF; color: #4338CA; border: 2px solid #C7D2FE; }
    .icon-when { background: #FEF3C7; color: #B45309; border: 2px solid #FDE68A; }
    .icon-book { background: #ECFDF5; color: #047857; border: 2px solid #A7F3D0; }
    .icon-pyq { background: #FEE2E2; color: #B91C1C; border: 2px solid #FECACA; }

    .pillar-content { flex: 1; }
    .pillar-label { font-size: 20px; font-weight: 800; color: #64748B; text-transform: uppercase; margin-bottom: 3px; }
    .pillar-value { font-size: 26px; font-weight: 900; color: #0F172A; line-height: 1.32; }

    /* Exam Pointers Box */
    .pointers-card {
      background: #FFFFFF; border: 4px solid #F59E0B;
      border-radius: 26px; padding: 26px 32px;
      box-shadow: 0 12px 30px rgba(245, 158, 11, 0.15);
    }
    .pointers-head {
      font-size: 27px; font-weight: 900; color: #B45309;
      display: flex; align-items: center; gap: 12px; margin-bottom: 14px;
    }
    .bulb-icon { width: 34px; height: 34px; object-fit: contain; }
    .pointer-item {
      display: flex; gap: 12px; margin-bottom: 12px; line-height: 1.38;
    }
    .pointer-item:last-child { margin-bottom: 0; }
    .pointer-bullet { font-size: 24px; color: #D97706; }
    .pointer-text { font-size: 25px; font-weight: 800; color: #1E293B; }

    .footer-bar {
      background: #0F172A; border-radius: 24px; padding: 20px 32px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .footer-left { font-size: 24px; font-weight: 800; color: #FBBF24; }
    .footer-right {
      font-size: 24px; font-weight: 900; color: #FFFFFF;
      background: #2563EB; padding: 8px 22px; border-radius: 12px; flex-shrink: 0;
    }
  </style>
</head>
<body>
  <div class="main-stack">
    <div class="top-bar">
      <div class="brand-pill">
        ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
        <span class="brand-name">விழி தமிழ்நாடு</span>
      </div>
      <div class="subject-pill">${quiz.subjectLabel}</div>
    </div>

    <div class="header-box">
      <div class="header-title">
        ${bookCrayonUri ? `<img src="${bookCrayonUri}" class="header-icon" alt="Book">` : ''}
        <span>தேர்வுக்கான சமச்சீர் குறிப்புகள்</span>
      </div>
      <div class="header-sub">100% Verified Notes</div>
    </div>

    <div class="pillar-grid">
      <div class="pillar-card">
        <div class="pillar-icon-box icon-who">👤</div>
        <div class="pillar-content">
          <div class="pillar-label">யார் (Authority / Figure)</div>
          <div class="pillar-value">${vData.who}</div>
        </div>
      </div>

      <div class="pillar-card">
        <div class="pillar-icon-box icon-when">📅</div>
        <div class="pillar-content">
          <div class="pillar-label">எப்போது (Year / Date)</div>
          <div class="pillar-value">${vData.when}</div>
        </div>
      </div>

      <div class="pillar-card">
        <div class="pillar-icon-box icon-book">📚</div>
        <div class="pillar-content">
          <div class="pillar-label">எந்த சமச்சீர் புத்தகம் (Book Reference)</div>
          <div class="pillar-value">${vData.whichBook}</div>
        </div>
      </div>

      <div class="pillar-card">
        <div class="pillar-icon-box icon-pyq">🎯</div>
        <div class="pillar-content">
          <div class="pillar-label">முந்தைய தேர்வு (PYQ Exam)</div>
          <div class="pillar-value">${vData.pyqReference}</div>
        </div>
      </div>
    </div>

    <div class="pointers-card">
      <div class="pointers-head">
        ${ideaBulbUri ? `<img src="${ideaBulbUri}" class="bulb-icon" alt="Bulb">` : ''}
        <span>நினைவில் கொள்ள வேண்டிய முக்கிய தகவல்கள்:</span>
      </div>
      ${pointersHtml}
    </div>
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔔 ${isMeta ? 'அடுத்த One-Mark கேள்விக்கு ஃபாலோ பண்ணுங்க!' : 'அடுத்த One-Mark கேள்விக்கு சப்ஸ்கிரைப் பண்ணுங்க!'}</div>
    <div class="footer-right">${isMeta ? 'Follow' : 'Subscribe'}</div>
  </div>
</body>
</html>`;
}

function buildCleanQuizSeoTitle(questionTa = '', subject = 'TNPSC') {
  const cleanQ = String(questionTa || '').replace(/\s+/g, ' ').trim();
  const suffix = ` | ${subject.toUpperCase().includes('TNPSC') ? 'TNPSC' : `TNPSC ${subject}`} #Shorts`;
  const maxQ = Math.max(24, 92 - suffix.length);
  let qPart = cleanQ;
  if (qPart.length > maxQ) {
    const sliced = qPart.slice(0, maxQ);
    const sp = sliced.lastIndexOf(' ');
    qPart = (sp > 20 ? sliced.slice(0, sp) : sliced).trim();
  }
  return `${qPart}${suffix}`;
}

async function generateFreshQuizViaGemini(recentlyUsed = new Set()) {
  const apiKey = process.env.NEW_GEMINI_API_KEY || process.env.YOUTUBE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const recentSample = [...recentlyUsed].slice(-25).join(', ');
  const prompt = `You are a TNPSC Group 4 & Group 2 Samacheer Kalvi Exam Question Setter.
Generate ONE 100% factual, textbook-verified TNPSC 1-Mark Multiple Choice Question in Tamil (from Samacheer Kalvi 6th-12th History/Unit 8/Unit 9/Polity/Geography/Science/General Tamil).
MUST NOT repeat any of these recently used IDs/topics: ${recentSample || 'none'}.

Return STRICT JSON ONLY:
{
  "id": "ai-quiz-short-unique-kebab-slug",
  "subject": "polity | tamil-history | economy | geography | science",
  "subjectLabel": "e.g. இந்திய அரசியலமைப்பு (Polity)",
  "subjectColor": "#2563EB",
  "questionTa": "Clear single-sentence Tamil question",
  "options": [
    { "key": "A", "text": "Option A" },
    { "key": "B", "text": "Option B" },
    { "key": "C", "text": "Option C" },
    { "key": "D", "text": "Option D" }
  ],
  "correctKey": "B",
  "explanationTa": "Short factual 1-sentence Tamil explanation",
  "verifiedData": {
    "who": "Person / Institution",
    "when": "Exact Year / Article",
    "whichBook": "Exact Samacheer Kalvi Std & Term/Unit",
    "pyqReference": "TNPSC Group 4 / 2 PYQ Reference",
    "examPointersTa": ["Factual exam point 1 in Tamil", "Factual exam point 2 in Tamil"]
  },
  "topTrendingTags": ["TNPSCGroup4", "SamacheerKalvi", "TamilNaduGK", "OneMark", "Shorts"]
}`;

  for (const model of ['gemini-3.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite']) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        })
      });
      if (!res.ok) continue;
      const json = await res.json();
      const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim());
      if (parsed?.id && parsed?.questionTa && Array.isArray(parsed?.options) && parsed.options.length === 4 && !recentlyUsed.has(parsed.id)) {
        return parsed;
      }
    } catch (_) {}
  }
  return null;
}

// --- MAIN RUNNER ---
async function main() {
  console.log('====================================================');
  console.log('VizhiTN "One-Mark Sure Shot" High-Retention Quiz Engine');
  console.log('====================================================');

  const isDryRun = process.argv.includes('--dry-run');
  const metaOnly = process.argv.includes('--meta-only');
  const modeArg = process.argv.find(a => a.startsWith('--mode='))?.split('=')[1] || 'combined';
  const slotArg = process.argv.find(a => a.startsWith('--slot='))?.split('=')[1] || 'quiz-challenge';
  const quizIdArg = process.argv.find(a => a.startsWith('--quiz='))?.split('=')[1];

  // 1. Anti-Duplication Slot Guard: Check if this slot was already published today
  const todayIst = getTodayIst();
  if (!isDryRun) {
    const slotStatus = await isBroadcastCompletedToday(slotArg, todayIst);
    if (slotStatus.published) {
      console.log(`[SLOT GUARD ✓] Slot "${slotArg}" has ALREADY been published today on ${todayIst} (${slotStatus.existingRecord?.youtube_video_id || 'logged'}). Exiting safely.`);
      return;
    }
  }

  // 2. Fetch recently published questions (60-day lock) -> fallback to fresh AI PYQ -> skip cleanly if none
  const recentlyUsed = await getRecentlyUsedQuestionIds(60);
  let quiz = null;
  if (quizIdArg) {
    quiz = getQuizQuestionById(quizIdArg) || MASS_GK_VISUAL_QUIZ_BANK.find(q => q.id === quizIdArg) || null;
  } else if (slotArg === 'quiz-set-1') {
    quiz = getMassGkQuestion(recentlyUsed, todayIst) || getQuizQuestionForSlot(slotArg, todayIst, recentlyUsed);
  } else {
    quiz = getQuizQuestionForSlot(slotArg, todayIst, recentlyUsed);
  }
  if (!quiz && !quizIdArg) {
    console.log('[QUIZ AI GEN] Static catalog exhausted in 60-day window. Generating fresh Samacheer PYQ via Gemini...');
    quiz = await generateFreshQuizViaGemini(recentlyUsed);
  }
  if (!quiz) {
    console.log('[QUIZ SKIP ✓] All catalog questions were recently broadcast and AI generation unavailable. Exiting without duplicates.');
    return;
  }

  console.log(`[QUIZ MODE] Running in "${modeArg.toUpperCase()}" mode for slot "${slotArg}"`);
  console.log(`[QUIZ TARGET] "${quiz.questionTa}" (${quiz.id})`);
  console.log(`[CORRECT KEY] Option ${quiz.correctKey}`);

  const sessionDir = path.resolve(`scripts/youtube/assets/quiz_${Date.now()}`);
  if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

  const brandLogoDataUri = getBrandLogoDataUri();
  const vData = quiz.verifiedData || {
    who: 'வரலாற்றுத் தலைவர் & சமச்சீர் கல்வி',
    when: 'தேர்வுக்கான முக்கியக் காலம்',
    whichBook: 'சமச்சீர் பாடப்புத்தகம்',
    pyqReference: 'டி.என்.பி.எஸ்.சி முக்கிய வினா',
    examPointersTa: [quiz.explanationTa]
  };

  const isMorning = slotArg.includes('morning');
  const explanationTimeText = isMorning ? 'காலை 10:30 மணிக்கு' : 'இரவு 9:00 மணிக்கு';

  let scenes = [];
  let metaScenes = [];
  let videoTitle = '';
  let videoDescription = '';
  let videoTags = [];
  let pinnedCommentText = '';

  if (modeArg === 'combined') {
    // ══════════════════════════════════════════════════════════
    // COMBINED HIGH-RETENTION MODE (<45s): HOOK + 5..4..3..2..1 TIMER + CHIME + ANSWER + NOTES + ENGAGEMENT
    // ══════════════════════════════════════════════════════════
    console.log('[MODE: COMBINED] Building Quiz + Real 5s Animated Countdown + Unified Voice + Engagement Short...');
    const correctOption = quiz.options.find(o => o.key === quiz.correctKey);
    const { ytBadgePath, metaBadgePath } = ensureEngagementBadgesExist();

    const hookPrefix = quiz.hookPrefixTa || (slotArg === 'quiz-set-3' ? '99% பேருக்கு தெரிந்த கேள்வி' : 'சூப்பர் ஈஸி சவால்');
    const b1Spoken = `${hookPrefix}: ${quiz.questionTa}. உங்கள் விடை A, B, C அல்லது D? 5 நொடிகளில் கமெண்ட் பண்ணுங்க!`;
    const b3Spoken = `சரியான விடை: ஆப்ஷன் ${quiz.correctKey}, ${correctOption.text}! ${vData.whichBook}.`;
    const pointerShort = (vData.examPointersTa?.[0] || quiz.explanationTa || '').slice(0, 140);
    const b4SpokenYT = `${pointerShort} வீடியோ பிடிச்சிருந்தா லைக் செய்து சப்ஸ்கிரைப் பண்ணுங்க!`;
    const b4SpokenMeta = `${pointerShort} உங்கள் விடை சரியா? கமெண்ட் செய்து நண்பனுக்கு ஷேர் பண்ணுங்க!`;

    const b1Audio = path.join(sessionDir, 'comb_audio_1.mp3');
    const b3RawAudio = path.join(sessionDir, 'comb_audio_3_raw.mp3');
    const b3Audio = path.join(sessionDir, 'comb_audio_3.mp3');
    const b4AudioYT = path.join(sessionDir, 'comb_audio_4_yt.mp3');
    const b4AudioMeta = path.join(sessionDir, 'comb_audio_4_meta.mp3');

    // Synthesize ALL beats with ONE single voice engine (never mixes Gemini + Edge mid-video)
    const ttsInfo = await synthesizeConsistentSpeechBatch([
      { text: b1Spoken, outputPath: b1Audio },
      { text: b3Spoken, outputPath: b3RawAudio },
      { text: b4SpokenYT, outputPath: b4AudioYT },
      { text: b4SpokenMeta, outputPath: b4AudioMeta },
    ], { geminiVoice: 'karthik', edgeVoice: 'ta-IN-ValluvarNeural', rate: '+5%' });
    console.log(`[QUIZ VOICE ✓] All beats locked to uniform ${ttsInfo.engine} (${ttsInfo.voice}) @ 44.1kHz stereo`);

    mixRevealChimeWithVoice(b3RawAudio, b3Audio);

    const b1Dur = Math.max(5, Math.ceil(getAudioDuration(b1Audio) + 0.3));
    const b3Dur = Math.max(5, Math.ceil(getAudioDuration(b3Audio) + 0.3));
    const b4DurYT = Math.max(4, Math.ceil(getAudioDuration(b4AudioYT) + 0.35));
    const b4DurMeta = Math.max(4, Math.ceil(getAudioDuration(b4AudioMeta) + 0.35));

    const b1Path = path.join(sessionDir, 'comb_slide_1.png');
    renderHtmlToImage(generateQuestionSlideHtml({
      quiz, brandLogoDataUri,
      timerNum: '5s', timerLabel: 'தயாராகுங்கள்...',
      timerProgressPct: 100,
      timerAccent: '#2563EB',
      footerPrompt: '💬 A / B / C / D — உங்கள் விடையை கமெண்ட் பண்ணுங்க!',
      platform: 'youtube',
    }), b1Path, { width: 1080, height: 1920 });

    const b1PathMeta = path.join(sessionDir, 'comb_slide_1_meta.png');
    renderHtmlToImage(generateQuestionSlideHtml({
      quiz, brandLogoDataUri,
      timerNum: '5s', timerLabel: 'தயாராகுங்கள்...',
      timerProgressPct: 100,
      timerAccent: '#2563EB',
      footerPrompt: '💬 A / B / C / D — உங்கள் விடையை கமெண்ட் பண்ணுங்க!',
      platform: 'meta',
    }), b1PathMeta, { width: 1080, height: 1920 });

    // Beat 2: 5 sequential 1-second countdown frames (5 -> 4 -> 3 -> 2 -> 1) with real tick SFX & zero talking
    const countdownScenesYT = [];
    const countdownScenesMeta = [];
    const nervousPosePath = path.resolve('scripts/youtube/assets/stickman/poses/pose-nervous.png');
    for (let sec = 5; sec >= 1; sec--) {
      const tickAccent = sec <= 2 ? '#DC2626' : (sec === 3 ? '#EA580C' : '#2563EB');
      const tickLabel = sec <= 2 ? 'விரைவில் கமெண்ட் செய்யுங்கள்!' : 'விநாடி மிச்சம்...';
      const tickAudio = path.join(sessionDir, `comb_tick_${sec}.mp3`);
      createCountdownTickClip(tickAudio, { secDuration: 1.0, urgent: sec <= 2 });

      const tickPathYT = path.join(sessionDir, `comb_tick_${sec}_yt.png`);
      renderHtmlToImage(generateQuestionSlideHtml({
        quiz, brandLogoDataUri,
        timerNum: String(sec),
        timerLabel: tickLabel,
        timerProgressPct: sec * 20,
        timerAccent: tickAccent,
        footerPrompt: '⏳ நேரம் முடிகிறது! A / B / C / D கமெண்ட் பண்ணுங்க!',
        platform: 'youtube',
      }), tickPathYT, { width: 1080, height: 1920 });

      const tickPathMeta = path.join(sessionDir, `comb_tick_${sec}_meta.png`);
      renderHtmlToImage(generateQuestionSlideHtml({
        quiz, brandLogoDataUri,
        timerNum: String(sec),
        timerLabel: tickLabel,
        timerProgressPct: sec * 20,
        timerAccent: tickAccent,
        footerPrompt: '⏳ நேரம் முடிகிறது! A / B / C / D கமெண்ட் பண்ணுங்க!',
        platform: 'meta',
      }), tickPathMeta, { width: 1080, height: 1920 });

      const tickOverlay = [
        { path: nervousPosePath, height: 185, x: sec % 2 === 0 ? '855' : '875', y: '1430 + 10*sin(2*PI*t/0.5)' },
      ];

      countdownScenesYT.push({
        imagePath: tickPathYT,
        slidePath: tickPathYT,
        audioPath: tickAudio,
        durationSec: 1.0,
        hasMotion: false,
        noFadeIn: true,
        overlays: tickOverlay,
      });
      countdownScenesMeta.push({
        imagePath: tickPathMeta,
        slidePath: tickPathMeta,
        audioPath: tickAudio,
        durationSec: 1.0,
        hasMotion: false,
        noFadeIn: true,
        overlays: tickOverlay,
      });
    }

    const b3Path = path.join(sessionDir, 'comb_slide_3.png');
    renderHtmlToImage(generateAnswerRevealSlideHtml({ quiz, brandLogoDataUri }), b3Path, { width: 1080, height: 1920 });

    const b4PathYT = path.join(sessionDir, 'comb_slide_4_yt.png');
    renderHtmlToImage(generateMasterclassNotesSlideHtml({ quiz, brandLogoDataUri, platform: 'youtube' }), b4PathYT, { width: 1080, height: 1920 });

    const b4PathMeta = path.join(sessionDir, 'comb_slide_4_meta.png');
    renderHtmlToImage(generateMasterclassNotesSlideHtml({ quiz, brandLogoDataUri, platform: 'meta' }), b4PathMeta, { width: 1080, height: 1920 });

    const STICKMAN_DIR = path.resolve('scripts/youtube/assets/stickman');
    const POSES_DIR = path.join(STICKMAN_DIR, 'poses');
    const qOverlays = [
      { path: path.join(POSES_DIR, 'pose-thinking.png'), height: 185, x: '820', y: '1435 + 10*sin(2*PI*t/1.6)', slideInBottom: true },
    ];
    const sharedNotesStickman = [
      { path: path.join(POSES_DIR, 'pose-celebrating.png'), height: 310, x: '240', y: '1175 + 14*sin(2*PI*t/1.4)', slideInBottom: true },
      { path: path.join(STICKMAN_DIR, 'idea-bulb-crayon.png'), height: 190, x: '670', y: '1220 + 10*cos(2*PI*t/1.8)', slideInBottom: true },
      { path: path.join(STICKMAN_DIR, 'sparkle-star-crayon.png'), height: 105, x: '520', y: '1150 + 8*sin(2*PI*t/1.3)' },
    ];
    const notesOverlaysYT = [
      ...sharedNotesStickman,
      { path: ytBadgePath, width: 510, x: '(W-w)/2', y: '1555 + 8*sin(2*PI*t/1.4)', slideInBottom: true },
    ];
    const notesOverlaysMeta = [
      ...sharedNotesStickman,
      { path: metaBadgePath, width: 640, x: '(W-w)/2', y: '1555 + 8*sin(2*PI*t/1.4)', slideInBottom: true },
    ];

    scenes = [
      { imagePath: b1Path, slidePath: b1Path, audioPath: b1Audio, durationSec: b1Dur, overlays: qOverlays },
      ...countdownScenesYT,
      { imagePath: b3Path, slidePath: b3Path, audioPath: b3Audio, durationSec: b3Dur },
      { imagePath: b4PathYT, slidePath: b4PathYT, audioPath: b4AudioYT, durationSec: b4DurYT, overlays: notesOverlaysYT }
    ];
    metaScenes = [
      { imagePath: b1PathMeta, slidePath: b1PathMeta, audioPath: b1Audio, durationSec: b1Dur, overlays: qOverlays },
      ...countdownScenesMeta,
      { imagePath: b3Path, slidePath: b3Path, audioPath: b3Audio, durationSec: b3Dur },
      { imagePath: b4PathMeta, slidePath: b4PathMeta, audioPath: b4AudioMeta, durationSec: b4DurMeta, overlays: notesOverlaysMeta }
    ];

    videoTitle = buildCleanQuizSeoTitle(quiz.questionTa, quiz.subjectLabel || 'TNPSC Group 4');
    videoDescription = `🎯 கேள்வி: ${quiz.questionTa}\n\n💬 A / B / C / D — விடை தெரியும் முன் கமெண்ட் செய்யுங்கள்!\n\n✅ விடை: ஆப்ஷன் ${quiz.correctKey} - ${correctOption.text}\n📚 சமச்சீர் குறிப்பு: ${vData.whichBook}\n📌 முந்தைய தேர்வு: ${vData.pyqReference}\n• ${pointerShort}\n\n${(quiz.topTrendingTags || []).map(t => (t.startsWith('#') ? t : `#${t}`)).join(' ')} #TNPSC #TNPSCGroup4 #Shorts #VizhiTN`;
    videoTags = (quiz.topTrendingTags || ['TNPSC Quiz', 'TNPSC Group 4', 'Samacheer Kalvi', 'Tamil Nadu GK', 'Shorts']).map(t => t.replace(/^#+/, ''));
    pinnedCommentText = `🎯 விடை: ஆப்ஷன் ${quiz.correctKey} (${correctOption.text})\n📚 ${vData.whichBook}\n📌 ${vData.pyqReference}`;
  } else if (modeArg === 'question') {
    // ══════════════════════════════════════════════════════════
    // MODE 1: THE HIGH-ENGAGEMENT QUESTION SHORT (NO REVEAL!)
    // ══════════════════════════════════════════════════════════
    console.log('[MODE: QUESTION] Building interactive question challenge...');

    // Scene 1: High-Retention Hook + Question + Timer (Target: 12-14 seconds, NO robotic option reading)
    const questionHooks = [
      `டி.என்.பி.எஸ்.சி தேர்வில் 90% பேர் தவறாக விடையளிக்கும் கேள்வி இது! கேள்வி: ${quiz.questionTa}. யோசிக்க உங்களுக்கான 5 நொடிகள்!`,
      `சமச்சீர் புத்தகத்தில் மறைந்துள்ள மிக முக்கியமான ஒரு மதிப்பெண் கேள்வி! கேள்வி: ${quiz.questionTa}. உங்கள் நேரம் தொடங்குகிறது!`,
      `Group 4 & 2 தேர்வில் நிச்சயம் எதிர்பார்க்கப்படும் வினா! கேள்வி: ${quiz.questionTa}. சரியான விடை எது? நேரம் தொடக்கம்!`
    ];
    const hookIndex = Math.abs(quiz.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % questionHooks.length;
    const s1Spoken = questionHooks[hookIndex];
    const s1AudioPath = path.join(sessionDir, 'q_audio_1.mp3');
    await synthesizeSpeech(s1Spoken, s1AudioPath);
    const s1Dur = getAudioDuration(s1AudioPath);

    const s1Html = generateQuestionSlideHtml({ quiz, brandLogoDataUri });
    const s1Path = path.join(sessionDir, 'q_slide_1.png');
    renderHtmlToImage(s1Html, s1Path, { width: 1080, height: 1920 });

    // Scene 2 for YouTube: Snappy 8-second Engagement & Loop CTA
    const s2SpokenYT = `உங்கள் விடை என்ன? ஆப்ஷன் A, B, C அல்லது D? உடனே கமெண்ட் பண்ணுங்க! சரியான விடை மற்றும் சமச்சீர் குறிப்புகள் அடுத்த Shorts-ல் வெளியாகும்! VizhiTN-ஐ சப்ஸ்கிரைப் பண்ணுங்க!`;
    const s2AudioPathYT = path.join(sessionDir, 'q_audio_2_yt.mp3');
    await synthesizeSpeech(s2SpokenYT, s2AudioPathYT);
    const s2DurYT = getAudioDuration(s2AudioPathYT);

    const s2HtmlYT = generateChallengeSlideHtml({ quiz, brandLogoDataUri, explanationTimeText, platform: 'youtube' });
    const s2PathYT = path.join(sessionDir, 'q_slide_2_yt.png');
    renderHtmlToImage(s2HtmlYT, s2PathYT, { width: 1080, height: 1920 });

    // Scene 2 for Meta (Instagram & Facebook Reels): "ஃபாலோ பண்ணுங்க" + "Follow" badge
    const s2SpokenMeta = `உங்கள் விடை என்ன? ஆப்ஷன் A, B, C அல்லது D? உடனே கமெண்ட் பண்ணுங்க! சரியான விடை அடுத்த ரீல்ஸில் வெளியாகும்! அடுத்த கேள்விக்கு VizhiTN-ஐ இப்போதே ஃபாலோ பண்ணுங்க!`;
    const s2AudioPathMeta = path.join(sessionDir, 'q_audio_2_meta.mp3');
    await synthesizeSpeech(s2SpokenMeta, s2AudioPathMeta);
    const s2DurMeta = getAudioDuration(s2AudioPathMeta);

    const s2HtmlMeta = generateChallengeSlideHtml({ quiz, brandLogoDataUri, explanationTimeText, platform: 'meta' });
    const s2PathMeta = path.join(sessionDir, 'q_slide_2_meta.png');
    renderHtmlToImage(s2HtmlMeta, s2PathMeta, { width: 1080, height: 1920 });

    scenes = [
      { imagePath: s1Path, slidePath: s1Path, audioPath: s1AudioPath, durationSec: Math.ceil(s1Dur) + 1 },
      { imagePath: s2PathYT, slidePath: s2PathYT, audioPath: s2AudioPathYT, durationSec: Math.ceil(s2DurYT) + 1 }
    ];

    metaScenes = [
      { imagePath: s1Path, slidePath: s1Path, audioPath: s1AudioPath, durationSec: Math.ceil(s1Dur) + 1 },
      { imagePath: s2PathMeta, slidePath: s2PathMeta, audioPath: s2AudioPathMeta, durationSec: Math.ceil(s2DurMeta) + 1 }
    ];

    // High-CTR, curiosity-driven YouTube Shorts Titles
    const titleVariants = [
      `90% மாணவர்கள் தவறு செய்யும் TNPSC கேள்வி! ❌ ${quiz.questionTa.slice(0, 36)}... #Shorts`,
      `இந்த 1 கேள்விக்கு விடை தெரியுமா? 🧠 ${quiz.questionTa.slice(0, 38)}... #TNPSC #Shorts`,
      `Group 4-ல் கேட்கப்படும் Sure-Shot வினா! 🎯 ${quiz.questionTa.slice(0, 36)}... #Shorts`
    ];
    videoTitle = titleVariants[hookIndex];
    videoDescription = `TNPSC One-Mark Sure Shot Series | சமச்சீர் கல்வி வினா-விடை\n\n🎯 கேள்வி:\n${quiz.questionTa}\n\n💡 உங்கள் விடை என்ன? ஆப்ஷன் A, B, C அல்லது D? உடனே கமெண்ட் செய்யுங்கள்! 👇\n\n📌 இந்த கேள்விக்கான சரியான விடை மற்றும் சமச்சீர் குறிப்புகள் ${explanationTimeText} நமது அடுத்த Shorts-ல் வெளியாகும்!\n\n#TNPSC #TNPSCGroup4 #TNPSCGroup2 #PoliceSI #SamacheerKalvi #TamilNaduGK #Shorts #ShortsFeed #VizhiTN`;
    videoTags = ['TNPSC Quiz', 'One Mark Sure Shot', 'TNPSC Group 4', 'Police SI Exam', 'Samacheer Kalvi', 'Shorts', 'Tamil Nadu GK'];
    pinnedCommentText = `💡 உங்கள் விடை என்ன? ஆப்ஷன் A, B, C அல்லது D? உடனே கீழே கமெண்ட் செய்யுங்கள்! 👇\n\n📌 சரியான விடை மற்றும் விரிவான சமச்சீர் புத்தகக் குறிப்புகள் ${explanationTimeText} நமது அடுத்த Shorts-ல் வெளியாகும்!\n🔔 தொடர்ந்து பயிற்சி பெற VizhiTN சேனலை Subscribe செய்யுங்கள்!`;

  } else {
    // ══════════════════════════════════════════════════════════
    // MODE 2: THE DEEP SAMACHEER MASTERCLASS EXPLANATION SHORT
    // ══════════════════════════════════════════════════════════
    console.log('[MODE: EXPLANATION] Building verified deep Samacheer explanation masterclass...');

    const correctOption = quiz.options.find(o => o.key === quiz.correctKey);

    // Scene 1: The Answer Reveal (Snappy & engaging)
    const s1Spoken = `சரியான விடை: ஆப்ஷன் ${quiz.correctKey}, ${correctOption.text}! இதற்கான தேர்வு சமச்சீர் பாடக்குறிப்புகளை இப்போது பார்ப்போம்.`;
    const s1AudioPath = path.join(sessionDir, 'exp_audio_1.mp3');
    await synthesizeSpeech(s1Spoken, s1AudioPath);
    const s1Dur = getAudioDuration(s1AudioPath);

    const s1Html = generateAnswerRevealSlideHtml({ quiz, brandLogoDataUri });
    const s1Path = path.join(sessionDir, 'exp_slide_1.png');
    renderHtmlToImage(s1Html, s1Path, { width: 1080, height: 1920 });

    // Scene 2 for YouTube: Snappy revision points + Subscribe
    const s2SpokenYT = `முக்கியக் குறிப்புகள்: ${vData.who}, சமச்சீர் புத்தகம்: ${vData.whichBook}. முந்தைய தேர்வு: ${vData.pyqReference}. ${vData.examPointersTa[0]}. இந்தத் தகவல்களை குறித்து வச்சுக்கோங்க! அடுத்த One-Mark கேள்விக்கு VizhiTN-ஐ சப்ஸ்கிரைப் பண்ணுங்க!`;
    const s2AudioPathYT = path.join(sessionDir, 'exp_audio_2_yt.mp3');
    await synthesizeSpeech(s2SpokenYT, s2AudioPathYT);
    const s2DurYT = getAudioDuration(s2AudioPathYT);

    const s2HtmlYT = generateMasterclassNotesSlideHtml({ quiz, brandLogoDataUri, platform: 'youtube' });
    const s2PathYT = path.join(sessionDir, 'exp_slide_2_yt.png');
    renderHtmlToImage(s2HtmlYT, s2PathYT, { width: 1080, height: 1920 });

    // Scene 2 for Meta (Instagram & Facebook Reels): "ஃபாலோ பண்ணுங்க" + "Follow" badge
    const s2SpokenMeta = `முக்கியக் குறிப்புகள்: ${vData.who}, சமச்சீர் புத்தகம்: ${vData.whichBook}. முந்தைய தேர்வு: ${vData.pyqReference}. ${vData.examPointersTa[0]}. இந்தத் தகவல்களை குறித்து வச்சுக்கோங்க! அடுத்த One-Mark கேள்விக்கு VizhiTN-ஐ ஃபாலோ பண்ணுங்க!`;
    const s2AudioPathMeta = path.join(sessionDir, 'exp_audio_2_meta.mp3');
    await synthesizeSpeech(s2SpokenMeta, s2AudioPathMeta);
    const s2DurMeta = getAudioDuration(s2AudioPathMeta);

    const s2HtmlMeta = generateMasterclassNotesSlideHtml({ quiz, brandLogoDataUri, platform: 'meta' });
    const s2PathMeta = path.join(sessionDir, 'exp_slide_2_meta.png');
    renderHtmlToImage(s2HtmlMeta, s2PathMeta, { width: 1080, height: 1920 });

    scenes = [
      { imagePath: s1Path, slidePath: s1Path, audioPath: s1AudioPath, durationSec: Math.ceil(s1Dur) + 1 },
      { imagePath: s2PathYT, slidePath: s2PathYT, audioPath: s2AudioPathYT, durationSec: Math.ceil(s2DurYT) + 1 }
    ];

    metaScenes = [
      { imagePath: s1Path, slidePath: s1Path, audioPath: s1AudioPath, durationSec: Math.ceil(s1Dur) + 1 },
      { imagePath: s2PathMeta, slidePath: s2PathMeta, audioPath: s2AudioPathMeta, durationSec: Math.ceil(s2DurMeta) + 1 }
    ];

    videoTitle = `சரியான விடை இதோ! 🎯 ${quiz.questionTa.slice(0, 36)}... | Samacheer Masterclass #Shorts`;
    videoDescription = `TNPSC Samacheer Kalvi Masterclass Notes | 100% Verified Notes\n\n🎯 கேள்வி: ${quiz.questionTa}\n\n✅ சரியான விடை: ஆப்ஷன் ${quiz.correctKey} - ${correctOption.text}\n\n📚 தேர்வுக்கான முக்கியக் குறிப்புகள்:\n• யார்: ${vData.who}\n• காலம்: ${vData.when}\n• புத்தகம்: ${vData.whichBook}\n• முந்தைய தேர்வு (PYQ): ${vData.pyqReference}\n• முக்கிய குறிப்பு: ${vData.examPointersTa.join(' ')}\n\n🔔 அடுத்த One-Mark வினாடி-வினா பெற உடனே Subscribe செய்யுங்கள்!\n\n${(quiz.topTrendingTags || []).join(' ')}`;
    videoTags = quiz.topTrendingTags || ['TNPSC Notes', 'Samacheer Kalvi', 'TNPSC Group 4', 'Police SI', 'Tamil Nadu GK', 'Shorts'];
    pinnedCommentText = `📌 *TNPSC தேர்வுக்கான சமச்சீர் குறிப்புகள்:*\n\n✅ சரியான விடை: ஆப்ஷன் ${quiz.correctKey} - ${correctOption.text}\n• யார்: ${vData.who}\n• காலம்: ${vData.when}\n• புத்தகம்: ${vData.whichBook}\n• முந்தைய தேர்வு (PYQ): ${vData.pyqReference}\n\n👉 இதை உங்கள் நண்பர்களுடன் பகிர்ந்துகொள்ளுங்கள்! அடுத்த கேள்விக்கு Subscribe செய்யுங்கள்! 🔔`;
  }

  const outputVideoPath = path.join(sessionDir, `TNPSC_${modeArg}_${quiz.id}.mp4`);
  if (!metaOnly) {
    console.log('[COMPOSING SHORTS] Assembling YouTube Shorts Video...');
    assembleMultiSceneShortsVideo({ scenes, outputPath: outputVideoPath });
    console.log(`[VIDEO OK] Rendered YouTube Short: ${outputVideoPath}`);
  } else {
    console.log('[META-ONLY] Skipped YouTube video render.');
  }

  const metaOutputVideoPath = path.join(sessionDir, `TNPSC_${modeArg}_${quiz.id}_meta.mp4`);
  console.log('[COMPOSING SHORTS] Assembling Meta (Instagram & Facebook Reels) Video with "Follow" Outro...');
  assembleMultiSceneShortsVideo({ scenes: metaScenes, outputPath: metaOutputVideoPath });
  console.log(`[VIDEO OK] Rendered Meta Reel: ${metaOutputVideoPath}`);

  const metaCoverPath = path.join(sessionDir, `cover_${quiz.id}.png`);
  renderHighCtrMetaCover({
    outputPath: metaCoverPath,
    badgeText: quiz.challengeTagTa || '5-SEC TNPSC QUIZ',
    headlineTa: quiz.questionTa,
    subTa: 'A / B / C / D — உங்கள் விடையை கமெண்ட் பண்ணுங்க! 👇',
    accentColor: '#FACC15',
    bgStart: '#0F172A',
    bgEnd: '#1E1B4B',
  });

  if (isDryRun) {
    console.log('\n--- [DRY RUN PREVIEW] ---');
    console.log(`Mode: ${modeArg} | metaOnly=${metaOnly}`);
    console.log(`Title: ${videoTitle}`);
    console.log(`Pinned Comment Preview:\n${pinnedCommentText}`);
    if (!metaOnly) console.log(`YouTube Video File: ${outputVideoPath}`);
    console.log(`Meta Reels Video File: ${metaOutputVideoPath}`);
    console.log(`Meta CTR Cover: ${metaCoverPath}`);
    try {
      await crossPostVideoToMetaSocials({
        videoFilePath: metaOutputVideoPath,
        thumbnailFilePath: metaCoverPath,
        title: videoTitle,
        caption: videoDescription,
        isReel: true,
        isDryRun: true
      });
    } catch (_) {}
    console.log('[SUCCESS ✓] Pipeline dry-run completed successfully.');
    return;
  }

  let res = { videoId: null, videoUrl: null, dryRun: true };
  if (!metaOnly) {
    console.log('[YOUTUBE] Uploading Short...');
    res = await uploadToYouTube({
      videoFilePath: outputVideoPath,
      title: videoTitle,
      description: videoDescription,
      tags: videoTags,
      categoryId: '27',
      privacyStatus: 'public',
      isShort: true
    });

    const isYtLive = Boolean(res?.videoId && !res?.dryRun && res.videoId !== 'QUOTA_LIMIT_LOCAL_SUCCESS');
    if (isYtLive) {
      console.log(`[SHORT PUBLISHED ✓] Live: ${res.videoUrl}`);
      if (pinnedCommentText) {
        try {
          console.log('[PINNED COMMENT] Posting pinned comment to YouTube...');
          await postPinnedComment(res.videoId, pinnedCommentText);
          console.log('[PINNED COMMENT ✓] Pinned comment successfully created!');
        } catch (commentErr) {
          console.warn('[PINNED COMMENT WARN] Could not post pinned comment:', commentErr.message);
        }
      }
    } else {
      console.warn(`[YOUTUBE NOTICE] YouTube upload did not publish live (${res?.videoId || 'none'}); continuing Meta Reels crosspost.`);
    }
  } else {
    console.log('[META-ONLY] Skipped YouTube upload (Instagram & Facebook Reels only).');
  }

  // Auto-crosspost to Facebook & Instagram Reels
  let metaResult = null;
  try {
    console.log('\n[SOCIAL SYNC] Crossposting Quiz Reel to Facebook & Instagram Reels...');
    metaResult = await crossPostVideoToMetaSocials({
      videoFilePath: metaOutputVideoPath,
      thumbnailFilePath: metaCoverPath,
      title: videoTitle,
      caption: videoDescription,
      isReel: true,
      isDryRun: false
    });
    if (metaResult?.errors?.length > 0) {
      console.warn(`[SOCIAL SYNC WARN] Meta crosspost had ${metaResult.errors.length} error(s).`);
    } else {
      console.log('[SOCIAL SYNC ✓] Meta Reels crosspost complete!');
    }
  } catch (metaErr) {
    console.warn('[SOCIAL SYNC WARN] Meta Reels crosspost failed:', metaErr.message);
  }

  const verifiedIds = resolveAndValidatePublishResult({ ytRes: res, metaRes: metaResult, metaOnly });

  // Record broadcast success to prevent duplicate uploads
  try {
    const nowIst = getNowIst();
    const timeIst = `${String(nowIst.hours).padStart(2, '0')}:${String(nowIst.minutes).padStart(2, '0')}`;
    await recordBroadcastSuccess({
      broadcastDate: nowIst.date,
      format: slotArg,
      timeIst,
      title: videoTitle,
      youtubeVideoId: verifiedIds.youtubeVideoId,
      youtubeUrl: verifiedIds.youtubeUrl,
      metaVideoId: verifiedIds.metaVideoId,
      metaReelId: verifiedIds.metaReelId,
      metadata: {
        questionId: quiz.id,
        mode: modeArg,
        slot: slotArg,
        metaOnly,
        subject: quiz.subject || 'tnpsc'
      }
    });
    console.log(`[LEDGER GUARD ✓] Successfully logged "${slotArg}" (${quiz.id}) to Cloudflare R2 anti-duplication ledger.`);
  } catch (ledgerErr) {
    console.warn('[LEDGER WARN] Failed to log to broadcast ledger:', ledgerErr.message);
  }
}

main().catch(err => {
  console.error('[FATAL QUIZ ERROR]:', err);
  process.exit(1);
});
