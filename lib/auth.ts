import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';
import { createServerClient } from './supabase';

// Helper to extract token from Authorization header or sb-access-token cookie
function getAccessToken(req: NextRequest): string | null {
  // 1. Check Authorization header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  // 2. Check sb-access-token cookie
  const cookieStore = cookies();
  const cookieToken = cookieStore.get('sb-access-token')?.value;
  if (cookieToken) return cookieToken;
  return null;
}

// Main auth guard
export async function requireUser(req: NextRequest, opts?: { redirectTo?: string }) {
  const accessToken = getAccessToken(req);
  if (!accessToken) {
    if (opts?.redirectTo) {
      return NextResponse.redirect(opts.redirectTo);
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Create a Supabase client with the access token
  const supabase = createServerClient(accessToken);
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    if (opts?.redirectTo) {
      return NextResponse.redirect(opts.redirectTo);
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return data.user;
}

export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  handler: T
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  return async (...args: Parameters<T>) => {
    try {
      return await handler(...args);
    } catch (err: any) {
      // Log the full error for debugging
      console.log('🚨 withErrorHandling caught error:', {
        message: err?.message,
        stack: err?.stack,
        status: err?.status,
        fullError: err
      });
      
      // You can customize error formatting/logging here
      const message = err?.message || 'Internal Server Error';
      const status = err?.status || 500;
      return NextResponse.json({ error: message }, { status });
    }
  };
} 