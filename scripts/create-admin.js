/**
 * VIOLA Admin Account Bootstrap Script
 *
 * Usage:
 *   node scripts/create-admin.js <email> <password> [fullName]
 * Example:
 *   node scripts/create-admin.js admin@violaaudio.in StrongPassword123! "Viola Store Admin"
 *
 * Requirements:
 *   NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set in .env.local
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Basic .env parser if dotenv is not installed
function loadEnv() {
  const envPath = path.resolve(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let val = match[2] || '';
        val = val.trim().replace(/^['"]|['"]$/g, '');
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv();

async function createAdmin() {
  const email = process.argv[2] || 'admin@violaaudio.in';
  const password = process.argv[3] || 'ViolaAdmin2024!';
  const fullName = process.argv[4] || 'Viola Admin';

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('placeholder')) {
    console.error('\x1b[31mError: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be populated in .env.local\x1b[0m');
    console.log('\nAlternative SQL Method in Supabase SQL Editor:');
    console.log(`
-- 1. Sign up ${email} in Supabase Auth UI or /signup
-- 2. Run this SQL query:
UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = '${email}');
`);
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log(`Checking if user "${email}" exists...`);

  // Check if user exists
  const { data: users, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) {
    console.error('Failed to list users:', listError.message);
    process.exit(1);
  }

  let user = users.users.find((u) => u.email === email);

  if (!user) {
    console.log(`Creating user "${email}"...`);
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createError) {
      console.error('Failed to create user:', createError.message);
      process.exit(1);
    }
    user = newUser.user;
    console.log(`User created with ID: ${user.id}`);
  } else {
    console.log(`User already exists with ID: ${user.id}. Synchronizing password...`);
    const { error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (updateError) {
      console.error('Failed to update user password:', updateError.message);
      process.exit(1);
    }
  }

  // Elevate to admin in profiles
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ role: 'admin', full_name: fullName, is_blocked: false })
    .eq('id', user.id);

  if (profileError) {
    console.error('Failed to update profile to admin:', profileError.message);
    process.exit(1);
  }

  console.log(`\x1b[32mSuccess! User "${email}" is now an Admin for VIOLA.\x1b[0m`);
  console.log(`Login at: http://localhost:3000/admin/login`);
}

createAdmin().catch(console.error);
