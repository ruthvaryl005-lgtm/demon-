// app/api/auth/reset-password/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — Password Reset & Verification API              ║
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

// GET - Verify reset token
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { valid: false, error: 'Token is required' },
        { status: 400 }
      );
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const { data, error } = await supabase
      .from('password_reset_tokens')
      .select('*')
      .eq('token', hashedToken)
      .maybeSingle();

    if (error || !data) {
      console.log(`[${DEVELOPER_IDENTITY} API] Token lookup error:`, error || 'No token found');
      return NextResponse.json(
        { valid: false, error: 'Invalid or expired token' },
        { status: 400 }
      );
    }

    // Check if token is expired (1 hour)
    const tokenAge = Date.now() - new Date(data.created_at).getTime();
    const isExpired = tokenAge > 3600000;

    if (isExpired) {
      return NextResponse.json(
        { valid: false, error: 'Token has expired' },
        { status: 400 }
      );
    }

    if (data.is_used) {
      return NextResponse.json(
        { valid: false, error: 'Token has already been used' },
        { status: 400 }
      );
    }

    return NextResponse.json({ 
      valid: true, 
      email: data.email, 
      developer: DEVELOPER_IDENTITY 
    });
    
  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Token verification error:`, error);
    return NextResponse.json(
      { valid: false, error: 'Verification failed' },
      { status: 500 }
    );
  }
}

// POST - Reset password
export async function POST(request) {
  try {
    const { token, new_password, confirm_password } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    if (!new_password) {
      return NextResponse.json(
        { error: 'New password is required' },
        { status: 400 }
      );
    }

    if (new_password !== confirm_password) {
      return NextResponse.json(
        { error: 'Passwords do not match' },
        { status: 400 }
      );
    }

    if (new_password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const { data: tokenData, error: tokenError } = await supabase
      .from('password_reset_tokens')
      .select('*')
      .eq('token', hashedToken)
      .maybeSingle();

    if (tokenError || !tokenData) {
      console.error(`[${DEVELOPER_IDENTITY} API] Token lookup error:`, tokenError);
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 400 }
      );
    }

    const tokenAge = Date.now() - new Date(tokenData.created_at).getTime();
    const isExpired = tokenAge > 3600000;

    if (isExpired) {
      return NextResponse.json(
        { error: 'Token has expired. Please request a new password reset.' },
        { status: 400 }
      );
    }

    if (tokenData.is_used) {
      return NextResponse.json(
        { error: 'This token has already been used' },
        { status: 400 }
      );
    }

    let updateError = null;
    
    try {
      const { error: adminError } = await supabase.auth.admin.updateUserById(
        tokenData.user_id,
        { password: new_password }
      );
      
      if (adminError) {
        console.error(`[${DEVELOPER_IDENTITY} API] Admin update error:`, adminError);
        updateError = adminError;
      }
    } catch (updateAttemptError) {
      console.error(`[${DEVELOPER_IDENTITY} API] Password update attempt error:`, updateAttemptError);
      updateError = updateAttemptError;
    }

    if (updateError) {
      return NextResponse.json(
        { error: 'Failed to update password. Please try again.' },
        { status: 500 }
      );
    }

    // Mark token as used
    const { error: updateTokenError } = await supabase
      .from('password_reset_tokens')
      .update({
        is_used: true,
        used_at: new Date().toISOString()
      })
      .eq('id', tokenData.id);

    if (updateTokenError) {
      console.error(`[${DEVELOPER_IDENTITY} API] Token update error:`, updateTokenError);
    }

    console.log(`✅ [${DEVELOPER_IDENTITY}] Password successfully reset for user ID: ${tokenData.user_id}`);

    return NextResponse.json({
      success: true,
      message: 'Password reset successfully! Redirecting to login...',
      developer: DEVELOPER_IDENTITY
    });
    
  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Reset password error:`, error);
    return NextResponse.json(
      { error: error.message || 'Failed to reset password' },
      { status: 500 }
    );
  }
}
