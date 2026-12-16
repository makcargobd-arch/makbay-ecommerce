import React, { useEffect, useState } from 'react';
import { FileText, CheckCircle2, Zap } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { GeneratorSizingCalculator } from '../components/GeneratorSizingCalculator';

const KW_RATINGS = [3, 5, 6, 7, 8, 10, 16, 24, 32, 36, 40, 48, 50, 56, 64, 80, 100, 110, 120, 150, 160, 200, 240, 320, 400];
const BRANDS = ['All', 'Ricardo', 'Cummins', 'Perkins', 'Honda', 'Yanghang', 'Evol', 'Lambert'];

export function PowerGeneratorPage() {
  const { settings, showToast, t } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedKw, setSelectedKw] = useState<number | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  // Quotation form state
  const [quoteName, setQuoteName] = useState('');
  const [quotePhone, setQuotePhone] = useState('');
  const [quoteCompany, setQuoteCompany] = useState('');
  const [quoteInterest, setQuoteInterest] = useState('24 kW / 30 kVA Ricardo Silent Generator');
  const [quoteMsg, setQuoteMsg] = useState('');
  const [quoteSent, setQuoteSent] = useState(false);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ division: 'generator', sort: 'kw_asc' });
    if (selectedBrand !== 'All') params.set('brand', selectedBrand);
    if (selectedKw !== null) {
      params.set('minKw', String(selectedKw));
      params.set('maxKw', String(selectedKw));
    }
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [selectedBrand, selectedKw]);

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: quoteName,
        phone: quotePhone,
        company: quoteCompany,
        division: 'generator',
        product_interest: quoteInterest,
        message: quoteMsg || `Quotation requested for ${quoteInterest}`,
      }),
    });
    if (res.ok) {
      setQuoteSent(true);
      setQuoteName('');
      setQuotePhone('');
      setQuoteCompany('');
      setQuoteMsg('');
      showToast('Quotation inquiry submitted to Mak Power Generator');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Please fill in your name and phone number');
    }
  };

  return (
    <div className="bg-gradient-to-b from-slate-200 via-zinc-200 to-slate-300 space-y-12 pb-12">
      {/* Division Hero */}
      <section className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-300">
              <Zap className="w-4 h-4" />
              <span>{settings.generator_brand_name || 'Mak Power Generator'}</span>
              <span aria-hidden="true">·</span>
              <span>{settings.company_name || 'Mak International'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-balance">
              {t('power.heroTitle')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              <strong className="text-white">Ricardo</strong>, <strong className="text-white">Cummins</strong>,{' '}
              <strong className="text-white">Perkins</strong>, <strong className="text-white">Smart Gen / Fujian</strong> ·{' '}
              {settings.office_address || '7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'}.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-800">
              <div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">5–400 kW</div>
                <div className="text-xs text-slate-400">{t('power.readyRatings')}</div>
              </div>
              <div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">2–3 hrs</div>
                <div className="text-xs text-slate-400">{t('power.dhakaDispatch')}</div>
              </div>
              <div>
                <div className="font-mono text-xl font-bold text-white tabular-nums">ATS + AVR</div>
                <div className="text-xs text-slate-400">{t('power.turnkeyInstall')}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-800 bg-slate-800 min-h-[280px]">
            <SafeImage
              src="/src/assets/images/hero_power_generator_1796643635540.jpg"
              alt="Mak Power Generator Showroom Lineup"
              division="generator"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Complete 16-Rating kW Selector & Brand Filter — Silver Surface */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300 rounded-xl p-6 space-y-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-950">
                {t('power.filterHeading')}
              </h2>
              <p className="text-xs text-slate-700 mt-0.5">
                {t('power.filterSub')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-300/70 rounded-lg">
              {BRANDS.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setSelectedBrand(brand)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedBrand === brand
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-800 hover:text-slate-950 hover:bg-white/60'
                  }`}
                >
                  {brand === 'All' ? t('power.allBrands') : brand}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedKw(null)}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors ${
                selectedKw === null
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white/80 text-slate-800 border-slate-300 hover:bg-white'
              }`}
            >
              {t('power.allRatings')}
            </button>
            {KW_RATINGS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => setSelectedKw((prev) => (prev === kw ? null : kw))}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-lg border tabular-nums transition-colors ${
                  selectedKw === kw
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white/80 text-slate-800 border-slate-300 hover:bg-white'
                }`}
              >
                {kw} kW
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 bg-slate-300/70 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300 rounded-xl p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-800">
              {t('shop.noMatches')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedBrand('All');
                setSelectedKw(null);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg"
            >
              {t('common.resetFilters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} surface="silver" />
            ))}
          </div>
        )}
      </section>

      {/* Load Sizing Calculator */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <GeneratorSizingCalculator surface="silver" />
      </section>

      {/* Official PDF Quotations & Warehouse Visual Gallery — Silver Surface */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300 rounded-xl p-6 space-y-5 shadow-sm">
          <h2 className="font-display text-xl font-bold text-slate-950">
            {t('power.galleryHeading')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src="/assets/aistudio/Smart_Power_618c0d63.jpeg"
                alt="5 kW & 6 kW Smart Power DG7800S Silent Diesel"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src="/assets/aistudio/Cummins_1_952d7224.jpeg"
                alt="Cummins 30–100 kW Ready Stock Canopy Generators"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src="/assets/aistudio/all_genrator_1516cd3b.jpeg"
                alt="Mak Power Ready Stock Lineup"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src="/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg"
                alt="Ricardo Silent Canopy Diesel"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src="/assets/aistudio/wechai-550-midle__1__c0813098.jpg"
                alt="Weichai Industrial Open Diesel Unit"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src="/assets/aistudio/CATALOGUE_MAK_POWER_4a709beb.jpeg"
                alt="Mak Power Catalogue"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="text-xs font-semibold text-slate-700">{t('power.pdfHeading')}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href="/assets/aistudio/7_kva_tazmim_84b0479b.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-lg bg-white/80 border border-slate-300 hover:border-blue-700 hover:bg-white transition-colors text-xs font-medium text-slate-900"
              >
                <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                <span>7 kVA Smart Gen PH-7500</span>
              </a>
              <a
                href="/assets/aistudio/30_Ricardo_Serina_26_4dece5d7.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-lg bg-white/80 border border-slate-300 hover:border-blue-700 hover:bg-white transition-colors text-xs font-medium text-slate-900"
              >
                <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                <span>24 kW / 30 kVA Ricardo</span>
              </a>
              <a
                href="/assets/aistudio/100_kva_cummins_30287807.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-lg bg-white/80 border border-slate-300 hover:border-blue-700 hover:bg-white transition-colors text-xs font-medium text-slate-900"
              >
                <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                <span>80 kW / 100 kVA Cummins</span>
              </a>
            </div>
          </div>
        </div>

        {/* Direct Quotation Form — Silver Surface */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300 rounded-xl p-6 space-y-4 shadow-sm">
          <h2 className="font-display text-xl font-bold text-slate-950">
            {t('power.quoteHeading')}
          </h2>
          {quoteSent ? (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                {t('power.quoteSubmitted')}
              </div>
              <p className="text-xs text-emerald-700">
                {t('power.quoteThanks')}
              </p>
              <button
                type="button"
                onClick={() => setQuoteSent(false)}
                className="text-xs font-semibold text-emerald-800 underline"
              >
                {t('power.submitAnother')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleQuoteSubmit} className="space-y-3">
              <input
                required
                value={quoteName}
                onChange={(e) => setQuoteName(e.target.value)}
                placeholder={t('power.yourName')}
                className="w-full px-3 py-2 text-sm bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={quotePhone}
                  onChange={(e) => setQuotePhone(e.target.value)}
                  placeholder={t('power.mobilePlaceholder')}
                  className="w-full px-3 py-2 text-sm bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <input
                  value={quoteCompany}
                  onChange={(e) => setQuoteCompany(e.target.value)}
                  placeholder={t('power.companyPlaceholder')}
                  className="w-full px-3 py-2 text-sm bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <select
                value={quoteInterest}
                onChange={(e) => setQuoteInterest(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white/90 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {KW_RATINGS.map((kw) => (
                  <option key={kw} value={`${kw} kW Diesel Generator + Optional ATS`}>
                    {kw} kW Diesel Generator ({Math.round(kw / 0.8)} kVA)
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={quoteMsg}
                onChange={(e) => setQuoteMsg(e.target.value)}
                placeholder={t('power.msgPlaceholder')}
                className="w-full px-3 py-2 text-sm bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                {t('power.submitQuoteBtn')}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Dhaka Location & Diesel Generator SEO FAQ — Silver Surface */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border border-slate-300 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start shadow-sm">
          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950">
              Mak Power Generator Showroom — Hatirpool, Dhaka
            </h2>
            <p className="text-sm text-slate-800 leading-relaxed">
              {settings.office_address || 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'} ·{' '}
              Showroom: {settings.secondary_office || '9/3A Eastern Plaza, Sonargaon Road, Dhaka-1205'}.
            </p>
            <p className="text-xs font-mono text-slate-900">
              Hotline / WhatsApp: {settings.phone_primary || '+88 01772561925'}
            </p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=7%2F47+Eastern+Plaza+Hatirpool+Dhaka+Bangladesh"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Find Dhaka Showroom on Google Maps →
            </a>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-lg bg-white/80 border border-slate-300 space-y-1">
              <h3 className="font-semibold text-slate-950">Brands &amp; kW Range in Bangladesh</h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                Ready stock of 5 kW to 400 kW Ricardo, Cummins, Perkins, Honda, Yanghang, Evol, and Lambert diesel generators in silent and open frames.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-white/80 border border-slate-300 space-y-1">
              <h3 className="font-semibold text-slate-950">ATS Panel &amp; Nationwide Installation</h3>
              <p className="text-xs text-slate-700 leading-relaxed">
                Optional Automatic Transfer Switch (+5% of retail price), 2–3 hour Dhaka warehouse dispatch, and engineering commissioning across all 64 districts.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
