import React, { useEffect, useState } from 'react';
import { Fish, MapPin, Phone, CheckCircle2, Droplets } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function FishFarmPage() {
  const { settings, categories, showToast, language, t, tr, queueDynamicTranslations } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [loading, setLoading] = useState(true);

  // Pond / Aquarium Stocking Calculator
  const [lengthFt, setLengthFt] = useState(10);
  const [widthFt, setWidthFt] = useState(6);
  const [depthFt, setDepthFt] = useState(3);

  // Wholesale Inquiry Form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [species, setSpecies] = useState('Japanese Koi (Kohaku / Showa / Ogon)');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const fishCategories = categories.filter((c) => c.division === 'fish');

  useEffect(() => {
    if (language !== 'en' && fishCategories.length > 0) {
      queueDynamicTranslations(fishCategories.map((c) => c.name));
    }
  }, [language, fishCategories, queueDynamicTranslations]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ division: 'fish' });
    if (selectedCat !== 'all') params.set('category', selectedCat);
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [selectedCat]);

  const volumeLiters = Math.round(lengthFt * widthFt * depthFt * 28.317);
  const maxKoi = Math.max(1, Math.floor(volumeLiters / 450));
  const maxGoldfish = Math.max(2, Math.floor(volumeLiters / 80));

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        division: 'fish',
        product_interest: species,
        message: message || `Ornamental fish order/wholesale inquiry for ${species}`,
      }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setPhone('');
      setMessage('');
      showToast('Fish farm inquiry submitted');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Please enter your name and phone number');
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Compact Fish Farm Hero (Reduced Height ~1/3) */}
      <section className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
              <Fish className="w-4 h-4" />
              <span>{settings.fish_farm_name || 'Mak Ornamental Fish Farm'}</span>
              <span aria-hidden="true">·</span>
              <span>{t('fish.slogan')}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-balance">
              {t('fish.heroTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-snug">
              {t('fish.heroDesc')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">{t('fish.projectHatchery')}</div>
                  <div>{settings.fish_farm_address || 'Jotbani Bazaar, Birampur, Dinajpur'}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">{t('fish.directFarmDesk')}</div>
                  <div className="font-mono tabular-nums">{settings.phone_primary || '+88 01772561925'}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-800 bg-slate-800 h-[160px] sm:h-[185px] lg:h-[195px]">
            <SafeImage
              src="/src/assets/images/hero_ornamental_fish_1796643637066.jpg"
              alt="Japanese Koi and Lotus Pond at Mak Ornamental Fish Farm"
              division="fish"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Official Gold Farm Card & Filterable Fish Stock */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="bg-gradient-to-r from-[#F6D365] via-[#FFD700] to-[#F3B33D] border border-amber-500/70 text-slate-950 rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-4 h-28 sm:h-32 rounded-lg overflow-hidden bg-amber-300/40 border border-amber-600/30">
            <SafeImage
              src="/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png"
              alt="Mak Ornamental Fish Farm Official Profile"
              division="fish"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-8 space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              CEO: {settings.ceo_name || 'Maksedul Islam (MBA-IT)'} · {settings.office_address || '7/47 Eastern Plaza, Hatirpool, Dhaka'}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950">
              {t('fish.quarantinedTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-900 font-medium leading-snug line-clamp-2">
              {t('fish.quarantinedDesc')}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                  selectedCat === 'all'
                    ? 'bg-emerald-800 text-white border-emerald-800'
                    : 'bg-white/90 text-slate-900 border-amber-600/30 hover:bg-white'
                }`}
              >
                {t('fish.allVarieties')}
              </button>
              {fishCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.slug)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                    selectedCat === cat.slug
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white/90 text-slate-900 border-amber-600/30 hover:bg-white'
                  }`}
                >
                  {tr(cat.name)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 bg-slate-200/70 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Pond Stocking Calculator & Wholesale Inquiry */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2.5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {t('fish.pondCalcTitle')}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {t('fish.pondCalcDesc')}
              </p>
            </div>
            <Droplets className="w-4 h-4 text-emerald-700 shrink-0" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">{t('fish.lengthFt')}</span>
              <input
                type="number"
                min={1}
                max={200}
                value={lengthFt}
                onChange={(e) => setLengthFt(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">{t('fish.widthFt')}</span>
              <input
                type="number"
                min={1}
                max={200}
                value={widthFt}
                onChange={(e) => setWidthFt(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">{t('fish.depthFt')}</span>
              <input
                type="number"
                min={1}
                max={20}
                step={0.5}
                value={depthFt}
                onChange={(e) => setDepthFt(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div>
              <div className="text-xs text-slate-500">{t('fish.waterVolume')}</div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {volumeLiters.toLocaleString('en-US')} L
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('fish.adultKoi')}</div>
              <div className="font-mono text-base font-semibold text-emerald-700 tabular-nums">
                {maxKoi} Koi
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('fish.fancyGoldfish')}</div>
              <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {maxGoldfish}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {t('fish.inquiryHeading')}
          </h2>
          {sent ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                {t('power.quoteSubmitted')}
              </div>
              <p className="text-xs text-emerald-700">
                Our Birampur farm &amp; Dhaka sales team will contact you with current stock availability.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="text-xs font-semibold text-emerald-800 underline"
              >
                {t('power.submitAnother')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleInquiry} className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('power.yourName')}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('power.mobilePlaceholder')}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <select
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option>Japanese Koi (Kohaku / Showa / Ogon)</option>
                <option>Red Cap Oranda &amp; Ryukin Goldfish</option>
                <option>Fancy Guppy, Molly &amp; Platy Wholesale</option>
                <option>Angelfish &amp; Cichlid Breeding Stock</option>
              </select>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Quantity needed, fish size, and delivery city..."
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                {t('fish.inquiryBtn')}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Farm Location & Ornamental Fish SEO Details */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-2">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Mak Ornamental Fish Farm — Birampur, Dinajpur &amp; Dhaka
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Hatchery: {settings.fish_farm_address || 'Jotbani Bazaar, Birampur, Dinajpur, Bangladesh'} ·{' '}
              Dhaka Office: {settings.office_address || '7/47 Eastern Plaza, Hatirpool, Dhaka'}.
            </p>
            <p className="text-xs font-mono text-slate-700">
              Direct Farm Desk: {settings.phone_primary || '+88 01772561925'}
            </p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Jotbani+Bazaar+Birampur+Dinajpur+Bangladesh"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
            >
              Find Birampur Hatchery on Google Maps →
            </a>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <h3 className="font-semibold text-xs text-slate-900">Farm-Bred Koi, Goldfish &amp; Guppies</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Healthy pond-raised Japanese Koi, Red Cap Oranda Goldfish, Fancy Guppy, Molly, Platy, and Angelfish for home aquariums, landscapers, and pet stores.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <h3 className="font-semibold text-xs text-slate-900">Live Oxygenated Delivery in Bangladesh</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Quarantined shipments packed in double-layer medical oxygen bags inside insulated boxes for safe arrival across Dhaka, Dinajpur, Chattogram, and nationwide.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
