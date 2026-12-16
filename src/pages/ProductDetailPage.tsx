import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShoppingBag, Heart, GitCompare, FileText, ZoomIn, X, ChevronLeft } from 'lucide-react';
import type { Product } from '../types';
import { formatBdt, useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { ProductCard } from '../components/ProductCard';
import { GeneratorSizingCalculator } from '../components/GeneratorSizingCalculator';
import { SeoHead } from '../components/SeoHead';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addToCart, toggleWishlist, wishlist, toggleCompare, compareIds, language, t, tr, queueDynamicTranslations } =
    useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [includeAts, setIncludeAts] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/products/${slug}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setProduct(d.product);
        setRelated(d.related || []);
        setActiveImage(d.product.image_url);
        setQuantity(1);
        setIncludeAts(false);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (language !== 'en' && product) {
      queueDynamicTranslations([product.name, product.full_desc, product.category_name || '']);
    }
  }, [language, product, queueDynamicTranslations]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 bg-slate-200/70 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">{t('product.notFound')}</h1>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg"
        >
          {t('product.returnCatalog')}
        </Link>
      </div>
    );
  }

  let gallery: string[] = [product.image_url];
  try {
    const parsed = JSON.parse(product.gallery_json || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) gallery = parsed;
  } catch {
    gallery = [product.image_url];
  }

  let specs: Record<string, string> = {};
  try {
    specs = JSON.parse(product.specs_json || '{}');
  } catch {
    specs = {};
  }

  const isWishlisted = wishlist.some((w) => w.id === product.id);
  const isCompared = compareIds.includes(product.id);
  const atsUnitCost =
    product.division === 'generator' ? Math.round(product.price_bdt * 0.05) : 0;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.short_desc || product.full_desc,
    image: product.image_url,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: String(product.price_bdt),
      availability: product.stock_qty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder',
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      seller: {
        '@type': 'Organization',
        name: 'Mak International',
      },
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-14">
      <SeoHead
        title={`${product.name} — MakBay Bangladesh`}
        description={`${product.name} (${product.brand}) available at Mak International, Hatirpool Dhaka. Price Tk. ${product.price_bdt.toLocaleString('en-US')}.`}
        image={product.image_url}
        type="product"
        structuredData={productJsonLd}
      />
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/shop" className="inline-flex items-center gap-1 hover:text-slate-900">
          <ChevronLeft className="w-3.5 h-3.5" />
          {t('nav.catalog')}
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/category/${product.category_slug}`} className="hover:text-slate-900">
          {tr(product.category_name || '')}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-800 font-medium truncate">{tr(product.name)}</span>
      </div>

      {/* Contiguous Gallery + Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Gallery + Image Zoom */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div
            onClick={() => setZoomOpen(true)}
            className="relative aspect-[4/3] bg-white border border-slate-200 rounded-xl overflow-hidden cursor-zoom-in group"
          >
            <SafeImage
              src={activeImage || product.image_url}
              alt={tr(product.name)}
              division={product.division}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900/80 text-white rounded-lg"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border shrink-0 ${
                    activeImage === imgUrl ? 'border-blue-700 ring-2 ring-blue-700/30' : 'border-slate-200'
                  }`}
                >
                  <SafeImage src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <div className="space-y-2">
            <div className="text-xs text-slate-500">
              <span>{product.brand}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono">{product.sku}</span>
              <span aria-hidden="true"> · </span>
              <span className={product.stock_qty > 0 ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                {product.stock_qty > 0 ? `${product.stock_qty} · ${t('common.inStock')}` : t('common.madeToOrder')}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
              {tr(product.name)}
            </h1>
            {product.power_kw && (
              <div className="font-mono text-sm font-medium text-blue-700 tabular-nums">
                {t('product.ratedOutput')}: {product.power_kw} kW / {product.power_kva} kVA
              </div>
            )}
          </div>

          <div className="py-4 border-y border-slate-100 space-y-1">
            <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {formatBdt(product.price_bdt + (includeAts ? atsUnitCost : 0))}
            </div>
            <p className="text-xs text-slate-500">
              {t('product.vatNote')}
            </p>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{tr(product.full_desc)}</p>

          {product.division === 'generator' && (
            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAts}
                onChange={(e) => setIncludeAts(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <div className="text-xs">
                <div className="font-semibold text-slate-900">
                  {t('product.addAts')}
                </div>
                <div className="text-slate-600 font-mono tabular-nums mt-0.5">
                  +{formatBdt(atsUnitCost)} (+5% ATS panel · excl. delivery &amp; installation)
                </div>
              </div>
            </label>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                -
              </button>
              <span className="px-3 py-2.5 font-mono text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={() => addToCart(product.id, quantity, includeAts)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {t('common.addToCart')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border ${
                isWishlisted ? 'border-rose-600 text-rose-600 bg-rose-50' : 'border-slate-200 text-slate-700'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              {isWishlisted ? t('product.saved') : t('product.saveWishlist')}
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border ${
                isCompared ? 'border-blue-700 text-blue-700 bg-blue-50' : 'border-slate-200 text-slate-700'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              {isCompared ? t('product.inComparison') : t('product.compare')}
            </button>

            {product.datasheet_pdf_url && (
              <a
                href={product.datasheet_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-blue-700"
              >
                <FileText className="w-3.5 h-3.5 text-blue-700" />
                {t('product.downloadSpec')}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Technical Specifications Table */}
      {Object.keys(specs).length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('product.techSpecs')}</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {Object.entries(specs).map(([key, val]) => (
              <div key={key} className="px-6 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                <div className="font-medium text-slate-500">{key}</div>
                <div className="sm:col-span-2 font-mono text-slate-900 tabular-nums">{val}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Built-in Generator Sizing Calculator on Generator Product Pages */}
      {product.division === 'generator' && <GeneratorSizingCalculator currentKw={product.power_kw} />}

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">{t('product.relatedModels')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-5 right-5 p-2 rounded-lg bg-white/10 text-white hover:bg-white/20"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={activeImage || product.image_url}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}
