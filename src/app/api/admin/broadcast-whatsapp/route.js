import { NextResponse } from 'next/server';
import { isAdminAuthorized } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!(await isAdminAuthorized(request))) {
    return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const { title, summary, url, category = 'news', urgency = 'normal', district = '', helpline = '' } = body;

    if (!title || !url) {
      return NextResponse.json(
        { error: 'Missing required fields: title and url are mandatory.' },
        { status: 400 }
      );
    }

    console.log(`[API /admin/broadcast-whatsapp] Request received for "${title}"`);

    const githubToken = process.env.GITHUB_TOKEN || process.env.GH_PAT;
    if (githubToken) {
      const ghRes = await fetch(
        'https://api.github.com/repos/Arulraj2001/NammaTn/actions/workflows/autonomous-civic-bot.yml/dispatches',
        {
          method: 'POST',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${githubToken}`,
            'User-Agent': 'VizhiTN-Admin-Panel',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ ref: 'main', inputs: { pulse: 'auto' } }),
        }
      );
      if (ghRes.ok) {
        return NextResponse.json({
          success: true,
          dispatchedToWorker: true,
          timestamp: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json(
      { error: 'WhatsApp broadcasting runs via background GitHub Actions workers (configure GITHUB_TOKEN to trigger remotely).' },
      { status: 501 }
    );
  } catch (err) {
    console.error('[API /admin/broadcast-whatsapp] Error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error while broadcasting to WhatsApp' },
      { status: 500 }
    );
  }
}
