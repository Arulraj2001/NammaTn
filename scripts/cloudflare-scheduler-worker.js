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

  // 1. Civic Alert Short (07:03 AM IST) — skips cleanly when no fresh <24h alert exists in DB
  if (hhmm === '07:03') {
    jobs.push(['autonomous-youtube-bot.yml', { pipeline_type: 'civic-alert' }]);
  }

  // 2. Morning Growth Short (07:35 AM IST) — Current Affairs (Mon/Wed/Fri/Sun) or Welfare Scheme (Tue/Thu/Sat)
  if (hhmm === '07:35') {
    const isSchemeDay = [2, 4, 6].includes(day);
    jobs.push(['autonomous-growth-reels-bot.yml', {
      pillar: isSchemeDay ? 'scheme-guide' : 'current-affairs',
      meta_only: 'false',
    }]);
  }

  // 3. Morning Civic Posts + WhatsApp Top 5 / Power Card (07:37 AM IST)
  if (hhmm === '07:37') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'morning' }]);
  }

  // 4. TN Today Flagship Daily Article (07:45 AM IST)
  if (hhmm === '07:45') {
    jobs.push(['autonomous-tntoday-bot.yml', { pulse: 'auto' }]);
  }

  // 5. Midday Civic Progress + WhatsApp Job Radar / Bulletin (12:07 PM IST)
  if (hhmm === '12:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'midday' }]);
  }

  // 6. Midday Unified TNPSC Quiz Challenge + Countdown + Reveal Short (12:30 PM IST)
  if (hhmm === '12:30') {
    jobs.push(['autonomous-youtube-bot.yml', { pipeline_type: 'quiz-challenge' }]);
  }

  // 7. Afternoon WhatsApp 1-Tap Native Poll (03:07 PM IST)
  if (hhmm === '15:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'poll' }]);
  }

  // 8. Evening Skill Short (06:30 PM IST) — Maths (Mon/Thu), Podhu Tamil (Tue/Fri), Live Job (Wed/Sat), Maths Meta-only (Sun)
  if (hhmm === '18:30') {
    let pillar = 'maths-shortcut';
    let metaOnly = 'false';
    if (day === 2 || day === 5) pillar = 'tamil-shortcut';
    else if (day === 3 || day === 6) pillar = 'live-job';
    else if (day === 0) metaOnly = 'true';

    jobs.push(['autonomous-growth-reels-bot.yml', {
      pillar,
      meta_only: metaOnly,
    }]);
  }

  // 9. Evening Civic Advance Power / Cyber Alert + WhatsApp (07:07 PM IST)
  if (hhmm === '19:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'evening' }]);
  }

  // 10. Student Strategy / Mindset Short — Wed & Sun only (08:30 PM IST)
  if (hhmm === '20:30' && (day === 0 || day === 3)) {
    jobs.push(['autonomous-mindset-bot.yml', { slot: 'evening', meta_only: 'false' }]);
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
