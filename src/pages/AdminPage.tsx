import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FileText,
  ShoppingCart,
  MessageSquare,
  Settings,
  Image as ImageIcon,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Lock,
  Upload,
  Music2,
  Volume2,
} from 'lucide-react';
import { formatBdt, useStore } from '../context/StoreContext';
import { heroMusicPlayer } from '../utils/heroMusicPlayer';
import type { BlogPost, Category, HeroSlide, Order, Product, QuoteInquiry, StoreSettings } from '../types';

type AdminTab = 'overview' | 'products' | 'blog' | 'orders' | 'inquiries' | 'slides' | 'settings';

const PRESET_IMAGES = [
  { label: 'Ricardo 30 kVA Studio', url: '/src/assets/images/product_ricardo_generator_1796643636249.jpg' },
  { label: 'Cummins 100 kVA Studio', url: '/src/assets/images/product_cummins_generator_1796643636193.jpg' },
  { label: 'Perkins 200 kVA Studio', url: '/src/assets/images/product_perkins_generator_1796643637294.jpg' },
  { label: 'Power Generator Hero', url: '/src/assets/images/hero_power_generator_1796643635540.jpg' },
  { label: 'Smart Power 5/6 kW Generator', url: '/assets/aistudio/Smart_Power_618c0d63.jpeg' },
  { label: 'Cummins 50 kW Stock Photo', url: '/assets/aistudio/Cummins_1_952d7224.jpeg' },
  { label: 'All Generators Lineup', url: '/assets/aistudio/all_genrator_1516cd3b.jpeg' },
  { label: 'Koi Pond Hero', url: '/src/assets/images/hero_ornamental_fish_1796643637066.jpg' },
  { label: 'Ornamental Fish Trio', url: '/src/assets/images/product_ornamental_koi_1796643637547.jpg' },
  { label: 'Mak Warehouse Stock', url: '/assets/aistudio/Gen_pic1_f0d2e046.jpg' },
  { label: 'Ricardo Canopy Real Photo', url: '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg' },
  { label: 'Weichai Industrial Engine', url: '/assets/aistudio/wechai-550-midle__1__c0813098.jpg' },
  { label: 'Mak Fish Farm Banner', url: '/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png' },
];

export function AdminPage() {
  const { adminToken, adminUser, setAdminAuth, refreshStoreInfo, showToast } = useStore();

  // Login form state
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard data state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState({
    totalProducts: 0,
    sampleProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalBlogs: 0,
    openInquiries: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inquiries, setInquiries] = useState<QuoteInquiry[]>([]);
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [formSettings, setFormSettings] = useState<StoreSettings>({});

  // Product editor modal/panel state
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodForm, setProdForm] = useState({
    sku: '',
    name: '',
    division: 'generator',
    category_id: '',
    brand: 'Ricardo',
    power_kw: '',
    power_kva: '',
    price_bdt: '',
    stock_qty: '5',
    is_featured: false,
    short_desc: '',
    full_desc: '',
    image_url: PRESET_IMAGES[0].url,
    datasheet_pdf_url: '',
  });

  // Blog editor state
  const [editingBlogId, setEditingBlogId] = useState<number | null>(null);
  const [blogForm, setBlogForm] = useState({
    title: '',
    category: 'Power Engineering',
    author: 'Maksedul Islam, CEO',
    excerpt: '',
    content: '',
    cover_image: PRESET_IMAGES[3].url,
    is_published: true,
  });

  // Slide form state
  const [editingSlideId, setEditingSlideId] = useState<number | null>(null);
  const [slideForm, setSlideForm] = useState({
    title: '',
    subtitle: '',
    cta_label: 'Explore Now',
    cta_link: '/mak-power-generator',
    image_url: PRESET_IMAGES[3].url,
    division: 'generator',
  });

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingSlideImage, setUploadingSlideImage] = useState(false);
  const [replacingSlideId, setReplacingSlideId] = useState<number | null>(null);
  const [uploadingMusic, setUploadingMusic] = useState(false);

  const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

  const handleSlideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    if (file.size > (isVideo ? 8 : 4) * 1024 * 1024) {
      showToast(isVideo ? 'Please select a video clip under 8 MB' : 'Please select a photo smaller than 4 MB');
      return;
    }
    setUploadingSlideImage(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await authFetch('/api/admin/upload-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Slide media upload failed');
        return;
      }
      setSlideForm((prev) => ({ ...prev, image_url: data.image_url }));
      showToast(editingSlideId ? 'New picture uploaded — click Update Slide' : 'Slide media uploaded — click Add Slide');
    } catch {
      showToast('Could not upload slide photo');
    } finally {
      setUploadingSlideImage(false);
      e.target.value = '';
    }
  };

  const handleReplaceSlideMedia = async (slide: HeroSlide, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    if (file.size > (isVideo ? 8 : 4) * 1024 * 1024) {
      showToast(isVideo ? 'Please select a video clip under 8 MB' : 'Please select a photo smaller than 4 MB');
      return;
    }
    setReplacingSlideId(slide.id);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const upRes = await authFetch('/api/admin/upload-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const upData = await upRes.json();
      if (!upRes.ok) {
        showToast(upData.error || 'Failed to upload replacement picture');
        return;
      }

      const saveRes = await authFetch(`/api/admin/slides/${slide.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: upData.image_url }),
      });
      if (!saveRes.ok) {
        showToast('Uploaded photo, but failed to update slide');
        return;
      }
      showToast('Slide picture replaced');
      loadAdminData();
      refreshStoreInfo();
    } catch {
      showToast('Could not replace slide picture');
    } finally {
      setReplacingSlideId(null);
      e.target.value = '';
    }
  };

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showToast('Please select an audio file smaller than 10 MB');
      return;
    }
    setUploadingMusic(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const titleFromFile = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const currentTitle = (formSettings.hero_music_title || '').trim();
      const isDefaultLabel =
        !currentTitle ||
        currentTitle === 'MakBay Smart Generator Theme' ||
        currentTitle === 'Take Me Home, Country Roads (Full Band)' ||
        currentTitle === 'Take Me Home, Country Roads (Acoustic Guitar)' ||
        currentTitle === 'Tomar Khola Hawa (Rabindra Sangeet)' ||
        currentTitle === 'Amay Proshno Kore Neel Dhrubo Tara';
      const res = await authFetch('/api/admin/upload-music', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataUrl,
          fileName: file.name,
          title: (isDefaultLabel ? titleFromFile : currentTitle) || titleFromFile || 'Banner Background Music',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Music upload failed');
        return;
      }
      setFormSettings(data.settings || { ...formSettings, hero_music_url: data.music_url });
      await refreshStoreInfo();
      showToast('Banner background music updated');
    } catch {
      showToast('Could not upload music file');
    } finally {
      setUploadingMusic(false);
      e.target.value = '';
    }
  };

  const handleResetMusic = async () => {
    const nextSettings = {
      ...formSettings,
      hero_music_url: '/assets/aistudio/1a27306f5d26ee3297da_e6b69563.mp3',
      hero_music_title: 'MakBay Smart Generator Theme',
      hero_music_autoplay: '1',
    };
    setFormSettings(nextSettings);
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: nextSettings }),
    });
    if (res.ok) {
      await refreshStoreInfo();
      showToast('Reset to default MakBay Smart Generator Theme music');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Please select a logo image smaller than 2 MB');
      return;
    }
    setUploadingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });

      const res = await authFetch('/api/admin/upload-logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Logo upload failed');
        return;
      }
      setFormSettings(data.settings || { ...formSettings, site_logo_url: data.logo_url });
      await refreshStoreInfo();
      showToast('Site logo updated');
    } catch {
      showToast('Could not upload logo');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleResetLogo = async () => {
    const nextSettings = { ...formSettings, site_logo_url: '' };
    setFormSettings(nextSettings);
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: nextSettings }),
    });
    if (res.ok) {
      await refreshStoreInfo();
      showToast('Reset to MakBay text wordmark');
    }
  };

  // Password change state
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${adminToken}`,
        },
      });
      if (res.status === 401 || res.status === 403) {
        setAdminAuth(null, null);
      }
      return res;
    },
    [adminToken, setAdminAuth]
  );

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    const [ov, pr, bl, or, inq, sl, st] = await Promise.all([
      authFetch('/api/admin/overview').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/admin/products').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/admin/blog').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/admin/orders').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/admin/inquiries').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/admin/slides').then((r) => (r.ok ? r.json() : null)),
      authFetch('/api/admin/settings').then((r) => (r.ok ? r.json() : null)),
    ]);

    if (ov?.stats) setStats(ov.stats);
    if (pr) {
      setProducts(pr.products || []);
      setCategories(pr.categories || []);
      if (pr.categories?.length && !prodForm.category_id) {
        setProdForm((prev) => ({ ...prev, category_id: String(pr.categories[0].id) }));
      }
    }
    if (bl?.posts) setPosts(bl.posts);
    if (or?.orders) setOrders(or.orders);
    if (inq?.inquiries) setInquiries(inq.inquiries);
    if (sl?.slides) setSlides(sl.slides);
    if (st?.settings) setFormSettings(st.settings);
  }, [adminToken, authFetch]);

  useEffect(() => {
    if (adminToken) {
      loadAdminData();
    }
  }, [adminToken, loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginName, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Invalid login credentials');
        return;
      }
      setAdminAuth(data.token, data.admin);
      setPassword('');
      showToast('Signed in to MakBay Admin');
    } finally {
      setLoggingIn(false);
    }
  };

  // Product Actions
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...prodForm,
      category_id: Number(prodForm.category_id || categories[0]?.id),
      power_kw: prodForm.power_kw ? Number(prodForm.power_kw) : null,
      power_kva: prodForm.power_kva ? Number(prodForm.power_kva) : null,
      price_bdt: Number(prodForm.price_bdt),
      stock_qty: Number(prodForm.stock_qty),
      is_featured: prodForm.is_featured ? 1 : 0,
    };

    const url = editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products';
    const method = editingProductId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      showToast(editingProductId ? 'Product updated' : 'Product created');
      setEditingProductId(null);
      setProdForm({
        sku: '',
        name: '',
        division: 'generator',
        category_id: categories[0] ? String(categories[0].id) : '',
        brand: 'Ricardo',
        power_kw: '',
        power_kva: '',
        price_bdt: '',
        stock_qty: '5',
        is_featured: false,
        short_desc: '',
        full_desc: '',
        image_url: PRESET_IMAGES[0].url,
        datasheet_pdf_url: '',
      });
      loadAdminData();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Failed to save product');
    }
  };

  const handleClearSamples = async () => {
    const res = await authFetch('/api/admin/products/clear-samples', { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      showToast(`Removed ${d.deleted} labeled sample products`);
      loadAdminData();
    }
  };

  const handleRestoreCatalog = async () => {
    const res = await authFetch('/api/admin/products/restore-catalog', { method: 'POST' });
    if (res.ok) {
      showToast('Default MakBay catalog restored');
      loadAdminData();
      refreshStoreInfo();
    }
  };

  // Blog Actions
  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingBlogId ? `/api/admin/blog/${editingBlogId}` : '/api/admin/blog';
    const method = editingBlogId ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...blogForm,
        is_published: blogForm.is_published ? 1 : 0,
      }),
    });
    if (res.ok) {
      showToast(editingBlogId ? 'Blog post updated' : 'Blog post published');
      setEditingBlogId(null);
      setBlogForm({
        title: '',
        category: 'Power Engineering',
        author: 'Maksedul Islam, CEO',
        excerpt: '',
        content: '',
        cover_image: PRESET_IMAGES[3].url,
        is_published: true,
      });
      loadAdminData();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Could not save blog post');
    }
  };

  const handleDeleteBlog = async (id: number) => {
    const res = await authFetch(`/api/admin/blog/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Blog post deleted');
      loadAdminData();
    }
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: formSettings }),
    });
    if (res.ok) {
      await refreshStoreInfo();
      showToast('Store settings saved');
    } else {
      showToast('Could not update store settings');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setCurPw('');
      setNewPw('');
      showToast('Admin password updated');
    } else {
      showToast(d.error || 'Password update failed');
    }
  };

  // Unauthenticated Login View
  if (!adminToken || !adminUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <Lock className="w-4 h-4" />
              <span>MakBay Administration</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Admin Sign In</h1>
            <p className="text-xs text-slate-500">
              Manage Mak Power Generator inventory, Ornamental Fish Farm stock, blog posts, and store settings.
            </p>
          </div>

          {loginError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Login Name</span>
              <input
                required
                autoComplete="username"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="admin"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Password</span>
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </label>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors"
            >
              {loggingIn ? 'Verifying...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center">
            <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
              Return to makbay.com Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Products & Stock', icon: <Package className="w-4 h-4" /> },
    { id: 'blog', label: 'Blog Posts', icon: <FileText className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'inquiries', label: 'Quote Inquiries', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'slides', label: 'Banner Media & Music', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar (240px) */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col bg-slate-900 text-slate-200 border-r border-slate-800">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <span className="font-display text-lg font-bold text-white">MakBay Admin</span>
          <span className="text-xs font-mono text-slate-400">{adminUser.username}</span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                tab === item.id ? 'bg-blue-700 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-800 space-y-1">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-lg"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            onClick={() => setAdminAuth(null, null)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-slate-800 rounded-lg"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-slate-600">
            <span>Admin</span>
            <span className="mx-2 text-slate-400">/</span>
            <span className="text-slate-900 font-semibold capitalize">{tab}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={() => setAdminAuth(null, null)}
              className="md:hidden px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Mobile Nav Bar */}
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                tab === item.id ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-8 max-w-6xl space-y-8">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'Catalog Products', value: stats.totalProducts },
                  { label: 'Sample Labeled Items', value: stats.sampleProducts },
                  { label: 'Total Orders', value: stats.totalOrders },
                  { label: 'Gross Revenue', value: formatBdt(stats.totalRevenue) },
                  { label: 'Blog Articles', value: stats.totalBlogs },
                  { label: 'Open Quote Inquiries', value: stats.openInquiries },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
                    <div className="text-xs text-slate-500">{kpi.label}</div>
                    <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{kpi.value}</div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Active Corporate Details</h2>
                <p className="text-sm text-slate-600">
                  <strong>Office Address:</strong> {formSettings.office_address}
                </p>
                <p className="text-sm text-slate-600">
                  <strong>Fish Farm Project:</strong> {formSettings.fish_farm_address}
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('blog')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg"
                  >
                    Manage Blog Section
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('settings')}
                    className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg"
                  >
                    Edit Store Settings
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold text-slate-900">Products &amp; Inventory</h1>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearSamples}
                    className="px-3 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100"
                  >
                    Clear Sample Products ({stats.sampleProducts})
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreCatalog}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
                  >
                    Restore Full Catalog
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveProduct} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {editingProductId ? 'Edit Product' : 'Add New Product'}
                  </h2>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={() => setEditingProductId(null)}
                      className="text-xs text-slate-500 underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={prodForm.sku}
                    onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                    placeholder="SKU (e.g. MAK-GEN-060KW)"
                    className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                  <input
                    required
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    placeholder="Product Name"
                    className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <select
                    value={prodForm.division}
                    onChange={(e) => setProdForm({ ...prodForm, division: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="generator">Mak Power Generator</option>
                    <option value="fish">Ornamental Fish Farm</option>
                  </select>
                  <select
                    value={prodForm.category_id}
                    onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={prodForm.brand}
                    onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                    placeholder="Brand (Ricardo / Cummins / Perkins)"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <input
                    required
                    type="number"
                    value={prodForm.price_bdt}
                    onChange={(e) => setProdForm({ ...prodForm, price_bdt: e.target.value })}
                    placeholder="Price (BDT)"
                    className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <input
                    type="number"
                    step="0.5"
                    value={prodForm.power_kw}
                    onChange={(e) => setProdForm({ ...prodForm, power_kw: e.target.value })}
                    placeholder="Power kW (optional)"
                    className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={prodForm.power_kva}
                    onChange={(e) => setProdForm({ ...prodForm, power_kva: e.target.value })}
                    placeholder="Power kVA (optional)"
                    className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                  <input
                    type="number"
                    value={prodForm.stock_qty}
                    onChange={(e) => setProdForm({ ...prodForm, stock_qty: e.target.value })}
                    placeholder="Stock Qty"
                    className="px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                  <select
                    value={prodForm.image_url}
                    onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  required
                  value={prodForm.short_desc}
                  onChange={(e) => setProdForm({ ...prodForm, short_desc: e.target.value })}
                  placeholder="Short description"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={prodForm.is_featured}
                      onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })}
                    />
                    Featured on Homepage
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {editingProductId ? 'Update Product' : 'Add Product'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Product</th>
                      <th className="p-3">Brand</th>
                      <th className="p-3 text-right">Rating</th>
                      <th className="p-3 text-right">Price</th>
                      <th className="p-3 text-right">Stock</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-xs text-slate-500">{p.sku}</td>
                        <td className="p-3 font-medium text-slate-900">
                          {p.name}
                          {p.is_sample === 1 && (
                            <span className="ml-2 text-xs text-amber-700 font-normal">· Sample</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-600">{p.brand}</td>
                        <td className="p-3 text-right font-mono tabular-nums">
                          {p.power_kw ? `${p.power_kw} kW` : 'Fish'}
                        </td>
                        <td className="p-3 text-right font-mono font-semibold tabular-nums">
                          {formatBdt(p.price_bdt)}
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums">{p.stock_qty}</td>
                        <td className="p-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(p.id);
                              setProdForm({
                                sku: p.sku,
                                name: p.name,
                                division: p.division,
                                category_id: String(p.category_id),
                                brand: p.brand,
                                power_kw: p.power_kw ? String(p.power_kw) : '',
                                power_kva: p.power_kva ? String(p.power_kva) : '',
                                price_bdt: String(p.price_bdt),
                                stock_qty: String(p.stock_qty),
                                is_featured: Boolean(p.is_featured),
                                short_desc: p.short_desc,
                                full_desc: p.full_desc,
                                image_url: p.image_url,
                                datasheet_pdf_url: p.datasheet_pdf_url || '',
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="p-1.5 text-slate-600 hover:text-blue-700"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await authFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                              showToast('Product deleted');
                              loadAdminData();
                            }}
                            className="p-1.5 text-slate-500 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BLOG SECTION IN ADMIN */}
          {tab === 'blog' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">Blog Management</h1>
                  <p className="text-sm text-slate-600">
                    Publish engineering notes, generator sizing guides, and ornamental fish farm news.
                  </p>
                </div>
                <Link to="/blog" className="text-xs font-semibold text-blue-700 hover:underline">
                  View Public Blog
                </Link>
              </div>

              <form onSubmit={handleSaveBlog} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {editingBlogId ? 'Edit Blog Article' : 'Write New Blog Article'}
                  </h2>
                  {editingBlogId && (
                    <button
                      type="button"
                      onClick={() => setEditingBlogId(null)}
                      className="text-xs text-slate-500 underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={blogForm.title}
                    onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                    placeholder="Article Title"
                    className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <select
                    value={blogForm.category}
                    onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option>Power Engineering</option>
                    <option>Equipment Guide</option>
                    <option>Aquaculture</option>
                    <option>Maintenance</option>
                    <option>Company News</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={blogForm.author}
                    onChange={(e) => setBlogForm({ ...blogForm, author: e.target.value })}
                    placeholder="Author Name"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <select
                    value={blogForm.cover_image}
                    onChange={(e) => setBlogForm({ ...blogForm, cover_image: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        Cover: {img.label}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  required
                  value={blogForm.excerpt}
                  onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                  placeholder="Short article summary / excerpt"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />

                <textarea
                  required
                  rows={5}
                  value={blogForm.content}
                  onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                  placeholder="Full article body paragraphs..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={blogForm.is_published}
                      onChange={(e) => setBlogForm({ ...blogForm, is_published: e.target.checked })}
                    />
                    Publish immediately
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {editingBlogId ? 'Save Changes' : 'Publish Article'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {posts.map((post) => (
                  <div key={post.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">
                        <span>{post.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{post.author}</span>
                        <span aria-hidden="true"> · </span>
                        <span className={post.is_published ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                          {post.is_published ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <div className="font-display font-semibold text-slate-900">{post.title}</div>
                      <p className="text-xs text-slate-600 line-clamp-1">{post.excerpt}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBlogId(post.id);
                          setBlogForm({
                            title: post.title,
                            category: post.category,
                            author: post.author,
                            excerpt: post.excerpt,
                            content: post.content,
                            cover_image: post.cover_image,
                            is_published: Boolean(post.is_published),
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlog(post.id)}
                        className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-slate-900">Customer Orders</h1>
              {orders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  No orders received yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-mono font-bold text-slate-900">{order.order_number}</div>
                          <div className="text-xs text-slate-600">
                            {order.customer_name} · <span className="font-mono">{order.customer_phone}</span> ·{' '}
                            {order.city}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatBdt(order.total_bdt)}
                          </span>
                          <select
                            value={order.status}
                            onChange={async (e) => {
                              await authFetch(`/api/admin/orders/${order.id}`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: e.target.value }),
                              });
                              showToast(`Order ${order.order_number} updated`);
                              loadAdminData();
                            }}
                            className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-slate-50 capitalize"
                          >
                            <option value="pending">pending</option>
                            <option value="confirmed">confirmed</option>
                            <option value="dispatched">dispatched</option>
                            <option value="installed">installed</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </div>
                      </div>
                      <div className="text-xs text-slate-500">{order.shipping_address}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* INQUIRIES */}
          {tab === 'inquiries' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-slate-900">Quotation &amp; Farm Inquiries</h1>
              {inquiries.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  No inquiries submitted yet.
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          <span className="capitalize">{inq.division}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{inq.product_interest}</span>
                        </div>
                        <div className="font-semibold text-slate-900">
                          {inq.name} — <span className="font-mono text-xs">{inq.phone}</span>
                        </div>
                        <p className="text-sm text-slate-600">{inq.message}</p>
                      </div>
                      <select
                        value={inq.status}
                        onChange={async (e) => {
                          await authFetch(`/api/admin/inquiries/${inq.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          loadAdminData();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-slate-50 capitalize shrink-0"
                      >
                        <option value="new">new</option>
                        <option value="contacted">contacted</option>
                        <option value="quoted">quoted</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* HERO SLIDES & BACKGROUND MUSIC */}
          {tab === 'slides' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">Homepage Banner Pictures, Video &amp; Music</h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  Add, edit, or replace generator and ornamental fish photos/videos in the animated half-height banner, and customize the background music.
                </p>
              </div>

              {/* Banner Background Music Manager */}
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Music2 className="w-4 h-4 text-blue-700" />
                      <h2 className="font-display text-base font-bold text-slate-900">Hero Banner Background Music</h2>
                    </div>
                    <p className="text-xs text-slate-500">
                      Automatically plays the custom MakBay Smart Generator Theme song when visitors open the site. Upload a new MP3/WAV/OGG/M4A file (max 10 MB) or enter any audio URL anytime to change it.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingMusic ? 'Uploading Song...' : 'Upload Music File'}</span>
                      <input
                        type="file"
                        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,.mp3,.wav,.ogg,.m4a"
                        onChange={handleMusicUpload}
                        disabled={uploadingMusic}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => heroMusicPlayer.toggleMute()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-blue-700" />
                      <span>Toggle Sound</span>
                    </button>
                    {(formSettings.hero_music_url !== '/assets/aistudio/1a27306f5d26ee3297da_e6b69563.mp3' ||
                      (formSettings.hero_music_title || '').trim() !== 'MakBay Smart Generator Theme') && (
                      <button
                        type="button"
                        onClick={handleResetMusic}
                        className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                      >
                        Reset to Default Song
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Song / Track Label</span>
                    <input
                      value={formSettings.hero_music_title || 'MakBay Smart Generator Theme'}
                      onChange={(e) => setFormSettings({ ...formSettings, hero_music_title: e.target.value })}
                      placeholder="MakBay Smart Generator Theme"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">
                      Audio URL (upload a file or paste any MP3/OGG/WAV link)
                    </span>
                    <input
                      value={formSettings.hero_music_url || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, hero_music_url: e.target.value })}
                      placeholder="/assets/aistudio/1a27306f5d26ee3297da_e6b69563.mp3"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>

                {formSettings.hero_music_url && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <audio src={formSettings.hero_music_url} controls className="w-full h-9" />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.hero_music_autoplay !== '0'}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          hero_music_autoplay: e.target.checked ? '1' : '0',
                        })
                      }
                      className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                    />
                    <span>Play music automatically when website opens (with Sound Off button on banner)</span>
                  </label>

                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg"
                  >
                    Save Music Settings
                  </button>
                </div>
              </form>

              {/* Add or Edit / Replace Slide Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const url = editingSlideId ? `/api/admin/slides/${editingSlideId}` : '/api/admin/slides';
                  const method = editingSlideId ? 'PUT' : 'POST';
                  const res = await authFetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(slideForm),
                  });
                  if (res.ok) {
                    showToast(editingSlideId ? 'Hero slide updated' : 'Hero slide added');
                    setEditingSlideId(null);
                    setSlideForm({
                      title: '',
                      subtitle: '',
                      cta_label: 'Explore Now',
                      cta_link: '/mak-power-generator',
                      image_url: PRESET_IMAGES[3].url,
                      division: 'generator',
                    });
                    loadAdminData();
                    refreshStoreInfo();
                  } else {
                    const err = await res.json().catch(() => ({}));
                    showToast(err.error || 'Could not save hero slide');
                  }
                }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    {editingSlideId ? 'Edit / Replace Hero Slide Picture' : 'Add New Hero Picture or Video Slide'}
                  </h2>
                  {editingSlideId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlideId(null);
                        setSlideForm({
                          title: '',
                          subtitle: '',
                          cta_label: 'Explore Now',
                          cta_link: '/mak-power-generator',
                          image_url: PRESET_IMAGES[3].url,
                          division: 'generator',
                        });
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                {/* Photo / Video Upload + Preview Row */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pb-4 border-b border-slate-100">
                  <div className="sm:col-span-4 aspect-[16/9] bg-slate-100 border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center">
                    {slideForm.image_url ? (
                      /\.(mp4|webm)(\?|#|$)/i.test(slideForm.image_url) ? (
                        <video
                          src={slideForm.image_url}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={slideForm.image_url}
                          alt="Hero slide preview"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )
                    ) : (
                      <span className="text-xs text-slate-400">No photo selected</span>
                    )}
                  </div>
                  <div className="sm:col-span-8 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingSlideImage ? 'Uploading Media...' : 'Upload Photo or Video'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                          onChange={handleSlideImageUpload}
                          disabled={uploadingSlideImage}
                          className="sr-only"
                        />
                      </label>
                      <select
                        value={PRESET_IMAGES.some((p) => p.url === slideForm.image_url) ? slideForm.image_url : ''}
                        onChange={(e) => {
                          if (e.target.value) setSlideForm({ ...slideForm, image_url: e.target.value });
                        }}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="">Choose from preset gallery...</option>
                        {PRESET_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      required
                      value={slideForm.image_url}
                      onChange={(e) => setSlideForm({ ...slideForm, image_url: e.target.value })}
                      placeholder="Photo/Video path or URL (/uploads/hero-slide-... or https://...)"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    value={slideForm.title}
                    onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                    placeholder="Slide Headline"
                    className="sm:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <select
                    value={slideForm.division}
                    onChange={(e) => setSlideForm({ ...slideForm, division: e.target.value })}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="generator">Generator Lane (Left-Up)</option>
                    <option value="fish">Ocean Fish Lane (Right-Down)</option>
                  </select>
                </div>

                <input
                  required
                  value={slideForm.subtitle}
                  onChange={(e) => setSlideForm({ ...slideForm, subtitle: e.target.value })}
                  placeholder="Slide Subtitle"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    value={slideForm.cta_label}
                    onChange={(e) => setSlideForm({ ...slideForm, cta_label: e.target.value })}
                    placeholder="Button Label"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <input
                    value={slideForm.cta_link}
                    onChange={(e) => setSlideForm({ ...slideForm, cta_link: e.target.value })}
                    placeholder="Button Route (e.g. /mak-power-generator)"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={uploadingSlideImage}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg"
                  >
                    {editingSlideId ? 'Update Slide' : 'Add Slide'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {slides.map((s) => (
                  <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      {/\.(mp4|webm)(\?|#|$)/i.test(s.image_url) ? (
                        <video
                          src={s.image_url}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-24 aspect-[16/9] object-cover rounded-md bg-slate-100 border border-slate-200 shrink-0"
                        />
                      ) : (
                        <img
                          src={s.image_url}
                          alt={s.title}
                          referrerPolicy="no-referrer"
                          className="w-24 aspect-[16/9] object-cover rounded-md bg-slate-100 border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{s.title}</div>
                        <div className="text-xs text-slate-500 truncate">
                          {s.division === 'fish' ? 'Ocean Fish Lane' : 'Generator Lane'} · {s.cta_link} ·{' '}
                          <span className="font-mono">{s.image_url}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer transition-colors">
                        <Upload className="w-3 h-3" />
                        <span>{replacingSlideId === s.id ? 'Replacing...' : 'Replace Picture'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,video/mp4,video/webm"
                          onChange={(e) => handleReplaceSlideMedia(s, e)}
                          disabled={replacingSlideId === s.id}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSlideId(s.id);
                          setSlideForm({
                            title: s.title,
                            subtitle: s.subtitle,
                            cta_label: s.cta_label,
                            cta_link: s.cta_link,
                            image_url: s.image_url,
                            division: s.division,
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-blue-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/slides/${s.id}`, { method: 'DELETE' });
                          loadAdminData();
                          refreshStoreInfo();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STORE SETTINGS & PASSWORD */}
          {tab === 'settings' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">Store &amp; Office Settings</h1>
                <p className="text-sm text-slate-600">
                  Update your site logo, official group addresses, division names, contact numbers, and dispatch fees across makbay.com.
                </p>
              </div>

              {/* Brand & Logo Manager */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">Website Logo</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload a PNG, JPG, or WebP logo (max 2 MB) or paste an image URL to replace the header &amp; footer logo.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoUpload}
                        disabled={uploadingLogo}
                        className="sr-only"
                      />
                    </label>
                    {formSettings.site_logo_url && (
                      <button
                        type="button"
                        onClick={handleResetLogo}
                        className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                      >
                        Reset to Wordmark
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-4 h-20 px-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center">
                    {formSettings.site_logo_url ? (
                      <img
                        src={formSettings.site_logo_url}
                        alt={formSettings.site_logo_alt || 'MakBay Logo Preview'}
                        referrerPolicy="no-referrer"
                        className="max-h-14 max-w-full object-contain"
                      />
                    ) : (
                      <span className="font-display text-xl font-bold text-slate-900">MakBay</span>
                    )}
                  </div>
                  <div className="sm:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">Logo Image URL</span>
                      <input
                        value={formSettings.site_logo_url || ''}
                        onChange={(e) => setFormSettings({ ...formSettings, site_logo_url: e.target.value })}
                        placeholder="/uploads/site-logo.png or https://..."
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">Logo Alt Text</span>
                      <input
                        value={formSettings.site_logo_alt || ''}
                        onChange={(e) => setFormSettings({ ...formSettings, site_logo_alt: e.target.value })}
                        placeholder="MakBay"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Group Company Name</span>
                    <input
                      value={formSettings.company_name || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, company_name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">CEO / Managing Director</span>
                    <input
                      value={formSettings.ceo_name || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, ceo_name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Generator Division Page Name</span>
                    <input
                      value={formSettings.generator_brand_name || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, generator_brand_name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Fish Farm Division Page Name</span>
                    <input
                      value={formSettings.fish_farm_name || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, fish_farm_name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Primary Office Address</span>
                  <input
                    value={formSettings.office_address || ''}
                    onChange={(e) => setFormSettings({ ...formSettings, office_address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Secondary Showroom Address</span>
                    <input
                      value={formSettings.secondary_office || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, secondary_office: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Fish Farm Project Address</span>
                    <input
                      value={formSettings.fish_farm_address || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, fish_farm_address: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Primary Phone</span>
                    <input
                      value={formSettings.phone_primary || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, phone_primary: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Secondary Phones</span>
                    <input
                      value={formSettings.phone_secondary || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, phone_secondary: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Contact Email</span>
                    <input
                      value={formSettings.email || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Facebook URL</span>
                    <input
                      type="url"
                      value={formSettings.facebook_url || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, facebook_url: e.target.value })}
                      placeholder="https://www.facebook.com/..."
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">YouTube URL</span>
                    <input
                      type="url"
                      value={formSettings.youtube_url || ''}
                      onChange={(e) => setFormSettings({ ...formSettings, youtube_url: e.target.value })}
                      placeholder="https://youtu.be/..."
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Generator Installation Fee (BDT)</span>
                    <input
                      type="number"
                      value={formSettings.installation_fee_bdt || '5000'}
                      onChange={(e) => setFormSettings({ ...formSettings, installation_fee_bdt: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Dhaka Transport Fee (BDT)</span>
                    <input
                      type="number"
                      value={formSettings.dhaka_transport_fee_bdt || '5000'}
                      onChange={(e) => setFormSettings({ ...formSettings, dhaka_transport_fee_bdt: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  Save Store Settings
                </button>
              </form>

              <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">Change Admin Password</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    type="password"
                    value={curPw}
                    onChange={(e) => setCurPw(e.target.value)}
                    placeholder="Current Password"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New Password (min 6 chars)"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
