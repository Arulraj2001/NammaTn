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

  // 1. Morning Quiz Set 1 (07:35 AM IST): Mass Tamil/India GK + Visual Guess + 5s Timer + Reveal
  if (hhmm === '07:35') {
    jobs.push(['autonomous-youtube-bot.yml', {
      pipeline_type: 'quiz-set-1',
    }]);
  }

  // 2. Morning Civic Posts + WhatsApp Top 5 / Power / Rain Card (07:37 AM IST)
  if (hhmm === '07:37') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'morning' }]);
  }

  // 3. TN Today Flagship Daily Article (07:45 AM IST)
  if (hhmm === '07:45') {
    jobs.push(['autonomous-tntoday-bot.yml', { pulse: 'auto' }]);
  }

  // 4. Midday Civic Progress + WhatsApp Job Radar / Scheme Card (12:07 PM IST)
  if (hhmm === '12:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'midday' }]);
  }

  // 5. Afternoon Viral Growth Short (12:30 PM IST): Spoken Tamil Human Psychology & Mind Tricks
  if (hhmm === '12:30') {
    jobs.push(['autonomous-growth-reels-bot.yml', {
      pillar: 'psychology-facts',
      meta_only: 'false',
    }]);
  }

  // 6. Afternoon WhatsApp 1-Tap Native Poll (03:07 PM IST)
  if (hhmm === '15:07') {
    jobs.push(['autonomous-civic-bot.yml', { pulse: 'poll' }]);
  }

  // 7. Evening Quiz Set 2 (06:30 PM IST): Pure TNPSC High-Yield 1-Mark + 5s Timer + Reveal
  if (hhmm === '18:30') {
    jobs.push(['autonomous-youtube-bot.yml', {
      pipeline_type: 'quiz-challenge',
    }]);
  }

  // 8. Evening Civic Advance Power / Rain / Cyber Alert + WhatsApp (07:07 PM IST)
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
