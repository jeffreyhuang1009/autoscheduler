import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables.');
  process.exit(1);
}

const accessToken = process.argv[2];
const title = process.argv[3] || 'Test Event';

if (!accessToken) {
  console.error('Usage: node scripts/create-test-event.js <access_token> <title>');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    headers: { Authorization: `Bearer ${accessToken}` },
  },
});

async function main() {
  // Get the user ID from the token
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    console.error('Error fetching user from token:', userError?.message || 'No user');
    process.exit(1);
  }
  const user_id = userData.user.id;

  const { data, error } = await supabase.from('events').insert([
    {
      user_id,
      title,
      start_at: new Date().toISOString(),
      end_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      is_fixed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]).select();
  if (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
  console.log('Created event:', data[0]);
}

main(); 