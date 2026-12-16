export type StoreSettings = Record<string, string>;

export interface HeroSlide {
  id: number;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_link: string;
  image_url: string;
  division: 'generator' | 'fish' | 'tech';
  sort_order: number;
  is_active: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  division: 'generator' | 'fish' | 'tech';
  description: string;
  image_url: string;
  sort_order: number;
  product_count?: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  division: 'generator' | 'fish' | 'tech';
  category_id: number;
  category_name?: string;
  category_slug?: string;
  brand: string;
  power_kw: number | null;
  power_kva: number | null;
  price_bdt: number;
  stock_qty: number;
  is_featured: number;
  is_sample: number;
  short_desc: string;
  full_desc: string;
  specs_json: string;
  image_url: string;
  gallery_json: string;
  datasheet_pdf_url: string;
  created_at: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  include_ats: number;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  division: 'generator' | 'fish' | 'tech';
  power_kw: number | null;
  power_kva: number | null;
  price_bdt: number;
  ats_unit_price_bdt: number;
  line_total_bdt: number;
  image_url: string;
  stock_qty: number;
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  cover_image: string;
  is_published: number;
  published_at: string;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  sku: string;
  unit_price_bdt: number;
  ats_price_bdt: number;
  quantity: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  shipping_address: string;
  city: string;
  payment_method: string;
  include_installation: number;
  subtotal_bdt: number;
  delivery_fee_bdt: number;
  total_bdt: number;
  status: 'pending' | 'confirmed' | 'dispatched' | 'installed' | 'cancelled';
  notes: string;
  created_at: string;
  items?: OrderItem[];
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}

export interface QuoteInquiry {
  id: number;
  name: string;
  phone: string;
  email: string;
  company: string;
  division: string;
  product_interest: string;
  message: string;
  status: string;
  created_at: string;
}
