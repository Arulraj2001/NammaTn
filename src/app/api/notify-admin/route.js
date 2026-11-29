import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

import {
  notifyAdminContactMessage,
  notifyAdminCivicReport,
} from '@/lib/emailNotifier';

function isAllowedOrigin(request) {
  if (process.env.NODE_ENV !== 'production') return true;
  const origin = request.headers.get('origin') || '';
  const referer = request.headers.get('referer') || '';
  const allowed = ['https://vizhitn.in', 'https://www.vizhitn.in', 'http://localhost'];
  if (!origin && !referer) return false;
  return allowed.some(prefix => origin.startsWith(prefix) || referer.startsWith(prefix));
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { type, data } = body || {};

    if (!type || !data || typeof data !== 'object') {
      return NextResponse.json({ error: 'Missing type or data' }, { status: 400 });
    }

    const sanitized = Object.fromEntries(
      Object.entries(data)
        .slice(0, 12)
        .map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 1500) : v])
    );

    let result = { success: false };

    switch (type) {
      case 'contact_message':
        result = await notifyAdminContactMessage(sanitized);
        break;
      case 'civic_report':
        result = await notifyAdminCivicReport(sanitized);
        break;
      default:
        return NextResponse.json({ error: `Unknown event type: ${type}` }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('[API /api/notify-admin ERROR]:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
