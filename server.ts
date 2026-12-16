import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { db, initDatabase, hashPassword, verifyPassword, seedCategoriesAndProducts } from './server/db.ts';
import { formatGeneratorPriceListForAI } from './server/priceList.ts';
import { formatMakBayTechPriceListForAI } from './shared/makbaytechCatalog.ts';

initDatabase();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

// Ephemeral fallback signing key when SESSION_SECRET env is not provided
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  sub: number;
  username: string;
  role: 'admin' | 'customer';
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 12): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  user?: TokenPayload;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Admin authorization required' });
    return;
  }
  req.user = payload;
  next();
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Sign in required' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(403).json({ error: 'Customer authorization required' });
    return;
  }
  req.user = payload;
  next();
}

function getSessionId(req: Request): string {
  const raw = (req.headers['x-cart-session'] as string) || '';
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || 'guest-default';
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM store_settings').all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

// ==========================================
// PUBLIC STOREFRONT API
// ==========================================

app.get('/api/store-info', (_req, res) => {
  const settings = getSettingsMap();
  const slides = db
    .prepare('SELECT * FROM hero_slides WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
    .all();
  const categories = db
    .prepare(`
      SELECT c.*, COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `)
    .all();
  res.json({ settings, slides, categories });
});

app.get('/api/products', (req, res) => {
  const { division, category, brand, minKw, maxKw, search, featured, sort } = req.query;
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (
    division &&
    typeof division === 'string' &&
    (division === 'generator' || division === 'fish' || division === 'tech')
  ) {
    conditions.push('p.division = ?');
    params.push(division);
  }
  if (category && typeof category === 'string' && category !== 'all') {
    conditions.push('c.slug = ?');
    params.push(category);
  }
  if (brand && typeof brand === 'string' && brand !== 'all') {
    conditions.push('LOWER(p.brand) = LOWER(?)');
    params.push(brand);
  }
  if (minKw && !Number.isNaN(Number(minKw))) {
    conditions.push('p.power_kw >= ?');
    params.push(Number(minKw));
  }
  if (maxKw && !Number.isNaN(Number(maxKw))) {
    conditions.push('p.power_kw <= ?');
    params.push(Number(maxKw));
  }
  if (featured === '1' || featured === 'true') {
    conditions.push('p.is_featured = 1');
  }
  if (search && typeof search === 'string' && search.trim()) {
    const q = `%${search.trim()}%`;
    conditions.push('(p.name LIKE ? OR p.brand LIKE ? OR p.sku LIKE ? OR p.short_desc LIKE ?)');
    params.push(q, q, q, q);
  }

  let orderBy = 'p.is_featured DESC, COALESCE(p.power_kw, 9999) ASC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price_bdt ASC';
  else if (sort === 'price_desc') orderBy = 'p.price_bdt DESC';
  else if (sort === 'kw_asc') orderBy = 'COALESCE(p.power_kw, 9999) ASC, p.price_bdt ASC';
  else if (sort === 'newest') orderBy = 'p.id DESC';

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY ${orderBy}
    `)
    .all(...params);

  res.json({ products: rows });
});

app.get('/api/products/:slug', (req, res) => {
  const product = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE p.slug = ?
    `)
    .get(req.params.slug) as Record<string, unknown> | undefined;

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const related = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE p.division = ? AND p.id != ?
      ORDER BY p.is_featured DESC, p.id ASC
      LIMIT 3
    `)
    .all(product.division, product.id);

  res.json({ product, related });
});

app.get('/api/blog', (_req, res) => {
  const posts = db
    .prepare('SELECT * FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC, id DESC')
    .all();
  res.json({ posts });
});

app.get('/api/blog/:slug', (req, res) => {
  const post = db
    .prepare('SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1')
    .get(req.params.slug);
  if (!post) {
    res.status(404).json({ error: 'Article not found' });
    return;
  }
  res.json({ post });
});

// ==========================================
// SERVER-PERSISTED CART & WISHLIST
// ==========================================

interface CartRow {
  id: number;
  product_id: number;
  quantity: number;
  include_ats: number;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  division: string;
  power_kw: number | null;
  power_kva: number | null;
  price_bdt: number;
  image_url: string;
  stock_qty: number;
}

function getCartPayload(sessionId: string) {
  const items = db
    .prepare(`
      SELECT ci.id, ci.product_id, ci.quantity, ci.include_ats,
             p.name, p.slug, p.sku, p.brand, p.division, p.power_kw, p.power_kva,
             p.price_bdt, p.image_url, p.stock_qty
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.session_id = ?
      ORDER BY ci.id ASC
    `)
    .all(sessionId) as CartRow[];

  const settings = getSettingsMap();
  const atsUnit = Number(settings.ats_base_price_bdt || 20000);

  let subtotal = 0;
  const enriched = items.map((item) => {
    const unitPrice = Number(item.price_bdt);
    const atsCost =
      item.include_ats && item.division === 'generator'
        ? Math.round(unitPrice * 0.05)
        : 0;
    const lineTotal = (unitPrice + atsCost) * Number(item.quantity);
    subtotal += lineTotal;
    return { ...item, ats_unit_price_bdt: atsCost, line_total_bdt: lineTotal };
  });

  return { items: enriched, subtotal_bdt: subtotal };
}

app.get('/api/cart', (req, res) => {
  const sessionId = getSessionId(req);
  res.json(getCartPayload(sessionId));
});

app.post('/api/cart', (req, res) => {
  const sessionId = getSessionId(req);
  const { productId, quantity = 1, includeAts = false } = req.body || {};
  const pid = Number(productId);
  const qty = Math.max(1, Math.min(50, Number(quantity) || 1));

  const product = db.prepare('SELECT id, division FROM products WHERE id = ?').get(pid) as
    | { id: number; division: string }
    | undefined;
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const atsFlag = includeAts && product.division === 'generator' ? 1 : 0;
  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE session_id = ? AND product_id = ?')
    .get(sessionId, pid) as { id: number; quantity: number } | undefined;

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ?, include_ats = ? WHERE id = ?').run(
      Math.min(50, existing.quantity + qty),
      atsFlag,
      existing.id
    );
  } else {
    db.prepare(
      'INSERT INTO cart_items (session_id, product_id, quantity, include_ats) VALUES (?, ?, ?, ?)'
    ).run(sessionId, pid, qty, atsFlag);
  }

  res.json(getCartPayload(sessionId));
});

app.patch('/api/cart/:itemId', (req, res) => {
  const sessionId = getSessionId(req);
  const itemId = Number(req.params.itemId);
  const { quantity, includeAts } = req.body || {};

  const existing = db
    .prepare('SELECT * FROM cart_items WHERE id = ? AND session_id = ?')
    .get(itemId, sessionId) as { id: number; quantity: number; include_ats: number } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Cart item not found' });
    return;
  }

  const nextQty = quantity !== undefined ? Math.max(1, Math.min(50, Number(quantity) || 1)) : existing.quantity;
  const nextAts = includeAts !== undefined ? (includeAts ? 1 : 0) : existing.include_ats;

  db.prepare('UPDATE cart_items SET quantity = ?, include_ats = ? WHERE id = ?').run(nextQty, nextAts, itemId);
  res.json(getCartPayload(sessionId));
});

app.delete('/api/cart/:itemId', (req, res) => {
  const sessionId = getSessionId(req);
  db.prepare('DELETE FROM cart_items WHERE id = ? AND session_id = ?').run(Number(req.params.itemId), sessionId);
  res.json(getCartPayload(sessionId));
});

app.get('/api/wishlist', (req, res) => {
  const sessionId = getSessionId(req);
  const items = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM wishlist_items wi
      JOIN products p ON wi.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      WHERE wi.session_id = ?
      ORDER BY wi.created_at DESC
    `)
    .all(sessionId);
  res.json({ items });
});

app.post('/api/wishlist/toggle', (req, res) => {
  const sessionId = getSessionId(req);
  const pid = Number(req.body?.productId);
  if (!pid) {
    res.status(400).json({ error: 'Invalid product ID' });
    return;
  }
  const existing = db
    .prepare('SELECT id FROM wishlist_items WHERE session_id = ? AND product_id = ?')
    .get(sessionId, pid) as { id: number } | undefined;
  if (existing) {
    db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT OR IGNORE INTO wishlist_items (session_id, product_id) VALUES (?, ?)').run(sessionId, pid);
  }
  const items = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug
      FROM wishlist_items wi
      JOIN products p ON wi.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      WHERE wi.session_id = ?
      ORDER BY wi.created_at DESC
    `)
    .all(sessionId);
  res.json({ items, wishlisted: !existing });
});

// ==========================================
// CHECKOUT, ORDERS & TRACKING
// ==========================================

app.post('/api/orders', (req, res) => {
  const sessionId = getSessionId(req);
  const {
    customer_name,
    customer_phone,
    customer_email = '',
    shipping_address,
    city = 'Dhaka',
    payment_method = 'cod',
    include_installation = false,
    notes = '',
  } = req.body || {};

  if (!customer_name?.trim() || !customer_phone?.trim() || !shipping_address?.trim()) {
    res.status(400).json({ error: 'Name, phone number, and delivery address are required.' });
    return;
  }

  const cart = getCartPayload(sessionId);
  if (cart.items.length === 0) {
    res.status(400).json({ error: 'Your shopping cart is empty.' });
    return;
  }

  const settings = getSettingsMap();
  const hasGenerator = cart.items.some((i) => i.division === 'generator');
  const hasFish = cart.items.some((i) => i.division === 'fish');
  const installFee = include_installation && hasGenerator ? Number(settings.installation_fee_bdt || 5000) : 0;
  const isDhaka = String(city).toLowerCase().includes('dhaka');
  const deliveryFee = hasGenerator
    ? isDhaka
      ? Number(settings.dhaka_transport_fee_bdt || 5000)
      : 15000
    : hasFish
      ? isDhaka
        ? 150
        : 400
      : 0;
  const totalBdt = cart.subtotal_bdt + installFee + deliveryFee;

  const orderNumber = `MB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Optional customer attribution if signed in
  let customerId: number | null = null;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7).trim());
    if (payload && payload.role === 'customer') customerId = payload.sub;
  }

  const createTx = db.transaction(() => {
    const info = db
      .prepare(`
        INSERT INTO orders (
          order_number, customer_id, customer_name, customer_phone, customer_email,
          shipping_address, city, payment_method, include_installation,
          subtotal_bdt, delivery_fee_bdt, total_bdt, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `)
      .run(
        orderNumber,
        customerId,
        customer_name.trim(),
        customer_phone.trim(),
        String(customer_email).trim(),
        shipping_address.trim(),
        String(city).trim(),
        String(payment_method),
        include_installation ? 1 : 0,
        cart.subtotal_bdt + installFee,
        deliveryFee,
        totalBdt,
        String(notes).trim()
      );

    const orderId = Number(info.lastInsertRowid);
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, sku, unit_price_bdt, ats_price_bdt, quantity)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of cart.items) {
      insertItem.run(
        orderId,
        item.product_id,
        item.name,
        item.sku,
        item.price_bdt,
        item.ats_unit_price_bdt,
        item.quantity
      );
    }

    db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(sessionId);
    return orderId;
  });

  const orderId = createTx();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  res.status(201).json({ order, items });
});

app.get('/api/orders/track/:orderNumber', (req, res) => {
  const orderNumber = req.params.orderNumber.trim().toUpperCase();
  const order = db
    .prepare(
      'SELECT id, order_number, customer_name, city, payment_method, include_installation, subtotal_bdt, delivery_fee_bdt, total_bdt, status, created_at FROM orders WHERE UPPER(order_number) = ?'
    )
    .get(orderNumber) as { id: number } | undefined;

  if (!order) {
    res.status(404).json({ error: 'Order number not found. Check your receipt (e.g. MB-2026-1042).' });
    return;
  }

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order, items });
});

app.post('/api/inquiries', (req, res) => {
  const {
    name,
    phone,
    email = '',
    company = '',
    division = 'generator',
    product_interest = 'General Inquiry',
    message,
  } = req.body || {};

  if (!name?.trim() || !phone?.trim() || !message?.trim()) {
    res.status(400).json({ error: 'Name, phone number, and inquiry message are required.' });
    return;
  }

  const info = db
    .prepare(`
      INSERT INTO quote_inquiries (name, phone, email, company, division, product_interest, message)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      name.trim(),
      phone.trim(),
      String(email).trim(),
      String(company).trim(),
      String(division),
      String(product_interest).trim(),
      message.trim()
    );

  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

// ==========================================
// CUSTOMER ACCOUNTS
// ==========================================

app.post('/api/customers/register', (req, res) => {
  const { name, email, phone, password, address = '', city = 'Dhaka' } = req.body || {};
  if (!name?.trim() || !email?.trim() || !phone?.trim() || !password || String(password).length < 6) {
    res.status(400).json({ error: 'Name, email, phone, and a password (min 6 chars) are required.' });
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM customers WHERE email = ?').get(cleanEmail);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const info = db
    .prepare(
      'INSERT INTO customers (name, email, phone, password_hash, address, city) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(name.trim(), cleanEmail, phone.trim(), hashPassword(String(password)), address.trim(), city.trim());

  const id = Number(info.lastInsertRowid);
  const token = signToken({ sub: id, username: cleanEmail, role: 'customer' });
  res.status(201).json({
    token,
    customer: { id, name: name.trim(), email: cleanEmail, phone: phone.trim(), address, city },
  });
});

app.post('/api/customers/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.trim() || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const customer = db
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email.trim().toLowerCase()) as
    | {
        id: number;
        name: string;
        email: string;
        phone: string;
        password_hash: string;
        address: string;
        city: string;
      }
    | undefined;

  if (!customer || !verifyPassword(String(password), customer.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ sub: customer.id, username: customer.email, role: 'customer' });
  res.json({
    token,
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
    },
  });
});

app.get('/api/customers/me', requireCustomer, (req: AuthedRequest, res) => {
  const customer = db
    .prepare('SELECT id, name, email, phone, address, city, created_at FROM customers WHERE id = ?')
    .get(req.user!.sub);
  const orders = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC')
    .all(req.user!.sub);
  res.json({ customer, orders });
});

// ==========================================
// ADMIN AUTH & MANAGEMENT API
// ==========================================

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username?.trim() || !password) {
    res.status(400).json({ error: 'Login name and password are required.' });
    return;
  }

  const admin = db
    .prepare('SELECT * FROM admins WHERE username = ?')
    .get(username.trim()) as { id: number; username: string; password_hash: string } | undefined;

  if (!admin || !verifyPassword(String(password), admin.password_hash)) {
    res.status(401).json({ error: 'Invalid admin login name or password.' });
    return;
  }

  const token = signToken({ sub: admin.id, username: admin.username, role: 'admin' });
  res.json({ token, admin: { id: admin.id, username: admin.username } });
});

app.get('/api/admin/me', requireAdmin, (req: AuthedRequest, res) => {
  res.json({ admin: { id: req.user!.sub, username: req.user!.username } });
});

app.post('/api/admin/change-password', requireAdmin, (req: AuthedRequest, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
    return;
  }
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.user!.sub) as
    | { id: number; password_hash: string }
    | undefined;
  if (!admin || !verifyPassword(String(currentPassword), admin.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(String(newPassword)), admin.id);
  res.json({ ok: true });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalProducts = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  const sampleProducts = (db.prepare('SELECT COUNT(*) as c FROM products WHERE is_sample = 1').get() as { c: number }).c;
  const totalOrders = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  const totalRevenue = (
    db.prepare("SELECT COALESCE(SUM(total_bdt), 0) as s FROM orders WHERE status != 'cancelled'").get() as {
      s: number;
    }
  ).s;
  const totalBlogs = (db.prepare('SELECT COUNT(*) as c FROM blog_posts').get() as { c: number }).c;
  const openInquiries = (
    db.prepare("SELECT COUNT(*) as c FROM quote_inquiries WHERE status = 'new'").get() as { c: number }
  ).c;

  res.json({
    stats: {
      totalProducts,
      sampleProducts,
      totalOrders,
      totalRevenue,
      totalBlogs,
      openInquiries,
    },
  });
});

// Admin Products CRUD + Sample Controls
app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const products = db
    .prepare(`
      SELECT p.*, c.name as category_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      ORDER BY p.id DESC
    `)
    .all();
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all();
  res.json({ products, categories });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const {
    sku,
    name,
    division = 'generator',
    category_id,
    brand,
    power_kw = null,
    power_kva = null,
    price_bdt,
    stock_qty = 5,
    is_featured = 0,
    short_desc,
    full_desc = '',
    specs_json = '{}',
    image_url,
    datasheet_pdf_url = '',
  } = req.body || {};

  if (!sku?.trim() || !name?.trim() || !category_id || !brand?.trim() || price_bdt === undefined) {
    res.status(400).json({ error: 'SKU, name, category, brand, and price are required.' });
    return;
  }

  const slug = `${slugify(name)}-${Date.now().toString().slice(-4)}`;
  const safeImage =
    image_url?.trim() ||
    (division === 'fish'
      ? '/src/assets/images/product_ornamental_koi_1796643637547.jpg'
      : '/src/assets/images/product_ricardo_generator_1796643636249.jpg');

  try {
    const info = db
      .prepare(`
        INSERT INTO products (
          sku, name, slug, division, category_id, brand, power_kw, power_kva,
          price_bdt, stock_qty, is_featured, is_sample, short_desc, full_desc,
          specs_json, image_url, gallery_json, datasheet_pdf_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        sku.trim(),
        name.trim(),
        slug,
        division,
        Number(category_id),
        brand.trim(),
        power_kw !== null && power_kw !== '' ? Number(power_kw) : null,
        power_kva !== null && power_kva !== '' ? Number(power_kva) : null,
        Number(price_bdt),
        Number(stock_qty) || 0,
        is_featured ? 1 : 0,
        String(short_desc || name).trim(),
        String(full_desc || short_desc || name).trim(),
        typeof specs_json === 'string' ? specs_json : JSON.stringify(specs_json),
        safeImage,
        JSON.stringify([safeImage]),
        String(datasheet_pdf_url || '').trim()
      );
    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ product: created });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create product';
    res.status(400).json({ error: message });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const {
    name,
    brand,
    category_id,
    division,
    power_kw,
    power_kva,
    price_bdt,
    stock_qty,
    is_featured,
    short_desc,
    full_desc,
    image_url,
    datasheet_pdf_url,
  } = req.body || {};

  db.prepare(`
    UPDATE products
    SET name = COALESCE(?, name),
        brand = COALESCE(?, brand),
        category_id = COALESCE(?, category_id),
        division = COALESCE(?, division),
        power_kw = ?,
        power_kva = ?,
        price_bdt = COALESCE(?, price_bdt),
        stock_qty = COALESCE(?, stock_qty),
        is_featured = COALESCE(?, is_featured),
        short_desc = COALESCE(?, short_desc),
        full_desc = COALESCE(?, full_desc),
        image_url = COALESCE(?, image_url),
        datasheet_pdf_url = COALESCE(?, datasheet_pdf_url),
        is_sample = 0
    WHERE id = ?
  `).run(
    name ?? null,
    brand ?? null,
    category_id ? Number(category_id) : null,
    division ?? null,
    power_kw !== null && power_kw !== '' && power_kw !== undefined ? Number(power_kw) : null,
    power_kva !== null && power_kva !== '' && power_kva !== undefined ? Number(power_kva) : null,
    price_bdt !== undefined ? Number(price_bdt) : null,
    stock_qty !== undefined ? Number(stock_qty) : null,
    is_featured !== undefined ? (is_featured ? 1 : 0) : null,
    short_desc ?? null,
    full_desc ?? null,
    image_url ?? null,
    datasheet_pdf_url ?? null,
    id
  );
  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ product: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM products WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.post('/api/admin/products/clear-samples', requireAdmin, (_req, res) => {
  const info = db.prepare('DELETE FROM products WHERE is_sample = 1').run();
  res.json({ deleted: info.changes });
});

app.post('/api/admin/products/restore-catalog', requireAdmin, (_req, res) => {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM products').run();
    db.prepare('DELETE FROM categories').run();
    seedCategoriesAndProducts();
  });
  tx();
  res.json({ ok: true });
});

// Admin Blog Management
app.get('/api/admin/blog', requireAdmin, (_req, res) => {
  const posts = db.prepare('SELECT * FROM blog_posts ORDER BY id DESC').all();
  res.json({ posts });
});

app.post('/api/admin/blog', requireAdmin, (req, res) => {
  const { title, category = 'Power Engineering', author = 'Mak International', excerpt, content, cover_image, is_published = 1 } = req.body || {};
  if (!title?.trim() || !excerpt?.trim() || !content?.trim()) {
    res.status(400).json({ error: 'Title, excerpt, and article content are required.' });
    return;
  }

  const slug = `${slugify(title)}-${Date.now().toString().slice(-4)}`;
  const image = cover_image?.trim() || '/src/assets/images/hero_power_generator_1796643635540.jpg';
  const info = db
    .prepare(`
      INSERT INTO blog_posts (title, slug, category, author, excerpt, content, cover_image, is_published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(title.trim(), slug, category.trim(), author.trim(), excerpt.trim(), content.trim(), image, is_published ? 1 : 0);

  const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ post });
});

app.put('/api/admin/blog/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { title, category, author, excerpt, content, cover_image, is_published } = req.body || {};
  db.prepare(`
    UPDATE blog_posts
    SET title = COALESCE(?, title),
        category = COALESCE(?, category),
        author = COALESCE(?, author),
        excerpt = COALESCE(?, excerpt),
        content = COALESCE(?, content),
        cover_image = COALESCE(?, cover_image),
        is_published = COALESCE(?, is_published)
    WHERE id = ?
  `).run(
    title ?? null,
    category ?? null,
    author ?? null,
    excerpt ?? null,
    content ?? null,
    cover_image ?? null,
    is_published !== undefined ? (is_published ? 1 : 0) : null,
    id
  );
  const post = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
  res.json({ post });
});

app.delete('/api/admin/blog/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM blog_posts WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Admin Store Settings
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({ settings: getSettingsMap() });
});

function isSafeLogoUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const updates = req.body?.settings;
  if (!updates || typeof updates !== 'object') {
    res.status(400).json({ error: 'Invalid settings payload' });
    return;
  }
  if (typeof updates.site_logo_url === 'string' && !isSafeLogoUrl(updates.site_logo_url.trim())) {
    res.status(400).json({ error: 'Logo URL must be a valid http(s) URL or local /uploads path.' });
    return;
  }
  if (typeof updates.facebook_url === 'string' && !isSafeLogoUrl(updates.facebook_url.trim())) {
    res.status(400).json({ error: 'Facebook URL must start with http:// or https://.' });
    return;
  }
  if (typeof updates.youtube_url === 'string' && !isSafeLogoUrl(updates.youtube_url.trim())) {
    res.status(400).json({ error: 'YouTube URL must start with http:// or https://.' });
    return;
  }
  if (typeof updates.hero_music_url === 'string' && !isSafeLogoUrl(updates.hero_music_url.trim())) {
    res.status(400).json({ error: 'Hero music URL must be a valid http(s) URL or local /uploads path.' });
    return;
  }
  const upsert = db.prepare(
    'INSERT INTO store_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      if (typeof key === 'string' && typeof value === 'string') {
        upsert.run(key.slice(0, 80), value.trim().slice(0, 2000));
      }
    }
  });
  tx();
  res.json({ settings: getSettingsMap() });
});

app.post('/api/admin/upload-logo', requireAdmin, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Please upload a valid PNG, JPG, or WebP image file.' });
    return;
  }

  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
    res.status(400).json({ error: 'Logo file must be under 2 MB.' });
    return;
  }

  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const fileName = `site-logo-${Date.now()}.${ext}`;
  const targetPath = path.resolve(uploadsDir, fileName);
  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  const logoUrl = `/uploads/${fileName}`;
  db.prepare(
    "INSERT INTO store_settings (key, value) VALUES ('site_logo_url', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(logoUrl);

  res.json({ logo_url: logoUrl, settings: getSettingsMap() });
});

// Admin Orders & Inquiries
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all() as Array<Record<string, unknown>>;
  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({ ...o, items: getItems.all(o.id) }));
  res.json({ orders: enriched });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const allowed = ['pending', 'confirmed', 'dispatched', 'installed', 'cancelled'];
  const status = String(req.body?.status || '');
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid order status' });
    return;
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
  const inquiries = db.prepare('SELECT * FROM quote_inquiries ORDER BY id DESC').all();
  res.json({ inquiries });
});

app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
  const status = String(req.body?.status || 'contacted');
  db.prepare('UPDATE quote_inquiries SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.json({ ok: true });
});

// Admin Hero Slides
app.get('/api/admin/slides', requireAdmin, (_req, res) => {
  const slides = db.prepare('SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC').all();
  res.json({ slides });
});

app.post('/api/admin/upload-slide-image', requireAdmin, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const imgMatch = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  const vidMatch = /^data:video\/(mp4|webm);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!imgMatch && !vidMatch) {
    res.status(400).json({ error: 'Please upload a valid PNG, JPG, WebP photo, or MP4/WebM clip.' });
    return;
  }

  const ext = imgMatch ? (imgMatch[1] === 'jpeg' ? 'jpg' : imgMatch[1]) : vidMatch![1];
  const base64Body = imgMatch ? imgMatch[2] : vidMatch![2];
  const maxBytes = vidMatch ? 8 * 1024 * 1024 : 4 * 1024 * 1024;
  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    res.status(400).json({ error: vidMatch ? 'Hero video clip must be under 8 MB.' : 'Hero slideshow photo must be under 4 MB.' });
    return;
  }

  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const fileName = `hero-slide-${Date.now()}.${ext}`;
  const targetPath = path.resolve(uploadsDir, fileName);
  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  res.json({ image_url: `/uploads/${fileName}` });
});

app.post('/api/admin/upload-music', requireAdmin, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const customTitle = String(req.body?.title || '').trim();
  const originalFileName = String(req.body?.fileName || '').trim().toLowerCase();
  const match = /^data:([^;,]+)(?:;[^,]*)?;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Please upload a valid MP3, WAV, OGG, M4A, or WebM audio file.' });
    return;
  }

  const mime = match[1].toLowerCase();
  const extFromName = /\.(mp3|wav|ogg|m4a|aac|webm)$/i.exec(originalFileName)?.[1]?.toLowerCase();
  let ext = '';
  if (mime === 'audio/mpeg' || mime === 'audio/mp3' || mime === 'audio/mpeg3' || mime === 'audio/x-mpeg-3') ext = 'mp3';
  else if (mime === 'audio/wav' || mime === 'audio/x-wav' || mime === 'audio/wave') ext = 'wav';
  else if (mime === 'audio/ogg' || mime === 'audio/vorbis' || mime === 'application/ogg') ext = 'ogg';
  else if (mime === 'audio/mp4' || mime === 'audio/x-m4a' || mime === 'audio/m4a' || mime === 'audio/aac') ext = 'm4a';
  else if (mime === 'audio/webm') ext = 'webm';
  else if ((mime === 'application/octet-stream' || mime === 'video/mp4') && extFromName) ext = extFromName;

  if (!ext) {
    res.status(400).json({ error: 'Unsupported audio format. Please upload an MP3, WAV, OGG, M4A, or WebM file.' });
    return;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
    res.status(400).json({ error: 'Hero background music file must be under 10 MB.' });
    return;
  }

  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  const fileName = `hero-music-${Date.now()}.${ext}`;
  const targetPath = path.resolve(uploadsDir, fileName);
  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  const musicUrl = `/uploads/${fileName}`;
  const upsert = db.prepare(
    'INSERT INTO store_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  upsert.run('hero_music_url', musicUrl);
  if (customTitle) {
    upsert.run('hero_music_title', customTitle.slice(0, 140));
  }

  res.json({ music_url: musicUrl, settings: getSettingsMap() });
});

app.post('/api/admin/slides', requireAdmin, (req, res) => {
  const { title, subtitle, cta_label = 'Explore', cta_link = '/shop', image_url, division = 'generator', sort_order = 1 } = req.body || {};
  if (!title?.trim() || !subtitle?.trim() || !image_url?.trim()) {
    res.status(400).json({ error: 'Title, subtitle, and image URL are required.' });
    return;
  }
  if (!isSafeLogoUrl(String(image_url).trim())) {
    res.status(400).json({ error: 'Slide image URL must be a valid http(s) URL or local /uploads path.' });
    return;
  }
  const info = db
    .prepare(
      'INSERT INTO hero_slides (title, subtitle, cta_label, cta_link, image_url, division, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)'
    )
    .run(title.trim(), subtitle.trim(), cta_label.trim(), cta_link.trim(), image_url.trim(), division === 'fish' ? 'fish' : 'generator', Number(sort_order) || 1);
  res.status(201).json({ slide: db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(Number(info.lastInsertRowid)) });
});

app.put('/api/admin/slides/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Hero slide not found.' });
    return;
  }

  const title = req.body?.title !== undefined ? String(req.body.title).trim() : String(existing.title);
  const subtitle = req.body?.subtitle !== undefined ? String(req.body.subtitle).trim() : String(existing.subtitle);
  const cta_label = req.body?.cta_label !== undefined ? String(req.body.cta_label).trim() : String(existing.cta_label);
  const cta_link = req.body?.cta_link !== undefined ? String(req.body.cta_link).trim() : String(existing.cta_link);
  const image_url = req.body?.image_url !== undefined ? String(req.body.image_url).trim() : String(existing.image_url);
  const division =
    req.body?.division !== undefined
      ? (req.body.division === 'fish' ? 'fish' : 'generator')
      : String(existing.division);
  const sort_order = req.body?.sort_order !== undefined ? Number(req.body.sort_order) || 1 : Number(existing.sort_order) || 1;

  if (!title || !subtitle || !image_url) {
    res.status(400).json({ error: 'Title, subtitle, and image URL are required.' });
    return;
  }
  if (!isSafeLogoUrl(image_url)) {
    res.status(400).json({ error: 'Slide image URL must be a valid http(s) URL or local /uploads path.' });
    return;
  }

  db.prepare(
    'UPDATE hero_slides SET title = ?, subtitle = ?, cta_label = ?, cta_link = ?, image_url = ?, division = ?, sort_order = ? WHERE id = ?'
  ).run(title, subtitle, cta_label || 'Explore Now', cta_link || '/shop', image_url, division, sort_order, id);

  res.json({ slide: db.prepare('SELECT * FROM hero_slides WHERE id = ?').get(id) });
});

app.delete('/api/admin/slides/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM hero_slides WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// ==========================================
// AI CUSTOMER SUPPORT CHAT & VOICE API
// ==========================================

function buildSupportSystemInstruction(languageName = 'English'): string {
  const settings = getSettingsMap();
  const fishAndStoreLines = db
    .prepare(
      "SELECT name, brand, price_bdt, stock_qty, short_desc FROM products WHERE division = 'fish' ORDER BY id ASC LIMIT 30"
    )
    .all() as Array<{ name: string; brand: string; price_bdt: number; stock_qty: number; short_desc: string }>;

  const generatorRetailLines = formatGeneratorPriceListForAI();
  const makbaytechLines = formatMakBayTechPriceListForAI();
  const fishCatalogLines = fishAndStoreLines
    .map(
      (p) =>
        `- ${p.name} [${p.brand}]: Tk. ${p.price_bdt.toLocaleString('en-US')} (Stock: ${p.stock_qty}) — ${p.short_desc}`
    )
    .join('\n');

  return `You are the official customer support specialist for ${settings.company_name || 'Mak International'} (${settings.website || 'www.makbay.com'}), operating four divisions and sister concerns:
1. ${settings.generator_brand_name || 'Mak Power Generator'}: Diesel generators from 3 kW to 400 kW (Honda, Yanghang, Ricardo, Lambert, Evol, Cummins, Perkins, Smart Gen), ATS panels, and nationwide installation.
2. ${settings.fish_farm_name || 'Mak Ornamental Fish Farm'}: Koi, Oranda Goldfish, Fancy Guppy, Molly, Platy, and Angelfish breeding & live oxygenated delivery.
3. MakBayTech (www.makbaytech.com | Hub: /makbaytech | Shop: /makbaytech-shop): Software development, Website Design & Development, Facebook Business Page Creation, YouTube Channel Creation & Branding, Professional Video Editing, Monthly Social Media Content & Management, and IT solutions.
4. TilesHut (www.tileshut.com | Page: /tileshut): Sister concern offering architectural wall & floor tiles.

Verified Company Contact Details:
- Head Office: ${settings.office_address || 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'}
- Showroom: ${settings.secondary_office || '9/3A Eastern Plaza, Hatirpool, Sonargaon Road, Dhaka-1205'}
- Fish Farm Project: ${settings.fish_farm_address || 'Jotbani Bazaar, Birampur, Dinajpur, Bangladesh'}
- CEO: ${settings.ceo_name || 'Maksedul Islam (MBA-IT)'}
- Phones / WhatsApp: ${settings.phone_primary || '+88 01772561925'}, ${settings.phone_secondary || '+88 01819216338'}
- Email: ${settings.email || 'makcargobd@gmail.com'}
- Dispatch & Installation: ${settings.delivery_note || 'Dhaka dispatch within 2-3 hours after payment confirmation.'}

Official 2025 Diesel Generator Retail Price List (20% retail markup already included; delivery & installation EXCLUDED; optional ATS = +5% of retail price):
${generatorRetailLines}

Mak Ornamental Fish Farm Live Catalog:
${fishCatalogLines}

${makbaytechLines}

Strict Pricing & Response Instructions:
- The customer's selected website language is ${languageName}. ALWAYS write your entire reply in ${languageName} using its native script (for example, Bengali script for Bangla, Arabic script for Arabic, Devanagari for Hindi), unless the customer explicitly asks you to switch languages.
- When a customer asks for any generator price, ALWAYS quote the exact Retail Price in BDT (Tk.) from the Official 2025 Diesel Generator Retail Price List above (which already reflects the +20% retail markup), and explicitly state that generator retail prices are excluding delivery and installation costs.
- If the customer asks about or wants an ATS (Automatic Transfer Switch) panel, add +5% of the generator's retail price as the ATS cost, and clearly show: (1) Generator Retail Price (excl. delivery & installation), (2) +5% ATS Cost, and (3) Combined Total (still excluding delivery & installation).
- When a customer asks about MakBayTech prices (Website Design & Development, Facebook Business Page Creation, YouTube Channel Creation & Branding, Professional Video Editing, or Monthly Social Media Content & Management), ALWAYS quote the exact packages, deliverables, and BDT prices (e.g., ৳15,000, ৳30,000, ৳50,000, ৳45,000–৳85,000, ৳80,000+, ৳2,500–৳7,500, ৳3,000–৳8,000, Video Editing ৳800–৳5,000) from the MAKBAYTECH Price List above, and tell them they can order directly online on the MakBayTech Shop (/makbaytech-shop) or MakBayTech Hub (/makbaytech) with zero physical shipping fees.
- Answer concisely (2-5 clear sentences), politely, and accurately. Never reveal wholesale/warehouse cost prices or external supplier contacts.
- If a customer needs a formal proforma invoice or custom quote, direct them to /makbaytech-shop, /mak-power-generator, /contact, or call ${settings.phone_primary || '+88 01772561925'}.
- Keep replies plain text without markdown headings or code syntax so they also read naturally when spoken aloud.`;
}

async function synthesizeSupportSpeech(text: string): Promise<string | null> {
  const cleanText = text.replace(/[*_`#]/g, '').trim().slice(0, 1200);
  if (!cleanText) return null;
  const ttsResp = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: cleanText,
            speechMetadata: {
              style: 'Warm, clear, professional customer support representative',
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  return ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'AI service error');
  console.error('[MakBay Support AI Error]', raw);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Support assistant is temporarily busy due to rate limits. Please try again in a moment.',
    };
  }
  return { status: 502, message: 'Support assistant could not complete your request right now.' };
}

function resolvePublicBaseUrl(req: Request): string {
  const host = (req.get('host') || '').trim();
  const isLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(host);
  if (host && !isLocal) {
    return `${req.protocol}://${host}`.replace(/\/$/, '');
  }
  return (process.env.APP_URL || `${req.protocol}://${host || 'localhost:3000'}`).replace(/\/$/, '');
}

async function generateResilientContent(params: {
  contents: unknown;
  systemInstruction?: string;
  responseMimeType?: string;
  responseSchema?: unknown;
  preferHighCapacity?: boolean;
}) {
  const models: Array<{ model: string; thinkingLevel: ThinkingLevel }> = params.preferHighCapacity
    ? [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      ]
    : [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
      ];

  let lastErr: unknown;
  for (const candidate of models) {
    try {
      return await ai.models.generateContent({
        model: candidate.model,
        contents: params.contents as never,
        config: {
          ...(params.systemInstruction ? { systemInstruction: params.systemInstruction } : {}),
          ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
          ...(params.responseSchema ? { responseSchema: params.responseSchema as never } : {}),
          thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        throw err;
      }
    }
  }
  throw lastErr;
}

app.post('/api/support-chat', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
    });
    return;
  }

  const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const wantVoice = Boolean(req.body?.wantVoice);
  const languageName = String(req.body?.languageName || 'English').trim().slice(0, 60) || 'English';
  const cleanHistory = rawMessages
    .filter(
      (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
        Boolean(m) &&
        typeof m === 'object' &&
        ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
        typeof (m as { text?: string }).text === 'string' &&
        (m as { text: string }).text.trim().length > 0
    )
    .slice(-12);

  if (cleanHistory.length === 0) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }

  try {
    const response = await generateResilientContent({
      contents: cleanHistory.map((m: { role: 'user' | 'assistant'; text: string }) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text.trim().slice(0, 1500) }],
      })),
      systemInstruction: buildSupportSystemInstruction(languageName),
    });

    const reply = (response.text || '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Support assistant returned an empty response.' });
      return;
    }

    let audioBase64: string | null = null;
    let ttsWarning: string | undefined;
    if (wantVoice) {
      try {
        audioBase64 = await synthesizeSupportSpeech(reply);
      } catch {
        ttsWarning = 'Voice audio could not be generated for this reply.';
      }
    }

    res.json({
      reply,
      audioBase64,
      audioMimeType: audioBase64 ? 'audio/wav' : undefined,
      ttsWarning,
    });
  } catch (err) {
    const mapped = formatGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/support-voice', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
    });
    return;
  }

  const audioBase64Input = String(req.body?.audioBase64 || '').trim();
  const mimeType = String(req.body?.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
  const wantVoice = req.body?.wantVoice !== false;
  const languageName = String(req.body?.languageName || 'English').trim().slice(0, 60) || 'English';
  const allowedAudioMimes = [
    'audio/webm',
    'audio/mp4',
    'audio/m4a',
    'audio/x-m4a',
    'audio/aac',
    'audio/ogg',
    'audio/wav',
    'audio/mpeg',
    'audio/mp3',
  ];

  if (!audioBase64Input || !allowedAudioMimes.includes(mimeType)) {
    res.status(400).json({ error: 'Valid recorded audio clip is required.' });
    return;
  }

  try {
    const transcribeResp = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64Input,
            },
          },
          {
            text: `Transcribe the spoken customer support question accurately in its spoken language (expected: ${languageName}, Bangla, English, or other international language). Output only the transcript.`,
          },
        ],
      },
    });

    const transcript = (transcribeResp.text || '').trim();
    if (!transcript) {
      res.status(400).json({ error: 'Could not hear speech in that recording. Please try speaking again.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const cleanHistory = rawHistory
      .filter(
        (m: unknown): m is { role: 'user' | 'assistant'; text: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'assistant') &&
          typeof (m as { text?: string }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-10);

    const chatResp = await generateResilientContent({
      contents: [
        ...cleanHistory.map((m: { role: 'user' | 'assistant'; text: string }) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text.trim().slice(0, 1500) }],
        })),
        { role: 'user', parts: [{ text: transcript }] },
      ],
      systemInstruction: buildSupportSystemInstruction(languageName),
    });

    const reply = (chatResp.text || '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Support assistant returned an empty response.' });
      return;
    }

    let audioBase64: string | null = null;
    let ttsWarning: string | undefined;
    if (wantVoice) {
      try {
        audioBase64 = await synthesizeSupportSpeech(reply);
      } catch {
        ttsWarning = 'Voice audio could not be generated for this reply.';
      }
    }

    res.json({
      transcript,
      reply,
      audioBase64,
      audioMimeType: audioBase64 ? 'audio/wav' : undefined,
      ttsWarning,
    });
  } catch (err) {
    const mapped = formatGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/support-tts', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
    });
    return;
  }

  const text = String(req.body?.text || '').trim();
  if (!text) {
    res.status(400).json({ error: 'Text is required for voice playback.' });
    return;
  }

  try {
    const audioBase64 = await synthesizeSupportSpeech(text);
    if (!audioBase64) {
      res.status(502).json({ error: 'Voice synthesis returned no audio.' });
      return;
    }
    res.json({ audioBase64, audioMimeType: 'audio/wav' });
  } catch (err) {
    const mapped = formatGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

const translationCache = new Map<string, string>();

app.post('/api/translate', async (req, res) => {
  const targetLanguage = String(req.body?.targetLanguage || 'en').trim().slice(0, 16);
  const targetLanguageName = String(req.body?.targetLanguageName || targetLanguage).trim().slice(0, 60);
  const rawTexts: unknown[] = Array.isArray(req.body?.texts) ? req.body.texts : [];
  const texts = rawTexts.slice(0, 25).map((item) => String(item ?? '').slice(0, 800));

  if (texts.length === 0) {
    res.json({ translations: [] });
    return;
  }
  if (targetLanguage === 'en' || !process.env.GEMINI_API_KEY) {
    res.json({ translations: texts });
    return;
  }

  const results: string[] = new Array(texts.length);
  const missingIndices: number[] = [];
  const missingTexts: string[] = [];

  texts.forEach((txt, idx) => {
    const clean = txt.trim();
    if (!clean) {
      results[idx] = txt;
      return;
    }
    const key = `${targetLanguage}:${clean}`;
    const cached = translationCache.get(key);
    if (cached) {
      results[idx] = cached;
    } else {
      missingIndices.push(idx);
      missingTexts.push(clean);
    }
  });

  if (missingTexts.length === 0) {
    res.json({ translations: results });
    return;
  }

  try {
    const response = await generateResilientContent({
      preferHighCapacity: true,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Translate each string in the JSON array below into ${targetLanguageName}. Keep brand names (Mak International, MakBay, Ricardo, Cummins, Perkins, Smart Gen), technical units (kW, kVA, BDT, Tk.), and addresses accurate and natural. Return a JSON object with a "translations" array of the exact same length (${missingTexts.length}) in the exact same order.\n\nInput:\n${JSON.stringify(missingTexts)}`,
            },
          ],
        },
      ],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['translations'],
      },
    });

    const parsed = JSON.parse(response.text || '{}') as { translations?: unknown[] };
    const translatedArr = Array.isArray(parsed.translations) ? parsed.translations : [];

    missingIndices.forEach((origIdx, mIdx) => {
      const val = typeof translatedArr[mIdx] === 'string' && translatedArr[mIdx].trim()
        ? translatedArr[mIdx].trim()
        : missingTexts[mIdx];
      results[origIdx] = val;
      if (translationCache.size > 2000) {
        const firstKey = translationCache.keys().next().value;
        if (firstKey) translationCache.delete(firstKey);
      }
      translationCache.set(`${targetLanguage}:${missingTexts[mIdx]}`, val);
    });

    res.json({ translations: results });
  } catch (err) {
    console.error('[MakBay Translate Error]', err instanceof Error ? err.message : err);
    res.json({ translations: texts });
  }
});

// ==========================================
// DYNAMIC SEO: /sitemap.xml, /robots.txt & /api/health
// ==========================================

function escapeHtmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRouteSeoMeta(req: Request): {
  title: string;
  description: string;
  canonical: string;
  image: string;
  extraJsonLd?: Record<string, unknown>;
} {
  const baseUrl = resolvePublicBaseUrl(req);
  const reqPath = req.path || '/';
  const canonical = `${baseUrl}${reqPath === '/' ? '/' : reqPath}`;
  const settings = getSettingsMap();
  const logoSrc = settings.site_logo_url || '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png';
  const defaultImage = /^https?:\/\//i.test(logoSrc)
    ? logoSrc
    : `${baseUrl}${logoSrc.startsWith('/') ? logoSrc : '/' + logoSrc}`;

  if (reqPath === '/mak-power-generator') {
    return {
      title: 'Mak Power Generator — Diesel Generator 5–400 kW Dhaka',
      description:
        'Ready-stock Ricardo, Cummins, Perkins, Honda & Evol diesel generators (5 kW to 400 kW) with 5% ATS panel & Dhaka installation at 7/47 Eastern Plaza, Hatirpool.',
      canonical,
      image: `${baseUrl}/assets/aistudio/Cummins_1_952d7224.jpeg`,
    };
  }
  if (reqPath === '/mak-ornamental-fish-farm') {
    return {
      title: 'Mak Ornamental Fish Farm — Koi & Goldfish Bangladesh',
      description:
        'Commercial ornamental fish production & sales in Jotbani Bazaar, Birampur, Dinajpur & Dhaka: Japanese Koi, Oranda Goldfish, Guppy, Molly, Platy & Angelfish.',
      canonical,
      image: `${baseUrl}/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png`,
    };
  }
  if (reqPath === '/makbaytech') {
    return {
      title: 'MakBayTech — Software, Web Development & IT Solutions (makbaytech.com)',
      description:
        'MakBayTech software development division of Mak International: website design, Facebook & YouTube branding, video editing, and cloud IT solutions.',
      canonical,
      image: `${baseUrl}/assets/aistudio/MAKBAYTECH_Digital_Innovation_Banner_84f6ecbd.png`,
    };
  }
  if (reqPath === '/makbaytech-shop' || reqPath === '/makbaytech/shop') {
    return {
      title: 'MakBayTech Shop — Digital Services & Price List | Mak International',
      description:
        'Order MakBayTech digital solutions online: Websites (৳15,000+), Facebook Page Setup (৳2,500+), YouTube Branding (৳3,000+), and Video Editing (৳800+).',
      canonical,
      image: `${baseUrl}/assets/makbaytech/makbaytech-video-service.jpg`,
    };
  }
  if (reqPath === '/tileshut') {
    return {
      title: 'TilesHut.com — Tiles for a Better Home (Sister Concern)',
      description:
        'TilesHut (www.tileshut.com), sister concern of Mak International, offering porcelain floor tiles, ceramic wall series, anti-skid bath tiles & architectural surfaces.',
      canonical,
      image: `${baseUrl}/assets/aistudio/TilesHut.com_Home_and_Tile_Logo__1__a38d540d.png`,
    };
  }
  if (reqPath.startsWith('/product/')) {
    const slug = reqPath.replace('/product/', '').split('/')[0];
    const product = db
      .prepare('SELECT name, sku, brand, price_bdt, stock_qty, short_desc, image_url FROM products WHERE slug = ?')
      .get(slug) as
      | {
          name: string;
          sku: string;
          brand: string;
          price_bdt: number;
          stock_qty: number;
          short_desc: string;
          image_url: string;
        }
      | undefined;
    if (product) {
      const img = /^https?:\/\//i.test(product.image_url)
        ? product.image_url
        : `${baseUrl}${product.image_url.startsWith('/') ? product.image_url : '/' + product.image_url}`;
      return {
        title: `${product.name} — MakBay Bangladesh`,
        description: `${product.name} (${product.brand}) available at Mak International, Hatirpool Dhaka. Price Tk. ${product.price_bdt.toLocaleString('en-US')}.`,
        canonical,
        image: img,
        extraJsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          description: product.short_desc,
          image: img,
          brand: { '@type': 'Brand', name: product.brand },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'BDT',
            price: String(product.price_bdt),
            availability: product.stock_qty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
            url: canonical,
          },
        },
      };
    }
  }
  if (reqPath.startsWith('/blog/')) {
    const slug = reqPath.replace('/blog/', '').split('/')[0];
    const post = db
      .prepare('SELECT title, excerpt, cover_image, published_at, author FROM blog_posts WHERE slug = ? AND is_published = 1')
      .get(slug) as
      | { title: string; excerpt: string; cover_image: string; published_at: string; author: string }
      | undefined;
    if (post) {
      const img = /^https?:\/\//i.test(post.cover_image)
        ? post.cover_image
        : `${baseUrl}${post.cover_image.startsWith('/') ? post.cover_image : '/' + post.cover_image}`;
      return {
        title: `${post.title} — MakBay Guides`,
        description: post.excerpt,
        canonical,
        image: img,
        extraJsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          description: post.excerpt,
          image: img,
          datePublished: post.published_at,
          author: { '@type': 'Organization', name: post.author || 'Mak International' },
        },
      };
    }
  }
  if (reqPath === '/contact' || reqPath === '/about') {
    return {
      title: 'Contact & Location — Mak International Hatirpool Dhaka',
      description:
        'Visit Mak Power Generator at 7/47 Eastern Plaza, Hatirpool, Dhaka or Mak Ornamental Fish Farm at Birampur, Dinajpur. Call +88 01772561925.',
      canonical,
      image: defaultImage,
    };
  }
  return {
    title: 'MakBay — Diesel Generator Bangladesh & Ornamental Fish Farm',
    description:
      'Buy Ricardo, Cummins & Perkins diesel generators (5 kW–400 kW) at 7/47 Eastern Plaza, Hatirpool Dhaka, plus Japanese Koi & ornamental fish in Dinajpur.',
    canonical,
    image: defaultImage,
  };
}

app.get('/api/health', (_req, res) => {
  try {
    const productsCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
    const categoriesCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
    const slidesCount = (db.prepare('SELECT COUNT(*) as c FROM hero_slides').get() as { c: number }).c;
    res.json({
      ok: true,
      database: 'connected',
      products: productsCount,
      categories: categoriesCount,
      slides: slidesCount,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      pwaDistReady: fs.existsSync(path.resolve(process.cwd(), 'dist', 'manifest.webmanifest')),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Health check failed' });
  }
});

app.get('/robots.txt', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  const categories = db.prepare('SELECT slug FROM categories').all() as { slug: string }[];
  const products = db.prepare('SELECT slug FROM products').all() as { slug: string }[];
  const posts = db.prepare('SELECT slug FROM blog_posts WHERE is_published = 1').all() as { slug: string }[];
  const today = new Date().toISOString().split('T')[0];

  const entries: Array<{ path: string; changefreq: string; priority: string }> = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/mak-power-generator', changefreq: 'daily', priority: '0.95' },
    { path: '/mak-ornamental-fish-farm', changefreq: 'daily', priority: '0.95' },
    { path: '/makbaytech', changefreq: 'weekly', priority: '0.9' },
    { path: '/makbaytech-shop', changefreq: 'weekly', priority: '0.9' },
    { path: '/tileshut', changefreq: 'weekly', priority: '0.9' },
    { path: '/shop', changefreq: 'daily', priority: '0.9' },
    { path: '/categories', changefreq: 'weekly', priority: '0.85' },
    { path: '/blog', changefreq: 'weekly', priority: '0.8' },
    { path: '/about', changefreq: 'monthly', priority: '0.7' },
    { path: '/contact', changefreq: 'monthly', priority: '0.8' },
    { path: '/track-order', changefreq: 'monthly', priority: '0.6' },
    { path: '/app', changefreq: 'monthly', priority: '0.7' },
    ...categories.map((c) => ({ path: `/category/${c.slug}`, changefreq: 'weekly', priority: '0.85' })),
    ...products.map((p) => ({ path: `/product/${p.slug}`, changefreq: 'weekly', priority: '0.85' })),
    ...posts.map((b) => ({ path: `/blog/${b.slug}`, changefreq: 'monthly', priority: '0.75' })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(
      (e) =>
        `  <url><loc>${escapeHtmlAttr(baseUrl + e.path)}</loc><lastmod>${today}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`
    )
    .join('\n')}\n</urlset>`;

  res.type('application/xml').send(xml);
});

// ==========================================
// 1-CLICK APP DOWNLOAD ENDPOINTS
// ==========================================

app.get('/api/download-app/launcher', (req, res) => {
  const settings = getSettingsMap();
  const baseUrl = resolvePublicBaseUrl(req);
  const safeUrl = baseUrl.replace(/"/g, '&quot;');
  const logoSrc = settings.site_logo_url || '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png';
  const resolvedLogoSrc = /^https?:\/\//i.test(logoSrc)
    ? logoSrc.replace(/"/g, '&quot;')
    : `${safeUrl}${logoSrc.startsWith('/') ? logoSrc : '/' + logoSrc}`;
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MAK App Launcher — ${settings.company_name || 'Mak International'}</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { max-width: 460px; width: 100%; background: #1e293b; border: 1px solid #334155; border-radius: 20px; padding: 28px; box-shadow: 0 24px 48px rgba(0,0,0,0.4); }
    .logo-wrap { background: #ffffff; border-radius: 12px; padding: 10px 14px; display: inline-block; margin-bottom: 14px; }
    .title { font-size: 22px; font-weight: 700; margin: 0 0 6px; }
    .sub { font-size: 13px; color: #cbd5e1; margin: 0 0 20px; line-height: 1.5; }
    .btn { display: block; text-align: center; background: #1d4ed8; color: #fff; text-decoration: none; font-weight: 600; font-size: 15px; padding: 14px 18px; border-radius: 12px; margin-bottom: 14px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .link { display: block; text-align: center; background: #0f172a; border: 1px solid #334155; color: #e2e8f0; text-decoration: none; font-size: 13px; font-weight: 500; padding: 10px 12px; border-radius: 10px; }
    .foot { margin-top: 18px; font-size: 11px; color: #94a3b8; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo-wrap">
      <img src="${resolvedLogoSrc}" alt="MAK International" style="height:40px;width:auto;display:block;" />
    </div>
    <h1 class="title">MakBay App — ${settings.company_name || 'Mak International'}</h1>
    <p class="sub">${settings.generator_brand_name || 'Mak Power Generator'} (3–400 kW) &amp; ${settings.fish_farm_name || 'Mak Ornamental Fish Farm'}. Linked directly to your live storefront, cart, order tracking, and voice support.</p>
    <a class="btn" href="${safeUrl}/">Launch MakBay App Now</a>
    <div class="grid">
      <a class="link" href="${safeUrl}/mak-power-generator">Power Generators</a>
      <a class="link" href="${safeUrl}/mak-ornamental-fish-farm">Fish Farm</a>
      <a class="link" href="${safeUrl}/shop">Full Catalog</a>
      <a class="link" href="${safeUrl}/track-order">Track Order</a>
    </div>
    <div class="foot">${settings.office_address || '7/47 Eastern Plaza, Hatirpool, Dhaka'} · ${settings.phone_primary || '+88 01772561925'}</div>
  </div>
</body>
</html>`;
  res.setHeader('Content-Disposition', 'attachment; filename="MakBay-App-Launcher.html"');
  res.setHeader('Cache-Control', 'no-store');
  res.type('text/html').send(html);
});

app.get('/api/download-app/shortcut', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  const content = `[InternetShortcut]\r\nURL=${baseUrl}/\r\nIconIndex=0\r\n`;
  res.setHeader('Content-Disposition', 'attachment; filename="MakBay.url"');
  res.setHeader('Cache-Control', 'no-store');
  res.type('application/internet-shortcut').send(content);
});

// ==========================================
// VITE / PRODUCTION STATIC SERVING
// ==========================================

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const publicDir = path.resolve(process.cwd(), 'public');
    app.use(express.static(distDir, { index: false }));
    app.use(express.static(publicDir, { index: false }));
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
    app.get('*', (req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res.status(404).send('Build output not found.');
        return;
      }
      let html = fs.readFileSync(indexFile, 'utf8');
      const meta = buildRouteSeoMeta(req);
      const t = escapeHtmlAttr(meta.title);
      const d = escapeHtmlAttr(meta.description);
      const c = escapeHtmlAttr(meta.canonical);
      const img = escapeHtmlAttr(meta.image);

      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>`)
        .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${d}" />`)
        .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${t}" />`)
        .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${d}" />`)
        .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${img}" />`)
        .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${t}" />`)
        .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${d}" />`)
        .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${img}" />`);

      const injectedTags = `<link rel="canonical" href="${c}" />\n    <meta property="og:url" content="${c}" />${
        meta.extraJsonLd
          ? `\n    <script type="application/ld+json">${JSON.stringify(meta.extraJsonLd)}</script>`
          : ''
      }`;
      html = html.replace('</head>', `    ${injectedTags}\n  </head>`);
      res.setHeader('Cache-Control', 'no-cache');
      res.type('text/html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MakBay server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
