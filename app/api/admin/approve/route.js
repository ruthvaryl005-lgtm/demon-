here import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI — Admin Premium Management API                   ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

const DEVELOPER_IDENTITY = 'Nappier Girl';
const ADMIN_CONTACT = 'nappierbug@gmail.com';

// GET - Fetch pending premium requests
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const adminKey = searchParams.get('key');

    if (!adminKey || adminKey !== process.env.ADMIN_SECRET_KEY) {
      return NextResponse.json({ error: 'Unauthorized - Invalid admin key' }, { status: 401 });
    }

    const { data: pendingRequests, error } = await supabaseAdmin
      .from('premium_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error(`[${DEVELOPER_IDENTITY} API] Error fetching requests:`, error);
      return NextResponse.json({ error: 'Failed to fetch requests' }, { status: 500 });
    }

    return NextResponse.json(pendingRequests || []);

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] GET error:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Approve, reject, or directly add premium user
export async function POST(request) {
  try {
    const { username, adminKey, action, email, name } = await request.json();

    // Verify admin key
    if (!adminKey || adminKey !== process.env.ADMIN_SECRET_KEY) {
      return NextResponse.json({ error: 'Unauthorized - Invalid admin key' }, { status: 401 });
    }

    // ═══════════════════════════════════════════════
    // ACTION: Direct Premium User Addition
    // ═══════════════════════════════════════════════
    if (action === 'addPremium') {
      if (!email || !email.includes('@')) {
        return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
      }

      const now = new Date().toISOString();
      const normalizedEmail = email.trim().toLowerCase();
      const displayName = name || normalizedEmail.split('@')[0];

      // Check if user already exists in profiles
      const { data: existingProfile } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('email', normalizedEmail)
        .single();

      if (existingProfile) {
        // Update existing user to premium
        const { error: updateError } = await supabaseAdmin
          .from('profiles')
          .update({
            is_premium: true,
            questions_remaining: 999999,
            updated_at: now
          })
          .eq('id', existingProfile.id);

        if (updateError) {
          console.error(`[${DEVELOPER_IDENTITY} API] Update error:`, updateError);
          return NextResponse.json({ error: 'Failed to upgrade user' }, { status: 500 });
        }

        console.log(`✅ [${DEVELOPER_IDENTITY}] Premium upgraded for existing user: ${normalizedEmail}`);
        
        return NextResponse.json({
          success: true,
          message: `${normalizedEmail} has been upgraded to premium!`,
          developer: DEVELOPER_IDENTITY,
          user: { id: existingProfile.id, email: normalizedEmail, is_premium: true }
        });
      } else {
        // Create new premium user
        const { data: newProfile, error: insertError } = await supabaseAdmin
          .from('profiles')
          .insert({
            email: normalizedEmail,
            phone: displayName,
            is_premium: true,
            is_master_owner: false,
            questions_remaining: 999999,
            total_questions_asked: 0,
            created_at: now,
            updated_at: now
          })
          .select()
          .single();

        if (insertError) {
          console.error(`[${DEVELOPER_IDENTITY} API] Insert error:`, insertError);
          return NextResponse.json({ error: 'Failed to create premium user' }, { status: 500 });
        }

        console.log(`✅ [${DEVELOPER_IDENTITY}] New premium user created: ${normalizedEmail}`);
        
        return NextResponse.json({
          success: true,
          message: `${normalizedEmail} has been added as premium!`,
          developer: DEVELOPER_IDENTITY,
          user: { id: newProfile.id, email: normalizedEmail, is_premium: true }
        });
      }
    }

    // ═══════════════════════════════════════════════
    // ACTION: Approve/Reject from premium_requests
    // ═══════════════════════════════════════════════
    if (!username || !username.trim()) {
      return NextResponse.json({ error: 'Username is required' }, { status: 400 });
    }

    // Find the pending request
    const { data: premiumRequest, error: findError } = await supabaseAdmin
      .from('premium_requests')
      .select('*')
      .eq('requested_username', username.trim())
      .eq('status', 'pending')
      .single();

    if (findError || !premiumRequest) {
      return NextResponse.json({ 
        error: 'Request not found or already processed' 
      }, { status: 404 });
    }

    // Handle rejection
    if (action === 'reject') {
      const { error: rejectError } = await supabaseAdmin
        .from('premium_requests')
        .update({
          status: 'rejected',
          approved_by: ADMIN_CONTACT,
          approved_at: new Date().toISOString()
        })
        .eq('id', premiumRequest.id);

      if (rejectError) {
        console.error(`[${DEVELOPER_IDENTITY} API] Reject error:`, rejectError);
        return NextResponse.json({ error: 'Failed to reject request' }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        message: `${username} has been rejected`,
        status: 'rejected',
        developer: DEVELOPER_IDENTITY
      });
    }

    // Handle approval
    const now = new Date().toISOString();

    // Step 1: Update premium request status
    const { error: updateRequestError } = await supabaseAdmin
      .from('premium_requests')
      .update({
        status: 'approved',
        approved_by: ADMIN_CONTACT,
        approved_at: now
      })
      .eq('id', premiumRequest.id);

    if (updateRequestError) {
      console.error(`[${DEVELOPER_IDENTITY} API] Update request error:`, updateRequestError);
      return NextResponse.json({ error: 'Failed to update request status' }, { status: 500 });
    }

    // Step 2: Upgrade user profile to premium
    const { data: updatedProfile, error: upgradeError } = await supabaseAdmin
      .from('profiles')
      .update({
        is_premium: true,
        questions_remaining: 999999,
        last_question_at: now
      })
      .eq('id', premiumRequest.user_id)
      .select()
      .single();

    if (upgradeError) {
      console.error(`[${DEVELOPER_IDENTITY} API] Upgrade error:`, upgradeError);
      
      // Rollback
      await supabaseAdmin
        .from('premium_requests')
        .update({ status: 'pending', approved_by: null, approved_at: null })
        .eq('id', premiumRequest.id);
      
      return NextResponse.json({ 
        error: 'Failed to upgrade user profile. Request rolled back.' 
      }, { status: 500 });
    }

    console.log(`✅ [${DEVELOPER_IDENTITY}] Premium approved for ${username} (${premiumRequest.phone}) at ${now}`);

    return NextResponse.json({
      success: true,
      message: `${username} has been approved and upgraded to premium`,
      status: 'approved',
      developer: DEVELOPER_IDENTITY,
      profile: {
        id: updatedProfile.id,
        is_premium: updatedProfile.is_premium,
        phone: updatedProfile.phone
      },
      approved_by: ADMIN_CONTACT,
      approved_at: now
    });

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] POST error:`, error);
    return NextResponse.json({ error: 'Internal server error: ' + error.message }, { status: 500 });
  }
}

// PUT - Bulk approve multiple users
export async function PUT(request) {
  try {
    const { usernames, adminKey } = await request.json();

    if (!adminKey || adminKey !== process.env.ADMIN_SECRET_KEY) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!usernames || !Array.isArray(usernames) || usernames.length === 0) {
      return NextResponse.json({ error: 'No usernames provided' }, { status: 400 });
    }

    const results = { approved: [], failed: [] };

    for (const username of usernames) {
      try {
        const response = await POST(
          new Request(request.url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, adminKey })
          })
        );
        
        const data = await response.json();
        
        if (data.success) {
          results.approved.push(username);
        } else {
          results.failed.push({ username, error: data.error });
        }
      } catch (error) {
        results.failed.push({ username, error: error.message });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Approved: ${results.approved.length}, Failed: ${results.failed.length}`,
      developer: DEVELOPER_IDENTITY,
      results
    });

  } catch (error) {
    console.error(`[${DEVELOPER_IDENTITY} API] PUT error:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Remove a premium request
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestId = searchParams.get('id');
    const adminKey = searchParams.get('key');

    if (!adminKey || adminKey !== process.env.ADMIN_SECRET_KEY) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!requestId) {
      return NextResponse.json({ error: 'Requ
