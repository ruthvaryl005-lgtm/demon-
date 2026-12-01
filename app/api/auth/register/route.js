import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — User Registration API                          ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';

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

function sanitizeName(name) {
  return name?.trim().slice(0, 100);
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePassword(password) {
  if (!password || password.length < 8) return false;
  if (!/[a-z]/.test(password)) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[0-9]/.test(password)) return false;
  return true;
}

function calculatePasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score++;
  return Math.min(score, 5);
}

function getClientIP(req) {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0] ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  ).trim();
}

async function checkEmailExists(email) {
  try {
    const { data, error } = await supabase
      .from('auth_users_view')
      .select('id, email')
      .eq('email', email)
      .limit(1);

    if (error) {
      console.error(`[${DEVELOPER_IDENTITY} API] Email check error:`, error);
      return false;
    }

    return data && data.length > 0;
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Email existence check failed:`, err);
    return false;
  }
}

async function storeUserProfile(userId, email, fullName, metadata = {}) {
  try {
    const { error } = await supabase
      .from('user_profiles')
      .upsert({
        user_id: userId,
        email,
        full_name: fullName,
        display_name: fullName.split(' ')[0],
        avatar_url: null,
        bio: null,
        metadata,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true
      }, {
        onConflict: 'user_id'
      });

    if (error) {
      console.error(`[${DEVELOPER_IDENTITY} API] Profile storage error:`, error);
      return false;
    }

    return true;
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Store profile error:`, err);
    return false;
  }
}

async function storeRegistrationActivity(userId, email, ip, userAgent, status) {
  try {
    await supabase
      .from('registration_activity')
      .insert({
        user_id: userId,
        email,
        ip_address: ip,
        user_agent: userAgent,
        registration_time: new Date().toISOString(),
        status
      });
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Activity logging error:`, err);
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
    const { email, password, full_name } = body;
    const email_normalized = sanitizeEmail(email);
    const name_sanitized = sanitizeName(full_name);
    const clientIP = getClientIP(req);
    const userAgent = req.headers.get('user-agent') || 'unknown';

    // ─── VALIDATION ───
    if (!email_normalized || !password || !name_sanitized) {
      return NextResponse.json(
        { 
          error: '📝 All fields (email, password, name) are required.',
          fields: {
            email: !email_normalized ? 'Email is required' : null,
            password: !password ? 'Password is required' : null,
            full_name: !name_sanitized ? 'Full name is required' : null
          }
        },
        { status: 400 }
      );
    }

    if (!validateEmail(email_normalized)) {
      return NextResponse.json(
        { error: '❌ Please enter a valid email address (e.g., user@example.com).' },
        { status: 400 }
      );
    }

    if (!validatePassword(password)) {
      return NextResponse.json(
        {
          error: '🔐 Password must be at least 8 characters with uppercase, lowercase, and numbers.',
          requirements: {
            minLength: password.length >= 8,
            hasUppercase: /[A-Z]/.test(password),
            hasLowercase: /[a-z]/.test(password),
            hasNumbers: /[0-9]/.test(password),
            strength: calculatePasswordStrength(password)
          }
        },
        { status: 400 }
      );
    }

    if (name_sanitized.length < 2) {
      return NextResponse.json(
        { error: '👤 Name must be at least 2 characters.' },
        { status: 400 }
      );
    }

    // ─── CHECK IF EMAIL EXISTS ───
    const emailExists = await checkEmailExists(email_normalized);
    if (emailExists) {
      await storeRegistrationActivity(null, email_normalized, clientIP, userAgent, 'failed_email_exists');
      return NextResponse.json(
        { 
          error: '📧 This email is already registered. Please sign in or use a different email.',
          suggestion: 'login'
        },
        { status: 409 }
      );
    }

    // ─── CREATE USER IN SUPABASE AUTH ───
    try {
      const { data: createData, error: createError } = await supabase.auth.admin.createUser({
        email: email_normalized,
        password,
        email_confirm: true,
        user_metadata: {
          name: name_sanitized,
          role: 'user',
          registration_ip: clientIP,
          registration_date: new Date().toISOString()
        }
      });

      if (createError) {
        console.error(`[${DEVELOPER_IDENTITY} API] User creation error:`, createError);
        await storeRegistrationActivity(null, email_normalized, clientIP, userAgent, 'failed_auth_error');

        if (createError.message?.includes('already exists')) {
          return NextResponse.json(
            { 
              error: '📧 Account with this email already exists. Please sign in.',
              suggestion: 'login'
            },
            { status: 409 }
          );
        }

        return NextResponse.json(
          { error: '❌ Registration failed. Please try again.' },
          { status: 400 }
        );
      }

      if (!createData?.user) {
        throw new Error('User created but no user object returned');
      }

      const userId = createData.user.id;

      // ─── STORE USER PROFILE IN DATABASE ───
      const profileStored = await storeUserProfile(
        userId,
        email_normalized,
        name_sanitized,
        {
          registration_ip: clientIP,
          registration_time: new Date().toISOString(),
          status: 'active'
        }
      );

      if (!profileStored) {
        console.warn(`[${DEVELOPER_IDENTITY} API] Profile storage failed but user was created`);
      }

      // ─── LOG REGISTRATION ACTIVITY ───
      await storeRegistrationActivity(userId, email_normalized, clientIP, userAgent, 'success');
      console.log(`✅ [${DEVELOPER_IDENTITY}] New user registered successfully: ${email_normalized}`);

      // ─── AUTO-LOGIN AFTER REGISTRATION ───
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.signInWithPassword({
          email: email_normalized,
          password
        });

        if (sessionError) {
          console.error(`[${DEVELOPER_IDENTITY} API] Auto-login error:`, sessionError);
        } else if (sessionData?.user) {
          const cookieStore = await cookies();

          cookieStore.set('nappier_session_token', crypto.randomUUID(), {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            
            path: '/',
            maxAge: 7 * 24 * 60 * 60
          });

          cookieStore.set('nappier_user_id', userId, {
            httpOnly: false,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 7 * 24 * 60 * 60
          });

          cookieStore.set('nappier_user_email', email_normalized, {
            httpOnly: false,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 7 * 24 * 60 * 60
          });
        }
      } catch (autoLoginErr) {
        console.error(`[${DEVELOPER_IDENTITY} API] Auto-login failed:`, autoLoginErr);
      }

      return NextResponse.json(
        {
          success: true,
          message: `✨ Account created successfully! Welcome, ${name_sanitized.split(' ')[0]}!`,
          user: {
            id: userId,
            email: email_normalized,
            name: name_sanitized,
            role: 'user'
          },
          redirect: '/chat'
        },
        { status: 201 }
      );

    } catch (authErr) {
      console.error(`[${DEVELOPER_IDENTITY} API] Supabase auth error:`, authErr);
      await storeRegistrationActivity(null, email_normalized, clientIP, userAgent, 'failed_exception');

      return NextResponse.json(
        { error: '⚠️ An unexpected error occurred. Please try again.' },
        { status: 500 }
      );
    }

  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Registration endpoint error:`, err);
    return NextResponse.json(
      { error: '🔴 Server error. Please try again later.' },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
