// scripts/youtube/engine/meta-cover-generator.mjs
/**
 * Generates dedicated 1080x1920 Center-Safe Cover Images for Instagram & Facebook Reels.
 * Instagram crops Reels covers to ~3:4 (center 1080x1350) on profile grids; keeping
 * bold high-contrast hook typography dead-center maximizes grid CTR and binge-clicks.
 */

import { renderHtmlToImage } from './frame-renderer.mjs';
import { getBrandLogoDataUri } from './brand-assets.mjs';

export function renderHighCtrMetaCover({
  outputPath,
  badgeText = 'TNPSC 1-MARK',
  headlineTa = '5 வினாடி சவால்!',
  subTa = 'பதில் கமெண்ட் பண்ணுங்க 👇',
  accentColor = '#FACC15',
  bgStart = '#0F172A',
  bgEnd = '#1E1B4B',
} = {}) {
  const brandLogoDataUri = getBrandLogoDataUri();
  const safeHeadline = String(headlineTa || '').replace(/\s+/g, ' ').trim().slice(0, 72);
  const safeSub = String(subTa || '').replace(/\s+/g, ' ').trim().slice(0, 72);

  const html = `<!DOCTYPE html>
<html lang="ta">
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1080px; height: 1920px;
      background: radial-gradient(circle at 50% 45%, ${bgEnd} 0%, ${bgStart} 72%, #020617 100%);
      font-family: 'Noto Sans Tamil', system-ui, sans-serif;
      color: #FFFFFF;
      display: flex; align-items: center; justify-content: center;
      overflow: hidden;
      position: relative;
    }
    .grid-lines {
      position: absolute; inset: 0;
      background-image: linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px);
      background-size: 56px 56px;
    }
    /* Safe center zone (fits completely inside IG 3:4 profile grid crop) */
    .safe-box {
      width: 940px;
      min-height: 820px;
      background: rgba(15, 23, 42, 0.92);
      border: 6px solid ${accentColor};
      border-radius: 44px;
      padding: 64px 54px;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; gap: 38px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65);
      z-index: 2;
    }
    .brand-row {
      display: inline-flex; align-items: center; gap: 16px;
      background: rgba(255,255,255,0.08); border: 2px solid rgba(255,255,255,0.2);
      border-radius: 999px; padding: 12px 30px;
    }
    .brand-logo { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; }
    .brand-txt { font-size: 28px; font-weight: 900; color: #F8FAFC; }
    .pill {
      background: ${accentColor}; color: #0F172A;
      font-size: 38px; font-weight: 900; letter-spacing: 1px;
      padding: 16px 42px; border-radius: 20px;
      box-shadow: 0 10px 28px rgba(250, 204, 21, 0.25);
    }
    .headline {
      font-size: 62px; font-weight: 900; line-height: 1.28; color: #FFFFFF;
      text-shadow: 0 6px 24px rgba(0,0,0,0.6);
    }
    .sub {
      font-size: 36px; font-weight: 800; color: ${accentColor};
      background: rgba(255,255,255,0.06); border: 2px solid rgba(255,255,255,0.16);
      padding: 18px 34px; border-radius: 20px; line-height: 1.35;
    }
  </style>
</head>
<body>
  <div class="grid-lines"></div>
  <div class="safe-box">
    <div class="brand-row">
      ${brandLogoDataUri ? `<img src="${brandLogoDataUri}" class="brand-logo" alt="VizhiTN">` : ''}
      <span class="brand-txt">விழி தமிழ்நாடு (@vizhi_tn)</span>
    </div>
    <div class="pill">${badgeText}</div>
    <div class="headline">${safeHeadline}</div>
    <div class="sub">${safeSub}</div>
  </div>
</body>
</html>`;

  renderHtmlToImage(html, outputPath, { width: 1080, height: 1920 });
  return outputPath;
}
