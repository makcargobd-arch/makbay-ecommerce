import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, GitCompare, ShoppingBag } from 'lucide-react';
import type { Product } from '../types';
import { SafeImage } from './SafeImage';
import { formatBdt, useStore } from '../context/StoreContext';

export function ProductCard({
  product,
  surface = 'white',
}: {
  product: Product;
  surface?: 'white' | 'silver';
}) {
  const { addToCart, toggleWishlist, wishlist, toggleCompare, compareIds, t, tr, queueDynamicTranslations, language } =
    useStore();
  const isWishlisted = wishlist.some((w) => w.id === product.id);
  const isCompared = compareIds.includes(product.id);

  useEffect(() => {
    if (language !== 'en') {
      queueDynamicTranslations([product.name, product.short_desc]);
    }
  }, [language, product.name, product.short_desc, queueDynamicTranslations]);

  const cardSurfaceClass =
    surface === 'silver'
      ? 'bg-gradient-to-br from-slate-200 via-zinc-100 to-slate-300 border-slate-300'
      : 'bg-white border-slate-200';

  return (
    <article
      className={`group flex flex-col border rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md ${cardSurfaceClass}`}
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden block"
      >
        <SafeImage
          src={product.image_url}
          alt={tr(product.name)}
          division={product.division}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate">
            {product.brand}
            {product.power_kw ? ` · ${product.power_kw} kW / ${product.power_kva} kVA` : ''}
          </span>
          <span
            className={`shrink-0 font-medium ${
              product.stock_qty > 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {product.stock_qty > 0 ? t('common.inStock') : t('common.onOrder')}
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-base font-semibold text-slate-900 leading-snug hover:text-blue-700 transition-colors line-clamp-2"
        >
          {tr(product.name)}
        </Link>

        <p className="text-sm text-slate-600 line-clamp-2 flex-1">{tr(product.short_desc)}</p>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="font-mono text-base font-semibold text-slate-900 tabular-nums whitespace-nowrap">
            {formatBdt(product.price_bdt)}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              title={t('product.compare')}
              aria-label={`Compare ${product.name}`}
              className={`p-2 rounded-lg border transition-colors ${
                isCompared
                  ? 'bg-blue-50 border-blue-700 text-blue-700'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              title={t('product.saveWishlist')}
              aria-label={`Save ${product.name} to wishlist`}
              className={`p-2 rounded-lg border transition-colors ${
                isWishlisted
                  ? 'bg-rose-50 border-rose-600 text-rose-600'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Heart className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => addToCart(product.id, 1, false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {t('common.add')}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
