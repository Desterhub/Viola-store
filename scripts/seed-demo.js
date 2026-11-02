/**
 * VIOLA Demo Seed Script
 * Inserts 4 mockup featured products and associated brands into Supabase.
 * Clearly flagged as DEMO DATA with sku prefix 'DEMO-'.
 *
 * Usage:
 *   npm run seed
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

const DEMO_PRODUCTS = [
  {
    name: "PM7000N Integrated Amplifier",
    slug: "marantz-pm7000n-integrated-amplifier",
    sku: "DEMO-MAR-PM7000N",
    brand_name: "Marantz",
    brand_slug: "marantz",
    category_slug: "amplifiers",
    subcategory_slug: "integrated-amplifiers",
    price_mrp: 125000,
    price_discounted: null,
    stock_qty: 12,
    status: "published",
    is_featured: true,
    short_description: "Integrated Stereo Amplifier with HEOS Built-in and discrete HDAM circuitry.",
    main_image_url: "/images/demo/marantz-pm7000n.jpg",
  },
  {
    name: "Debut Carbon EVO Turntable",
    slug: "project-debut-carbon-evo-turntable",
    sku: "DEMO-PROJ-DEB-EVO",
    brand_name: "Pro-Ject",
    brand_slug: "pro-ject",
    category_slug: "turntables",
    subcategory_slug: "belt-drive",
    price_mrp: 62000,
    price_discounted: null,
    stock_qty: 8,
    status: "published",
    is_featured: true,
    short_description: "Audiophile turntable with carbon tonearm and decoupled electronic motor suspension.",
    main_image_url: "/images/demo/project-debut-carbon.jpg",
  },
  {
    name: "LS50 Meta Bookshelf Speakers",
    slug: "kef-ls50-meta-bookshelf-speakers",
    sku: "DEMO-KEF-LS50-META",
    brand_name: "KEF",
    brand_slug: "kef",
    category_slug: "speakers",
    subcategory_slug: "bookshelf",
    price_mrp: 110000,
    price_discounted: null,
    stock_qty: 15,
    status: "published",
    is_featured: true,
    short_description: "Precision bookshelf speaker featuring Metamaterial Absorption Technology and Uni-Q driver.",
    main_image_url: "/images/demo/kef-ls50-meta.jpg",
  },
  {
    name: "SB-1000 Pro Subwoofer",
    slug: "svs-sb1000-pro-subwoofer",
    sku: "DEMO-SVS-SB1000-PRO",
    brand_name: "SVS",
    brand_slug: "svs",
    category_slug: "subwoofers",
    subcategory_slug: "powered-active",
    price_mrp: 75000,
    price_discounted: null,
    stock_qty: 6,
    status: "published",
    is_featured: true,
    short_description: "High-output compact sealed subwoofer with 12-inch high-excursion driver and 325W RMS amplifier.",
    main_image_url: "/images/demo/svs-sb1000-pro.jpg",
  },
];

async function seed() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const jsonPath = path.resolve(__dirname, '..', 'lib', 'demo-products.json');
  let productsToSeed = DEMO_PRODUCTS;
  if (fs.existsSync(jsonPath)) {
    try {
      productsToSeed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    } catch {
      // fallback
    }
  }

  if (!supabaseUrl || !serviceRoleKey || supabaseUrl.includes('placeholder')) {
    console.log('\x1b[33mSupabase credentials not configured in .env.local yet. Run seed again once credentials are added.\x1b[0m');
    return;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  console.log('Seeding demo data into Supabase...');

  for (const item of productsToSeed) {
    // 1. Get or create brand
    let { data: brand } = await supabase.from('brands').select('id').eq('slug', item.brand_slug).maybeSingle();
    if (!brand) {
      const { data: newB } = await supabase.from('brands').insert({
        name: item.brand_name,
        slug: item.brand_slug,
        show_on_home: true,
      }).select('id').single();
      brand = newB;
    }

    // 2. Get category
    const { data: cat } = await supabase.from('categories').select('id').eq('slug', item.category_slug).maybeSingle();
    const { data: sub } = await supabase.from('subcategories').select('id').eq('slug', item.subcategory_slug).maybeSingle();

    if (!cat) {
      console.warn(`Category ${item.category_slug} not found, skipping DB insert for ${item.name}`);
      continue;
    }

    // 3. Insert or update product
    const { error: prodError } = await supabase.from('products').upsert({
      name: item.name,
      slug: item.slug,
      sku: item.sku,
      brand_id: brand.id,
      category_id: cat.id,
      subcategory_id: sub ? sub.id : null,
      price_mrp: item.price_mrp,
      price_discounted: item.price_discounted,
      stock_qty: item.stock_qty,
      status: 'published',
      is_featured: true,
      short_description: item.short_description,
      main_image_url: item.main_image_url,
    }, { onConflict: 'sku' });

    if (prodError) {
      console.error(`Failed to seed ${item.name}:`, prodError.message);
    } else {
      console.log(`Seeded: ${item.name}`);
    }
  }

  console.log('\x1b[32mDemo seed finished successfully.\x1b[0m');
}

seed().catch(console.error);
