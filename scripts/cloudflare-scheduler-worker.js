// scripts/cloudflare-scheduler-worker.js
// Copy-paste into Cloudflare Worker `vizhitn-scheduler` (`worker.js`).
// Runs every minute (`* * * * *`) and triggers GitHub `workflow_dispatch` at exact IST times:
//   - Max 2-3 high-retention Shorts/Reels per day (prevents YouTube Shorts flood suppression)
//   - All 4 daily WhatsApp Channel slots + daily TN Today article
const REPO = 'Arulraj2001/NammaTn';

function getIstParts(timestampMs) {
  const ist = new Date(timestampMs + 5.5 * 3600 * 1000);
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  return {
    hhmm: `${hh}:${mm}`,
    day: ist.getUTCDay(), // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  };
}

function getJobsForIst(hhmm, day) {
  const jobs = [];

  // ── INSTAGRAM + FACEBOOK GROWTH ENGINE (5 Reels/day, 0 YouTube uploads) ──

  // 1. 07:30 AM IST — Quiz Challenge #1: Easy Visual/Mass Tamil & India GK + 5s Timer + Reveal (IG + FB)
  if (hhmm === '07:30') {
    jobs.push(['autonomous-youtube-bot.yml', {
      pipeline_type: 'quiz-set-1',
      meta_only: 'true',
    }]);
  }

  // 2. 10:45 AM IST — Mon-Sat: Samacheer Box Fact | Sun: Weekly TN/Exam Current Affairs (<90s) (IG + FB)
  if (hhmm === '10:45') {
    const isSunday = day === 0;
    jobs.push(['autonomous-growth-reels-bot.yml', {
      pillar: isSunday ? 'current-affairs' : 'samacheer-box',
      meta_only: 'true',
      youtube_only: 'false',
      weekly: isSunday ? 'true' : 'false',
    }]);
  }

  // 3. 02:00 PM IST — 5-Sec Maths Shortcut + "Comment Answer!" Practice Q (IG + FB)
  if (hhmm === '14:00') {
    jobs.push(['autonomous-growth-reels-bot.yml', {
      pillar: 'maths-shortcut',
      meta_only: 'true',
      youtube_only: 'false',
      weekly: 'false',
    }]);
  }

  // 4. 05:30 PM IST — Quiz Challenge #2: Popular & Easy TNPSC 1-Mark + 5s Timer + Reveal (IG + FB)
  if (hhmm === '17:30') {
    jobs.push(['autonomous-youtube-bot.yml', {
      pipeline_type: 'quiz-challenge',
      meta_only: 'true',
    }]);
  }

  // 5. 08:45 PM IST — Quiz Challenge #3: Peak Night Easy/Well-Known TNPSC & Tamil GK + 5s Timer (IG + FB)
  if (hhmm === '20:45') {
    jobs.push(['autonomous-youtube-bot.yml', {
      pipeline_type: 'quiz-set-3',
      meta_only: 'true',
    }]);
  }

  // ── WEBSITE + WHATSAPP CHANNEL (Unchanged) ────────────────────────────────

  // Morning Civic Posts + WhatsApp Top 5 / Power / Rain Card (07:37 AM IST)
  if (hhmm === '07:37') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'morning' }]);
  }

  // TN Today Flagship Daily Article (07:45 AM IST)
  if (hhmm === '07:45') {
    jobs.push(['autonomous-tntoday-bot.yml', { pulse: 'auto' }]);
  }

  // Midday Civic Progress + WhatsApp Job Radar / Scheme Card (12:07 PM IST)
  if (hhmm === '12:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'midday' }]);
  }

  // Afternoon WhatsApp 1-Tap Native Poll (03:07 PM IST)
  if (hhmm === '15:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'poll' }]);
  }

  // Evening Civic Advance Power / Rain / Cyber Alert + WhatsApp (07:07 PM IST)
  if (hhmm === '19:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'evening' }]);
  }

  return jobs;
}

async function dispatchWorkflow(env, workflowFile, inputs) {
  const url = `https://api.github.com/repos/${REPO}/actions/workflows/${workflowFile}/dispatches`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'VizhiTN-Scheduler-Worker/2.0',
    },
    body: JSON.stringify({ ref: 'main', inputs }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error(`[DISPATCH FAIL] ${workflowFile}`, inputs, res.status, err);
  } else {
    console.log(`[DISPATCH OK] ${workflowFile}`, inputs);
  }
}

export default {
  async fetch() {
    const ist = getIstParts(Date.now());
    return Response.json({ ok: true, service: 'vizhitn-scheduler', version: '2.0', istTime: ist.hhmm });
  },

  async scheduled(controller, env, ctx) {
    if (!env.GITHUB_TOKEN) {
      console.error('[SCHEDULER ERROR] Missing GITHUB_TOKEN secret');
      return;
    }

    const { hhmm, day } = getIstParts(controller.scheduledTime || Date.now());
    const jobs = getJobsForIst(hhmm, day);
    if (jobs.length === 0) return;

    ctx.waitUntil(
      Promise.allSettled(jobs.map(([wf, inputs]) => dispatchWorkflow(env, wf, inputs)))
    );
  },
};
