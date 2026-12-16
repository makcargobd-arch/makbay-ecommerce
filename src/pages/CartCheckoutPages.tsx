import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowRight, CheckCircle2, Package, Search } from 'lucide-react';
import { formatBdt, useStore } from '../context/StoreContext';
import type { Order, Product } from '../types';
import { SafeImage } from '../components/SafeImage';
import { ProductCard } from '../components/ProductCard';

export function CartPage() {
  const { cartItems, cartSubtotal, updateCartItem, removeCartItem, t } = useStore();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-5">
        <h1 className="font-display text-3xl font-bold text-slate-900">{t('cart.title')}</h1>
        <Link to="/shop" className="text-sm font-semibold text-blue-700 hover:underline">
          {t('cart.continueShopping')}
        </Link>
      </div>

      {cartItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <p className="text-base font-medium text-slate-700">{t('cart.empty')}</p>
          <div className="flex justify-center gap-3">
            <Link
              to="/mak-power-generator"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg"
            >
              {t('nav.generators')}
            </Link>
            <Link
              to="/mak-ornamental-fish-farm"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg"
            >
              {t('nav.fishFarm')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {cartItems.map((item) => (
              <div key={item.id} className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <Link
                  to={`/product/${item.slug}`}
                  className="w-28 aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 shrink-0"
                >
                  <SafeImage
                    src={item.image_url}
                    alt={item.name}
                    division={item.division}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-xs text-slate-500 font-mono">
                    {item.brand} · {item.sku}
                  </div>
                  <Link
                    to={`/product/${item.slug}`}
                    className="font-display text-base font-semibold text-slate-900 hover:text-blue-700 block"
                  >
                    {item.name}
                  </Link>
                  <div className="font-mono text-sm text-slate-700 tabular-nums">
                    Unit: {formatBdt(item.price_bdt)}
                  </div>
                  {item.division === 'generator' && (
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item.include_ats)}
                        onChange={(e) => updateCartItem(item.id, undefined, e.target.checked)}
                        className="rounded border-slate-300 text-blue-700"
                      />
                      <span>
                        Include Auto ATS Board (+5% · +{formatBdt(Math.round(item.price_bdt * 0.05))})
                      </span>
                    </label>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="flex items-center border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateCartItem(item.id, Math.max(1, item.quantity - 1))}
                      className="px-2.5 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      -
                    </button>
                    <span className="px-3 py-1.5 font-mono text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartItem(item.id, Math.min(20, item.quantity + 1))}
                      className="px-2.5 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      +
                    </button>
                  </div>

                  <div className="font-mono text-sm font-bold text-slate-900 tabular-nums w-28 text-right">
                    {formatBdt(item.line_total_bdt)}
                  </div>

                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() => removeCartItem(item.id)}
                    className="p-2 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('cart.orderSummary')}</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t('cart.subtotal')}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatBdt(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 text-xs">
                <span>Delivery &amp; Fulfillment</span>
                <span>
                  {cartItems.some((i) => i.division === 'generator' || i.division === 'fish')
                    ? t('cart.transportNote')
                    : 'Digital delivery (৳0)'}
                </span>
              </div>
            </div>
            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              {t('cart.proceedCheckout')}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function CheckoutPage() {
  const { cartItems, cartSubtotal, customer, customerToken, settings, refreshCart, showToast, t } = useStore();
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [city, setCity] = useState(customer?.city || 'Dhaka');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [includeInstall, setIncludeInstall] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const hasGenerator = cartItems.some((i) => i.division === 'generator');
  const hasFish = cartItems.some((i) => i.division === 'fish');
  const isDhaka = city.toLowerCase().includes('dhaka');
  const installFee = includeInstall && hasGenerator ? Number(settings.installation_fee_bdt || 5000) : 0;
  const deliveryFee =
    cartItems.length === 0
      ? 0
      : hasGenerator
        ? isDhaka
          ? Number(settings.dhaka_transport_fee_bdt || 5000)
          : 15000
        : hasFish
          ? isDhaka
            ? 150
            : 400
          : 0;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Cart-Session': window.sessionStorage.getItem('makbay_guest_session') || 'guest-default',
      };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
          customer_email: email,
          shipping_address: address,
          city,
          payment_method: paymentMethod,
          include_installation: includeInstall,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not complete order');
        return;
      }
      setConfirmedOrder({ ...data.order, items: data.items });
      await refreshCart();
      showToast(`Order ${data.order.order_number} confirmed`);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-7 h-7" />
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Order {confirmedOrder.order_number} Confirmed
              </h1>
              <p className="text-xs text-slate-500">Preparing dispatch from {settings.office_address}</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Customer</span>
              <span className="font-semibold text-slate-900">{confirmedOrder.customer_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Delivery City</span>
              <span className="text-slate-900">{confirmedOrder.city}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Total Payable</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatBdt(confirmedOrder.total_bdt)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/track-order?order=${confirmedOrder.order_number}`}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg"
            >
              Track Order Status
            </Link>
            <Link
              to="/shop"
              className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">{t('checkout.title')}</h1>
      {cartItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">{t('cart.empty')}</p>
          <Link to="/shop" className="inline-block px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg">
            {t('common.browseFullCatalog')}
          </Link>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('checkout.deliveryPayment')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name *"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number *"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (Optional)"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Dhaka">Dhaka City (2–3 hrs dispatch)</option>
                <option value="Gazipur / Savar">Gazipur / Savar / Narayanganj</option>
                <option value="Chattogram">Chattogram</option>
                <option value="Khulna">Khulna</option>
                <option value="Dinajpur">Dinajpur / Rangpur</option>
                <option value="Sylhet">Sylhet</option>
                <option value="Other Bangladesh">Other District</option>
              </select>
            </div>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full Factory / Residence / Shop Street Address *"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />

            {hasGenerator && (
              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeInstall}
                  onChange={(e) => setIncludeInstall(e.target.checked)}
                  className="mt-1 rounded border-slate-300 text-blue-700"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">
                    Include On-Site Generator Installation &amp; Commissioning (+Tk. 5,000)
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    Technician setup and load test (electrical cable/mobil billed per site requirement).
                  </div>
                </div>
              </label>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Payment Method</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'cod', label: 'Cash on Delivery' },
                  { id: 'bank_transfer', label: 'Bank / BEFTN' },
                  { id: 'pickup', label: 'Eastern Plaza Pickup' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                      paymentMethod === m.id
                        ? 'border-blue-700 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Site instructions or live fish packing time preference (Optional)"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('checkout.orderReview')}</h2>
            <div className="divide-y divide-slate-100 text-sm">
              {cartItems.map((i) => (
                <div key={i.id} className="py-2.5 flex justify-between gap-3">
                  <span className="text-slate-700">
                    {i.name} × {i.quantity}
                    {i.include_ats ? ' (+ATS)' : ''}
                  </span>
                  <span className="font-mono text-slate-900 tabular-nums shrink-0">
                    {formatBdt(i.line_total_bdt)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t('cart.subtotal')}</span>
                <span className="font-mono tabular-nums">{formatBdt(cartSubtotal)}</span>
              </div>
              {installFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Installation</span>
                  <span className="font-mono tabular-nums">{formatBdt(installFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Transport ({city})</span>
                <span className="font-mono tabular-nums">{formatBdt(deliveryFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-100">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatBdt(cartSubtotal + installFee + deliveryFee)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors"
            >
              {submitting ? t('checkout.confirming') : t('checkout.placeOrder')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function TrackOrderPage() {
  const { t } = useStore();
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('order') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = async (orderNum: string) => {
    if (!orderNum.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(orderNum.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order not found');
      } else {
        setOrder({ ...data.order, items: data.items });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (query) lookup(query);
  }, []);

  const steps = ['pending', 'confirmed', 'dispatched', 'installed'];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">{t('track.title')}</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter your MakBay order number (for example <span className="font-mono">MB-2026-1042</span>) to check dispatch status.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(query);
        }}
        className="flex gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Order Number (e.g. MB-2026-1234)"
            className="w-full pl-9 pr-3 py-2.5 text-sm font-mono border border-slate-200 rounded-lg bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
        >
          {loading ? t('common.loading') : t('track.btn')}
        </button>
      </form>

      {error && <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">{error}</div>}

      {order && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <Package className="w-5 h-5 text-blue-700" />
              <div>
                <div className="font-mono font-bold text-slate-900">{order.order_number}</div>
                <div className="text-xs text-slate-500">
                  {order.customer_name} · {order.city}
                </div>
              </div>
            </div>
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {formatBdt(order.total_bdt)}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {steps.map((st, idx) => {
              const currentIdx = steps.indexOf(order.status);
              const active = order.status !== 'cancelled' && idx <= currentIdx;
              return (
                <div
                  key={st}
                  className={`p-3 rounded-lg border text-center text-xs font-semibold capitalize ${
                    active ? 'bg-blue-50 border-blue-700 text-blue-700' : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  {st}
                </div>
              );
            })}
          </div>

          {order.items && order.items.length > 0 && (
            <div className="divide-y divide-slate-100 text-sm">
              {order.items.map((item) => (
                <div key={item.id} className="py-2 flex justify-between">
                  <span>
                    {item.product_name} × {item.quantity}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatBdt((item.unit_price_bdt + item.ats_price_bdt) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ComparePage() {
  const { compareIds, toggleCompare, clearCompare, addToCart, t } = useStore();
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    if (compareIds.length === 0) {
      setItems([]);
      return;
    }
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => {
        const all = (d.products || []) as Product[];
        setItems(all.filter((p) => compareIds.includes(p.id)));
      });
  }, [compareIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">{t('compare.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">Compare up to 3 generators or ornamental fish packs.</p>
        </div>
        {items.length > 0 && (
          <button type="button" onClick={clearCompare} className="text-xs font-semibold text-rose-600 hover:underline">
            {t('common.clear')}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-600">Select items from the catalog using the compare button.</p>
          <Link to="/shop" className="inline-block px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg">
            {t('common.browseFullCatalog')}
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="p-4 font-semibold text-slate-600 w-44">Attribute</th>
                {items.map((p) => (
                  <th key={p.id} className="p-4 min-w-[220px]">
                    <div className="space-y-2">
                      <SafeImage src={p.image_url} alt={p.name} className="w-full aspect-[4/3] object-cover rounded-lg" />
                      <Link to={`/product/${p.slug}`} className="font-display font-bold text-slate-900 hover:text-blue-700 block">
                        {p.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.id)}
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-4 font-medium text-slate-500">Brand</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 font-medium text-slate-900">{p.brand}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Power Rating</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 font-mono tabular-nums">
                    {p.power_kw ? `${p.power_kw} kW / ${p.power_kva} kVA` : 'Aquaculture Lot'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Price (BDT)</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 font-mono font-bold text-slate-900 tabular-nums">
                    {formatBdt(p.price_bdt)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Stock</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4 tabular-nums">{p.stock_qty}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-500">Action</td>
                {items.map((p) => (
                  <td key={p.id} className="p-4">
                    <button
                      type="button"
                      onClick={() => addToCart(p.id, 1, false)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg"
                    >
                      {t('common.addToCart')}
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function WishlistPage() {
  const { wishlist, t } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-3xl font-bold text-slate-900">{t('wishlist.title')}</h1>
        <p className="text-sm text-slate-600 mt-1">Items you saved for later quotation or purchase.</p>
      </div>
      {wishlist.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-600">No items saved to your wishlist yet.</p>
          <Link to="/shop" className="inline-block px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg">
            {t('common.browseFullCatalog')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlist.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountPage() {
  const { customer, customerToken, setCustomerAuth, showToast } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!customerToken) return;
    fetch('/api/customers/me', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.orders) setOrders(d.orders);
      });
  }, [customerToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = mode === 'login' ? '/api/customers/login' : '/api/customers/register';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mode === 'login' ? { email, password } : { name, email, phone, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Authentication failed');
      return;
    }
    setCustomerAuth(data.token, data.customer);
    showToast(`Welcome, ${data.customer.name}`);
  };

  if (customer) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">{customer.name}</h1>
            <p className="text-sm text-slate-600">
              {customer.email} · <span className="font-mono">{customer.phone}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg"
            >
              Shop Catalog
            </button>
            <button
              type="button"
              onClick={() => setCustomerAuth(null, null)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Your Orders</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500">No orders placed under this account yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {orders.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-mono font-bold text-slate-900">{o.order_number}</div>
                    <div className="text-xs text-slate-500 capitalize">
                      {o.status} · {o.city}
                    </div>
                  </div>
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatBdt(o.total_bdt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Customer Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </>
          )}
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 chars)"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
          <button
            type="submit"
            className="w-full py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
          >
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
