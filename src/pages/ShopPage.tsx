import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

export function CategoriesPage() {
  const { categories, language, t, tr, queueDynamicTranslations } = useStore();
  const genCats = categories.filter((c) => c.division === 'generator');
  const fishCats = categories.filter((c) => c.division === 'fish');
  const techCats = categories.filter((c) => c.division === 'tech');

  useEffect(() => {
    if (language !== 'en' && categories.length > 0) {
      queueDynamicTranslations(categories.flatMap((c) => [c.name, c.description]));
    }
  }, [language, categories, queueDynamicTranslations]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">{t('shop.allCategoriesTitle')}</h1>
        <p className="text-sm text-slate-600 mt-1">
          {t('shop.allCategoriesSub')}
        </p>
      </div>

      <section className="space-y-5">
        <h2 className="font-display text-xl font-bold text-slate-900">{t('nav.generators')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {genCats.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="aspect-[16/9] bg-slate-100">
                <SafeImage
                  src={cat.image_url}
                  alt={tr(cat.name)}
                  division="generator"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="text-xs text-slate-500 tabular-nums">
                  {cat.product_count ?? 0}
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-blue-700">
                  {tr(cat.name)}
                </h3>
                <p className="text-sm text-slate-600">{tr(cat.description)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-display text-xl font-bold text-slate-900">{t('nav.fishFarm')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {fishCats.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="aspect-[16/9] bg-slate-100">
                <SafeImage
                  src={cat.image_url}
                  alt={tr(cat.name)}
                  division="fish"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="text-xs text-slate-500 tabular-nums">
                  {cat.product_count ?? 0}
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-emerald-700">
                  {tr(cat.name)}
                </h3>
                <p className="text-sm text-slate-600">{tr(cat.description)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {techCats.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              MakBayTech Digital Services
            </h2>
            <Link to="/makbaytech-shop" className="text-xs font-semibold text-emerald-700 hover:underline">
              Open MakBayTech Shop →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {techCats.map((cat) => (
              <Link
                key={cat.id}
                to={`/makbaytech-shop?category=${cat.slug}`}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="aspect-[16/9] bg-slate-100">
                  <SafeImage
                    src={cat.image_url}
                    alt={tr(cat.name)}
                    division="tech"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <div className="text-xs text-slate-500 tabular-nums">
                    {cat.product_count ?? 0} packages
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-emerald-700">
                    {tr(cat.name)}
                  </h3>
                  <p className="text-sm text-slate-600">{tr(cat.description)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function ShopPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, language, t, tr, queueDynamicTranslations } = useStore();

  const [division, setDivision] = useState(searchParams.get('division') || 'all');
  const [category, setCategory] = useState(slug || searchParams.get('category') || 'all');
  const [brand, setBrand] = useState(searchParams.get('brand') || 'all');
  const [minKw, setMinKw] = useState(searchParams.get('minKw') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) setCategory(slug);
  }, [slug]);

  useEffect(() => {
    const d = searchParams.get('division');
    const m = searchParams.get('minKw');
    if (d) setDivision(d);
    if (m) setMinKw(m);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (division !== 'all') qs.set('division', division);
    if (category !== 'all') qs.set('category', category);
    if (brand !== 'all') qs.set('brand', brand);
    if (minKw) qs.set('minKw', minKw);
    if (search.trim()) qs.set('search', search.trim());
    if (sort) qs.set('sort', sort);

    fetch(`/api/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [division, category, brand, minKw, search, sort]);

  const activeCategoryObj = categories.find((c) => c.slug === category);

  useEffect(() => {
    if (language !== 'en' && activeCategoryObj) {
      queueDynamicTranslations([activeCategoryObj.name, activeCategoryObj.description]);
    }
  }, [language, activeCategoryObj, queueDynamicTranslations]);

  const resetFilters = () => {
    setDivision('all');
    setCategory('all');
    setBrand('all');
    setMinKw('');
    setSearch('');
    setSort('featured');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header & Utility Links */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {activeCategoryObj ? tr(activeCategoryObj.name) : t('shop.catalogTitle')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeCategoryObj
              ? tr(activeCategoryObj.description)
              : t('shop.catalogSub')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
          <Link to="/categories" className="hover:text-blue-700 hover:underline">
            {t('shop.allCategoriesOpt')}
          </Link>
          <Link to="/compare" className="hover:text-blue-700 hover:underline">
            {t('product.compare')}
          </Link>
          <Link to="/wishlist" className="hover:text-blue-700 hover:underline">
            {t('footer.savedWishlist')}
          </Link>
          <Link to="/track-order" className="hover:text-blue-700 hover:underline">
            {t('nav.trackOrder')}
          </Link>
        </div>
      </div>

      {/* Faceted Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('shop.searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <select
          value={division}
          onChange={(e) => {
            setDivision(e.target.value);
            setCategory('all');
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">{t('shop.allDivisions')}</option>
          <option value="generator">{t('nav.generators')}</option>
          <option value="fish">{t('nav.fishFarm')}</option>
          <option value="tech">{t('nav.makbaytech')} Digital Services</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">{t('shop.allCategoriesOpt')}</option>
          {categories
            .filter((c) => division === 'all' || c.division === division)
            .map((c) => (
              <option key={c.id} value={c.slug}>
                {tr(c.name)}
              </option>
            ))}
        </select>

        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">{t('shop.allBrandsOpt')}</option>
          <option value="Ricardo">Ricardo</option>
          <option value="Cummins">Cummins</option>
          <option value="Perkins">Perkins</option>
          <option value="Honda">Honda</option>
          <option value="Yanghang">Yanghang</option>
          <option value="Evol">Evol</option>
          <option value="Lambert">Lambert</option>
          <option value="Smart Gen">Smart Gen</option>
          <option value="Mak Fish Farm">Mak Fish Farm</option>
          <option value="MakBayTech">MakBayTech</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="featured">{t('shop.sortFeatured')}</option>
          <option value="kw_asc">{t('shop.sortKwAsc')}</option>
          <option value="price_asc">{t('shop.sortPriceAsc')}</option>
          <option value="price_desc">{t('shop.sortPriceDesc')}</option>
        </select>
      </div>

      {/* Results Count + Active Filter Reset */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="tabular-nums">
            {products.length} {t('shop.productsFound')}
          </span>
          {minKw && <span className="font-mono">· Min {minKw} kW</span>}
        </div>
        {(division !== 'all' || category !== 'all' || brand !== 'all' || minKw || search) && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-blue-700 font-semibold hover:underline"
          >
            {t('common.resetFilters')}
          </button>
        )}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 bg-slate-200/70 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">{t('shop.noMatches')}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg"
          >
            {t('shop.showAllItems')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
