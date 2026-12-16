import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, MapPin, Phone, Mail, CheckCircle2 } from 'lucide-react';
import type { BlogPost } from '../types';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';

export function BlogListPage() {
  const { language, t, tr, queueDynamicTranslations } = useStore();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/blog')
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || []))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (language !== 'en' && posts.length > 0) {
      queueDynamicTranslations(posts.flatMap((p) => [p.title, p.excerpt, p.category]));
    }
  }, [language, posts, queueDynamicTranslations]);

  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category)))];
  const filtered = category === 'All' ? posts : posts.filter((p) => p.category === category);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {t('blog.title')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t('blog.sub')}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                category === cat ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'All' ? t('power.allBrands') : tr(cat)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[1, 2].map((n) => (
            <div key={n} className="h-72 bg-slate-200/70 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          No published blog posts yet. Add articles from the Admin Blog Manager.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map((post) => (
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
              <div className="p-6 space-y-2.5 flex-1 flex flex-col">
                <div className="text-xs text-slate-500">
                  <span>{tr(post.category)}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{post.author}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                  {tr(post.title)}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed flex-1">{tr(post.excerpt)}</p>
                <span className="text-xs font-semibold text-blue-700 pt-2">{t('blog.readArticle')}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t, tr, queueDynamicTranslations } = useStore();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/blog/${slug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setPost(d.post))
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (language !== 'en' && post) {
      const paras = post.content.split(/\n+/).filter((p) => p.trim().length > 0);
      queueDynamicTranslations([post.title, post.excerpt, post.category, ...paras]);
    }
  }, [language, post, queueDynamicTranslations]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-80 bg-slate-200/70 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Article Not Found</h1>
        <Link to="/blog" className="inline-block px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg">
          {t('blog.backToBlog')}
        </Link>
      </div>
    );
  }

  const paragraphs = post.content.split(/\n+/).filter((p) => p.trim().length > 0);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: post.cover_image,
    datePublished: post.published_at,
    author: {
      '@type': 'Organization',
      name: post.author || 'Mak International',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Mak International',
    },
  };

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <SeoHead
        title={`${post.title} — MakBay Guides`}
        description={post.excerpt}
        image={post.cover_image}
        type="article"
        structuredData={articleJsonLd}
      />
      <Link to="/blog" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
        <ChevronLeft className="w-3.5 h-3.5" />
        {t('blog.backToBlog')}
      </Link>

      <header className="space-y-3">
        <div className="text-xs text-slate-500">
          <span>{tr(post.category)}</span>
          <span aria-hidden="true"> · </span>
          <span>{post.author}</span>
          <span aria-hidden="true"> · </span>
          <span>{new Date(post.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight text-balance">
          {tr(post.title)}
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">{tr(post.excerpt)}</p>
      </header>

      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
        <SafeImage src={post.cover_image} alt={tr(post.title)} className="w-full h-full object-cover" />
      </div>

      <div className="space-y-5 text-base text-slate-700 leading-relaxed">
        {paragraphs.map((para, i) => (
          <p key={i}>{tr(para.trim())}</p>
        ))}
      </div>
    </article>
  );
}

export function AboutContactPage({ mode }: { mode: 'about' | 'contact' }) {
  const { settings, showToast, t } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [division, setDivision] = useState('generator');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        email,
        division,
        product_interest: division === 'generator' ? 'Mak Power Generator' : 'Mak Ornamental Fish Farm',
        message,
      }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
      showToast('Inquiry sent');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Please complete required fields');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          {mode === 'about'
            ? `${settings.company_name || 'Mak International'} — ${t('contact.aboutTitle')}`
            : t('contact.title')}
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          CEO {settings.ceo_name || 'Maksedul Islam (MBA-IT)'} ·{' '}
          <strong className="text-slate-900">{settings.generator_brand_name || 'Mak Power Generator'}</strong>{' '}
          (5 kW–400 kW Ricardo, Cummins &amp; Perkins) ·{' '}
          <strong className="text-slate-900">{settings.fish_farm_name || 'Mak Ornamental Fish Farm'}</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900">{t('footer.headOfficeFishFarm')}</h2>
          <div className="space-y-4 text-sm text-slate-600">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">Corporate Office</div>
                <p>{settings.office_address || 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh'}</p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=7%2F47+Eastern+Plaza+Hatirpool+Dhaka+Bangladesh"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-1 text-xs font-semibold text-blue-700 hover:underline"
                >
                  Open Dhaka Office on Google Maps →
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-slate-600 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">Hatirpool Sales Office</div>
                <p>{settings.secondary_office || '9/3A Eastern Plaza, Hatirpool, Sonargaon Road, Dhaka-1205'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">Ornamental Fish Farm Project</div>
                <p>{settings.fish_farm_address || 'Jotbani Bazaar, Birampur, Dinajpur, Bangladesh'}</p>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Jotbani+Bazaar+Birampur+Dinajpur+Bangladesh"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Open Birampur Farm on Google Maps →
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-slate-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">Hotline &amp; WhatsApp</div>
                <p className="font-mono text-slate-900 tabular-nums">{settings.phone_primary}</p>
                <p className="font-mono text-xs text-slate-600 tabular-nums">{settings.phone_secondary}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-slate-700 shrink-0 mt-1" />
              <div>
                <div className="font-semibold text-slate-900">Email</div>
                <p>{settings.email || 'makcargobd@gmail.com'}</p>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              {/^https?:\/\//i.test(settings.facebook_url || 'https://www.facebook.com/share/1Kfo81ySue/') && (
                <a
                  href={settings.facebook_url || 'https://www.facebook.com/share/1Kfo81ySue/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  <span>Facebook Page</span>
                </a>
              )}
              {/^https?:\/\//i.test(settings.youtube_url || 'https://youtu.be/poy5ltmIntE?si=VShDCiSW54gkdTXM') && (
                <a
                  href={settings.youtube_url || 'https://youtu.be/poy5ltmIntE?si=VShDCiSW54gkdTXM'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-colors"
                >
                  <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                  <span>YouTube Channel / Video</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900">Direct Message</h2>
          {sent ? (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Message Received
              </div>
              <p className="text-xs text-emerald-700">We will reply shortly from our Hatirpool office.</p>
              <button type="button" onClick={() => setSent(false)} className="text-xs font-semibold underline text-emerald-800">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number *"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (Optional)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <select
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="generator">Mak Power Generator (5–400 kW)</option>
                  <option value="fish">Mak Ornamental Fish Farm</option>
                </select>
              </div>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can Mak International assist your project?"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                Send Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
