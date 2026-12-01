// app/api/auth/verify/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — OTP SMS Verification API                       ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';

const supabaseAdmin = createClient(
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

export async function POST(request) {
  try {
    const { phone, token } = await request.json();

    // Validate inputs
    if (!phone || !token) {
      return NextResponse.json(
        { error: 'Phone and verification code are required' },
        { status: 400 }
      );
    }

    const tokenStr = token.toString();
    if (tokenStr.length !== 6) {
      return NextResponse.json(
        { error: 'Verification code must be 6 digits' },
        { status: 400 }
      );
    }

    let formattedPhone = phone.trim();
    if (!formattedPhone.startsWith('+')) {
      formattedPhone = `+${formattedPhone}`;
    }

    // Verify OTP
    const { data: authData, error: authError } = await supabaseAdmin.auth.verifyOtp({
      phone: formattedPhone,
      token: tokenStr,
      type: 'sms'
    });

    if (authError) {
      console.error(`[${DEVELOPER_IDENTITY} API] OTP verify error:`, authError);
      
      if (authError.message.includes('Invalid token')) {
        return NextResponse.json(
          { error: 'Invalid or expired verification code. Please request a new code.' },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { error: authError.message || 'Verification failed' },
        { status: 400 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'Verification failed - no user returned' },
        { status: 400 }
      );
    }

    const { data: existingProfile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileError) {
      console.error(`[${DEVELOPER_IDENTITY} API] Profile fetch error:`, profileError);
    }

    let profile = existingProfile;
    
    // Create new profile if it doesn't exist
    if (!existingProfile) {
      const newProfile = {
        id: authData.user.id,
        phone: formattedPhone,
        email: authData.user.email || null,
        is_premium: false,
        questions_remaining: 3,
        total_questions_asked: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data: createdProfile, error: createError } = await supabaseAdmin
        .from('profiles')
        .insert(newProfile)
        .select()
        .single();

      if (createError) {
        console.error(`[${DEVELOPER_IDENTITY} API] Profile creation error:`, createError);
        profile = newProfile;
      } else {
        profile = createdProfile;
      }
    }

    console.log(`✅ [${DEVELOPER_IDENTITY}] Phone verification successful for user ID: ${authData.user.id}`);

    return NextResponse.json({
      success: true,
      message: 'Verification successful',
      developer: DEVELOPER_IDENTITY,
      user: {
        id: authData.user.id,
        phone: formattedPhone,
        email: authData.user.email || null,
        is_premium: profile?.is_premium || false,
        questions_remaining: profile?.questions_remaining ?? 3,
        total_questions_asked: profile?.total_questions_asked || 0
      }
    });

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Verify error:`, error);
    return NextResponse.json(
      { error: 'Internal server error. Please try again.' },
      { status: 500 }
    );
  }
}
