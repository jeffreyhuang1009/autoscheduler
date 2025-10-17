import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  // Fetch all users
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('*');

  // Fetch all accounts
  const { data: accounts, error: accountsError } = await supabase
    .from('accounts')
    .select('*');

  if (usersError || accountsError) {
    return NextResponse.json(
      { error: usersError?.message || accountsError?.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ users, accounts });
} 