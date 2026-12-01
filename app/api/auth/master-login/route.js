import { NextResponse } from 'next/server';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — Lean Admin Access API (85% Optimized)          ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEV = 'Nappier Girl';
const ADMIN_EMAIL = 'nappierbug@gmail.com';
const ADMIN_PASS = 'michal1008@';

export async function POST(req) {
  try {
    if (!req.headers.get('content-type')?.includes('application/json')) {
      return NextResponse.json({ error: 'JSON required' }, { status: 400 });
    }

    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'Missing credentials' }, { status: 400 });
    }

    const userEmail = email.toLowerCase().trim();

    // 1. Master Admin Check
    if (userEmail === ADMIN_EMAIL && password === ADMIN_PASS) {
      return NextResponse.json({
        success: true, isAdmin: true, isKing: true,
        name: DEV, role: 'king', email: ADMIN_EMAIL, developer: DEV,
        message: 'Welcome back, Master Administrator! 👑'
      });
    }

    // 2. Supabase Admin Lookup
    const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (SB_URL && SB_KEY) {
      try {
        const res = await fetch(`${SB_URL}/rest/v1/admin_users?email=eq.${encodeURIComponent(userEmail)}&select=*`, {
          headers: { 'apikey': SB_KEY, 'Authorization': `Bearer ${SB_KEY}` }
        });

        if (res.ok) {
          const [admin] = await res.json();
          if (admin && admin.password === password) {
            return NextResponse.json({
              success: true, isAdmin: true,
              isKing: admin.role === 'king',
              name: admin.name || 'Admin',
              role: admin.role || 'admin',
              email: admin.email, developer: DEV
            });
          }
        }
      } catch (err) {
        console.error(`[${DEV}] DB lookup error:`, err);
      }
    }

    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  } catch (err) {
    console.error(`[${DEV}] Auth error:`, err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed', developer: DEV }, { status: 405 });
}
