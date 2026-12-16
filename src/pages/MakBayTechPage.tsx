import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Globe,
  Film,
  Cloud,
  ExternalLink,
  CheckCircle2,
  MapPin,
  Calculator,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import {
  MAKBAYTECH_CATEGORIES,
  MAKBAYTECH_IMAGES,
  MAKBAYTECH_PACKAGES,
} from '../../shared/makbaytechCatalog';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';

type ServiceCategory = 'all' | 'software' | 'web' | 'media' | 'it';

interface CapabilityItem {
  id: string;
  number: string;
  category: Exclude<ServiceCategory, 'all'>;
  title: string;
  priceStarting: string;
  summary: string;
  deliverables: string;
  shopCategorySlug: string;
  icon: React.ReactNode;
}

const CAPABILITIES: CapabilityItem[] = [
  {
    id: 'software-dev',
    number: '01',
    category: 'web',
    title: 'Website Design & Development',
    priceStarting: '৳15,000 – ৳80,000+',
    summary:
      'Starter websites, animated corporate platforms, eCommerce online shops, and custom web applications.',
    deliverables: 'Starter ৳15k · Pro ৳30k · eCommerce ৳45k–85k',
    shopCategorySlug: 'website-design-development',
    icon: <Globe className="w-4 h-4 text-emerald-100" />,
  },
  {
    id: 'fb-page',
    number: '02',
    category: 'software',
    title: 'Facebook Business Page & Social',
    priceStarting: '৳2,500 – ৳8,000',
    summary:
      'Full Business Page creation, cover & profile branding, WhatsApp CTA integration, Meta Suite & monthly content.',
    deliverables: 'Basic ৳2,500 · Pro ৳4,500 · Premium ৳7,500',
    shopCategorySlug: 'facebook-business-page',
    icon: <Code2 className="w-4 h-4 text-emerald-100" />,
  },
  {
    id: 'yt-branding',
    number: '03',
    category: 'media',
    title: 'YouTube Channel Branding',
    priceStarting: '৳3,000 – ৳8,000',
    summary:
      'Channel creation, custom channel banner, logo, playlists, SEO setup, 3–5 thumbnails & 60s trailer editing.',
    deliverables: 'Basic ৳3,000 · Pro ৳5,000 · Premium ৳8,000',
    shopCategorySlug: 'youtube-channel-branding',
    icon: <Cloud className="w-4 h-4 text-emerald-100" />,
  },
  {
    id: 'video-editing',
    number: '04',
    category: 'it',
    title: 'Professional Video Editing',
    priceStarting: '৳800 – ৳5,000',
    summary:
      'Reels/Shorts, promotional & corporate cuts, product advertisement edits, YouTube videos & intro/outro animation.',
    deliverables: 'Basic ৳800 · Reels ৳1,200 · Product Ad ৳3,500',
    shopCategorySlug: 'professional-video-editing',
    icon: <Film className="w-4 h-4 text-emerald-100" />,
  },
];

const SCOPE_PACKAGES = [
  {
    id: 'starter-web',
    label: 'Starter / Pro Website (৳15,000–৳30,000)',
    timelineWeeks: '1–2 weeks',
    summary: '5–10 pages responsive site, WhatsApp CTA, contact forms, and SEO.',
  },
  {
    id: 'ecom-app',
    label: 'eCommerce / Custom Web App (৳45k–৳80k+)',
    timelineWeeks: '3–6 weeks',
    summary: 'Online shop, cart/checkout, payment integration, database & admin panel.',
  },
  {
    id: 'social-yt',
    label: 'Facebook & YouTube Branding (৳2.5k–৳8k)',
    timelineWeeks: '2–5 days',
    summary: 'Business page setup, channel art, thumbnails, starter posts & SEO.',
  },
  {
    id: 'video-edit',
    label: 'Video Editing & Product Ads (৳800–৳5k)',
    timelineWeeks: '2–4 days',
    summary: 'Reels/Shorts, commercial color grading, YouTube & corporate videos.',
  },
];

export function MakBayTechPage() {
  const { settings, showToast } = useStore();
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');
  const [selectedPackageId, setSelectedPackageId] = useState<string>('starter-web');
  const [expressDelivery, setExpressDelivery] = useState<boolean>(false);
  const [includeMaintenance, setIncludeMaintenance] = useState<boolean>(true);

  const formRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [interest, setInterest] = useState('Starter Website — ৳15,000');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const filteredCapabilities =
    activeCategory === 'all'
      ? CAPABILITIES
      : CAPABILITIES.filter((item) => item.category === activeCategory);

  const activePackage =
    SCOPE_PACKAGES.find((p) => p.id === selectedPackageId) || SCOPE_PACKAGES[0];

  const handleApplyPackageToInquiry = () => {
    setInterest(
      `${activePackage.label}${expressDelivery ? ' (Express Priority)' : ''}${
        includeMaintenance ? ' + Ongoing Support' : ''
      }`
    );
    setMessage(
      `Requesting project proposal for ${activePackage.label}. Target timeline: ${
        expressDelivery ? 'Expedited' : activePackage.timelineWeeks
      }.${includeMaintenance ? ' Include ongoing IT & hosting support.' : ''}`
    );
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
        product_interest: interest,
        message: message || `Inquiry for MakBayTech services: ${interest}`,
      }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setPhone('');
      setCompany('');
      setMessage('');
      showToast('Project inquiry submitted to MakBayTech');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Please enter your name, mobile number, and project details');
    }
  };

  return (
    <div className="flex flex-col">
      {/* Compact Top Logo Banner — Full Gold Background Under MakBayTech Logo */}
      <section className="bg-gradient-to-r from-[#F6D365] via-[#FFD700] to-[#F3B33D] border-b border-amber-500/70 text-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <a
            href="https://www.makbaytech.com"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit www.makbaytech.com"
            aria-label="Visit www.makbaytech.com"
            className="group lg:col-span-5 flex items-center justify-center p-2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <img
              src={MAKBAYTECH_IMAGES.logo}
              alt="MakBayTech Official Logo — www.makbaytech.com"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-36 sm:max-h-44 object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-950">
              <Code2 className="w-4 h-4 shrink-0 text-emerald-900" />
              <span>MakBayTech Hub</span>
              <span aria-hidden="true">·</span>
              <span>{settings.company_name || 'Mak International'} Division</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 leading-tight text-balance">
              Professional Digital Solutions | Website · Social Media · Video Production
            </h1>
            <p className="text-xs sm:text-sm text-slate-900 font-medium leading-snug">
              Fixed-price Website Design (৳15,000+), Facebook Business Pages (৳2,500+), YouTube Branding (৳3,000+),
              and Video Editing (৳800+) at <strong className="text-slate-950">www.makbaytech.com</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <Link
                to="/makbaytech-shop"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>Open MakBayTech Shop</span>
              </Link>
              <a
                href="https://www.makbaytech.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Visit www.makbaytech.com</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <button
                type="button"
                onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                className="px-4 py-2 text-xs font-semibold text-slate-950 bg-white/90 hover:bg-white border border-amber-700/30 rounded-lg transition-colors whitespace-nowrap"
              >
                Request Quote
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 hidden lg:block h-36 rounded-xl overflow-hidden border border-amber-600/40 bg-amber-300/40">
            <SafeImage
              src={MAKBAYTECH_IMAGES.websiteStudio}
              alt="MakBayTech Studio"
              division="tech"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Full-Width Green Background Area Under the Logo */}
      <div className="w-full bg-gradient-to-b from-emerald-600 via-green-600 to-emerald-700 text-white py-7 sm:py-8 space-y-6">
        {/* Core Capabilities + Pricing Preview */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                MAKBAYTECH – Digital Services &amp; Price List
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50">
                Website Design &amp; Development, Facebook &amp; YouTube Branding, Video Editing, and Monthly Social Media.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-emerald-900/50 rounded-lg">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'web', label: 'Websites' },
                  { id: 'software', label: 'Facebook' },
                  { id: 'media', label: 'YouTube' },
                  { id: 'it', label: 'Video' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id as ServiceCategory)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeCategory === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-emerald-50 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Link
                to="/makbaytech-shop"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop All 22 Packages</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCapabilities.map((item) => (
              <div
                key={item.id}
                className="bg-emerald-800/55 border border-emerald-300/30 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-emerald-100 tabular-nums">
                      {item.number}. {item.priceStarting}
                    </span>
                    {item.icon}
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-emerald-50 leading-relaxed">{item.summary}</p>
                </div>
                <div className="pt-2 border-t border-emerald-400/25 flex items-center justify-between gap-2 text-[11px] text-emerald-100 font-medium">
                  <span className="truncate">{item.deliverables}</span>
                  <Link
                    to={`/makbaytech-shop?category=${item.shopCategorySlug}`}
                    className="text-white underline hover:text-emerald-100 whitespace-nowrap shrink-0"
                  >
                    Shop →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Compact Full Price Summary Across All 5 Sections + Direct Link to Shop */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
          <div className="bg-white text-slate-900 rounded-xl p-4 sm:p-5 border border-emerald-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Quick Price Matrix — Order in MakBayTech Shop
                </h2>
                <p className="text-xs text-slate-600">
                  Every tier below is synced with our live MakBayTech Shop cart and AI Support Chatbot.
                </p>
              </div>
              <Link
                to="/makbaytech-shop"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Go to MakBayTech Shop</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {MAKBAYTECH_CATEGORIES.map((cat) => {
                const items = MAKBAYTECH_PACKAGES.filter((p) => p.categorySlug === cat.slug);
                return (
                  <div
                    key={cat.slug}
                    className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                        <span className="font-display font-bold text-slate-900">
                          {cat.number}. {cat.name}
                        </span>
                      </div>
                      <ul className="space-y-1">
                        {items.map((pkg) => (
                          <li key={pkg.sku} className="flex items-center justify-between gap-2">
                            <span className="text-slate-700 truncate">{pkg.name}</span>
                            <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                              {pkg.priceDisplay}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      to={`/makbaytech-shop?category=${cat.slug}`}
                      className="text-[11px] font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                    >
                      <span>View {cat.shortLabel} in Shop</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                );
              })}

              {/* 6th Grid Slot: Visual Showcase of the 3 Attached Link Services */}
              <Link
                to="/makbaytech-shop"
                className="border border-emerald-200 rounded-lg p-3.5 bg-emerald-50/80 hover:bg-emerald-100/70 transition-colors flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2">
                  <div className="font-display font-bold text-emerald-950">
                    Social Media, YouTube &amp; Video Studio
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <img
                      src={MAKBAYTECH_IMAGES.facebookService}
                      alt="Facebook Business Page Setup"
                      referrerPolicy="no-referrer"
                      className="h-16 w-full object-cover rounded border border-emerald-200"
                    />
                    <img
                      src={MAKBAYTECH_IMAGES.youtubeService}
                      alt="YouTube Channel Branding"
                      referrerPolicy="no-referrer"
                      className="h-16 w-full object-cover rounded border border-emerald-200"
                    />
                    <img
                      src={MAKBAYTECH_IMAGES.videoService}
                      alt="Commercial Video Editing"
                      referrerPolicy="no-referrer"
                      className="h-16 w-full object-cover rounded border border-emerald-200"
                    />
                  </div>
                  <p className="text-[11px] text-emerald-900">
                    Browse visual service packages and add them directly to your cart with ৳0 shipping.
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-800 inline-flex items-center gap-1">
                  <span>Open MakBayTech Shop</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* Compact Scope Estimator + Direct Consultation Form */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 bg-emerald-800/55 border border-emerald-300/30 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-emerald-400/25 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Project Scope &amp; Delivery Planner
                </h2>
                <p className="text-xs text-emerald-100">
                  Pick a priced track to pre-fill your MakBayTech consultation brief.
                </p>
              </div>
              <Calculator className="w-5 h-5 text-emerald-100 shrink-0" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCOPE_PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    selectedPackageId === pkg.id
                      ? 'border-white bg-emerald-900/80 text-white'
                      : 'border-emerald-300/30 bg-emerald-700/40 text-emerald-50 hover:bg-emerald-700/70'
                  }`}
                >
                  <div className="text-xs font-bold">{pkg.label}</div>
                  <div className="font-mono text-[11px] text-emerald-200 mt-0.5 tabular-nums">
                    Est. {pkg.timelineWeeks}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-50">
              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={expressDelivery}
                    onChange={(e) => setExpressDelivery(e.target.checked)}
                    className="rounded border-emerald-300 text-slate-900 focus:ring-white"
                  />
                  <span>Priority Fast-Track</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeMaintenance}
                    onChange={(e) => setIncludeMaintenance(e.target.checked)}
                    className="rounded border-emerald-300 text-slate-900 focus:ring-white"
                  />
                  <span>Managed Hosting &amp; IT</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleApplyPackageToInquiry}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Use in Quote</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={formRef}
            className="lg:col-span-6 bg-white text-slate-900 border border-emerald-200 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Start a Project with MakBayTech
              </h2>
              <span className="font-mono text-xs text-slate-600 tabular-nums">
                {settings.phone_primary || '+88 01772561925'}
              </span>
            </div>

            {sent ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Project Brief Received
                </div>
                <p className="text-xs text-emerald-700">
                  Our software &amp; IT team in Dhaka will reach out shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-emerald-800 underline"
                >
                  Submit another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile / WhatsApp"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company (Optional)"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {MAKBAYTECH_PACKAGES.map((pkg) => (
                      <option key={pkg.sku} value={`${pkg.name} — ${pkg.priceDisplay}`}>
                        {pkg.name} ({pkg.priceDisplay})
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Project summary or requirements..."
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    7/47 Eastern Plaza, Hatirpool, Dhaka
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Request Free Consultation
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
