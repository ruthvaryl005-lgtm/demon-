// app/api/user/route.js
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — User Profile & Administration API              ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';

// GET - Get user profile
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', developer: DEVELOPER_IDENTITY },
        { status: 400 }
      );
    }

    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'User not found', developer: DEVELOPER_IDENTITY },
          { status: 404 }
        );
      }
      throw error;
    }

    return NextResponse.json({ ...profile, developer: DEVELOPER_IDENTITY });

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Get user error:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch user profile', developer: DEVELOPER_IDENTITY },
      { status: 500 }
    );
  }
}

// POST - Update user profile (premium status, etc.)
export async function POST(request) {
  try {
    const { userId, isPremium, adminKey } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', developer: DEVELOPER_IDENTITY },
        { status: 400 }
      );
    }

    // Only admins can update premium status
    if (typeof isPremium !== 'undefined') {
      if (!adminKey || adminKey !== process.env.ADMIN_SECRET_KEY) {
        return NextResponse.json(
          { error: 'Unauthorized - Admin access required', developer: DEVELOPER_IDENTITY },
          { status: 401 }
        );
      }
    }

    // Build update object
    const updateData = {};
    if (typeof isPremium === 'boolean') {
      updateData.is_premium = isPremium;
      updateData.questions_remaining = isPremium ? 999999 : 3;
    }

    const { data: updatedProfile, error } = await supabaseAdmin
      .from('profiles')
      .update(updateData)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    console.log(`✅ [${DEVELOPER_IDENTITY}] Profile updated successfully for user ID: ${userId}`);

    return NextResponse.json({
      success: true,
      developer: DEVELOPER_IDENTITY,
      profile: updatedProfile
    });

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Update user error:`, error);
    return NextResponse.json(
      { error: 'Failed to update user profile', developer: DEVELOPER_IDENTITY },
      { status: 500 }
    );
  }
}

// DELETE - Delete user account
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const adminKey = searchParams.get('key');

    if (!userId || !adminKey) {
      return NextResponse.json(
        { error: 'User ID and admin key are required', developer: DEVELOPER_IDENTITY },
        { status: 400 }
      );
    }

    if (adminKey !== process.env.ADMIN_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Unauthorized', developer: DEVELOPER_IDENTITY },
        { status: 401 }
      );
    }

    // Delete user's chat history
    await supabaseAdmin
      .from('chat_history')
      .delete()
      .eq('user_id', userId);

    // Delete premium requests
    await supabaseAdmin
      .from('premium_requests')
      .delete()
      .eq('user_id', userId);

    // Delete profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('id', userId);

    if (profileError) {
      throw profileError;
    }

    console.log(`🗑️ [${DEVELOPER_IDENTITY}] User account deleted: ${userId}`);

    return NextResponse.json({
      success: true,
      message: 'User account deleted successfully',
      developer: DEVELOPER_IDENTITY
    });

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] Delete user error:`, error);
    return NextResponse.json(
      { error: 'Failed to delete user account', developer: DEVELOPER_IDENTITY },
      { status: 500 }
    );
  }
}
