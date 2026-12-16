import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, GitCompare, Globe, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../i18n/translations';
import { SupportChatbot } from './SupportChatbot';
import { PWAInstallButton, OfflineIndicator } from './PWAInstallButton';
import { SeoHead } from './SeoHead';

function isRenderableLogoUrl(url?: string): boolean {
  if (!url) return false;
  return /^(\/(?!\/)|https?:\/\/)/.test(url.trim());
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { settings, cartCount, compareIds, clearCompare, toast, language, setLanguage, t } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.site_logo_url]);

  const showImageLogo = isRenderableLogoUrl(settings.site_logo_url) && !logoFailed;

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {children}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm font-medium px-4 py-2.5 rounded-lg shadow-lg">
            {toast}
          </div>
        )}
      </div>
    );
  }

  const navLinks = [
    { to: '/mak-power-generator', label: t('nav.generators') },
    { to: '/makbaytech', label: t('nav.makbaytech') },
    { to: '/tileshut', label: t('nav.tileshut') },
    { to: '/mak-ornamental-fish-farm', label: t('nav.fishFarm') },
    { to: '/shop', label: t('nav.catalog') },
    { to: '/blog', label: t('nav.blog') },
    { to: '/admin', label: t('nav.admin') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <SeoHead />
      {/* Strict 3-Zone Top Bar Contract — Metallic Silver Background Under Logo */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-slate-300 via-zinc-100 to-slate-300 border-b border-slate-300 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line Wordmark or Custom Logo */}
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 flex items-center"
          >
            {showImageLogo ? (
              <img
                src={settings.site_logo_url}
                alt={settings.site_logo_alt || settings.site_name || 'MakBay'}
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-10 w-auto max-w-[170px] object-contain mix-blend-multiply"
              />
            ) : (
              'MakBay'
            )}
          </Link>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-semibold text-slate-800">
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 hover:underline underline-offset-4 ${
                    active ? 'text-blue-800 underline underline-offset-4' : ''
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Language Switcher + App Install + Primary Cart CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <label className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-400/70 bg-white/75 text-xs font-medium text-slate-800 hover:bg-white transition-colors">
              <Globe className="w-3.5 h-3.5 text-slate-700 shrink-0" />
              <select
                aria-label={t('nav.language')}
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-medium text-slate-900 focus:outline-none cursor-pointer pr-1"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} {lang.code !== 'en' ? `(${lang.englishName})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <PWAInstallButton variant="header" showAppHubFallback />

            <Link
              to="/cart"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" />
              {t('nav.cart')} ({cartCount})
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-400/70 bg-white/60 text-slate-800 hover:bg-white"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-300 bg-gradient-to-b from-slate-200 to-slate-100 px-4 py-4 space-y-3">
            <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white/80 text-xs font-medium text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-600" />
                {t('nav.language')}
              </span>
              <select
                aria-label={t('nav.language')}
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} {lang.code !== 'en' ? `(${lang.englishName})` : ''}
                  </option>
                ))}
              </select>
            </label>

            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 hover:bg-white/70"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-300 grid grid-cols-2 gap-2">
              <Link
                to="/track-order"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white/70 rounded-lg"
              >
                {t('nav.trackOrder')}
              </Link>
              <Link
                to="/account"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white/70 rounded-lg"
              >
                {t('nav.account')}
              </Link>
            </div>
            <div className="pt-1 flex items-center gap-2">
              <PWAInstallButton
                variant="mobile-drawer"
                showAppHubFallback
                onAction={() => setMobileOpen(false)}
              />
              <Link
                to="/app"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg border border-slate-300 bg-white/80 text-xs font-semibold text-slate-800 hover:bg-white whitespace-nowrap"
              >
                {t('app.openDownloadCenter')}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Side-by-side comparison bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-4 z-40 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-4 border border-slate-700">
          <GitCompare className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="text-xs font-medium tabular-nums">
            {compareIds.length} {t('common.compareSelected')}
          </span>
          <Link
            to="/compare"
            className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 rounded-lg whitespace-nowrap"
          >
            {t('common.compareNow')}
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs text-slate-300 hover:text-white whitespace-nowrap"
          >
            {t('common.clear')}
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 right-5 z-50 bg-slate-900 text-white text-sm font-medium px-4 py-2.5 rounded-lg shadow-lg">
          {toast}
        </div>
      )}

      <OfflineIndicator />

      <SupportChatbot />

      {/* Clean Corporate & Storefront Footer — Red Base */}
      <footer
        className={`bg-gradient-to-b from-red-700 to-red-800 text-red-50 border-t border-red-900 ${
          location.pathname === '/makbaytech' ||
          location.pathname === '/makbaytech-shop' ||
          location.pathname === '/makbaytech/shop' ||
          location.pathname === '/tileshut' ||
          location.pathname === '/mak-power-generator'
            ? 'mt-0'
            : 'mt-16'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            {showImageLogo && (
              <img
                src={settings.site_logo_url}
                alt={settings.site_logo_alt || settings.company_name || 'MakBay'}
                referrerPolicy="no-referrer"
                className="h-10 w-auto max-w-[180px] object-contain bg-white/95 rounded-md px-2 py-1"
              />
            )}
            <div className="font-display text-lg font-bold text-white">
              {settings.company_name || 'Mak International'}
            </div>
            <p className="text-sm text-red-100 leading-relaxed">
              {settings.generator_brand_name || 'Mak Power Generator'} ·{' '}
              {settings.fish_farm_name || 'Mak Ornamental Fish Farm'} · MakBayTech · TilesHut.com
            </p>
            <p className="text-xs text-red-100">
              CEO: {settings.ceo_name || 'Maksedul Islam (MBA-IT)'}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">{t('footer.headOfficeFishFarm')}</div>
            <p className="text-red-50 leading-relaxed">
              {settings.office_address || 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'}
            </p>
            <p className="text-xs text-red-100">
              Showroom: {settings.secondary_office || '9/3A Eastern Plaza, Hatirpool, Dhaka-1205'}
            </p>
            <p className="text-xs text-red-100">
              Hatchery Project: {settings.fish_farm_address || 'Jotbani Bazaar, Birampur, Dinajpur'}
            </p>
            <div className="pt-1 flex flex-wrap gap-3 text-xs">
              <a
                href="https://www.google.com/maps/search/?api=1&query=7%2F47+Eastern+Plaza+Hatirpool+Dhaka+Bangladesh"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-200 hover:text-white underline underline-offset-2"
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>Dhaka Office Map</span>
              </a>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Jotbani+Bazaar+Birampur+Dinajpur+Bangladesh"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-200 hover:text-white underline underline-offset-2"
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span>Dinajpur Farm Map</span>
              </a>
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {/^https?:\/\//i.test(settings.facebook_url || 'https://www.facebook.com/share/1Kfo81ySue/') && (
                <a
                  href={settings.facebook_url || 'https://www.facebook.com/share/1Kfo81ySue/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white border border-white/20 text-xs font-semibold transition-colors"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white border border-white/20 text-xs font-semibold transition-colors"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube</span>
                </a>
              )}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="font-semibold text-white">{t('footer.divisionsShopping')}</div>
            <ul className="space-y-1.5 text-red-100">
              <li>
                <Link to="/mak-power-generator" className="hover:text-white transition-colors">
                  {t('nav.generators')} (5–400 kW)
                </Link>
              </li>
              <li>
                <Link to="/makbaytech" className="hover:text-white transition-colors">
                  MakBayTech (makbaytech.com)
                </Link>
              </li>
              <li>
                <Link to="/makbaytech-shop" className="hover:text-white transition-colors">
                  MakBayTech Shop &amp; Price List
                </Link>
              </li>
              <li>
                <Link to="/tileshut" className="hover:text-white transition-colors">
                  TilesHut (tileshut.com)
                </Link>
              </li>
              <li>
                <Link to="/mak-ornamental-fish-farm" className="hover:text-white transition-colors">
                  {t('nav.fishFarm')}
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  {t('shop.allCategoriesTitle')}
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-white transition-colors">
                  {t('compare.title')}
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  {t('footer.savedWishlist')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm">
            <div className="font-semibold text-white">{t('footer.supportDirect')}</div>
            <p className="font-mono text-xs text-white tabular-nums">
              {settings.phone_primary || '+88 01772561925'}
            </p>
            <p className="font-mono text-xs text-red-100 tabular-nums">
              {settings.phone_secondary || '+88 01819216338'}
            </p>
            <p className="text-xs text-red-100">{settings.email || 'makcargobd@gmail.com'}</p>
            <ul className="pt-2 space-y-1.5 text-red-100">
              <li>
                <Link to="/track-order" className="hover:text-white transition-colors">
                  {t('nav.trackOrder')}
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-white transition-colors">
                  {t('footer.customerAccount')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t('footer.aboutContact')}
                </Link>
              </li>
              <li>
                <Link to="/app" className="hover:text-white transition-colors font-semibold text-amber-200">
                  {t('app.getApp')} (Mobile / PC)
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  {t('footer.adminDashboard')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-red-900/80 bg-red-900/35">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-red-100">
            <span>
              © {new Date().getFullYear()} {settings.company_name || 'Mak International'} ·{' '}
              {settings.website || 'www.makbay.com'}
            </span>
            <div className="flex items-center gap-4">
              <a href="/sitemap.xml" className="hover:text-white">
                Sitemap
              </a>
              <a href="/robots.txt" className="hover:text-white">
                Robots
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
