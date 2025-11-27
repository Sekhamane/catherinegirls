// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate environment variables
if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Supabase configuration error:');
  console.error('🔧 Supabase Config Check:');
  console.error('supabase.ts:8 URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
  console.error('supabase.ts:9 Key:', supabaseKey ? '✅ Set' : '❌ Missing');
  throw new Error('Supabase URL and Anon Key must be provided in environment variables');
}

console.log('🔧 Supabase Config Check:');
console.log('supabase.ts:8 URL: ✅ Set');
console.log('supabase.ts:9 Key: ✅ Set');

// Create Supabase client
export const supabase = createClient(supabaseUrl, supabaseKey);

// Remove the connection test - it's causing false errors