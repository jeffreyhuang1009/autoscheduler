import { NextRequest, NextResponse } from 'next/server';
import { requireUser, withErrorHandling } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase';
import type { TablesUpdate } from '@/lib/database.types';

export const GET = withErrorHandling(async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof NextResponse) return userOrResponse;

  const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', params.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  return NextResponse.json(data);
});

export const PATCH = withErrorHandling(async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof NextResponse) return userOrResponse;
  const user = userOrResponse;

  const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);
  const body = await req.json();

  // Prevent updating user_id directly
  if ('user_id' in body) delete body.user_id;

  const update: TablesUpdate<'events'> = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('events')
    .update(update)
    .eq('id', params.id)
    .select()
    .maybeSingle();

  if (error) throw error;
  if (!data) return NextResponse.json({ error: 'Event not found or not allowed' }, { status: 404 });
  return NextResponse.json(data);
});

export const DELETE = withErrorHandling(async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const userOrResponse = await requireUser(req);
  if (userOrResponse instanceof NextResponse) return userOrResponse;

  const supabase = createServerClient(req.headers.get('authorization')?.replace('Bearer ', '') || undefined);
  const { data, error } = await supabase
    .from('events')
    .delete()
    .eq('id', params.id)
    .select()
    .maybeSingle();

  if (error) throw error;
  if (!data) return NextResponse.json({ error: 'Event not found or not allowed' }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}); 