import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Fish, MapPin, Phone, Download, Smartphone, Code2, Grid3X3, ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, BlogPost } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { HeroAnimatedBanner } from '../components/HeroAnimatedBanner';

export function HomePage() {
  const { slides, settings, language, t, tr, queueDynamicTranslations } = useStore();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    fetch('/api/products?featured=1')
      .then((r) => r.json())
      .then((d) => setFeatured((d.products || []).slice(0, 6)))
      .catch(() => {});

    fetch('/api/blog')
      .then((r) => r.json())
      .then((d) => setPosts((d.posts || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (language === 'en') return;
    const texts: string[] = [];
    for (const s of slides) {
      texts.push(s.title, s.subtitle, s.cta_label);
    }
    for (const p of posts.slice(0, 2)) {
      texts.push(p.title, p.excerpt, p.category);
    }
    queueDynamicTranslations(texts);
  }, [language, slides, posts, queueDynamicTranslations]);

  return (
    <div className="space-y-16 pb-8">
      {/* Half-Height Animated Video Banner: Generators Left-Up + Ocean Fish Right-Down + Music */}
      <HeroAnimatedBanner slides={slides} settings={settings} tr={tr} t={t} />

      {/* Two Group Divisions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
              {t('home.divisionsHeading')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {settings.office_address || 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'}
            </p>
          </div>
          <Link
            to="/categories"
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            {t('common.viewAllCategories')}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Division 1: Mak Power Generator (Ricardo, Cummins & Perkins) — Silver Surface */}
          <div className="bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300 text-slate-950 rounded-xl overflow-hidden flex flex-col">
            <div className="h-32 sm:h-36 w-full bg-slate-300 border-b border-slate-300">
              <SafeImage
                src="/assets/aistudio/Gen_pic1_f0d2e046.jpg"
                alt="Mak Power Generator Dhaka Warehouse Stock"
                division="generator"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                  <Zap className="w-4 h-4 shrink-0" />
                  <span>{settings.generator_brand_name || 'Mak Power Generator'}</span>
                  <span aria-hidden="true">·</span>
                  <span>5 kW–400 kW</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                  {t('home.powerHeading')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed line-clamp-3">
                  {t('home.powerDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/mak-power-generator"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.openPowerHub')}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/shop?division=generator"
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-white/90 hover:bg-white border border-slate-400/50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.shopAllRatings')}
                </Link>
              </div>
            </div>
          </div>

          {/* Division 2 (Top of Ornamental Fish): MakBayTech — Gold Logo Backdrop + Green Body */}
          <div className="bg-gradient-to-br from-emerald-600 via-green-600 to-emerald-700 border border-emerald-700 text-white rounded-xl overflow-hidden flex flex-col">
            <a
              href="https://www.makbaytech.com"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit www.makbaytech.com"
              aria-label="Visit www.makbaytech.com"
              className="group h-32 sm:h-36 w-full bg-gradient-to-r from-[#F6D365] via-[#FFD700] to-[#F3B33D] border-b border-amber-500/60 p-3 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <img
                src="/assets/aistudio/MAKBAYTECH_Digital_Innovation_Banner_84f6ecbd.png"
                alt="MakBayTech Software Development and IT Solutions Logo — www.makbaytech.com"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </a>
            <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100">
                  <Code2 className="w-4 h-4 shrink-0" />
                  <span>MakBayTech</span>
                  <span aria-hidden="true">·</span>
                  <span>makbaytech.com</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                  {t('home.techHeading')}
                </h3>
                <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed line-clamp-3">
                  {t('home.techDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  to="/makbaytech"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.openMakBayTech')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/makbaytech-shop"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-950 bg-emerald-100 hover:bg-white rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.openMakBayTechShop')}
                </Link>
                <a
                  href="https://www.makbaytech.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>makbaytech.com</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Division 3: TilesHut.com — Horizontal Card Above Ornamental Fish */}
          <div className="lg:col-span-2 bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-300 border border-yellow-500 text-slate-950 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <a
              href="https://www.tileshut.com"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit www.tileshut.com"
              aria-label="Visit www.tileshut.com"
              className="group md:col-span-4 h-28 md:h-auto w-full bg-white border-b md:border-b-0 md:border-r border-yellow-500/40 p-3 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <img
                src="/assets/aistudio/TilesHut.com_Home_and_Tile_Logo__1__a38d540d.png"
                alt="TilesHut.com Sister Concern Logo — www.tileshut.com"
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-28 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </a>
            <div className="md:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <Grid3X3 className="w-4 h-4 shrink-0" />
                  <span>TilesHut · Sister Concern</span>
                  <span aria-hidden="true">·</span>
                  <span>www.tileshut.com</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 leading-snug">
                  {t('home.tilesHeading')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-900 font-medium leading-snug line-clamp-2">
                  {t('home.tilesDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  to="/tileshut"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.openTilesHut')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href="https://www.tileshut.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-white/95 hover:bg-white border border-yellow-600/30 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>www.tileshut.com</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Division 4 (Directly Down of TilesHut & 1/3 Reduced Height): Mak Ornamental Fish Farm — Gold Base */}
          <div className="lg:col-span-2 bg-gradient-to-br from-[#F6D365] via-[#FFD700] to-[#F3B33D] border border-amber-500/70 text-slate-950 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-4 h-24 md:h-32 w-full bg-amber-300/40">
              <SafeImage
                src="/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png"
                alt="Mak Ornamental Fish Farm Official Banner"
                division="fish"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="md:col-span-8 px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-950">
                  <Fish className="w-3.5 h-3.5 text-emerald-900 shrink-0" />
                  <span>{settings.fish_farm_name || 'Mak Ornamental Fish Farm'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Birampur, Dinajpur</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-950 leading-snug">
                  {t('home.fishHeading')}
                </h3>
                <p className="text-xs text-slate-900 font-medium leading-snug line-clamp-1">
                  {t('home.fishDesc')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to="/mak-ornamental-fish-farm"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.visitFishFarm')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/shop?division=fish"
                  className="px-3 py-1.5 text-xs font-semibold text-slate-950 bg-white/90 hover:bg-white border border-amber-600/30 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('home.shopFish')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t('home.featuredHeading')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t('home.featuredSub')}
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            {t('common.viewAllProducts')}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Editorial Guides & Corporate Contact Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {t('home.guidesHeading')}
            </h2>
            <Link to="/blog" className="text-sm font-semibold text-blue-700 hover:underline">
              {t('common.allArticles')}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {posts.slice(0, 2).map((post) => (
              <Link
                key={post.id}
                to={`/blog/${post.slug}`}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow"
              >
                <div className="aspect-[16/9] bg-slate-100">
                  <SafeImage
                    src={post.cover_image}
                    alt={tr(post.title)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-xs text-slate-500">
                    <span>{tr(post.category)}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{post.author}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-2">
                    {tr(post.title)}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{tr(post.excerpt)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <aside className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h3 className="font-display text-lg font-bold text-slate-900">
            {t('home.dispatchHeading')}
          </h3>
          <div className="space-y-4 text-sm text-slate-600">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">{t('home.headOffice')}</div>
                <p>{settings.office_address || 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">{t('home.fishFarmProject')}</div>
                <p>{settings.fish_farm_address || 'Jotbani Bazaar, Birampur, Dinajpur, Bangladesh'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-slate-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">{t('home.salesDesk')}</div>
                <p className="font-mono text-xs text-slate-800 tabular-nums mt-0.5">
                  {settings.phone_primary || '+88 01772561925'}
                </p>
                <p className="font-mono text-xs text-slate-600 tabular-nums">
                  {settings.phone_secondary || '+88 01819216338'}
                </p>
              </div>
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              {/^https?:\/\//i.test(settings.facebook_url || 'https://www.facebook.com/share/1Kfo81ySue/') && (
                <a
                  href={settings.facebook_url || 'https://www.facebook.com/share/1Kfo81ySue/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  <span>Facebook</span>
                </a>
              )}
              {/^https?:\/\//i.test(settings.youtube_url || 'https://youtu.be/poy5ltmIntE?si=VShDCiSW54gkdTXM') && (
                <a
                  href={settings.youtube_url || 'https://youtu.be/poy5ltmIntE?si=VShDCiSW54gkdTXM'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-colors"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube</span>
                </a>
              )}
            </div>
          </div>
          <div className="pt-2 flex flex-col gap-2">
            <Link
              to="/track-order"
              className="w-full text-center px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              {t('home.trackExisting')}
            </Link>
            <Link
              to="/contact"
              className="w-full text-center px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              {t('home.requestQuote')}
            </Link>
          </div>
        </aside>
      </section>

      {/* 1-Click Cross-Device App Download Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-r from-[#F6D365] via-[#FFD700] to-[#F3B33D] text-slate-950 rounded-2xl p-6 sm:p-8 border border-amber-500/70 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-sm border border-amber-500/40">
              <img
                src={settings.site_logo_url || '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png'}
                alt={settings.site_logo_alt || 'MAK App'}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Smartphone className="w-3.5 h-3.5 text-slate-950" />
                <span>{t('app.crossDeviceBadge')}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                {t('app.pageTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-900 max-w-2xl font-medium">
                {t('app.card1Desc')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <PWAInstallButton variant="prominent" />
            <a
              href="/api/download-app/launcher"
              download="MakBay-App-Launcher.html"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-[#FFD700] text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{t('app.downloadLauncherBtn')}</span>
            </a>
            <Link
              to="/app"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/90 hover:bg-white border border-amber-600/30 text-slate-900 text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
            >
              <span>QR &amp; All Devices</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
