// scripts/youtube/pipelines/generate-civic-alert.mjs
/**
 * VizhiTN Live Civic Alert Engine (9:16 Portrait)
 * Covers:
 * 1. School & College Holidays / Severe Weather Alerts (Collector Orders & IMD Warnings)
 * 2. TANGEDCO Scheduled Power Cuts (Areas, Timings & Minnalagam 1912 Helpline)
 * 
 * Post-Upload Feature:
 * Automatically broadcasts the newly uploaded YouTube Short link, affected areas, 
 * and emergency helplines directly to the official VizhiTN WhatsApp Channel.
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { createClient } from '@supabase/supabase-js';

import { renderHtmlToImage } from '../engine/frame-renderer.mjs';
import { assembleMultiSceneShortsVideo, getAudioDuration } from '../engine/video-composer.mjs';
import { getBrandLogoDataUri, getStickmanAssetDataUri } from '../engine/brand-assets.mjs';
import { uploadToYouTube } from '../engine/youtube-client.mjs';
import { synthesizeGeminiSpeech } from '../engine/gemini-tts.mjs';
import { crossPostVideoToMetaSocials, resolveAndValidatePublishResult } from '../engine/meta-video-poster.mjs';
import { recordBroadcastSuccess, isBroadcastCompletedToday } from '../engine/broadcast-logger.mjs';
import { getTodayIst, getNowIst } from '../engine/calendar-reader.mjs';
import { isAlreadyDispatched, recordDispatch } from '../../lib/dispatch-ledger.mjs';

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env.local');
  }
} catch (_) {}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_VITE_SUPABASE_ANON_KEY;

const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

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
      console.log(`[CIVIC TTS] Synthesizing via Google Gemini Voice: "${cleanText.slice(0, 40)}..."`);
      await synthesizeGeminiSpeech(cleanText, outputPath, { voice: 'alert' });
      if (fs.existsSync(outputPath) && fs.statSync(outputPath).size > 1000) {
        console.log(`[CIVIC TTS ✓] Gemini speech generated: ${path.basename(outputPath)}`);
        return outputPath;
      }
    } catch (geminiErr) {
      console.warn(`[CIVIC TTS WARN] Gemini TTS unavailable (${geminiErr.message}). Falling back to Edge-TTS...`);
    }
  }

  const python = getPythonBinary();
  const tempTextFile = path.join(dir, `tts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.txt`);
  fs.writeFileSync(tempTextFile, cleanText, 'utf-8');

  try {
    const edgeCmd = `${python} -m edge_tts --voice "${voice}" --rate=+5% --file "${tempTextFile}" --write-media "${outputPath}"`;
    execSync(edgeCmd, { stdio: 'pipe', timeout: 30000 });
    return outputPath;
  } finally {
    if (fs.existsSync(tempTextFile)) {
      try { fs.unlinkSync(tempTextFile); } catch {}
    }
  }
}

/**
 * Fetches the lead civic alert post from Supabase
 */
async function getLeadCivicPost() {
  if (!supabase) {
    console.warn('[CIVIC DB] Supabase client not initialized.');
    return null;
  }

  try {
    const since24h = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    console.log('[CIVIC DB] Checking for fresh (<24h) unbroadcasted emergency/utility alerts...');
    const { data: recentAlerts, error } = await supabase
      .from('post')
      .select('*')
      .eq('status', 'active')
      .eq('post_type', 'alert')
      .in('category_slug', ['education', 'public-safety', 'electricity', 'transport', 'water-sanitation'])
      .gte('created_date', since24h)
      .order('created_date', { ascending: false })
      .limit(15);

    if (error) throw error;

    const freshUnposted = (recentAlerts || []).filter(p => p?.slug && !isAlreadyDispatched('youtube-civic-alert', p.slug));
    if (freshUnposted.length === 0) {
      console.log('[CIVIC DB] Zero fresh unbroadcasted alerts in last 24h.');
      return null;
    }

    // 1. Priority 1: Genuine School/College Holiday notice (strictly holiday keywords, never weather fog)
    const activeHoliday = freshUnposted.find(p => {
      const t = `${p.title_ta || ''} ${p.title_en || ''}`.toLowerCase();
      return t.includes('விடுமுறை') || t.includes('holiday');
    });
    if (activeHoliday) {
      console.log(`[CIVIC DB ✓] Found fresh holiday alert: "${activeHoliday.title_ta || activeHoliday.title_en}"`);
      return { ...activeHoliday, alertType: 'holiday' };
    }

    // 2. Priority 2: Fresh TANGEDCO Power Cut Alert
    const activePower = freshUnposted.find(p => p.category_slug === 'electricity');
    if (activePower) {
      console.log(`[CIVIC DB ✓] Found fresh TANGEDCO power cut: "${activePower.title_ta || activePower.title_en}"`);
      return { ...activePower, alertType: 'electricity' };
    }

    // 3. Priority 3: Latest fresh civic alert (transport / water / safety)
    const lead = freshUnposted[0];
    console.log(`[CIVIC DB ✓] Found fresh civic alert: "${lead.title_ta || lead.title_en}"`);
    return { ...lead, alertType: 'general' };
  } catch (err) {
    console.warn('[CIVIC DB ERROR]:', err.message);
  }

  return null;
}

function generateCivicSlideHtml({
  slideNum = 1,
  headerTag = 'அவசர உள்ளூர் அறிவிப்பு',
  headerColor = '#DC2626',
  title = '',
  subTitle = '',
  cardHeading = '',
  items = [],
  footerText = 'VizhiTN அவசர உள்ளூர் அறிவிப்பு',
  brandLogoDataUri
}) {
  const clockCrayonUri = getStickmanAssetDataUri('clock-crayon.png');
  const targetCrayonUri = getStickmanAssetDataUri('target-crayon.png');

  const itemsHtml = items.map(item => `
    <div class="info-row">
      <span class="info-icon">${item.icon || '📌'}</span>
      <div class="info-body">
        <div class="info-label">${item.label}</div>
        <div class="info-val">${item.value}</div>
      </div>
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
      position: relative;
    }
    .top-bar {
      position: absolute; top: 80px; left: 60px; right: 60px;
      display: flex; justify-content: space-between; align-items: center;
      z-index: 10;
    }
    .brand-pill {
      display: flex; align-items: center; gap: 14px;
      background: #FFFFFF; border: 3px solid #E2E8F0;
      padding: 12px 26px; border-radius: 999px;
    }
    .brand-logo { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; }
    .brand-name { font-size: 26px; font-weight: 900; color: #0F172A; }
    .alert-pill {
      background: ${headerColor}; color: #FFFFFF;
      font-size: 24px; font-weight: 900; padding: 12px 28px; border-radius: 999px;
      box-shadow: 0 4px 16px ${headerColor}44;
    }

    .main-title-box {
      position: absolute; top: 200px; left: 60px; right: 60px;
      background: #FFFFFF; border: 4px solid #E2E8F0;
      border-radius: 32px; padding: 40px;
      box-shadow: 0 15px 35px rgba(15, 23, 42, 0.06);
    }
    .title-text { font-size: 46px; font-weight: 900; line-height: 1.35; color: #0F172A; margin-bottom: 12px; }
    .sub-text { font-size: 30px; font-weight: 700; color: #64748B; line-height: 1.4; }

    .card-box {
      position: absolute; top: 620px; left: 60px; right: 60px;
      background: #FFFFFF; border: 4px solid #E2E8F0;
      border-radius: 32px; padding: 44px;
      box-shadow: 0 20px 45px rgba(15, 23, 42, 0.08);
    }
    .card-head {
      font-size: 34px; font-weight: 900; color: ${headerColor};
      margin-bottom: 30px; padding-bottom: 16px; border-bottom: 3px dashed #E2E8F0;
      display: flex; align-items: center; gap: 14px;
    }
    .info-row {
      display: flex; align-items: flex-start; gap: 24px;
      margin-bottom: 26px;
    }
    .info-icon { font-size: 42px; line-height: 1; flex-shrink: 0; }
    .info-body { flex: 1; }
    .info-label { font-size: 22px; font-weight: 800; color: #64748B; text-transform: uppercase; margin-bottom: 4px; }
    .info-val { font-size: 34px; font-weight: 800; color: #1E293B; line-height: 1.35; }

    .whatsapp-badge {
      position: absolute; bottom: 180px; left: 60px; right: 60px;
      background: #ECFDF5; border: 3px solid #10B981;
      border-radius: 24px; padding: 22px 32px;
      display: flex; align-items: center; gap: 20px;
    }
    .wa-icon { font-size: 40px; }
    .wa-text { font-size: 26px; font-weight: 800; color: #065F46; line-height: 1.3; }

    .footer-bar {
      position: absolute; bottom: 70px; left: 60px; right: 60px;
      background: #0F172A; border-radius: 24px; padding: 22px 36px;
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
    <div class="alert-pill">${headerTag}</div>
  </div>

  <div class="main-title-box">
    <div class="title-text">${title}</div>
    <div class="sub-text">${subTitle}</div>
  </div>

  <div class="card-box">
    <div class="card-head">${cardHeading}</div>
    ${itemsHtml}
  </div>

  <div class="whatsapp-badge">
    <span class="wa-icon">📲</span>
    <span class="wa-text">உடனடி அறிவிப்புகளுக்கு VizhiTN வாட்ஸ்அப் சேனலை பின்தொடரவும்!</span>
  </div>

  <div class="footer-bar">
    <div class="footer-left">🔔 ${footerText}</div>
    <div class="footer-right">Subscribe</div>
  </div>
</body>
</html>`;
}

// --- MAIN RUNNER ---
async function main() {
  console.log('====================================================');
  console.log('VizhiTN Live Civic Alert Shorts Engine');
  console.log('====================================================');

  const isDryRun = process.argv.includes('--dry-run');

  // Anti-Duplication Slot Guard: Check if civic alert was already published today
  if (!isDryRun) {
    const todayIst = getTodayIst();
    const slotStatus = await isBroadcastCompletedToday('civic-alert', todayIst);
    if (slotStatus.published) {
      console.log(`[CIVIC GUARD ✓] Format "civic-alert" has ALREADY been published today on ${todayIst} (${slotStatus.existingRecord?.youtube_video_id || 'logged'}). Exiting safely.`);
      return;
    }
  }

  const leadPost = await getLeadCivicPost();
  if (!leadPost) {
    console.log('[CIVIC SKIP ✓] No fresh (<24h) unbroadcasted civic alert in Supabase. Skipping cleanly to prevent stale/duplicate Shorts.');
    return;
  }

  const isElectricity = leadPost.alertType === 'electricity' || leadPost.category_slug === 'electricity';
  const isHoliday = leadPost.alertType === 'holiday';

  const sessionDir = path.resolve(`scripts/youtube/assets/civic_${Date.now()}`);
  if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

  const brandLogoDataUri = getBrandLogoDataUri();

  let headerColor = isHoliday ? '#DC2626' : isElectricity ? '#D97706' : '#2563EB';
  let headerTag = isHoliday ? '🚨 பள்ளி விடுமுறை அறிவிப்பு' : isElectricity ? '⚡ மின்வாரிய நேரலை அறிவிப்பு' : '📢 அவசர உள்ளூர் அறிவிப்பு';

  let s1Items = [];
  let s2Items = [];
  let s3Items = [];
  let s1Spoken = '';
  let s2Spoken = '';
  let s3Spoken = '';
  let videoTitle = '';
  let videoDesc = '';

  const districtArea = leadPost.area_name || leadPost.district_slug || 'தமிழ்நாடு';
  const rawTitleTa = (leadPost.title_ta || leadPost.title_en || '').replace(/\s+/g, ' ').trim();
  const shortTitleTa = rawTitleTa.length > 72 ? rawTitleTa.slice(0, 72).replace(/\s+\S*$/, '') : rawTitleTa;

  if (isElectricity) {
    videoTitle = `${shortTitleTa} #Shorts`;
    s1Spoken = `${districtArea} மின்தடை அறிவிப்பு! ${leadPost.area_name || leadPost.district_slug} பகுதியில் இன்று பராமரிப்பு பணி காரணமாக மின்சாரம் நிறுத்தப்படுகிறது.`;
    s1Items = [
      { icon: '📍', label: 'பாதிக்கப்படும் பகுதி', value: districtArea },
      { icon: '⚡', label: 'துறை', value: leadPost.assigned_department || 'TANGEDCO (1912)' },
      { icon: '⚠️', label: 'காரணம்', value: 'துணை மின்நிலைய பராமரிப்பு பணி' }
    ];

    s2Spoken = `பாதிக்கப்படும் முக்கிய இடங்கள்: ${leadPost.location_text || districtArea}. மின்தடை உதவிக்கு 1912 அழைக்கவும்.`;
    s2Items = [
      { icon: '🚧', label: 'குறிப்பிட்ட இடங்கள்', value: leadPost.location_text || districtArea },
      { icon: '📢', label: 'விவரம்', value: (leadPost.content_ta || rawTitleTa).slice(0, 120) },
      { icon: '📞', label: 'மின்னகம் 24x7', value: '1912 / 94987 94987' }
    ];

    s3Spoken = `உங்கள் பகுதி மக்களுக்கு இந்த மின்தடை தகவலை உடனே பகிருங்கள். தினசரி உள்ளூர் அலர்ட்களுக்கு சப்ஸ்கிரைப் பண்ணுங்க!`;
    s3Items = [
      { icon: '📞', label: 'மின்னகம் அவசர எண்', value: '1912 (கட்டணமில்லா சேவை)' },
      { icon: '🏛️', label: 'முதல்வர் உதவி மையம்', value: '1100' }
    ];

  } else {
    videoTitle = `${shortTitleTa} #Shorts`;
    s1Spoken = `${districtArea} மக்களுக்கு முக்கிய அறிவிப்பு! ${shortTitleTa}. முழு விவரத்தை உடனே பாருங்கள்.`;
    s1Items = [
      { icon: '📢', label: 'அறிவிப்பு', value: isHoliday ? 'பள்ளி & கல்லூரி விடுமுறை / எச்சரிக்கை' : 'அவசர உள்ளூர் அறிவிப்பு' },
      { icon: '📍', label: 'பகுதி / மாவட்டம்', value: districtArea },
      { icon: '🏛️', label: 'துறை', value: leadPost.assigned_department || 'மாவட்ட நிர்வாகம்' }
    ];

    s2Spoken = `${(leadPost.content_ta || rawTitleTa).slice(0, 180)}. பாதுகாப்பாக பயணிக்கவும்.`;
    s2Items = [
      { icon: '📌', label: 'விவரம்', value: (leadPost.content_ta || rawTitleTa).slice(0, 130) },
      { icon: '📍', label: 'இடம்', value: leadPost.location_text || districtArea }
    ];

    s3Spoken = `அவசர உதவிக்கு 1070, 1077 அல்லது 1913 அழைக்கவும். உடனடி மாவட்ட தகவல்களுக்கு சப்ஸ்கிரைப் பண்ணுங்க!`;
    s3Items = [
      { icon: '🚨', label: 'பேரிடர் மேலாண்மை', value: '1070 / 1077' },
      { icon: '🌊', label: 'மாநகராட்சி / மின்வாரியம்', value: '1913 / 1912' }
    ];
  }

  // Synthesize Speech & Render Frames
  console.log('[CIVIC RENDER] Scene 1...');
  const s1AudioPath = path.join(sessionDir, 'civic_audio_1.mp3');
  await synthesizeSpeech(s1Spoken, s1AudioPath);
  const s1Dur = getAudioDuration(s1AudioPath);
  const s1Html = generateCivicSlideHtml({
    slideNum: 1, headerTag, headerColor,
    title: leadPost.title_ta,
    subTitle: leadPost.area_name ? `பகுதி: ${leadPost.area_name}` : 'தமிழ்நாடு முக்கிய அறிவிப்பு',
    cardHeading: '📢 முக்கிய விவரங்கள்',
    items: s1Items,
    brandLogoDataUri
  });
  const s1Path = path.join(sessionDir, 'civic_slide_1.png');
  renderHtmlToImage(s1Html, s1Path, { width: 1080, height: 1920 });

  console.log('[CIVIC RENDER] Scene 2...');
  const s2AudioPath = path.join(sessionDir, 'civic_audio_2.mp3');
  await synthesizeSpeech(s2Spoken, s2AudioPath);
  const s2Dur = getAudioDuration(s2AudioPath);
  const s2Html = generateCivicSlideHtml({
    slideNum: 2, headerTag, headerColor,
    title: isElectricity ? 'மின்தடை பகுதிகள் & நேரம்' : 'விடுமுறை & பாதுகாப்பு விவரங்கள்',
    subTitle: 'அதிகாரப்பூர்வ அறிவிப்பு விவரம்',
    cardHeading: '⏰ நேரம் & இடங்கள்',
    items: s2Items,
    brandLogoDataUri
  });
  const s2Path = path.join(sessionDir, 'civic_slide_2.png');
  renderHtmlToImage(s2Html, s2Path, { width: 1080, height: 1920 });

  console.log('[CIVIC RENDER] Scene 3...');
  const s3AudioPath = path.join(sessionDir, 'civic_audio_3.mp3');
  await synthesizeSpeech(s3Spoken, s3AudioPath);
  const s3Dur = getAudioDuration(s3AudioPath);
  const s3Html = generateCivicSlideHtml({
    slideNum: 3, headerTag, headerColor,
    title: '24 மணி நேர அவசர உதவி எண்கள்',
    subTitle: 'உதவி தேவைப்பட்டால் உடனடியாக அழைக்கவும்',
    cardHeading: '📞 கட்டுப்பாட்டு மையங்கள்',
    items: s3Items,
    brandLogoDataUri
  });
  const s3Path = path.join(sessionDir, 'civic_slide_3.png');
  renderHtmlToImage(s3Html, s3Path, { width: 1080, height: 1920 });

  const scenes = [
    { imagePath: s1Path, slidePath: s1Path, audioPath: s1AudioPath, durationSec: Math.ceil(s1Dur) + 1 },
    { imagePath: s2Path, slidePath: s2Path, audioPath: s2AudioPath, durationSec: Math.ceil(s2Dur) + 1 },
    { imagePath: s3Path, slidePath: s3Path, audioPath: s3AudioPath, durationSec: Math.ceil(s3Dur) + 1 }
  ];

  const outputVideoPath = path.join(sessionDir, `Civic_Alert_${Date.now()}.mp4`);
  console.log('[COMPOSING SHORTS] Assembling Civic Alert Short...');
  assembleMultiSceneShortsVideo({ scenes, outputPath: outputVideoPath });
  console.log(`[VIDEO OK] Rendered: ${outputVideoPath}`);

  videoDesc = `${leadPost.title_ta}\n\nபகுதி: ${leadPost.area_name}\n${leadPost.content_ta}\n\nஅவசர உதவி எண்கள்:\nமின்னகம் மின்வாரியம்: 1912\nமாநகராட்சி: 1913\nபேரிடர் மேலாண்மை: 1070 / 1077\n\nதினசரி உடனடி தகவல்களுக்கு VizhiTN சேனலை Subscribe செய்யுங்கள்!\n\n#TamilNaduAlert #TANGEDCO #PowerCutToday #SchoolHoliday #ChennaiAlert #VizhiTN #Shorts`;

  if (isDryRun) {
    console.log('\n--- [DRY RUN PREVIEW] ---');
    console.log(`Title: ${videoTitle}`);
    console.log(`Video File: ${outputVideoPath}`);
    console.log('[SUCCESS ✓] Civic Alert pipeline dry run completed successfully.');
    return;
  }

  console.log('[YOUTUBE] Uploading Civic Short...');
  const res = await uploadToYouTube({
    videoFilePath: outputVideoPath,
    title: videoTitle,
    description: videoDesc,
    tags: ['Tamil Nadu News', 'TANGEDCO Power Cut', 'School Holiday Alert', 'Chennai Rains', 'Shorts', 'VizhiTN'],
    categoryId: '25', // News & Politics
    privacyStatus: 'public',
    isShort: true,
    autoShareToWhatsApp: false
  });

  console.log(`[CIVIC SHORT PUBLISHED ✓] Live: ${res.videoUrl}`);

  let metaRes = null;
  try {
    metaRes = await crossPostVideoToMetaSocials({
      videoFilePath: outputVideoPath,
      thumbnailFilePath: s1Path,
      title: videoTitle,
      caption: videoDesc,
      isReel: true,
      isDryRun: false
    });
  } catch (metaErr) {
    console.warn(`[CIVIC META WARN] Cross-post failed: ${metaErr.message}`);
  }

  const verifiedIds = resolveAndValidatePublishResult({ ytRes: res, metaRes, metaOnly: false });

  // Anti-Duplication Ledger Recording
  try {
    if (leadPost.slug) {
      await recordDispatch('youtube-civic-alert', leadPost.slug, {
        title: videoTitle,
        district: leadPost.district_slug || '',
        category: leadPost.category_slug || 'alert',
      });
    }
    const nowIst = getNowIst();
    const timeIst = `${String(nowIst.hours).padStart(2, '0')}:${String(nowIst.minutes).padStart(2, '0')}`;
    await recordBroadcastSuccess({
      broadcastDate: nowIst.date,
      format: 'civic-alert',
      timeIst,
      title: videoTitle,
      youtubeVideoId: verifiedIds.youtubeVideoId,
      youtubeUrl: verifiedIds.youtubeUrl,
      metaVideoId: verifiedIds.metaVideoId,
      metaReelId: verifiedIds.metaReelId,
      metadata: {
        slug: leadPost.slug || null,
        district: leadPost.district_slug,
        area: leadPost.area_name,
        category: leadPost.category_slug
      }
    });
    console.log(`[LEDGER GUARD ✓] Civic alert broadcast logged to Cloudflare R2.`);
  } catch (ledgerErr) {
    console.warn('[LEDGER WARN] Failed to log civic alert broadcast:', ledgerErr.message);
  }
}

main().catch(err => {
  console.error('[FATAL CIVIC ALERT ERROR]:', err);
  process.exit(1);
});

