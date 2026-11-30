// scripts/youtube/engine/engagement-badges.mjs
// Generates crisp transparent 2D engagement CTA sticker PNGs:
// - YouTube Shorts: 👍 Like + 🔔 Subscribe
// - Instagram & Facebook Reels: ❤️ Like + ➕ Follow + 📤 Share

import fs from 'fs';
import path from 'path';
import { renderHtmlToImage } from './frame-renderer.mjs';

const BADGES_DIR = path.resolve('scripts/youtube/assets/stickman/badges');

function buildBadgeStripHtml(pillsHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100%; height: 100%;
      background: transparent !important;
      display: flex; align-items: center; justify-content: center; gap: 14px;
      font-family: 'Noto Sans Tamil', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      overflow: hidden;
    }
    .pill {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 14px 26px; border-radius: 999px;
      font-size: 28px; font-weight: 900; letter-spacing: 0.3px;
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.28);
      border: 3px solid rgba(255, 255, 255, 0.92);
      white-space: nowrap;
    }
    .pill-like-yt { background: #FFFFFF; color: #0F172A; }
    .pill-sub-yt { background: linear-gradient(135deg, #EF4444, #DC2626); color: #FFFFFF; }
    .pill-like-ig { background: #FFFFFF; color: #E11D48; }
    .pill-follow-ig { background: linear-gradient(135deg, #2563EB, #7C3AED); color: #FFFFFF; }
    .pill-share-ig { background: #0F172A; color: #FDE047; }
    .ico { font-size: 30px; line-height: 1; }
  </style>
</head>
<body>
  ${pillsHtml}
</body>
</html>`;
}

/**
 * Ensures `yt-like-subscribe.png` and `meta-like-follow-share.png` exist on disk.
 * @returns {{ ytBadgePath: string, metaBadgePath: string }}
 */
export function ensureEngagementBadgesExist() {
  if (!fs.existsSync(BADGES_DIR)) fs.mkdirSync(BADGES_DIR, { recursive: true });

  const ytBadgePath = path.join(BADGES_DIR, 'yt-like-subscribe.png');
  const metaBadgePath = path.join(BADGES_DIR, 'meta-like-follow-share.png');

  if (!fs.existsSync(ytBadgePath) || fs.statSync(ytBadgePath).size < 1000) {
    const html = buildBadgeStripHtml(`
      <div class="pill pill-like-yt"><span class="ico">👍</span><span>LIKE</span></div>
      <div class="pill pill-sub-yt"><span class="ico">🔔</span><span>SUBSCRIBE</span></div>
    `);
    renderHtmlToImage(html, ytBadgePath, { width: 540, height: 112 });
  }

  if (!fs.existsSync(metaBadgePath) || fs.statSync(metaBadgePath).size < 1000) {
    const html = buildBadgeStripHtml(`
      <div class="pill pill-like-ig"><span class="ico">❤️</span><span>LIKE</span></div>
      <div class="pill pill-follow-ig"><span class="ico">➕</span><span>FOLLOW</span></div>
      <div class="pill pill-share-ig"><span class="ico">📤</span><span>SHARE</span></div>
    `);
    renderHtmlToImage(html, metaBadgePath, { width: 690, height: 112 });
  }

  return { ytBadgePath, metaBadgePath };
}
