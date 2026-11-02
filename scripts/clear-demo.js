/**
 * VIOLA Clear Demo Seed Script
 * Removes all demo products (sku starting with 'DEMO-') to restore clean empty store state.
 *
 * Usage:
 *   npm run seed:clear
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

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

async function clearDemo() {
  // Clear local demo json
  const jsonPath = path.resolve(__dirname, '..', 'lib', 'demo-products.json');
  if (fs.existsSync(jsonPath)) {
    fs.unlinkSync(jsonPath);
    console.log('Removed local lib/demo-products.json');
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('placeholder')) {
    console.log('\x1b[32mClean empty state restored.\x1b[0m');
    return;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  console.log('Clearing demo products from database...');

  const { error } = await supabase
    .from('products')
    .delete()
    .like('sku', 'DEMO-%');

  if (error) {
    console.error('Failed to clear demo products:', error.message);
  } else {
    console.log('\x1b[32mAll demo products successfully removed. Store is clean and empty.\x1b[0m');
  }
}

clearDemo().catch(console.error);
