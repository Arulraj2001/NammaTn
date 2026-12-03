// scripts/youtube/engine/meta-video-poster.mjs
// Unified Social Video Cross-Poster for Facebook Page Videos & Instagram Reels
// Uses Meta Graph API v21.0 & Supabase Storage CDN hosting

import fs from 'fs';
import path from 'path';
import { uploadCardToStorage, deleteFromStorage } from '../../lib/supabase-storage.mjs';
import { isR2Configured, uploadToR2, deleteFromR2 } from '../../lib/cloudflare-r2-storage.mjs';

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const GRAPH_VIDEO_API_BASE = 'https://graph-video.facebook.com/v21.0';

/**
 * Robust HTML tag and entity stripper for clean social captions.
 */
function stripHtml(str = '') {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Format Instagram-optimized Reel caption:
 * - Strictly <850 characters to prevent Meta Graph API container rejection
 * - Strip raw URLs (Instagram captions do NOT have clickable hyperlinks)
 * - Retain 5-6 viral hashtags
 * - Add Bio / YouTube call-to-action
 */
export function formatSafeInstaCaption(rawCaption = '', title = '') {
  let clean = stripHtml(rawCaption)
    .replace(/subscribe/gi, 'Follow')
    .replace(/சப்ஸ்கிரைப்/g, 'ஃபாலோ')
    // Strip boilerplate prefix so the real topic/question lands above IG's 125-char fold
    .replace(/^TNPSC\s+(?:One-Mark Sure Shot Series|Samacheer Kalvi Masterclass Notes)\s*\|\s*[^🎯\n]+/i, '')
    .trim();

  // Extract up to 6 unique non-#Shorts hashtags for Meta discovery
  const seenTags = new Set();
  const hashtags = (clean.match(/#[\w\u0B80-\u0BFF]+/g) || [])
    .filter(h => {
      if (/^#shorts$/i.test(h)) return false;
      const lower = h.toLowerCase();
      if (seenTags.has(lower)) return false;
      seenTags.add(lower);
      return true;
    })
    .slice(0, 6);

  // Remove existing URLs and hashtags from body
  clean = clean.replace(/https?:\/\/\S+/g, '').replace(/#[\w\u0B80-\u0BFF]+/g, '').trim();

  const cleanTitle = stripHtml(title).replace(/#Shorts/gi, '').replace(/\s+/g, ' ').trim();
  const bodyText = cleanTitle && clean && !clean.startsWith(cleanTitle.slice(0, 18))
    ? `${cleanTitle}\n\n${clean}`
    : (clean || cleanTitle);

  const clampedBody = bodyText.length > 420
    ? bodyText.slice(0, 415).trim() + '...'
    : bodyText;

  const parts = [
    clampedBody,
    '',
    '💬 உங்கள் விடை / கருத்து என்ன? கீழே கமெண்டில் சொல்லுங்கள் 👇',
    '🔖 ரிவிஷனுக்கு Save & நண்பருக்கு Share பண்ணுங்க! @vizhi_tn',
    '',
    hashtags.length > 0 ? hashtags.join(' ') : '#VizhiTN #TNPSCGroup4 #TamilNadu #TNPSC'
  ].filter(Boolean);

  const res = parts.join('\n');
  return res.length > 850 ? res.slice(0, 840) + '...' : res;
}

/**
 * Format Facebook Reel caption without external URLs or Instagram-only tags.
 */
function formatSafeFbCaption(rawCaption = '', title = '') {
  return formatSafeInstaCaption(rawCaption, title)
    .replace(/@vizhi_tn/gi, 'VizhiTN')
    .replace(/#Shorts\b/gi, '')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

/**
 * Publishes a 9:16 vertical Reel via the Facebook Page Video Reels API (`/{page-id}/video_reels`)
 * so Facebook distributes it into the non-follower Reels discovery feed.
 */
async function publishFacebookReel({
  pageId,
  activePageToken,
  publicVideoUrl,
  videoFilePath,
  title,
  description,
}) {
  // Step 1: Initialize Reel upload session
  const startRes = await fetch(`${GRAPH_API_BASE}/${pageId}/video_reels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      upload_phase: 'start',
      access_token: activePageToken,
    }),
  });
  const startData = await startRes.json();
  if (startData.error || !startData.video_id) {
    throw new Error(startData.error?.message || 'Facebook Reel start phase failed');
  }

  const videoId = startData.video_id;
  const uploadUrl = startData.upload_url || `https://rupload.facebook.com/video-upload/v21.0/${videoId}`;

  // Step 2: Pull from CDN via file_url first, fallback to direct binary upload if pull fails
  let uploaded = false;
  if (publicVideoUrl) {
    const pullRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `OAuth ${activePageToken}`,
        'file_url': publicVideoUrl,
      },
    });
    const pullData = await pullRes.json().catch(() => ({}));
    if (pullRes.ok && pullData?.success !== false && !pullData?.error) {
      uploaded = true;
    } else {
      console.warn(`[META FB REEL] file_url pull fell back to binary upload: ${pullData?.error?.message || pullRes.status}`);
    }
  }

  if (!uploaded) {
    const videoBuf = fs.readFileSync(videoFilePath);
    const binRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `OAuth ${activePageToken}`,
        'offset': '0',
        'file_size': String(videoBuf.length),
      },
      body: videoBuf,
    });
    const binData = await binRes.json().catch(() => ({}));
    if (!binRes.ok || binData?.error || binData?.success === false) {
      throw new Error(binData?.error?.message || `Facebook Reel upload phase failed (${binRes.status})`);
    }
  }

  // Step 3: Finalize and publish Reel into Reels discovery feed
  const finishRes = await fetch(`${GRAPH_API_BASE}/${pageId}/video_reels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      upload_phase: 'finish',
      video_id: videoId,
      video_state: 'PUBLISHED',
      title: String(title || '').slice(0, 255),
      description,
      access_token: activePageToken,
    }),
  });
  const finishData = await finishRes.json();
  if (finishData.error || finishData.success === false) {
    throw new Error(finishData.error?.message || 'Facebook Reel finish phase failed');
  }

  return { id: videoId, ...finishData };
}

/**
 * Cross-posts a rendered MP4 video to Facebook Page & Instagram Reels
 *
 * @param {Object} params
 * @param {string} params.videoFilePath - Absolute or relative path to MP4
 * @param {string} [params.thumbnailFilePath=null] - Absolute or relative path to 9:16 or 16:9 Thumbnail Cover
 * @param {string} params.title - Video Title
 * @param {string} params.caption - Rich social caption with hooks and hashtags
 * @param {boolean} [params.isReel=true] - True for 9:16 Shorts/Reels, False for 16:9 Long videos
 * @param {boolean} [params.isDryRun=false] - If true, logs without calling network
 * @returns {Promise<{ facebook: Object|null, instagram: Object|null, videoUrl: string|null }>}
 */
export async function crossPostVideoToMetaSocials({
  videoFilePath,
  thumbnailFilePath = null,
  title,
  caption,
  isReel = true,
  isDryRun = false
}) {
  console.log('\n====================================================');
  console.log('  Meta Social Cross-Poster (Facebook & Instagram)   ');
  console.log('====================================================');

  if (!fs.existsSync(videoFilePath)) {
    throw new Error(`Video file does not exist: ${videoFilePath}`);
  }

  const fileSizeMb = (fs.statSync(videoFilePath).size / (1024 * 1024)).toFixed(2);
  const pageId = process.env.META_PAGE_ID;
  const pageToken = process.env.META_PAGE_ACCESS_TOKEN;
  const instaId = process.env.META_INSTA_ACCOUNT_ID;

  const hasMetaCreds = Boolean(pageToken && (pageId || instaId));

  if (isDryRun || !hasMetaCreds) {
    if (!isDryRun && !hasMetaCreds && process.env.GITHUB_ACTIONS === 'true') {
      throw new Error('Missing META_PAGE_ACCESS_TOKEN and (META_PAGE_ID or META_INSTA_ACCOUNT_ID) in GitHub Actions.');
    }
    const safeInsta = formatSafeInstaCaption(caption, title);
    console.log(`[META DRY-RUN] Video ready for social broadcast (${fileSizeMb} MB)`);
    console.log(`Title: ${title}`);
    console.log(`Format: ${isReel ? 'Instagram Reel & FB Video (9:16)' : 'Facebook Watch Video (16:9)'}`);
    console.log(`[META DRY-RUN] Instagram Reel Caption Preview (${safeInsta.length} chars):\n${safeInsta}\n`);
    console.log(`[META DRY-RUN] Facebook Video Description Preview:\n${stripHtml(caption).slice(0, 180)}...\n`);
    if (!hasMetaCreds) {
      console.log('[META NOTICE] Missing META_PAGE_ACCESS_TOKEN and (META_PAGE_ID or META_INSTA_ACCOUNT_ID).');
      console.log('Cross-posting to Instagram/Facebook is currently in dry-run mode.');
    }
    return {
      dryRun: true,
      videoUrl: null,
      facebook: { mockId: 'DRY_RUN_FB_VID' },
      instagram: { mockId: 'DRY_RUN_INSTA_REEL' },
      errors: []
    };
  }

  // 1. Host Video Buffer in Cloudflare R2 (Unlimited $0 Egress) with Supabase Fallback
  const videoBuffer = fs.readFileSync(videoFilePath);
  const videoFileName = `videos/${path.basename(videoFilePath)}`;
  let thumbFileName = null;
  const useR2 = isR2Configured();
  console.log(`[META] Uploading ${fileSizeMb} MB via ${useR2 ? 'Cloudflare R2 (Zero Egress)' : 'Supabase CDN'} for Meta ingestion...`);
  
  const publicVideoUrl = useR2
    ? await uploadToR2(videoBuffer, videoFileName, 'video/mp4')
    : await uploadCardToStorage(videoBuffer, videoFileName, 'video/mp4');

  // Optional: Upload High-CTR Thumbnail Cover for Instagram Reel & Facebook Poster
  let publicCoverUrl = null;
  if (thumbnailFilePath && fs.existsSync(thumbnailFilePath)) {
    try {
      const thumbBuffer = fs.readFileSync(thumbnailFilePath);
      const thumbExt = path.extname(thumbnailFilePath).toLowerCase() || '.jpg';
      const contentType = thumbExt === '.png' ? 'image/png' : 'image/jpeg';
      thumbFileName = `thumbnails/${path.basename(thumbnailFilePath)}`;
      console.log(`[META] Uploading thumbnail cover via ${useR2 ? 'Cloudflare R2' : 'Supabase CDN'}...`);
      publicCoverUrl = useR2
        ? await uploadToR2(thumbBuffer, thumbFileName, contentType)
        : await uploadCardToStorage(thumbBuffer, thumbFileName, contentType);
      console.log(`[META] Cover URL ready: ${publicCoverUrl}`);
    } catch (thumbErr) {
      console.warn(`[META THUMB WARN] Failed to upload cover image: ${thumbErr.message}`);
    }
  }

  const results = {
    videoUrl: publicVideoUrl,
    coverUrl: publicCoverUrl,
    facebook: null,
    instagram: null,
    errors: []
  };

  try {
    // 2. Publish to Facebook: use 3-step `video_reels` API for 9:16 vertical Reels, `/videos` for landscape
    if (pageId && pageToken) {
      try {
        console.log(`[META] Publishing to Facebook Page (${pageId}) via ${isReel ? 'Facebook Reels (video_reels)' : 'Feed Video'}...`);
        let activePageToken = pageToken;
        try {
          const pageTokenRes = await fetch(`${GRAPH_API_BASE}/${pageId}?fields=access_token&access_token=${pageToken}`);
          const pageTokenData = await pageTokenRes.json();
          if (pageTokenData.access_token) {
            activePageToken = pageTokenData.access_token;
          }
        } catch (_) {}

        const cleanFbCaption = isReel
          ? formatSafeFbCaption(caption, title)
          : stripHtml(caption).replace(/subscribe/gi, 'Follow').replace(/சப்ஸ்கிரைப்/g, 'ஃபாலோ');

        let fbData = null;
        if (isReel) {
          try {
            fbData = await publishFacebookReel({
              pageId,
              activePageToken,
              publicVideoUrl,
              videoFilePath,
              title,
              description: cleanFbCaption,
            });
            console.log(`[META FB SUCCESS] Facebook Reel Published! Video ID: ${fbData.id}`);
            results.facebook = fbData;
          } catch (reelErr) {
            console.warn(`[META FB REEL WARN] video_reels failed (${reelErr.message}); falling back to /videos...`);
          }
        }

        if (!fbData) {
          const fbPayload = {
            file_url: publicVideoUrl,
            title,
            description: cleanFbCaption,
            thumb_offset: 2000,
            access_token: activePageToken,
          };
          const fbRes = await fetch(`${GRAPH_VIDEO_API_BASE}/${pageId}/videos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fbPayload),
          });
          fbData = await fbRes.json();
          if (fbData.error) {
            console.warn(`[META FB WARN] ${fbData.error.message}`);
            results.errors.push({ platform: 'facebook', error: fbData.error.message });
          } else {
            console.log(`[META FB SUCCESS] Facebook Video Published! Video ID: ${fbData.id}`);
            results.facebook = fbData;
          }
        }

        // Attach preferred cover thumbnail when supported
        if (fbData?.id && !fbData.error && thumbnailFilePath && fs.existsSync(thumbnailFilePath)) {
          try {
            console.log(`[META FB] Setting preferred custom cover thumbnail on video ${fbData.id}...`);
            const form = new FormData();
            const thumbBuf = fs.readFileSync(thumbnailFilePath);
            const ext = thumbnailFilePath.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
            form.append('source', new Blob([thumbBuf], { type: ext }), path.basename(thumbnailFilePath));
            form.append('is_preferred', 'true');
            form.append('access_token', activePageToken);

            const thumbRes = await fetch(`${GRAPH_API_BASE}/${fbData.id}/thumbnails`, {
              method: 'POST',
              body: form,
            });
            const thumbData = await thumbRes.json();
            if (thumbData.success || thumbData.id) {
              console.log(`[META FB SUCCESS] Facebook custom thumbnail attached (Thumbnail ID: ${thumbData.id || 'OK'})`);
            } else if (thumbData.error) {
              console.warn(`[META FB THUMB WARN] ${thumbData.error.message}`);
            }
          } catch (thumbErr) {
            console.warn(`[META FB THUMB ERROR] Could not attach custom thumbnail: ${thumbErr.message}`);
          }
        }
      } catch (err) {
        console.warn(`[META FB ERROR] ${err.message}`);
        results.errors.push({ platform: 'facebook', error: err.message });
      }
    }

  // 3. Publish to Instagram Reels (if 9:16 format)
  if (isReel && instaId) {
    try {
      const safeInstaCaption = formatSafeInstaCaption(caption, title);
      console.log(`[META] Step 1: Creating Instagram Reel Container for account ${instaId}...`);
      const reelPayload = {
        media_type: 'REELS',
        video_url: publicVideoUrl,
        caption: safeInstaCaption,
        share_to_feed: true,
        access_token: pageToken
      };
      if (publicCoverUrl) {
        reelPayload.cover_url = publicCoverUrl;
      }

      const containerRes = await fetch(`${GRAPH_API_BASE}/${instaId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reelPayload)
      });

      const containerData = await containerRes.json();
      if (containerData.error) {
        console.warn(`[META INSTA WARN] Container creation failed: ${containerData.error.message}`);
        results.errors.push({ platform: 'instagram', error: containerData.error.message });
      } else {
        const creationId = containerData.id;
        console.log(`[META INSTA] Container ID: ${creationId}. Polling Meta processing status...`);

        // Poll container status until FINISHED (up to 180s with progressive interval)
        let isReady = false;
        let attempts = 0;
        const maxAttempts = 25;
        while (!isReady && attempts < maxAttempts) {
          attempts++;
          const waitMs = attempts <= 5 ? 5000 : attempts <= 15 ? 7000 : 10000;
          await new Promise((r) => setTimeout(r, waitMs));
          const statusRes = await fetch(`${GRAPH_API_BASE}/${creationId}?fields=status_code&access_token=${pageToken}`);
          const statusData = await statusRes.json();
          const statusCode = statusData.status_code || '';
          console.log(`[META INSTA] Processing status (attempt ${attempts}/${maxAttempts}): ${statusCode}`);

          if (statusCode === 'FINISHED') {
            isReady = true;
          } else if (statusCode === 'ERROR') {
            throw new Error(`Meta processing error on container ${creationId}`);
          }
        }

        if (isReady) {
          console.log(`[META] Step 2: Publishing Instagram Reel ${creationId}...`);
          let publishData = {};
          for (let pubAttempt = 1; pubAttempt <= 2; pubAttempt++) {
            const publishRes = await fetch(`${GRAPH_API_BASE}/${instaId}/media_publish`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                creation_id: creationId,
                access_token: pageToken
              })
            });
            publishData = await publishRes.json();
            if (!publishData.error) break;
            if (pubAttempt === 1 && (publishData.error.code === 9007 || /not ready|processing/i.test(publishData.error.message || ''))) {
              console.warn(`[META INSTA RETRY] Media publish not ready yet (${publishData.error.message}). Retrying in 4s...`);
              await new Promise((r) => setTimeout(r, 4000));
              continue;
            }
            break;
          }

          if (publishData.error) {
            console.warn(`[META INSTA WARN] Publish failed: ${publishData.error.message}`);
            results.errors.push({ platform: 'instagram', error: publishData.error.message });
          } else {
            console.log(`[META INSTA SUCCESS] Instagram Reel Published! Media ID: ${publishData.id}`);
            results.instagram = publishData;
          }
        } else {
          const timeoutMsg = `Container ${creationId} did not reach FINISHED within ${maxAttempts} polling attempts`;
          console.warn(`[META INSTA WARN] ${timeoutMsg}`);
          results.errors.push({ platform: 'instagram', error: timeoutMsg });
        }
      }
    } catch (err) {
      console.warn(`[META INSTA ERROR] ${err.message}`);
      results.errors.push({ platform: 'instagram', error: err.message });
    }
  }
  } finally {
    // Clean up transit storage objects immediately once Meta ingestion is complete
    const transitFiles = [videoFileName, thumbFileName].filter(Boolean);
    if (transitFiles.length > 0) {
      console.log(`[META TRANSIT CLEANUP] Purging transit storage files: ${transitFiles.join(', ')}...`);
      if (useR2) {
        await deleteFromR2(transitFiles);
      } else {
        await deleteFromStorage(transitFiles);
      }
    }
  }

  console.log(`[META SUMMARY] Facebook=${results.facebook?.id || 'NONE'} | Instagram=${results.instagram?.id || 'NONE'} | Errors=${results.errors.length}`);
  if (results.errors.length > 0) {
    for (const err of results.errors) {
      console.warn(`[META ERROR DETAIL] ${err.platform}: ${err.error}`);
    }
  }

  return results;
}

/**
 * Normalizes YouTube + Meta publish results and fails loudly when an entire
 * live run fails (preventing quota-limit sentinels or failed Meta-only runs
 * from poisoning the R2 anti-duplication ledger).
 */
export function resolveAndValidatePublishResult({ ytRes = null, metaRes = null, metaOnly = false, youtubeOnly = false } = {}) {
  const youtubeVideoId =
    !metaOnly &&
    ytRes &&
    !ytRes.dryRun &&
    ytRes.videoId &&
    ytRes.videoId !== 'QUOTA_LIMIT_LOCAL_SUCCESS'
      ? ytRes.videoId
      : null;
  const youtubeUrl = youtubeVideoId ? (ytRes.videoUrl || `https://youtube.com/shorts/${youtubeVideoId}`) : null;
  const metaVideoId = youtubeOnly ? null : (metaRes?.facebook?.id || null);
  const metaReelId = youtubeOnly ? null : (metaRes?.instagram?.id || null);

  if (youtubeOnly && !youtubeVideoId) {
    throw new Error('YouTube-only broadcast failed to upload.');
  }
  if (!youtubeOnly && metaOnly && !metaVideoId && !metaReelId) {
    throw new Error('Meta-only broadcast failed on both Facebook and Instagram.');
  }
  if (!youtubeVideoId && !metaVideoId && !metaReelId) {
    throw new Error('Broadcast failed across all target platforms (YouTube, Facebook, Instagram).');
  }

  return { youtubeVideoId, youtubeUrl, metaVideoId, metaReelId };
}
