import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const WORKFLOW_MAP = {
  civic: 'autonomous-civic-bot.yml',
  tntoday: 'autonomous-tntoday-bot.yml',
  watchdog: 'autonomous-watchdog.yml',
  youtube: 'autonomous-youtube-bot.yml',
  growth: 'autonomous-growth-reels-bot.yml',
  mindset: 'autonomous-mindset-bot.yml',
  'youtube-rights': 'autonomous-youtube-bot.yml',
  'youtube-shorts': 'autonomous-youtube-bot.yml',
};

const REPO_OWNER = 'Arulraj2001';
const REPO_NAME = 'NammaTn';

function isAuthorized(request) {
  const secret = process.env.AUTO_PUBLISH_SECRET;
  // This endpoint can dispatch publishing workflows. Fail closed when its
  // deployment secret is absent rather than allowing anonymous execution.
  if (!secret) return false;

  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get('secret');
  if (querySecret === secret) return true;

  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ') && authHeader.slice(7).trim() === secret) {
    return true;
  }

  return false;
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed. Use POST.' }, { status: 405 });
}

export async function POST(request) {
  return handleTrigger(request);
}

async function handleTrigger(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid secret token' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const { searchParams } = new URL(request.url);
  const botKey = String(searchParams.get('bot') || body.bot || 'civic').toLowerCase();
  const workflowFile = WORKFLOW_MAP[botKey];

  if (!workflowFile) {
    return NextResponse.json({
      error: `Invalid bot identifier: "${botKey}". Allowed: ${Object.keys(WORKFLOW_MAP).join(', ')}`,
    }, { status: 400 });
  }

  const githubToken = process.env.GITHUB_TOKEN || process.env.GH_PAT;

  if (!githubToken) {
    return NextResponse.json({
      status: 'notice',
      bot: botKey,
      workflow: workflowFile,
      message: 'Workflow identified, but GITHUB_TOKEN is not set in web environment. Configure GITHUB_TOKEN to trigger GitHub Actions runner instantaneously via API.',
    });
  }

  const slot = searchParams.get('slot') || body.slot || null;
  const pulse = searchParams.get('pulse') || body.pulse || slot || null;
  const pillar = searchParams.get('pillar') || body.pillar || slot || null;
  const metaOnlyParam = searchParams.get('meta_only') ?? body.meta_only ?? null;
  const explicitPipeline =
    searchParams.get('pipeline') ||
    body.pipeline ||
    slot ||
    (botKey === 'youtube-rights' ? 'rights-shorts' :
     botKey === 'youtube-shorts' ? 'civic-alert' : null);

  const inputs = {};
  if (workflowFile === 'autonomous-civic-bot.yml' || workflowFile === 'autonomous-tntoday-bot.yml') {
    if (pulse) inputs.pulse = String(pulse);
  } else if (workflowFile === 'autonomous-youtube-bot.yml') {
    if (explicitPipeline) inputs.pipeline_type = String(explicitPipeline);
  } else if (workflowFile === 'autonomous-mindset-bot.yml') {
    if (slot) inputs.slot = String(slot);
    if (metaOnlyParam !== null && metaOnlyParam !== undefined && metaOnlyParam !== '') {
      inputs.meta_only = String(metaOnlyParam) === 'true' ? 'true' : 'false';
    }
  } else if (workflowFile === 'autonomous-watchdog.yml') {
    const win = searchParams.get('window') || body.window || slot;
    if (win) inputs.window = String(win);
  } else if (workflowFile === 'autonomous-growth-reels-bot.yml') {
    if (pillar) inputs.pillar = String(pillar);
    if (metaOnlyParam !== null && metaOnlyParam !== undefined && metaOnlyParam !== '') {
      inputs.meta_only = String(metaOnlyParam) === 'true' ? 'true' : 'false';
    }
  }

  try {
    const dispatchUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/workflows/${workflowFile}/dispatches`;
    const dispatchPayload = { ref: 'main' };
    if (Object.keys(inputs).length > 0) {
      dispatchPayload.inputs = inputs;
    }

    const ghRes = await fetch(dispatchUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${githubToken}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'VizhiTN-CronTrigger/1.0',
      },
      body: JSON.stringify(dispatchPayload),
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      return NextResponse.json({
        error: `GitHub API error: ${ghRes.status} ${errText}`,
      }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      bot: botKey,
      workflow: workflowFile,
      inputs,
      dispatched_at: new Date().toISOString(),
      message: `Triggered ${workflowFile} on main branch. GitHub runner will start in ~5 seconds.`,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
