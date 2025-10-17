import { NextRequest, NextResponse } from 'next/server';
import { requireUser, withErrorHandling } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase';
import type { TablesInsert } from '@/lib/database.types';

export const GET = withErrorHandling(async function GET(req: NextRequest) {
  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof NextResponse) return userOrResponse;
  const user = userOrResponse;

  const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);

  // Allow optional filtering by project_id via query string
  const url = new URL(req.url);
  const projectId = url.searchParams.get('project_id');

  let query = supabase.from('events').select('*, labels:labels(id, name, color_hex)');
  if (projectId) {
    query = query.eq('project_id', projectId);
  }
  const { data, error } = await query.order('start_at', { ascending: true });

  if (error) throw error;
  return NextResponse.json(data);
});

export const POST = withErrorHandling(async function POST(req: NextRequest) {
  console.log('=== POST /api/events START ===');
  
  try {
    const userOrResponse = await requireUser(req);
    if (userOrResponse instanceof NextResponse) return userOrResponse;
    const user = userOrResponse;
    console.log('✅ User authenticated:', user.id);

    const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);
    const body = await req.json();
    console.log('📝 Request body:', JSON.stringify(body, null, 2));

    // Basic validation (expand as needed)
    if (!body.title) {
      console.log('❌ Validation failed: Title is required');
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Ensure label_id exists; default to 'General' if none provided
    let labelId: string | undefined = body.label_id;
    if (!labelId) {
      // Find existing 'General' or create it
      const { data: existingLabel, error: findErr } = await supabase
        .from('labels')
        .select('id')
        .eq('user_id', user.id)
        .eq('name', 'General')
        .maybeSingle();
      if (findErr) throw findErr;
      if (existingLabel?.id) {
        labelId = existingLabel.id;
      } else {
        const { data: createdLabel, error: createLabelErr } = await supabase
          .from('labels')
          .insert([{ name: 'General', color_hex: '#9ca3af', user_id: user.id }])
          .select('id')
          .maybeSingle();
        if (createLabelErr) throw createLabelErr;
        labelId = createdLabel!.id;
      }
    }

    const event: TablesInsert<'events'> = {
      ...body,
      label_id: labelId,
      user_id: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    console.log('📦 Event object to insert:', JSON.stringify(event, null, 2));

    const { data, error } = await supabase
      .from('events')
      .insert([event])
      .select('*, labels:labels(id, name, color_hex)')
      .maybeSingle();

    if (error) {
      console.log('❌ Supabase error:', error);
      throw error;
    }
    
    console.log('✅ Event created successfully:', data);
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.log('💥 Caught error in POST /api/events:', error);
    throw error;
  } finally {
    console.log('=== POST /api/events END ===');
  }
}); 