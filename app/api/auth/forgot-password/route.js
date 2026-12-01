// app/api/auth/forgot-password/route.js - COMPLETED VERSION
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { NextResponse } from 'next/server';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — Password Reset API                             ║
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

// ─── EMAIL CONFIGURATION ───
let emailTransporter = null;

function getEmailTransporter() {
  if (emailTransporter) return emailTransporter;

  const emailService = process.env.EMAIL_SERVICE || 'gmail';
  
  try {
    if (emailService === 'gmail') {
      emailTransporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.GMAIL_USER,
          pass: process.env.GMAIL_PASSWORD
        }
      });
    } else if (emailService === 'sendgrid') {
      emailTransporter = nodemailer.createTransport({
        host: 'smtp.sendgrid.net',
        port: 587,
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY
        }
      });
    } else {
      emailTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        }
      });
    }
    
    emailTransporter.verify((error, success) => {
      if (error) {
        console.error(`[${DEVELOPER_IDENTITY} API] Email transporter error:`, error);
      } else {
        console.log(`✅ [${DEVELOPER_IDENTITY} API] Email transporter ready`);
      }
    });
    
  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Failed to create email transporter:`, error);
    return null;
  }

  return emailTransporter;
}

// ─── UTILITY FUNCTIONS ───
function sanitizeEmail(email) {
  return email?.toLowerCase().trim();
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

function getClientIP(req) {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0] ||
    req.headers.get('x-real-ip') ||
    req.headers.get('cf-connecting-ip') ||
    'unknown'
  ).trim();
}

async function findUserByEmail(email) {
  try {
    const { data: userData, error: userError } = await supabase.auth.admin.getUserByEmail(email);
    
    if (!userError && userData?.user) {
      return {
        id: userData.user.id,
        email: userData.user.email,
        user_metadata: userData.user.user_metadata
      };
    }
    
    const { data, error } = await supabase
      .from('users')
      .select('id, email, raw_user_meta_data as user_metadata')
      .eq('email', email)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error(`[${DEVELOPER_IDENTITY} API] User lookup error:`, error);
      return null;
    }

    return data || null;
    
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Find user error:`, err);
    return null;
  }
}

async function createPasswordResetToken(userId, email, ipAddress) {
  try {
    const token = generateResetToken();
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry

    const { error } = await supabase
      .from('password_reset_tokens')
      .insert({
        user_id: userId,
        email: email,
        token: hashedToken,
        ip_address: ipAddress,
        created_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        is_used: false
      });

    if (error) {
      console.log(`[${DEVELOPER_IDENTITY} API] Custom table not found, using Supabase Auth fallback...`);
      
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/update-password`,
      });
      
      if (resetError) throw resetError;
      
      return { token: 'supabase_reset', hashedToken: 'supabase', expiresAt };
    }

    return { token, hashedToken, expiresAt: expiresAt.toISOString() };
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Create reset token error:`, err);
    return null;
  }
}

async function sendPasswordResetEmail(email, userName, resetToken) {
  try {
    const transporter = getEmailTransporter();
    
    if (!transporter) {
      console.error(`[${DEVELOPER_IDENTITY} API] No email transporter available`);
      return false;
    }
    
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const resetUrl = resetToken === 'supabase_reset' 
      ? `${appUrl}/auth/update-password`
      : `${appUrl}/auth/reset-password?token=${resetToken}`;

    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.GMAIL_USER || 'noreply@nappier.ai',
      to: email,
      subject: '🔐 Password Reset Request - DEMON AI',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #07050a; color: #e0e0e0; margin: 0; padding: 20px; }
              .container { max-width: 560px; margin: 0 auto; background: #100b13; border-radius: 16px; border: 1px solid rgba(236, 72, 153, 0.2); overflow: hidden; }
              .header { text-align: center; padding: 32px 24px; background: linear-gradient(135deg, rgba(236, 72, 153, 0.1), rgba(147, 51, 234, 0.1)); border-bottom: 1px solid rgba(236, 72, 153, 0.2); }
              .title { font-size: 28px; font-weight: 700; color: #ffffff; }
              .highlight { color: #ec4899; }
              .content { padding: 32px 24px; }
              .greeting { font-size: 18px; font-weight: 600; margin-bottom: 16px; color: #ec4899; }
              .message { font-size: 15px; line-height: 1.6; margin-bottom: 24px; color: #c9d1d9; }
              .button-container { text-align: center; margin: 32px 0; }
              .reset-button { display: inline-block; padding: 14px 32px; background: linear-gradient(to right, #db2777, #9333ea); color: white; text-decoration: none; border-radius: 12px; font-weight: bold; }
              .footer { text-align: center; padding: 20px; font-size: 12px; color: #6b7280; border-top: 1px solid rgba(255, 255, 255, 0.05); }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="title">DEMON <span class="highlight">AI</span></div>
              </div>
              <div class="content">
                <div class="greeting">Hello ${userName || 'User'},</div>
                <div class="message">We received a request to reset your password. Click the button below to choose a new password. This link expires in 1 hour.</div>
                <div class="button-container">
                  <a href="${resetUrl}" class="reset-button" target="_blank">Reset Password</a>
                </div>
                <div class="message" style="font-size: 13px; color: #888;">If you didn't request this, you can safely ignore this email.</div>
              </div>
              <div class="footer">
                © 2026 DEMON AI · Developed by ${DEVELOPER_IDENTITY}
              </div>
            </div>
          </body>
        </html>
      `,
      text: `
DEMON AI - Password Reset Request

Hello ${userName || 'User'},

We received a request to reset your password.

Reset your password here:
${resetUrl}

This link expires in 1 hour.

If you didn't request this, please ignore this email.

---
© 2026 DEMON AI | Developed by ${DEVELOPER_IDENTITY}
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ [${DEVELOPER_IDENTITY} API] Password reset email sent:`, info.messageId);
    return true;
    
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] ❌ Email sending error:`, err);
    return false;
  }
}

async function logPasswordResetActivity(email, ipAddress, status, errorDetails = null) {
  try {
    const { error } = await supabase
      .from('password_reset_activity')
      .insert({
        email,
        ip_address: ipAddress,
        request_time: new Date().toISOString(),
        status,
        error_details: errorDetails
      });
      
    if (error && error.code !== '42P01') { 
      console.error(`[${DEVELOPER_IDENTITY} API] Activity logging error:`, error);
    }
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
    const { email } = body;
    const email_normalized = sanitizeEmail(email);
    const clientIP = getClientIP(req);

    // ─── VALIDATION ───
    if (!email_normalized) {
      return NextResponse.json(
        { success: false, error: 'Email address is required.' },
        { status: 400 }
      );
    }

    if (!validateEmail(email_normalized)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // --- TRIGGER PASSWORD RESET ---
    const { error } = await supabase.auth.resetPasswordForEmail(email_normalized, {
      redirectTo: `${req.headers.get("origin")}/auth/callback?next=/update-password`,
    });

    if (error) {
      console.error(`[${DEVELOPER_IDENTITY} API] Password reset error:`, error);
    }

    return NextResponse.json(
      { success: true, message: 'If an account with that email exists, a password reset link has been sent.' },
      { status: 200 }
    );
  } catch (err) {
    console.error(`[${DEVELOPER_IDENTITY} API] Forgot password endpoint error:`, err);
    return NextResponse.json(
      { success: false, error: '🔴 Server error. Please try again later.' },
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
