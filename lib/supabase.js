// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Supabase Client & Database Module             ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { createClient } from '@supabase/supabase-js';

// ============================================================
// Supabase Configuration
// ============================================================

// Environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// ============================================================
// Build-time safe validation (no throws during build)
// ============================================================
if (typeof window === 'undefined' && process.env.NODE_ENV === 'production') {
  // Server-side only: Log warnings in production
  if (!supabaseUrl) {
    console.warn(
      '⚠️ Missing NEXT_PUBLIC_SUPABASE_URL. ' +
      'Add it to your Vercel environment variables.'
    );
  }
  
  if (!supabaseAnonKey) {
    console.warn(
      '⚠️ Missing NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Add it to your Vercel environment variables.'
    );
  }
}

// ============================================================
// Public Client (Client-side operations)
// Used in React components and pages
// Limited permissions defined by RLS policies
// ============================================================
let supabase = null;

try {
  if (supabaseUrl && supabaseAnonKey) {
    supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,           // Keep user logged in
        autoRefreshToken: true,         // Refresh token automatically
        detectSessionInUrl: true,       // Detect OAuth tokens in URL
        storageKey: 'demon-auth',       // Custom storage key
        storage: typeof window !== 'undefined' ? window.localStorage : undefined
      },
      global: {
        headers: {
          'x-app-name': 'demon-ai',
          'x-app-version': '1.0.0'
        }
      },
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    });
  } else {
    console.error('❌ Demon AI Supabase credentials not configured. Check environment variables.');
  }
} catch (error) {
  console.error('Failed to initialize Demon AI Supabase client:', error);
}

// ============================================================
// Admin Client (Server-side operations)
// Used ONLY in API routes (app/api/**)
// Full access to database, bypasses RLS
// NEVER expose this to the client
// ============================================================
let supabaseAdmin = null;

if (supabaseUrl && supabaseServiceKey) {
  try {
    supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      },
      global: {
        headers: {
          'x-app-name': 'demon-ai-admin',
          'x-app-version': '1.0.0'
        }
      }
    });
  } catch (error) {
    console.error('Failed to initialize Demon AI Supabase admin client:', error);
  }
} else if (typeof window === 'undefined' && process.env.NODE_ENV === 'development') {
  console.warn(
    '⚠️ SUPABASE_SERVICE_ROLE_KEY not set. ' +
    'Admin operations (like approving premium operators) will fail. ' +
    'Add it to your .env.local file for local development.'
  );
}

export { supabase, supabaseAdmin };
