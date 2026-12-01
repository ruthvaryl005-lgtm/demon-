// app/api/auth/login/route.js
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — Authentication & Login API                     ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';

// Rate limiting and session stores (memory cache)
const rateLimitStore = new Map();
const sessionCache = new Map();
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 30; // seconds
const SESSION_DURATION = 7 * 24 * 60 * 60; // 7 days in seconds

// Initialize Supabase Admin Client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  }
);

// ─── UTILITY FUNCTIONS ───
function sanitizeEmail(email) {
  return email?.toLowerCase().trim();
}

function getClientIP(req) {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0] ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  ).trim();
}

function checkRateLimit(identifier) {
  const now = Date.now();
  const record = rateLimitStore.get(identifier);

  if (!record) {
    return { allowed: true, attempts: 0, remaining: MAX_LOGIN_ATTEMPTS };
  }

  if (record.lockedUntil && now < record.lockedUntil) {
    const waitSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, locked: true, waitSeconds, attempts: record.attempts };
  }

  if (record.resetAt && now >= record.resetAt) {
    rateLimitStore.delete(identifier);
    return { allowed: true, attempts: 0, remaining: MAX_LOGIN_ATTEMPTS };
  }

  return { allowed: true, attempts: record.attempts, remaining: MAX_LOGIN_ATTEMPTS - record.attempts };
}

function incrementAttempts(identifier) {
  const now = Date.now();
  const record = rateLimitStore.get(identifier) || {
    attempts: 0,
    firstAttempt: now,
    resetAt: now + LOCKOUT_DURATION * 1000,
    lockedUntil: null
  };

  record.attempts += 1;

  if (record.attempts >= MAX_LOGIN_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_DURATION * 1000;
  }

  rateLimitStore.set(identifier, record);
  return record;
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

async function generateSessionToken() {
  return crypto.randomUUID();
}

async function storeSession(userId, email, name, role, ip, userAgent) {
  const sessionToken = await generateSessionToken();
  const sessionId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_DURATION * 1000).toISOString();

  try {
    const { error } = await supabase
      .from('user_sessions')
      .insert({
        id: sessionId,
        user_id: userId,
        token: sessionToken,
        email,
        ip_address: ip,
        user_agent: userAgent,
        created_at: createdAt,
        expires_at: expiresAt,
        is_active: true,
        last_activity: createdAt
      });

    if (error) {
      console.error(`[${DEVELOPER_IDENTITY} API] Session storage error:`, error);
    }

    sessionCache.set(sessionToken, {
      userId,
      email,
      name,
      role,
      createdAt,
      expiresAt,
      ip,
      userAgent
    });

    return { sessionToken, sessionId };
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Store session error:`, err);
    return { sessionToken: await generateSessionToken(), sessionId: crypto.randomUUID() };
  }
}

// ─── MAIN POST HANDLER ───
export async function POST(req) {
  try {
    const contentType = req.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return NextResponse.json(
        { error: 'Content-Type must be application/json' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { email, password, rememberMe } = body;
    const email_normalized = sanitizeEmail(email);
    const clientIP = getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';

    // ─── VALIDATION ───
    if (!email_normalized || !password) {
      return NextResponse.json(
        { error: '📧 Email and password are required.' },
        { status: 400 }
      );
    }

    if (!validateEmail(email_normalized)) {
      return NextResponse.json(
        { error: '❌ Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: '🔐 Password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    // ─── RATE LIMITING ───
    const rateCheck = checkRateLimit(clientIP);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `⛔ Too many login attempts. Wait ${rateCheck.waitSeconds} seconds.`,
          locked: true,
          waitSeconds: rateCheck.waitSeconds
        },
        { status: 429 }
      );
    }

    // ─── CHECK USER EXISTS IN SUPABASE ───
    let userData = null;
    let userRole = 'user';
    let userName = email_normalized.split('@')[0];

    try {
      const { data: authUsers, error: authError } = await supabase
        .from('auth_users_view')
        .select('id, email, user_metadata')
        .eq('email', email_normalized)
        .limit(1);

      if (!authError && authUsers && authUsers.length > 0) {
        userData = authUsers[0];
        if (userData.user_metadata?.name) {
          userName = userData.user_metadata.name;
        }
        if (userData.user_metadata?.role) {
          userRole = userData.user_metadata.role;
        }
      }
    } catch (err) {
      console.error(`[${DEVELOPER_IDENTITY} API] Auth user lookup error:`, err);
    }

    if (!userData) {
      incrementAttempts(clientIP);
      const attempts = checkRateLimit(clientIP);

      return NextResponse.json(
        {
          error: '❌ Invalid email or password.',
          remaining: attempts.remaining,
          attempts: attempts.attempts
        },
        { status: 401 }
      );
    }

    // ─── VERIFY PASSWORD WITH SUPABASE ───
    try {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: email_normalized,
        password
      });

      if (signInError) {
        incrementAttempts(clientIP);
        const attempts = checkRateLimit(clientIP);

        return NextResponse.json(
          {
            error: `❌ Invalid credentials. ${attempts.remaining} attempt${attempts.remaining !== 1 ? 's' : ''} remaining.`,
            remaining: attempts.remaining,
            attempts: attempts.attempts,
            locked: attempts.remaining <= 0
          },
          { status: 401 }
        );
      }

      if (!signInData?.user) {
        throw new Error('Authentication successful but no user returned');
      }

      const userId = signInData.user.id;

      // Store session
      const { sessionToken, sessionId } = await storeSession(
        userId,
        email_normalized,
        userName,
        userRole,
        clientIP,
        userAgent
      );

      // Set HTTP-only cookies
      const cookieStore = await cookies();
      const maxAge = rememberMe ? 30 * 24 * 60 * 60 : SESSION_DURATION;

      cookieStore.set('nappier_session_token', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge
      });

      cookieStore.set('nappier_user_id', userId, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge
      });

      cookieStore.set('nappier_user_email', email_normalized, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge
      });

      // Clear rate limit on successful login
      rateLimitStore.delete(clientIP);

      // Log login activity
      try {
        await supabase
          .from('login_activity')
          .insert({
            user_id: userId,
            email: email_normalized,
            ip_address: clientIP,
            user_agent: userAgent,
            login_time: new Date().toISOString(),
            status: 'success'
          });
      } catch (logErr) {
        console.error(`[${DEVELOPER_IDENTITY} API] Activity logging error:`, logErr);
      }

      return NextResponse.json(
        {
          success: true,
          message: `✨ Welcome back, ${userName}!`,
          developer: DEVELOPER_IDENTITY,
          user: {
            id: userId,
            email: email_normalized,
            name: userName,
            role: userRole
          },
          sessionToken,
          sessionId
        },
        { status: 200 }
      );

    } catch (authErr) {
      console.error(`[${DEVELOPER_IDENTITY} API] Authentication error:`, authErr);
      incrementAttempts(clientIP);

      return NextResponse.json(
        { error: '⚠️ Authentication service error. Please try again.' },
        { status: 500 }
      );
    }

  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Login endpoint error:`, err);
    return NextResponse.json(
      { error: '🔴 Server error. Please try again later.' },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  return NextResponse.json(
    { error: 'Method not allowed', developer: DEVELOPER_IDENTITY },
    { status: 405 }
  );
}
