import Database from 'better-sqlite3';
import crypto from 'crypto';
import path from 'path';
import { GENERATOR_2025_RETAIL_LIST } from './priceList.ts';
import { MAKBAYTECH_CATEGORIES, MAKBAYTECH_PACKAGES } from '../shared/makbaytechCatalog.ts';

const DB_PATH = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.resolve(process.cwd(), 'makbay.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Precomputed salted scrypt hash for the requested initial admin password
const DEFAULT_ADMIN_HASH =
  'makbay_init_salt_2026:0660f9fc82f6912b11e358ad247f1233d5eb3cdff67246a1063317f4fe28cc39a6ec991d8c37deb00aa2928097af38f152664c7d58967409f81d96d7dcc1804c';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      address TEXT DEFAULT '',
      city TEXT DEFAULT 'Dhaka',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hero_slides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_link TEXT NOT NULL,
      image_url TEXT NOT NULL,
      division TEXT NOT NULL DEFAULT 'generator',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      division TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      division TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      brand TEXT NOT NULL,
      power_kw REAL,
      power_kva REAL,
      price_bdt INTEGER NOT NULL,
      stock_qty INTEGER NOT NULL DEFAULT 5,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_sample INTEGER NOT NULL DEFAULT 0,
      short_desc TEXT NOT NULL,
      full_desc TEXT NOT NULL,
      specs_json TEXT NOT NULL DEFAULT '{}',
      image_url TEXT NOT NULL,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      datasheet_pdf_url TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      author TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      published_at TEXT DEFAULT CURRENT_TIMESTAMP,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      include_ats INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(session_id, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(session_id, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT DEFAULT '',
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      include_installation INTEGER NOT NULL DEFAULT 0,
      subtotal_bdt INTEGER NOT NULL,
      delivery_fee_bdt INTEGER NOT NULL,
      total_bdt INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      unit_price_bdt INTEGER NOT NULL,
      ats_price_bdt INTEGER NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quote_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      company TEXT DEFAULT '',
      division TEXT NOT NULL,
      product_interest TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  // 1. Seed or sync Admin credential
  const adminCount = (db.prepare('SELECT COUNT(*) as c FROM admins').get() as { c: number }).c;
  const envUser = process.env.ADMIN_USERNAME?.trim() || 'admin';
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (adminCount === 0) {
    const initialHash = envPass ? hashPassword(envPass) : DEFAULT_ADMIN_HASH;
    db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(envUser, initialHash);
  } else if (envPass) {
    db.prepare('UPDATE admins SET password_hash = ? WHERE username = ?').run(hashPassword(envPass), envUser);
  }

  // 2. Seed Store Settings
  const defaultSettings: Record<string, string> = {
    company_name: 'Mak International',
    site_name: 'makbay.com',
    site_logo_url: '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png',
    site_logo_alt: 'MAK International',
    generator_brand_name: 'Mak Power Generator',
    fish_farm_name: 'Mak Ornamental Fish Farm',
    office_address: 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh',
    secondary_office: '9/3A Eastern Plaza, Hatirpool, Sonargaon Road, Dhaka-1205',
    fish_farm_address: 'Jotbani Bazaar, Birampur, Dinajpur, Bangladesh',
    ceo_name: 'Maksedul Islam (MBA-IT)',
    phone_primary: '+88 01772561925',
    phone_secondary: '+88 01819216338, +88 01711698893',
    email: 'makcargobd@gmail.com',
    whatsapp: '+8801772561925',
    facebook_url: 'https://www.facebook.com/share/1Kfo81ySue/',
    youtube_url: 'https://youtu.be/poy5ltmIntE?si=VShDCiSW54gkdTXM',
    website: 'www.makbay.com',
    hero_music_url: '/assets/aistudio/1a27306f5d26ee3297da_e6b69563.mp3',
    hero_music_title: 'MakBay Smart Generator Theme',
    hero_music_autoplay: '1',
    delivery_note:
      'Dhaka warehouse dispatch within 2–3 hours after payment confirmation. Nationwide transport & commissioning available.',
    installation_fee_bdt: '5000',
    dhaka_transport_fee_bdt: '5000',
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }
  db.prepare(
    "UPDATE store_settings SET value = '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png' WHERE key = 'site_logo_url' AND (value = '' OR value = '/assets/aistudio/MAK_logo__2__9f3ca32d.jpg')"
  ).run();
  db.prepare(
    "UPDATE store_settings SET value = 'MAK International' WHERE key = 'site_logo_alt' AND value = 'MakBay'"
  ).run();
  db.prepare(
    "UPDATE store_settings SET value = '/assets/aistudio/1a27306f5d26ee3297da_e6b69563.mp3' WHERE key = 'hero_music_url' AND value = ''"
  ).run();
  db.prepare(
    "UPDATE store_settings SET value = 'MakBay Smart Generator Theme' WHERE key = 'hero_music_title' AND value IN ('Amay Proshno Kore Neel Dhrubo Tara', 'Tomar Khola Hawa (Rabindra Sangeet)', 'Take Me Home, Country Roads (Acoustic Guitar)', 'Take Me Home, Country Roads (Full Band)')"
  ).run();

  // 3. Seed Hero Slides
  const slideCount = (db.prepare('SELECT COUNT(*) as c FROM hero_slides').get() as { c: number }).c;
  if (slideCount === 0) {
    const insertSlide = db.prepare(`
      INSERT INTO hero_slides (title, subtitle, cta_label, cta_link, image_url, division, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertSlide.run(
      'Industrial Diesel Generators from 5 kW to 400 kW',
      'Ready stock in Dhaka across Ricardo, Cummins, Perkins, and Smart Gen. Backed by full ATS panel integration and nationwide installation.',
      'Explore Mak Power Generator',
      '/mak-power-generator',
      '/src/assets/images/hero_power_generator_1796643635540.jpg',
      'generator',
      1
    );
    insertSlide.run(
      'Mak Ornamental Fish Farm — Bred in Birampur, Dinajpur',
      'Show-grade Japanese Koi, Red Cap Oranda Goldfish, Fancy Guppies, and commercial hatchery lots delivered live across Bangladesh.',
      'Explore Ornamental Fish Farm',
      '/mak-ornamental-fish-farm',
      '/src/assets/images/hero_ornamental_fish_1796643637066.jpg',
      'fish',
      2
    );
    insertSlide.run(
      'Authorized Cummins, Perkins & Ricardo Stock at Eastern Plaza',
      'Direct quotation, 2–3 hour Dhaka dispatch, Stamford-grade alternators, and DeepSea digital controllers.',
      'View Ready Stock Catalog',
      '/shop',
      '/assets/aistudio/Gen_pic1_f0d2e046.jpg',
      'generator',
      3
    );
  }

  // 4. Seed Categories & Products
  const catCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (catCount === 0) {
    seedCategoriesAndProducts();
  }

  // 4b. Apply 2025 Retail Price List (+20% markup over warehouse, excl. delivery & installation; +5% ATS)
  sync2025GeneratorPriceList();

  // 4c. Apply 5/6 kW Smart Power & Cummins 50 kW attached media + catalog entry
  syncAttachedGeneratorMedia();

  // 4d. Seed MakBayTech Digital Services & Price List categories + packages
  syncMakBayTechCatalog();

  // 5. Seed Blog Posts
  const blogCount = (db.prepare('SELECT COUNT(*) as c FROM blog_posts').get() as { c: number }).c;
  if (blogCount === 0) {
    const insertBlog = db.prepare(`
      INSERT INTO blog_posts (title, slug, category, author, excerpt, content, cover_image, is_published)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    insertBlog.run(
      'How to Size a Diesel Generator from 5 kW to 400 kW for Bangladesh Facilities',
      'how-to-size-diesel-generator-5kw-to-400kw',
      'Power Engineering',
      'Maksedul Islam, CEO',
      'Practical load calculation guide covering home standby units (5–8 kW), garment & commercial floors (24–100 kW), and industrial plants (150–400 kW).',
      'Selecting the right diesel generator starts with calculating your total running load in kilowatts (kW) and factoring in inductive motor starting surges for air conditioners, submersible pumps, elevators, and factory machinery.\n\nFor residences and clinics, 5 kW to 8 kW canopy units such as our Smart Gen PH-7500 (7 kVA) run quietly at 63–70 dB while keeping fuel consumption near 1.2 liters per hour.\n\nMid-size commercial buildings, cold storages, and poultry farms typically rely on 24 kW (30 kVA) to 50 kW Ricardo sets equipped with Stamford-copy alternators and Smartgen or DeepSea controllers.\n\nFor garment factories, textile mills, and multi-story complexes, Cummins 80 kW (100 kVA) 6BTA5.9-G2 and Perkins 150 kW to 400 kW sets deliver continuous prime and standby output at 400/230V 3-phase 50 Hz with automatic voltage regulation (AVR) and optional ATS change-over panels.',
      '/src/assets/images/product_ricardo_generator_1796643636249.jpg'
    );
    insertBlog.run(
      'Ricardo vs. Cummins vs. Perkins: Choosing the Right Diesel Engine',
      'ricardo-vs-cummins-vs-perkins-comparison',
      'Equipment Guide',
      'Mak Power Engineering Team',
      'Comparing fuel economy, spare parts availability in Dhaka, soundproof canopy performance, and long-term duty cycles across our three flagship brands.',
      'Customers visiting our Hatirpool showroom frequently ask how Ricardo, Cummins, and Perkins compare for Bangladesh operating conditions.\n\nRicardo (Weichai / Fujian Series) dominates the 15 kW to 100 kW segment for cost-effective commercial standby power. With straightforward mechanical maintenance and affordable spare parts across Dhaka, a 24 kW / 30 kVA Ricardo canopy set offers rapid return on investment.\n\nCummins (China Series & UK/US Heavy Range) excels in 80 kW to 400 kW continuous factory shifts. Models like the 80 kW / 100 kVA 6BTA5.9-G2 pair water-cooled 6-cylinder stability with DeepSea DSE 4620/6020 protection.\n\nPerkins is the preferred choice for hospitals, corporate towers, and export-oriented manufacturing lines requiring ultra-low harmonic distortion, heavy-duty acoustic canopies, and decades of service life from 40 kW to 400 kW.',
      '/src/assets/images/product_cummins_generator_1796643636193.jpg'
    );
    insertBlog.run(
      'Inside Mak Ornamental Fish Farm: Koi Breeding in Birampur, Dinajpur',
      'inside-mak-ornamental-fish-farm-dinajpur',
      'Aquaculture',
      'Maksedul Islam, CEO',
      'How our Jotbani Bazaar aquaculture project raises disease-free Kohaku Koi, Oranda Goldfish, and high-strain Guppies for hobbyists and wholesalers.',
      'Located at Jotbani Bazaar in Birampur, Dinajpur, Mak Ornamental Fish Farm combines clean groundwater aeration with selective broodstock pairing to produce hardy, vibrant ornamental fish suited to Bangladesh climates.\n\nOur production ponds focus on Japanese Kohaku, Showa, and Yamabuki Ogon Koi, alongside protected indoor breeding tanks for Red Cap Oranda Goldfish, Koi Angelfish, Balloon Mollies, and imported-strain Fancy Guppies.\n\nBefore dispatch to Dhaka and nationwide retailers, every batch undergoes quarantine conditioning and pure-oxygen double-polythene packing so fish arrive active and stress-free.',
      '/src/assets/images/hero_ornamental_fish_1796643637066.jpg'
    );
    insertBlog.run(
      'ATS Panel Integration & Preventive Maintenance Checklist for Standby Generators',
      'ats-panel-integration-maintenance-checklist',
      'Maintenance',
      'Mak Technical Support',
      'What happens during a grid outage, how an Automatic Transfer Switch protects sensitive electronics, and essential 250-hour oil and filter intervals.',
      'An Automatic Transfer Switch (ATS) continuously monitors DESCO, DPDC, or REB grid voltage. Within seconds of a blackout or phase loss, the ATS signals your generator controller (Smartgen or DeepSea DSE 4620/6020) to crank the diesel engine, stabilize at 50 Hz, and safely transfer the building load without manual breaker switching.\n\nTo guarantee zero-failure starts: inspect battery charger voltage weekly, replace engine lube oil and fuel filters every 250 operating hours, verify coolant level in water-cooled radiators, and run a 15-minute no-load/light-load exercise once a week.',
      '/src/assets/images/product_perkins_generator_1796643637294.jpg'
    );
  }
}

export function seedCategoriesAndProducts() {
  const insertCat = db.prepare(`
    INSERT INTO categories (name, slug, division, description, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const cats = [
    ['Compact Diesel (5–15 kW)', 'compact-diesel-5-15kw', 'generator', 'Quiet canopy sets for residences, clinics, and retail outlets.', '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg', 1],
    ['Ricardo Silent (24–50 kW)', 'ricardo-silent-24-50kw', 'generator', 'Weichai/Ricardo water-cooled canopy generators with Stamford-grade alternators.', '/src/assets/images/product_ricardo_generator_1796643636249.jpg', 2],
    ['Cummins Commercial (80–150 kW)', 'cummins-commercial-80-150kw', 'generator', '6-cylinder Cummins diesel gensets with DeepSea DSE 4620/6020 controllers.', '/src/assets/images/product_cummins_generator_1796643636193.jpg', 3],
    ['Perkins Heavy Industrial (200–400 kW)', 'perkins-heavy-200-400kw', 'generator', 'Prime & standby power plants for factories, towers, and industrial zones.', '/src/assets/images/product_perkins_generator_1796643637294.jpg', 4],
    ['Open-Type Industrial Engines', 'open-type-industrial', 'generator', 'Heavy-duty open-skid Weichai, Cummins, and Perkins power units for generator rooms.', '/assets/aistudio/wechai-550-midle__1__c0813098.jpg', 5],
    ['ATS Panels & Switchgear', 'ats-panels-switchgear', 'generator', 'Smartgen, ABB, and Socomec Automatic Transfer Switch panels and chargers.', '/assets/aistudio/all_genrator_1516cd3b.jpeg', 6],
    ['Japanese Koi Varieties', 'japanese-koi', 'fish', 'Kohaku, Taisho Sanke, Showa, and Yamabuki Ogon pond Koi bred in Dinajpur.', '/src/assets/images/hero_ornamental_fish_1796643637066.jpg', 7],
    ['Fancy Goldfish & Oranda', 'fancy-goldfish', 'fish', 'Red Cap Oranda, Ryukin, Telescope, and Pearlscale aquarium goldfish.', '/src/assets/images/product_ornamental_koi_1796643637547.jpg', 8],
    ['Guppy, Molly & Platy', 'guppy-molly-platy', 'fish', 'Imported-strain Fancy Guppies, Balloon Mollies, and Sunset Platies.', '/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png', 9],
    ['Angelfish & Cichlids', 'angelfish-cichlids', 'fish', 'Platinum Angelfish, Koi Angels, Electric Blue Acara, and Discus stock.', '/src/assets/images/product_ornamental_koi_1796643637547.jpg', 10],
    ['Commercial Hatchery Lots', 'commercial-hatchery-stock', 'fish', 'Bulk wholesale fingerlings & oxygenated bags for pet shops and resorts.', '/src/assets/images/hero_ornamental_fish_1796643637066.jpg', 11],
    ['Aquarium & Pond Care', 'aquarium-pond-care', 'fish', 'High-protein floating Koi pellets, air pumps, and pond bio-media.', '/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png', 12],
  ];

  const catIds: Record<string, number> = {};
  for (const [name, slug, division, desc, img, order] of cats) {
    const info = insertCat.run(name, slug, division, desc, img, order);
    catIds[slug as string] = Number(info.lastInsertRowid);
  }

  const insertProd = db.prepare(`
    INSERT INTO products (
      sku, name, slug, division, category_id, brand, power_kw, power_kva,
      price_bdt, stock_qty, is_featured, is_sample, short_desc, full_desc,
      specs_json, image_url, gallery_json, datasheet_pdf_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const generatorRows = [
    {
      sku: 'MAK-GEN-005KW',
      name: '5 kW Smart Gen Canopy Diesel Generator',
      slug: '5-kw-smart-gen-diesel-generator',
      cat: 'compact-diesel-5-15kw',
      brand: 'Smart Gen',
      kw: 5,
      kva: 6.25,
      price: 95000,
      stock: 8,
      featured: 0,
      sample: 1,
      short: 'Compact 5 kW / 6.25 kVA silent canopy unit with electric start for apartments and offices.',
      full: 'Reliable 5 kW diesel backup unit featuring an acoustic canopy, digital Smartgen controller, and low 1.0 L/hr fuel burn.',
      specs: {
        'Power Output': '5 kW / 6.25 kVA',
        'Engine': 'Smart Gen Air/Water Cooled',
        'Fuel Consumption': '1.0 Ltr/hr',
        'Starting Method': 'Electric Start (12V)',
        'Frequency / Speed': '50 Hz / 1500 rpm',
        'Sound Level': '63–68 dB at 7m',
        'Optional ATS': 'Tk. 15,000',
      },
      img: '/assets/aistudio/Smart_Power_618c0d63.jpeg',
      gallery: ['/assets/aistudio/Smart_Power_618c0d63.jpeg', '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg', '/assets/aistudio/CATALOGUE_MAK_POWER_4a709beb.jpeg'],
      pdf: '/assets/aistudio/7_kva_tazmim_84b0479b.pdf',
    },
    {
      sku: 'MAK-GEN-006KW',
      name: '6 kW Smart Power DG7800S Silent Diesel Generator',
      slug: '6-kw-smart-power-dg7800s-diesel-generator',
      cat: 'compact-diesel-5-15kw',
      brand: 'Smart Gen',
      kw: 6,
      kva: 7.5,
      price: 105000,
      stock: 6,
      featured: 0,
      sample: 1,
      short: '6 kW silent canopy diesel generator with copper-wound alternator and ATS compatibility.',
      full: 'Built for continuous home, clinic, and pharmacy backup in Dhaka. Features heavy-duty caster wheels and easy side maintenance access.',
      specs: {
        'Power Output': '6 kW / 7.5 kVA',
        'Model': 'DG7800S Canopy Silent',
        'Fuel Consumption': '1.1 Ltr/hr',
        'Insulation Class': 'IP22-23 & F/H',
        'Frequency': '50/60 Hz',
        'Sound Level': '63–70 dB at 7m',
        'Optional ATS (+5%)': 'Tk. 6,600',
      },
      img: '/assets/aistudio/Smart_Power_618c0d63.jpeg',
      gallery: ['/assets/aistudio/Smart_Power_618c0d63.jpeg', '/assets/aistudio/CATALOGUE_MAK_POWER_4a709beb.jpeg'],
      pdf: '/assets/aistudio/7_kva_tazmim_84b0479b.pdf',
    },
    {
      sku: 'MAK-GEN-007KW',
      name: '7 kW (7 KVA) Smart Gen PH-7500 Canopy Diesel Generator',
      slug: '7-kw-smart-gen-ph-7500-diesel-generator',
      cat: 'compact-diesel-5-15kw',
      brand: 'Smart Gen',
      kw: 7,
      kva: 8.5,
      price: 110000,
      stock: 10,
      featured: 1,
      sample: 0,
      short: 'PH-7500 GFS Silent Canopy unit (900×550×500 mm, 165 kg) with Dhaka installation & transport.',
      full: 'Official Mak Power Generator specification model PH-7500. Equipped with Smartgen controller, IP22-23 & F/H class alternator, electric start, and optional Auto-On/Off ATS board.',
      specs: {
        'Model': 'PH-7500 / GFS Canopy Silent Type',
        'Power Coverage': '7 kW / 7–8.5 kVA',
        'Dimensions (L×W×H)': '900 × 550 × 500 mm',
        'Weight': '160–165 kg',
        'Fuel Consumption': '1.2 Ltr/hr',
        'Controller': 'Smartgen / Digital',
        'Alternator': 'IP22-23 & F/H Class',
        'Sound Level': '63–70 dB at 7m',
        'Optional ATS Board': 'Tk. 15,000',
      },
      img: '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg',
      gallery: ['/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg', '/assets/aistudio/all_genrator_1516cd3b.jpeg'],
      pdf: '/assets/aistudio/7_kva_tazmim_84b0479b.pdf',
    },
    {
      sku: 'MAK-GEN-008KW',
      name: '8 kW (10 kVA) Ricardo / Smart Gen Silent Diesel Generator',
      slug: '8-kw-10-kva-ricardo-diesel-generator',
      cat: 'compact-diesel-5-15kw',
      brand: 'Ricardo',
      kw: 8,
      kva: 10,
      price: 145000,
      stock: 5,
      featured: 0,
      sample: 1,
      short: '8 kW / 10 kVA heavy-duty canopy generator for duplex homes, ATMs, and diagnostic centers.',
      full: 'Water-cooled 8 kW diesel generator set engineered for extended hours of operation with AVR voltage stability.',
      specs: {
        'Power Output': '8 kW / 10 kVA',
        'Engine': 'Ricardo / Fujian Series',
        'Fuel Consumption': '1.6 Ltr/hr',
        'Cooling': 'Water Cooled',
        'Phase': 'Single / 3-Phase Option',
        'Sound Level': '66–72 dB at 7m',
      },
      img: '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
      gallery: ['/src/assets/images/product_ricardo_generator_1796643636249.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-015KW',
      name: '15 kW (18.8 kVA) Ricardo Silent Canopy Diesel Generator',
      slug: '15-kw-ricardo-silent-diesel-generator',
      cat: 'compact-diesel-5-15kw',
      brand: 'Ricardo',
      kw: 15,
      kva: 18.8,
      price: 285000,
      stock: 4,
      featured: 0,
      sample: 1,
      short: '15 kW 4-cylinder water-cooled Ricardo diesel genset with brushless Stamford-copy alternator.',
      full: 'Ideal for boutique offices, restaurants, and small agro-processing plants requiring steady 3-phase power.',
      specs: {
        'Power Output': '15 kW / 18.8 kVA',
        'Engine': 'Ricardo 4-Cylinder Diesel',
        'Alternator': 'Stamford Copy Brushless',
        'Fuel Consumption': '2.8 Ltr/hr',
        'Voltage': '400/230 V, 50 Hz',
        'Controller': 'Smartgen / DeepSea',
      },
      img: '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
      gallery: ['/src/assets/images/product_ricardo_generator_1796643636249.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-024KW',
      name: '24 kW / 30 kVA Ricardo Silent Canopy Diesel Generator',
      slug: '24-kw-30-kva-ricardo-diesel-generator',
      cat: 'ricardo-silent-24-50kw',
      brand: 'Ricardo',
      kw: 24,
      kva: 30,
      price: 380000,
      stock: 7,
      featured: 1,
      sample: 0,
      short: 'Best-selling 24 kW / 30 kVA Weichai-Ricardo GFS silent set (2010×1050×1015 mm, 1090 kg, 4 L/hr).',
      full: 'Mak Power flagship 30 kVA Ricardo / Weichai (Brand: Fujian) silent canopy diesel generator. Features Stamford-copy IP22-23 F/H alternator, Deepsea/Comap/Smartgen controller, and Smartgen/ABB/Socomec ATS readiness.',
      specs: {
        'Rated Power': '24 kW / 30 kVA',
        'Dimensions (L×W×H)': '2010 × 1050 × 1015 mm',
        'Weight': '1090 kg (Silent Type)',
        'Engine': 'Weichai (Fujian) / Ricardo',
        'Alternator': 'Stamford Copy IP22-23 & F/H',
        'Fuel Consumption': '4 Ltr/hr',
        'Controller': 'Deepsea / Comap / Smartgen / DKG',
        'Sound Level': '68–75 dB at 7m',
        'Optional ATS': 'Tk. 20,000 (Smartgen/ABB/Socomec)',
      },
      img: '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
      gallery: ['/src/assets/images/product_ricardo_generator_1796643636249.jpg', '/assets/aistudio/all_genrator_1516cd3b.jpeg'],
      pdf: '/assets/aistudio/30_Ricardo_Serina_26_4dece5d7.pdf',
    },
    {
      sku: 'MAK-GEN-032KW',
      name: '32 kW (40 kVA) Ricardo Silent Diesel Generator',
      slug: '32-kw-40-kva-ricardo-diesel-generator',
      cat: 'ricardo-silent-24-50kw',
      brand: 'Ricardo',
      kw: 32,
      kva: 40,
      price: 465000,
      stock: 5,
      featured: 0,
      sample: 1,
      short: '32 kW / 40 kVA acoustic canopy Ricardo diesel set for commercial buildings and elevators.',
      full: 'Engineered for mid-rise residential towers, clinics, and commercial showrooms across Bangladesh.',
      specs: {
        'Rated Power': '32 kW / 40 kVA',
        'Engine': 'Ricardo 4-Cylinder Turbo',
        'Alternator': 'Stamford Copy AVR',
        'Fuel Consumption': '5.5 Ltr/hr',
        'Cooling': 'Water Cooled',
        'Controller': 'DeepSea DSE 4620 / Smartgen',
      },
      img: '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
      gallery: ['/src/assets/images/product_ricardo_generator_1796643636249.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-040KW',
      name: '40 kW (50 kVA) Ricardo & Perkins Option Diesel Generator',
      slug: '40-kw-50-kva-ricardo-perkins-generator',
      cat: 'ricardo-silent-24-50kw',
      brand: 'Ricardo',
      kw: 40,
      kva: 50,
      price: 590000,
      stock: 6,
      featured: 1,
      sample: 0,
      short: '40 kW / 50 kVA 3-phase silent generator available in Ricardo or Perkins engine configuration.',
      full: 'Popular 50 kVA unit for bank branches, cold storage rooms, and mid-size garments units with 24V electric start and emergency stop.',
      specs: {
        'Rated Power': '40 kW / 50 kVA',
        'Engine Options': 'Ricardo / Perkins 1103A',
        'Rated Voltage': '400/230 V, 3-Phase 4-Wire',
        'Fuel Consumption': '7.2 Ltr/hr',
        'Controller': 'DeepSea / ComAp',
      },
      img: '/assets/aistudio/Gen_pic1_f0d2e046.jpg',
      gallery: ['/assets/aistudio/Gen_pic1_f0d2e046.jpg', '/src/assets/images/product_ricardo_generator_1796643636249.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-050KW',
      name: '50 kW (62.5 kVA) Ricardo Brushless Silent Diesel Generator',
      slug: '50-kw-62-kva-ricardo-brushless-generator',
      cat: 'ricardo-silent-24-50kw',
      brand: 'Ricardo',
      kw: 50,
      kva: 62.5,
      price: 582000,
      stock: 4,
      featured: 0,
      sample: 0,
      short: '50 kW / 62.5 kVA Ricardo silent canopy diesel generator with Stamford-copy brushless alternator.',
      full: 'Heavy steel soundproof canopy with forklift pockets, water-cooled Ricardo engine, and Smartgen/MEBAY automatic controller.',
      specs: {
        'Rated Power': '50 kW / 62.5 kVA',
        'Engine': 'Ricardo (China)',
        'Alternator': 'Copy Stamford Brushless',
        'Frequency': '50 Hz at 1500 rpm',
        'Controller': 'Smartgen / MEBAY',
      },
      img: '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
      gallery: ['/src/assets/images/product_ricardo_generator_1796643636249.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-080KW',
      name: '80 kW / 100 kVA Cummins 6BTA5.9-G2 Diesel Generator',
      slug: '80-kw-100-kva-cummins-6bta5-9-g2-generator',
      cat: 'cummins-commercial-80-150kw',
      brand: 'Cummins',
      kw: 80,
      kva: 100,
      price: 1250000,
      stock: 4,
      featured: 1,
      sample: 0,
      short: 'Cummins 100 kVA (80 kW) 6BTA5.9-G2 LSG274C with Stamford copy alternator & DSE 4620/6020.',
      full: 'Flagship Cummins China Series (Fujian Brand) 80 kW / 100 kVA diesel generating set available in open or canopy configuration. Delivers 400/230V, 270.6A rated current, <0.290 L/kWh fuel consumption, water cooling, and AVR.',
      specs: {
        'Model of Gen-set': '100 / 80 6BTA5.9-G2 LSG274C',
        'Rated Power': '80 kW / 100 kVA',
        'Engine Brand': 'Cummins China Series (Fujian)',
        'Alternator': 'Stamford Copy Brushless',
        'Fuel Consumption': '<0.290 L/kWh',
        'Rated Voltage / Current': '400/230 V · 270.6 A',
        'Power Factor / Phase': '0.8 Lagging · 3-Phase 4-Wire',
        'Controller': 'DSE 4620 / 6020 Automatic AVR',
        'Optional ATS': 'Tk. 50,000',
      },
      img: '/src/assets/images/product_cummins_generator_1796643636193.jpg',
      gallery: ['/src/assets/images/product_cummins_generator_1796643636193.jpg', '/assets/aistudio/all_genrator_1516cd3b.jpeg'],
      pdf: '/assets/aistudio/100_kva_cummins_30287807.pdf',
    },
    {
      sku: 'MAK-GEN-100KW',
      name: '100 kW (125 kVA) Cummins Silent Canopy Diesel Generator',
      slug: '100-kw-125-kva-cummins-diesel-generator',
      cat: 'cummins-commercial-80-150kw',
      brand: 'Cummins',
      kw: 100,
      kva: 125,
      price: 1480000,
      stock: 3,
      featured: 0,
      sample: 1,
      short: '100 kW / 125 kVA turbocharged aftercooled Cummins generator for factories and hospitals.',
      full: 'Engineered for heavy industrial loads, textile floor machinery, and medical HVAC chillers.',
      specs: {
        'Rated Power': '100 kW / 125 kVA',
        'Engine': 'Cummins 6BTAA5.9-G2',
        'Alternator': 'Stamford Copy / Leroy Somer Option',
        'Voltage': '400/230 V, 50 Hz',
        'Controller': 'DeepSea DSE 6020',
      },
      img: '/src/assets/images/product_cummins_generator_1796643636193.jpg',
      gallery: ['/src/assets/images/product_cummins_generator_1796643636193.jpg'],
      pdf: '/assets/aistudio/100_kva_cummins_30287807.pdf',
    },
    {
      sku: 'MAK-GEN-120KW',
      name: '120 kW (150 kVA) Perkins / Cummins Soundproof Diesel Generator',
      slug: '120-kw-150-kva-perkins-cummins-generator',
      cat: 'cummins-commercial-80-150kw',
      brand: 'Perkins',
      kw: 120,
      kva: 150,
      price: 1750000,
      stock: 3,
      featured: 0,
      sample: 1,
      short: '120 kW / 150 kVA acoustic canopy unit in Perkins 1106A or Cummins 6CTA8.3 configuration.',
      full: 'Heavy industrial prime-power genset featuring oversized tropical radiator for 45°C+ ambient Bangladesh summers.',
      specs: {
        'Rated Power': '120 kW / 150 kVA',
        'Engine': 'Perkins 1106A-70TAG2 / Cummins',
        'Cooling': 'Tropical Water-Cooled Radiator',
        'Controller': 'DeepSea DSE 6020 / 7320',
        'Phase': '3-Phase 4-Wire, 50 Hz',
      },
      img: '/src/assets/images/product_perkins_generator_1796643637294.jpg',
      gallery: ['/src/assets/images/product_perkins_generator_1796643637294.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-150KW',
      name: '150 kW (187.5 kVA) Perkins Industrial Diesel Generator',
      slug: '150-kw-perkins-industrial-diesel-generator',
      cat: 'cummins-commercial-80-150kw',
      brand: 'Perkins',
      kw: 150,
      kva: 187.5,
      price: 2150000,
      stock: 2,
      featured: 0,
      sample: 1,
      short: '150 kW Perkins canopy diesel generator with heavy-duty weatherproof acoustic enclosure.',
      full: 'Built for garment dyeing units, feed mills, and corporate office towers needing dependable prime backup.',
      specs: {
        'Rated Power': '150 kW / 187.5 kVA',
        'Engine': 'Perkins 1106C-E70TAG4',
        'Alternator': 'Stamford Brushless AVR',
        'Controller': 'DeepSea DSE 7320',
        'Fuel Tank': 'Integrated 8-Hour Base Tank',
      },
      img: '/src/assets/images/product_perkins_generator_1796643637294.jpg',
      gallery: ['/src/assets/images/product_perkins_generator_1796643637294.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-200KW',
      name: '200 kW (250 kVA) Perkins Heavy-Duty Canopy Generator',
      slug: '200-kw-250-kva-perkins-diesel-generator',
      cat: 'perkins-heavy-200-400kw',
      brand: 'Perkins',
      kw: 200,
      kva: 250,
      price: 2850000,
      stock: 2,
      featured: 1,
      sample: 0,
      short: '200 kW / 250 kVA Perkins 1306/1506 series soundproof industrial generator set.',
      full: 'High-capacity industrial power plant stocked in Dhaka for export factories, cold-chain warehouses, and multi-tower campuses.',
      specs: {
        'Rated Power': '200 kW / 250 kVA',
        'Engine': 'Perkins 1506A-E88TAG3',
        'Alternator': 'Stamford HCI444C / Copy',
        'Controller': 'DeepSea DSE 7320 MKII',
        'Voltage': '400/230 V · 50 Hz',
      },
      img: '/src/assets/images/product_perkins_generator_1796643637294.jpg',
      gallery: ['/src/assets/images/product_perkins_generator_1796643637294.jpg', '/assets/aistudio/wechai-550-midle__1__c0813098.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-250KW',
      name: '250 kW (312.5 kVA) Perkins / Lambert Industrial Generator',
      slug: '250-kw-perkins-lambert-diesel-generator',
      cat: 'perkins-heavy-200-400kw',
      brand: 'Perkins',
      kw: 250,
      kva: 312.5,
      price: 3450000,
      stock: 2,
      featured: 0,
      sample: 1,
      short: '250 kW continuous-duty industrial generator in Perkins or Lambert high-output architecture.',
      full: 'Available in silent acoustic enclosure or open-skid machine room layout with motorized MCCB protection.',
      specs: {
        'Rated Power': '250 kW / 312.5 kVA',
        'Engine': 'Perkins 1506A-E88TAG5 / Lambert',
        'Starting': '24V DC Dual Battery',
        'Controller': 'DeepSea DSE 7320',
      },
      img: '/assets/aistudio/wechai-550-midle__1__c0813098.jpg',
      gallery: ['/assets/aistudio/wechai-550-midle__1__c0813098.jpg', '/src/assets/images/product_perkins_generator_1796643637294.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-GEN-400KW',
      name: '400 kW (500 kVA) Cummins / Perkins Prime Diesel Generator',
      slug: '400-kw-500-kva-cummins-perkins-generator',
      cat: 'perkins-heavy-200-400kw',
      brand: 'Cummins',
      kw: 400,
      kva: 500,
      price: 5400000,
      stock: 2,
      featured: 1,
      sample: 0,
      short: '400 kW / 500 kVA heavy industrial power plant for steel mills, spinning factories, and hospitals.',
      full: 'Top-tier 400 kW prime power unit available in Cummins KTA19-G4, Perkins 2506A, or Weichai Baudouin open/canopy configurations with synchronization option.',
      specs: {
        'Rated Power': '400 kW / 500 kVA',
        'Engine Options': 'Cummins KTA19 / Perkins 2506A / Weichai',
        'Alternator': 'Stamford HCI544 / Equivalent',
        'Controller': 'DeepSea DSE 7320 / DSE 8610 Sync',
        'Cooling': 'Heavy-Duty Water Cooled',
      },
      img: '/assets/aistudio/wechai-550-midle__1__c0813098.jpg',
      gallery: ['/assets/aistudio/wechai-550-midle__1__c0813098.jpg', '/src/assets/images/product_perkins_generator_1796643637294.jpg'],
      pdf: '',
    },
    // Ornamental Fish Products
    {
      sku: 'MAK-FISH-KOI01',
      name: 'Japanese Kohaku & Tancho Koi Pair (5–7 Inch)',
      slug: 'japanese-kohaku-tancho-koi-pair',
      cat: 'japanese-koi',
      brand: 'Mak Fish Farm',
      kw: null,
      kva: null,
      price: 1200,
      stock: 45,
      featured: 1,
      sample: 0,
      short: 'Show-pattern white and crimson Kohaku & Tancho Koi bred at Jotbani Bazaar, Dinajpur.',
      full: 'Raised in clean aerated groundwater ponds at Mak Ornamental Fish Farm (Birampur, Dinajpur). Quarantined and conditioned for home garden ponds and indoor aquariums.',
      specs: {
        'Size': '5–7 Inches',
        'Origin': 'Birampur, Dinajpur Farm',
        'Water Temp': '18°C – 30°C',
        'Diet': 'Floating Koi Pellets',
        'Delivery': 'Oxygenated Live Packing',
      },
      img: '/src/assets/images/hero_ornamental_fish_1796643637066.jpg',
      gallery: ['/src/assets/images/hero_ornamental_fish_1796643637066.jpg', '/src/assets/images/product_ornamental_koi_1796643637547.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-FISH-KOI02',
      name: 'Yamabuki Ogon & Showa Koi Pond Pack (10 Fish)',
      slug: 'yamabuki-ogon-showa-koi-pond-pack',
      cat: 'commercial-hatchery-stock',
      brand: 'Mak Fish Farm',
      kw: null,
      kva: null,
      price: 4500,
      stock: 20,
      featured: 1,
      sample: 0,
      short: 'Balanced 10-fish pond starter pack featuring gold Yamabuki Ogon, Sanke, and Showa Koi.',
      full: 'Ideal for rooftop koi ponds, resort water gardens, and commercial pet retailers. Shipped nationwide via oxygenated transport.',
      specs: {
        'Quantity': '10 Healthy Juveniles (4–6 in)',
        'Varieties': 'Yamabuki Ogon, Showa, Sanke',
        'Farm Health': '14-Day Quarantine Verified',
      },
      img: '/src/assets/images/product_ornamental_koi_1796643637547.jpg',
      gallery: ['/src/assets/images/product_ornamental_koi_1796643637547.jpg', '/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png'],
      pdf: '',
    },
    {
      sku: 'MAK-FISH-GDF01',
      name: 'Red Cap Oranda & Ryukin Fancy Goldfish Trio',
      slug: 'red-cap-oranda-ryukin-goldfish-trio',
      cat: 'fancy-goldfish',
      brand: 'Mak Fish Farm',
      kw: null,
      kva: null,
      price: 950,
      stock: 30,
      featured: 0,
      sample: 1,
      short: 'Vibrant Red Cap Oranda and calico Ryukin fancy goldfish with flowing double tails.',
      full: 'Calm, hardy aquarium centerpieces bred in Dinajpur and acclimated for Dhaka tap water.',
      specs: {
        'Pack Size': '3 Fish (3–4 Inches)',
        'Tank Size': '60+ Liters Recommended',
        'Temperament': 'Peaceful Community',
      },
      img: '/src/assets/images/product_ornamental_koi_1796643637547.jpg',
      gallery: ['/src/assets/images/product_ornamental_koi_1796643637547.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-FISH-GUP01',
      name: 'Imported Strain Fancy Guppy Breeding Colony (6 Pairs)',
      slug: 'imported-strain-fancy-guppy-6-pairs',
      cat: 'guppy-molly-platy',
      brand: 'Mak Fish Farm',
      kw: null,
      kva: null,
      price: 1400,
      stock: 35,
      featured: 0,
      sample: 1,
      short: 'High-fin Mosaic, Full Red, and Blue Grass fancy guppy breeding pairs.',
      full: 'Prolific livebearers ideal for planted tanks and small-scale home breeders.',
      specs: {
        'Pack Size': '12 Fish (6 Male / 6 Female)',
        'Water pH': '6.8 – 7.6',
        'Breeding Grade': 'Selected Broodstock',
      },
      img: '/src/assets/images/product_ornamental_koi_1796643637547.jpg',
      gallery: ['/src/assets/images/product_ornamental_koi_1796643637547.jpg'],
      pdf: '',
    },
    {
      sku: 'MAK-FISH-MOL01',
      name: 'Balloon Molly & Sunset Platy Aquarium Pack (20 Fish)',
      slug: 'balloon-molly-sunset-platy-pack',
      cat: 'guppy-molly-platy',
      brand: 'Mak Fish Farm',
      kw: null,
      kva: null,
      price: 1100,
      stock: 25,
      featured: 0,
      sample: 1,
      short: 'Colorful wholesale & hobbyist pack of 20 hardy livebearer community fish.',
      full: 'Great algae grazers and active mid-water swimmers raised in mineral-balanced Dinajpur farm water.',
      specs: {
        'Pack Size': '20 Fish Mixed Colors',
        'Temp Range': '22°C – 28°C',
      },
      img: '/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png',
      gallery: ['/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png'],
      pdf: '',
    },
    {
      sku: 'MAK-FISH-ANG01',
      name: 'Platinum & Koi Angelfish Breeding Stock (4 Fish)',
      slug: 'platinum-koi-angelfish-breeding-stock',
      cat: 'angelfish-cichlids',
      brand: 'Mak Fish Farm',
      kw: null,
      kva: null,
      price: 1600,
      stock: 18,
      featured: 0,
      sample: 1,
      short: 'Graceful tall-fin Platinum White and Tri-Color Koi Angelfish ready for tall aquariums.',
      full: 'Hand-selected sub-adult angels raised in softly acidic, filtered hatchery tanks.',
      specs: {
        'Pack Size': '4 Sub-Adult Fish',
        'Min Tank Height': '18 Inches',
        'Origin': 'Mak Ornamental Fish Farm',
      },
      img: '/src/assets/images/product_ornamental_koi_1796643637547.jpg',
      gallery: ['/src/assets/images/product_ornamental_koi_1796643637547.jpg'],
      pdf: '',
    },
  ];

  for (const p of generatorRows) {
    insertProd.run(
      p.sku,
      p.name,
      p.slug,
      p.kw !== null ? 'generator' : 'fish',
      catIds[p.cat],
      p.brand,
      p.kw,
      p.kva,
      p.price,
      p.stock,
      p.featured,
      p.sample,
      p.short,
      p.full,
      JSON.stringify(p.specs),
      p.img,
      JSON.stringify(p.gallery),
      p.pdf
    );
  }
}

function getGeneratorImageByBrand(brand: string, gensetType: string): string {
  const b = brand.toLowerCase();
  if (gensetType.toLowerCase().includes('open')) {
    return '/assets/aistudio/wechai-550-midle__1__c0813098.jpg';
  }
  if (b.includes('cummins')) return '/src/assets/images/product_cummins_generator_1796643636193.jpg';
  if (b.includes('perkins')) return '/src/assets/images/product_perkins_generator_1796643637294.jpg';
  if (b.includes('honda') || b.includes('yanghang')) return '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg';
  return '/src/assets/images/product_ricardo_generator_1796643636249.jpg';
}

function getGeneratorCategorySlug(kw: number, gensetType: string): string {
  if (gensetType.toLowerCase().includes('open')) return 'open-type-industrial';
  if (kw <= 16) return 'compact-diesel-5-15kw';
  if (kw <= 56) return 'ricardo-silent-24-50kw';
  if (kw <= 160) return 'cummins-commercial-80-150kw';
  return 'perkins-heavy-200-400kw';
}

function sync2025GeneratorPriceList() {
  const applied = db
    .prepare("SELECT value FROM store_settings WHERE key = 'pricelist_2025_applied_v1'")
    .get() as { value: string } | undefined;
  if (applied?.value === '1') return;

  const cats = db.prepare('SELECT id, slug FROM categories').all() as { id: number; slug: string }[];
  const catMap: Record<string, number> = {};
  for (const c of cats) catMap[c.slug] = c.id;
  const fallbackCatId = cats[0]?.id;
  if (!fallbackCatId) return;

  const findBySku = db.prepare('SELECT id, specs_json FROM products WHERE sku = ?');
  const updateExisting = db.prepare('UPDATE products SET price_bdt = ?, specs_json = ? WHERE id = ?');
  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products (
      sku, name, slug, division, category_id, brand, power_kw, power_kva,
      price_bdt, stock_qty, is_featured, is_sample, short_desc, full_desc,
      specs_json, image_url, gallery_json, datasheet_pdf_url
    ) VALUES (?, ?, ?, 'generator', ?, ?, ?, ?, ?, 4, 0, 0, ?, ?, ?, ?, ?, '')
  `);

  const tx = db.transaction(() => {
    for (const item of GENERATOR_2025_RETAIL_LIST) {
      const existing = findBySku.get(item.sku) as { id: number; specs_json: string } | undefined;
      if (existing) {
        let specsObj: Record<string, string> = {};
        try {
          specsObj = JSON.parse(existing.specs_json || '{}');
        } catch {
          specsObj = {};
        }
        specsObj['Optional ATS (+5%)'] = `Tk. ${item.atsCostBdt.toLocaleString('en-US')}`;
        delete specsObj['Optional ATS'];
        delete specsObj['Optional ATS Board'];
        specsObj['Pricing Note'] = 'Excludes delivery & installation costs';
        updateExisting.run(item.retailPriceBdt, JSON.stringify(specsObj), existing.id);
      } else {
        const typeLabel = item.gensetType.toLowerCase().includes('open') ? 'Open' : 'Canopy';
        const catSlug = getGeneratorCategorySlug(item.kw, item.gensetType);
        const catId = catMap[catSlug] || fallbackCatId;
        const cleanBrandSlug = item.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const slug = `${item.kw}-kw-${item.kva}-kva-${cleanBrandSlug}-${typeLabel.toLowerCase()}-${item.sku.toLowerCase()}`;
        const name = `${item.kw} kW (${item.kva} kVA) ${item.brand} ${typeLabel} Diesel Generator`;
        const shortDesc = `${item.kw} kW / ${item.kva} kVA ${item.brand} (${item.engineModel}) ${item.gensetType} with ${item.alternatorModel} & ${item.controller}.`;
        const fullDesc = `${item.brand} ${item.kw} kW / ${item.kva} kVA diesel generating set powered by ${item.engineModel} engine, ${item.alternatorModel} (${item.alternatorType}) alternator, and ${item.controller} digital controller. Retail price excludes delivery & installation costs; optional ATS panel adds 5% (+Tk. ${item.atsCostBdt.toLocaleString('en-US')}).`;
        const specs = {
          'Rated Power': `${item.kw} kW / ${item.kva} kVA`,
          'Engine Model': item.engineModel,
          'Alternator': `${item.alternatorModel} (${item.alternatorType})`,
          'Controller': item.controller,
          'Configuration': item.gensetType,
          'Optional ATS (+5%)': `Tk. ${item.atsCostBdt.toLocaleString('en-US')}`,
          'Pricing Note': 'Excludes delivery & installation costs',
        };
        const img = getGeneratorImageByBrand(item.brand, item.gensetType);
        insertProduct.run(
          item.sku,
          name,
          slug,
          catId,
          item.brand === 'Cummins-AGG' ? 'Cummins' : item.brand,
          item.kw,
          item.kva,
          item.retailPriceBdt,
          shortDesc,
          fullDesc,
          JSON.stringify(specs),
          img,
          JSON.stringify([img])
        );
      }
    }

    db.prepare(
      "INSERT INTO store_settings (key, value) VALUES ('pricelist_2025_applied_v1', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"
    ).run();
  });

  tx();
}

function syncAttachedGeneratorMedia() {
  const applied = db
    .prepare("SELECT value FROM store_settings WHERE key = 'attached_gen_media_v1'")
    .get() as { value: string } | undefined;
  if (applied?.value === '1') return;

  const smartPowerImg = '/assets/aistudio/Smart_Power_618c0d63.jpeg';
  const cumminsPromoImg = '/assets/aistudio/Cummins_1_952d7224.jpeg';
  const cumminsStdImg = '/src/assets/images/product_cummins_generator_1796643636193.jpg';

  const tx = db.transaction(() => {
    // 1. Update 5 kW & 6 kW compact diesel units to Smart Power DG7800S photo
    db.prepare('UPDATE products SET image_url = ?, gallery_json = ? WHERE sku = ?').run(
      smartPowerImg,
      JSON.stringify([smartPowerImg, '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg', '/assets/aistudio/CATALOGUE_MAK_POWER_4a709beb.jpeg']),
      'MAK-GEN-005KW'
    );
    db.prepare('UPDATE products SET image_url = ?, gallery_json = ? WHERE sku = ?').run(
      smartPowerImg,
      JSON.stringify([smartPowerImg, '/assets/aistudio/CATALOGUE_MAK_POWER_4a709beb.jpeg']),
      'MAK-GEN-006KW'
    );

    // 2. Cleanly distinguish Ricardo 50 kW vs Cummins 50 kW
    db.prepare(
      'UPDATE products SET name = ?, brand = ?, is_sample = 0, image_url = ?, gallery_json = ? WHERE sku = ?'
    ).run(
      '50 kW (62.5 kVA) Ricardo Brushless Silent Diesel Generator',
      'Ricardo',
      '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
      JSON.stringify(['/src/assets/images/product_ricardo_generator_1796643636249.jpg']),
      'MAK-GEN-050KW'
    );

    // 3. Ensure Cummins 50 kW (62.5 kVA) Canopy exists and features the attached Cummins stock photo
    const cats = db.prepare('SELECT id, slug FROM categories').all() as { id: number; slug: string }[];
    const catMap: Record<string, number> = {};
    for (const c of cats) catMap[c.slug] = c.id;
    const catId = catMap['ricardo-silent-24-50kw'] || catMap['cummins-commercial-80-150kw'] || cats[0]?.id;

    if (catId) {
      const specsCummins50 = {
        'Rated Power': '50 kW / 62.5 kVA',
        'Engine Model': 'Cummins 4BTA3.9-G2',
        'Alternator': 'LSG224E / Copy Stamford (Brushless)',
        'Controller': 'DeepSea Electronic UK',
        'Configuration': 'Canopy Type (Silent Enclosure)',
        'Optional ATS (+5%)': 'Tk. 54,000',
        'Pricing Note': 'Excludes delivery & installation costs',
      };
      db.prepare(`
        INSERT INTO products (
          sku, name, slug, division, category_id, brand, power_kw, power_kva,
          price_bdt, stock_qty, is_featured, is_sample, short_desc, full_desc,
          specs_json, image_url, gallery_json, datasheet_pdf_url
        ) VALUES (?, ?, ?, 'generator', ?, 'Cummins', 50, 62.5, 1080000, 5, 1, 0, ?, ?, ?, ?, ?, '')
        ON CONFLICT(sku) DO UPDATE SET
          name = excluded.name,
          brand = excluded.brand,
          power_kw = excluded.power_kw,
          power_kva = excluded.power_kva,
          price_bdt = excluded.price_bdt,
          is_featured = 1,
          image_url = excluded.image_url,
          gallery_json = excluded.gallery_json,
          specs_json = excluded.specs_json
      `).run(
        'MAK-CUM-050KW',
        '50 kW (62.5 kVA) Cummins Silent Canopy Diesel Generator',
        '50-kw-62-5-kva-cummins-silent-canopy-diesel-generator',
        catId,
        '50 kW / 62.5 kVA original Cummins 4BTA3.9-G2 silent canopy diesel generator ready in Dhaka stock.',
        'Official Mak Power Generator 50 kW / 62.5 kVA Cummins silent canopy unit powered by Cummins 4BTA3.9-G2 engine, brushless Stamford-copy/Leroy Somer alternator, and DeepSea UK digital controller. Retail price excludes delivery and installation costs; optional ATS panel adds 5% (+Tk. 54,000).',
        JSON.stringify(specsCummins50),
        cumminsPromoImg,
        JSON.stringify([cumminsPromoImg, cumminsStdImg])
      );
    }

    // 4. Also add Cummins promo photo to Cummins 48 kW gallery
    db.prepare('UPDATE products SET image_url = ?, gallery_json = ? WHERE sku = ?').run(
      cumminsPromoImg,
      JSON.stringify([cumminsPromoImg, cumminsStdImg]),
      'MAK-CUM-048KW'
    );

    db.prepare(
      "INSERT INTO store_settings (key, value) VALUES ('attached_gen_media_v1', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"
    ).run();
  });

  tx();
}

function syncMakBayTechCatalog() {
  const applied = db
    .prepare("SELECT value FROM store_settings WHERE key = 'makbaytech_catalog_v1'")
    .get() as { value: string } | undefined;
  if (applied?.value === '1') return;

  const insertCat = db.prepare(`
    INSERT INTO categories (name, slug, division, description, image_url, sort_order)
    VALUES (?, ?, 'tech', ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      division = 'tech',
      description = excluded.description,
      image_url = excluded.image_url,
      sort_order = excluded.sort_order
  `);

  const upsertProduct = db.prepare(`
    INSERT INTO products (
      sku, name, slug, division, category_id, brand, power_kw, power_kva,
      price_bdt, stock_qty, is_featured, is_sample, short_desc, full_desc,
      specs_json, image_url, gallery_json, datasheet_pdf_url
    ) VALUES (?, ?, ?, 'tech', ?, 'MakBayTech', NULL, NULL, ?, 99, ?, 0, ?, ?, ?, ?, ?, '')
    ON CONFLICT(sku) DO UPDATE SET
      name = excluded.name,
      division = 'tech',
      category_id = excluded.category_id,
      price_bdt = excluded.price_bdt,
      is_featured = excluded.is_featured,
      short_desc = excluded.short_desc,
      full_desc = excluded.full_desc,
      specs_json = excluded.specs_json,
      image_url = excluded.image_url,
      gallery_json = excluded.gallery_json
  `);

  const tx = db.transaction(() => {
    const catIdBySlug: Record<string, number> = {};
    for (const cat of MAKBAYTECH_CATEGORIES) {
      insertCat.run(cat.name, cat.slug, cat.description, cat.imageUrl, cat.sortOrder);
      const row = db.prepare('SELECT id FROM categories WHERE slug = ?').get(cat.slug) as
        | { id: number }
        | undefined;
      if (row) catIdBySlug[cat.slug] = row.id;
    }

    for (const pkg of MAKBAYTECH_PACKAGES) {
      const catId = catIdBySlug[pkg.categorySlug];
      if (!catId) continue;
      const catMeta = MAKBAYTECH_CATEGORIES.find((c) => c.slug === pkg.categorySlug);
      const specs = {
        Service: catMeta?.name || 'MakBayTech Digital Service',
        'Listed Price': pkg.priceDisplay,
        "What's Included": pkg.included,
        Delivery: 'Digital Delivery · Zero Physical Shipping Fee',
        Website: 'www.makbaytech.com',
      };
      const fullDesc = `${pkg.name} (${pkg.priceDisplay}) by MakBayTech Digital Innovation (${catMeta?.name || ''}). Included deliverables: ${pkg.included}. Order directly online at MakBayTech Shop or request custom integration via Dhaka office (+88 01772561925).`;

      upsertProduct.run(
        pkg.sku,
        pkg.name,
        pkg.slug,
        catId,
        pkg.priceBdt,
        pkg.featured ? 1 : 0,
        pkg.included,
        fullDesc,
        JSON.stringify(specs),
        pkg.imageUrl,
        JSON.stringify([pkg.imageUrl])
      );
    }

    db.prepare(
      "INSERT INTO store_settings (key, value) VALUES ('makbaytech_catalog_v1', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"
    ).run();
  });

  tx();
}
