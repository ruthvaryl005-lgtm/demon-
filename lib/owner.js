// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Master Owner & Authorization Module             ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import { supabaseAdmin } from './supabase';

// ============================================================
// Master Owner Configuration
// ============================================================
// SECURITY: Use environment variables for credentials
// Store these in .env.local or Vercel secrets, NEVER hardcode
const MASTER_OWNER = {
  username: process.env.MASTER_OWNER_USERNAME || 'kathara',
  email: process.env.MASTER_OWNER_EMAIL || 'nappierbug@gmail.com',
  phone: process.env.OWNER_PHONE || '+254712345678',
  name: process.env.MASTER_OWNER_NAME || 'Kathara',
  role: 'MASTER_OWNER'
};

// ============================================================
// Owner Authentication
// ============================================================

/**
 * Verify master owner credentials
 */
export function verifyMasterOwner(username, password) {
  const inputUsername = username?.toLowerCase().trim();
  const masterUsername = MASTER_OWNER.username.toLowerCase().trim();
  const masterPassword = process.env.MASTER_OWNER_PASSWORD || '';
  
  if (!masterPassword) {
    console.error('❌ MASTER_OWNER_PASSWORD not configured in environment variables');
    return false;
  }

  return inputUsername === masterUsername && password === masterPassword;
}

/**
 * Check if a phone belongs to the owner (backup check)
 */
export function isOwnerByPhone(phone) {
  if (!MASTER_OWNER.phone) return false;
  const normalizedInput = phone?.replace(/\D/g, '') || '';
  const normalizedOwner = MASTER_OWNER.phone.replace(/\D/g, '');
  return normalizedInput === normalizedOwner;
}

/**
 * Check if user email is owner
 */
export function isOwnerByEmail(email) {
  if (!MASTER_OWNER.email) return false;
  return email?.toLowerCase().trim() === MASTER_OWNER.email.toLowerCase().trim();
}

/**
 * Check if user ID is owner (from profiles table)
 */
export async function isOwnerById(userId) {
  try {
    const { data } = await supabaseAdmin
      .from('profiles')
      .select('is_master_owner')
      .eq('id', userId)
      .single();
    
    return data?.is_master_owner || false;
  } catch {
    return false;
  }
}

/**
 * Auto-upgrade owner to premium with master privileges
 */
export async function autoUpgradeMasterOwner(userId, phone) {
  try {
    const { error } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: userId,
        email: MASTER_OWNER.email,
        phone: phone || MASTER_OWNER.phone,
        is_premium: true,
        is_master_owner: true,
        questions_remaining: 999999,
        total_questions_asked: 0,
        created_at: new Date().toISOString()
      }, {
        onConflict: 'id'
      });

    if (error) {
      console.error('Demon AI Owner upgrade error:', error);
      return false;
    }

    console.log(`⭐ Demon AI Master Owner activated: ${MASTER_OWNER.username}`);
    return true;
  } catch (error) {
    console.error('Demon AI Owner upgrade error:', error);
    return false;
  }
}

/**
 * Get owner info (safe for client)
 */
export function getMasterOwnerInfo() {
  return {
    username: MASTER_OWNER.username,
    name: MASTER_OWNER.name,
    role: MASTER_OWNER.role,
    email: MASTER_OWNER.email
  };
}

export { MASTER_OWNER };
