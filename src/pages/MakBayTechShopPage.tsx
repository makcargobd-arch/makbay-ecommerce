import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Heart,
  MapPin,
  Search,
  ShoppingBag,
} from 'lucide-react';
import {
  MAKBAYTECH_CATEGORIES,
  MAKBAYTECH_IMAGES,
  MAKBAYTECH_PACKAGES,
  type MakBayTechCategorySlug,
} from '../../shared/makbaytechCatalog';
import { formatBdt, useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { SafeImage } from '../components/SafeImage';

type FilterTab = 'all' | MakBayTechCategorySlug;

const LINK_MEDIA_CARDS: Array<{
  categorySlug: MakBayTechCategorySlug;
  badge: string;
  title: string;
  priceRange: string;
  imageUrl: string;
  alt: string;
}> = [
  {
    categorySlug: 'facebook-business-page',
    badge: '02 · Social Branding',
    title: 'Facebook Business Page Creation',
    priceRange: '৳2,500 – ৳7,500',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
    alt: 'MakBayTech Facebook Business Page Creation & Social Media Setup',
  },
  {
    categorySlug: 'youtube-channel-branding',
    badge: '03 · Channel Setup',
    title: 'YouTube Channel Creation & Branding',
    priceRange: '৳3,000 – ৳8,000',
    imageUrl: MAKBAYTECH_IMAGES.youtubeService,
    alt: 'MakBayTech YouTube Channel Creation, Custom Banner & Thumbnails',
  },
  {
    categorySlug: 'professional-video-editing',
    badge: '04 · Commercial Production',
    title: 'Professional Video Editing & Color Grading',
    priceRange: '৳800 – ৳5,000',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
    alt: 'MakBayTech Professional Video Editing & Commercial Color Grading',
  },
];

export function MakBayTechShopPage() {
  const { settings, cartCount, wishlist, addToCart, toggleWishlist, showToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('category') as FilterTab) || 'all';

  const [activeCategory, setActiveCategory] = useState<FilterTab>(
    MAKBAYTECH_CATEGORIES.some((c) => c.slug === initialCat) ? initialCat : 'all'
  );
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const formRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [selectedPkg, setSelectedPkg] = useState('Starter Website — ৳15,000');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const paramCat = (searchParams.get('category') as FilterTab) || 'all';
    if (paramCat === 'all' || MAKBAYTECH_CATEGORIES.some((c) => c.slug === paramCat)) {
      setActiveCategory(paramCat);
    }
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    fetch('/api/products?division=tech')
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const productBySku = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.sku, p);
    return map;
  }, [products]);

  const handleCategoryChange = (cat: FilterTab) => {
    setActiveCategory(cat);
    if (cat === 'all') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  const filteredPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MAKBAYTECH_PACKAGES.filter((pkg) => {
      if (activeCategory !== 'all' && pkg.categorySlug !== activeCategory) return false;
      if (!q) return true;
      const cat = MAKBAYTECH_CATEGORIES.find((c) => c.slug === pkg.categorySlug);
      return (
        pkg.name.toLowerCase().includes(q) ||
        pkg.included.toLowerCase().includes(q) ||
        pkg.priceDisplay.toLowerCase().includes(q) ||
        (cat?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [activeCategory, search]);

  const handleAddPackageToCart = async (sku: string) => {
    const prod = productBySku.get(sku);
    if (!prod) {
      showToast('Package catalog is refreshing — please try again');
      return;
    }
    await addToCart(prod.id, 1, false);
  };

  const handleRequestPackageQuote = (label: string) => {
    setSelectedPkg(label);
    setMessage(`Interested in ordering ${label}. Please share project timeline and next steps.`);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        company,
        division: 'makbaytech',
        product_interest: selectedPkg,
        message: message || `MakBayTech Shop order inquiry: ${selectedPkg}`,
      }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setPhone('');
      setCompany('');
      setMessage('');
      showToast('Order brief sent to MakBayTech');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Please fill in your name, phone number, and requirements');
    }
  };

  return (
    <div className="flex flex-col">
      {/* Gold Top Logo Header Under MakBayTech Logo */}
      <section className="bg-gradient-to-r from-[#F6D365] via-[#FFD700] to-[#F3B33D] border-b border-amber-500/70 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <a
            href="https://www.makbaytech.com"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit www.makbaytech.com"
            aria-label="Visit www.makbaytech.com"
            className="group lg:col-span-4 flex items-center justify-center p-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <img
              src={MAKBAYTECH_IMAGES.logo}
              alt="MakBayTech Official Logo — www.makbaytech.com"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-32 sm:max-h-36 object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          <div className="lg:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-950">
              <span>MakBayTech Shop</span>
              <span aria-hidden="true">·</span>
              <span>Professional Digital Solutions | Website · Social Media · Video Production</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 leading-tight text-balance">
              MAKBAYTECH – Digital Services &amp; Price List
            </h1>
            <p className="text-xs sm:text-sm text-slate-900 font-medium leading-snug max-w-3xl">
              Order fixed-price Websites, Facebook Business Page setup, YouTube Channel branding, and Commercial Video
              Editing directly online with zero shipping fees, or return to the{' '}
              <Link to="/makbaytech" className="font-bold text-emerald-950 underline hover:text-slate-950">
                MakBayTech Hub
              </Link>
              .
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <Link
                to="/makbaytech"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-white/90 hover:bg-white border border-amber-700/30 rounded-lg transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>MakBayTech Hub</span>
              </Link>
              <a
                href="https://www.makbaytech.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>www.makbaytech.com</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <Link
                to="/cart"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap tabular-nums"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>View Cart ({cartCount})</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Full Green Storefront Area */}
      <div className="w-full bg-gradient-to-b from-emerald-600 via-green-600 to-emerald-700 text-white py-7 sm:py-8 space-y-8">
        {/* 3 Link-Extracted Service Showcards */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                Featured Social Media, YouTube &amp; Video Production Packages
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50">
                Select any card to filter the digital services catalog below.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {LINK_MEDIA_CARDS.map((card) => (
              <button
                key={card.categorySlug}
                type="button"
                onClick={() => handleCategoryChange(card.categorySlug)}
                className={`group text-left bg-white text-slate-900 rounded-xl overflow-hidden border transition-transform duration-200 hover:-translate-y-0.5 ${
                  activeCategory === card.categorySlug
                    ? 'border-slate-900 ring-2 ring-white'
                    : 'border-emerald-200'
                }`}
              >
                <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
                  <img
                    src={card.imageUrl}
                    alt={card.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-emerald-700">{card.badge}</div>
                    <div className="font-display text-sm font-bold text-slate-900 truncate">{card.title}</div>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                    {card.priceRange}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Filter Controls + Purchasable Service Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="bg-emerald-900/50 border border-emerald-300/30 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  activeCategory === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-emerald-50 hover:bg-emerald-800/70'
                }`}
              >
                All Services ({MAKBAYTECH_PACKAGES.length})
              </button>
              {MAKBAYTECH_CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeCategory === cat.slug
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-emerald-50 hover:bg-emerald-800/70'
                  }`}
                >
                  {cat.number}. {cat.shortLabel}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-64 shrink-0">
              <Search className="w-4 h-4 text-emerald-200 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search website, video, FB..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-emerald-950/70 border border-emerald-300/30 rounded-lg text-white placeholder:text-emerald-200/80 focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-72 bg-emerald-800/40 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredPackages.length === 0 ? (
            <div className="bg-white text-slate-900 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700">No MakBayTech packages match that filter.</p>
              <button
                type="button"
                onClick={() => {
                  handleCategoryChange('all');
                  setSearch('');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg"
              >
                Show All 22 Packages
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPackages.map((pkg) => {
                const catMeta = MAKBAYTECH_CATEGORIES.find((c) => c.slug === pkg.categorySlug);
                const dbProd = productBySku.get(pkg.sku);
                const isWishlisted = dbProd ? wishlist.some((w) => w.id === dbProd.id) : false;

                return (
                  <article
                    key={pkg.sku}
                    className="group bg-white text-slate-900 border border-emerald-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden">
                      <SafeImage
                        src={pkg.imageUrl}
                        alt={pkg.name}
                        division="tech"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="truncate font-medium text-emerald-700">
                            {catMeta?.number}. {catMeta?.shortLabel}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 shrink-0">{pkg.sku}</span>
                        </div>
                        {dbProd ? (
                          <Link
                            to={`/product/${dbProd.slug}`}
                            className="font-display text-base font-bold text-slate-900 hover:text-emerald-700 transition-colors block"
                          >
                            {pkg.name}
                          </Link>
                        ) : (
                          <h3 className="font-display text-base font-bold text-slate-900">{pkg.name}</h3>
                        )}
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{pkg.included}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-base font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {pkg.priceDisplay}
                          </div>
                          {pkg.priceDisplay !== formatBdt(pkg.priceBdt) && (
                            <div className="text-[11px] text-slate-500">Starting deposit {pkg.priceDisplay.split('–')[0]}</div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {dbProd && (
                            <button
                              type="button"
                              onClick={() => toggleWishlist(dbProd.id)}
                              aria-label={`Save ${pkg.name} to wishlist`}
                              className={`p-2 rounded-lg border transition-colors ${
                                isWishlisted
                                  ? 'bg-rose-50 border-rose-600 text-rose-600'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleAddPackageToCart(pkg.sku)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add to Cart</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Full Official Price Table + Custom Quote Form */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white text-slate-900 border border-emerald-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="border-b border-slate-200 pb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  Complete MakBayTech Price List
                </h2>
                <p className="text-xs text-slate-600">
                  Click Add on any service to place in cart or Quote to customize scope.
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-700">Digital Delivery · Zero Shipping Fee</span>
            </div>

            <div className="space-y-5">
              {MAKBAYTECH_CATEGORIES.map((cat) => {
                const rows = MAKBAYTECH_PACKAGES.filter((p) => p.categorySlug === cat.slug);
                return (
                  <div key={cat.slug} className="space-y-2">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {cat.number}. {cat.name}
                    </h3>
                    <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100">
                      {rows.map((row) => (
                        <div
                          key={row.sku}
                          className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white hover:bg-emerald-50/40"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-slate-900">{row.name}</div>
                            <div className="text-slate-600">{row.included}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              {row.priceDisplay}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddPackageToCart(row.sku)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap"
                            >
                              Add
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRequestPackageQuote(`${row.name} — ${row.priceDisplay}`)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
                            >
                              Quote
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            ref={formRef}
            className="lg:col-span-5 bg-white text-slate-900 border border-emerald-200 rounded-xl p-5 sm:p-6 space-y-4 lg:sticky lg:top-20"
          >
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Order / Custom Project Brief</h2>
                <p className="text-xs text-slate-600">
                  Direct consultation for eCommerce (৳45k–৳85k), Custom Apps (৳80k+), or Retainers.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-700 tabular-nums shrink-0">
                {settings.phone_primary || '+88 01772561925'}
              </span>
            </div>

            {sent ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Order Brief Submitted
                </div>
                <p className="text-xs text-emerald-700">
                  Our MakBayTech team will contact you shortly on phone/WhatsApp to begin production.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-emerald-800 underline"
                >
                  Submit another brief
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name *"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile / WhatsApp *"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Business / Page Name"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <select
                  value={selectedPkg}
                  onChange={(e) => setSelectedPkg(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {MAKBAYTECH_PACKAGES.map((pkg) => (
                    <option key={pkg.sku} value={`${pkg.name} — ${pkg.priceDisplay}`}>
                      {pkg.name} — {pkg.priceDisplay}
                    </option>
                  ))}
                </select>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your website pages, Facebook/YouTube goals, or video footage details..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    7/47 Eastern Plaza, Hatirpool, Dhaka
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Submit Order Brief
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
