import { NextRequest, NextResponse } from 'next/server';
import { requireUser, withErrorHandling } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase';
import type { TablesInsert } from '@/lib/database.types';

export const GET = withErrorHandling(async function GET(req: NextRequest) {
  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof NextResponse) return userOrResponse;

  const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);
  const { data, error } = await supabase
    .from('labels')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return NextResponse.json(data);
});

export const POST = withErrorHandling(async function POST(req: NextRequest) {
  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof NextResponse) return userOrResponse;
  const user = userOrResponse;

  const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);
  const body = await req.json();

  if (!body?.name || typeof body.name !== 'string') {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  const insert: TablesInsert<'labels'> = {
    name: body.name.trim(),
    color_hex: body.color_hex ?? null,
    user_id: user.id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('labels')
    .insert([insert])
    .select()
    .maybeSingle();

  if (error) throw error;
  return NextResponse.json(data, { status: 201 });
});

 