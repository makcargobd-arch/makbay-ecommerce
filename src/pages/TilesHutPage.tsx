import React, { useRef, useState } from 'react';
import {
  Grid3X3,
  ExternalLink,
  CheckCircle2,
  Calculator,
  MapPin,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';

type TileCollectionCategory = 'all' | 'floor' | 'wall' | 'outdoor' | 'bath';

interface TileSeries {
  id: string;
  category: Exclude<TileCollectionCategory, 'all'>;
  name: string;
  sizes: string;
  finish: string;
  application: string;
}

const TILE_COLLECTIONS: TileSeries[] = [
  {
    id: 'calacatta-porcelain',
    category: 'floor',
    name: 'Calacatta Marble-Look Porcelain',
    sizes: '24" × 24" · 32" × 32" · 24" × 48"',
    finish: 'Mirror Nano-Polished Porcelain',
    application: 'Living rooms, duplex foyers, and modern apartments.',
  },
  {
    id: 'wood-plank',
    category: 'floor',
    name: 'Timber-Grain Porcelain Planks',
    sizes: '8" × 40" · 8" × 48"',
    finish: 'Natural Matte Wood Texture',
    application: 'Bedrooms, cafes, and moisture-proof interiors.',
  },
  {
    id: 'ceramic-wall-3d',
    category: 'wall',
    name: '3D Fluted & Gloss Wall Series',
    sizes: '12" × 24" · 12" × 36"',
    finish: 'High-Gloss & Sculpted Relief',
    application: 'Kitchen backsplashes, dining walls, and feature panels.',
  },
  {
    id: 'anti-skid-bath',
    category: 'bath',
    name: 'Anti-Skid Bath & Wet-Zone Tiles',
    sizes: '12" × 12" · 16" × 16" · 12" × 24"',
    finish: 'R10 Slip-Resistant Matte',
    application: 'Washrooms, shower areas, and utility balconies.',
  },
  {
    id: 'heavy-paver',
    category: 'outdoor',
    name: 'Parking, Rooftop & Driveway Pavers',
    sizes: '16" × 16" · 12" × 12"',
    finish: 'Full-Body High-Load Stone Grip',
    application: 'Garages, driveways, gardens, and rooftops.',
  },
  {
    id: 'commercial-granite',
    category: 'floor',
    name: 'Double-Charge Vitrified Slabs',
    sizes: '24" × 24" · 32" × 32"',
    finish: 'Scratch & Stain Resistant',
    application: 'Showrooms, offices, mosques, and plazas.',
  },
];

const TILE_SIZES_SQFT = [
  { id: '16x16', label: '16" × 16" (1.78 sq ft / tile)', areaSqFt: 1.778, tilesPerBox: 6 },
  { id: '12x24', label: '12" × 24" (2.00 sq ft / tile)', areaSqFt: 2.0, tilesPerBox: 6 },
  { id: '24x24', label: '24" × 24" (4.00 sq ft / tile)', areaSqFt: 4.0, tilesPerBox: 4 },
  { id: '32x32', label: '32" × 32" (7.11 sq ft / tile)', areaSqFt: 7.111, tilesPerBox: 3 },
  { id: '24x48', label: '24" × 48" (8.00 sq ft / tile)', areaSqFt: 8.0, tilesPerBox: 2 },
];

export function TilesHutPage() {
  const { settings, showToast } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<TileCollectionCategory>('all');

  const [roomLengthFt, setRoomLengthFt] = useState(14);
  const [roomWidthFt, setRoomWidthFt] = useState(12);
  const [tileSizeId, setTileSizeId] = useState('24x24');
  const [wastagePct, setWastagePct] = useState(10);

  const formRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [collectionInterest, setCollectionInterest] = useState('Polished Floor Tiles (24" × 24" / 32" × 32")');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const visibleSeries =
    selectedCategory === 'all'
      ? TILE_COLLECTIONS
      : TILE_COLLECTIONS.filter((item) => item.category === selectedCategory);

  const selectedTileSpec = TILE_SIZES_SQFT.find((t) => t.id === tileSizeId) || TILE_SIZES_SQFT[2];
  const baseAreaSqFt = Math.max(1, roomLengthFt * roomWidthFt);
  const areaWithWastage = Math.ceil(baseAreaSqFt * (1 + wastagePct / 100));
  const tilesRequired = Math.ceil(areaWithWastage / selectedTileSpec.areaSqFt);
  const boxesRequired = Math.ceil(tilesRequired / selectedTileSpec.tilesPerBox);

  const handleUseCalculatedArea = () => {
    setCollectionInterest(`${selectedTileSpec.label} — Est. ${areaWithWastage} sq ft (${boxesRequired} boxes)`);
    setMessage(
      `Room size: ${roomLengthFt} ft × ${roomWidthFt} ft (${areaWithWastage} sq ft w/ ${wastagePct}% wastage). Need ~${tilesRequired} tiles (${boxesRequired} boxes).`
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
        company: city,
        division: 'tileshut',
        product_interest: collectionInterest,
        message: message || `TilesHut inquiry for ${collectionInterest}`,
      }),
    });
    if (res.ok) {
      setSent(true);
      setName('');
      setPhone('');
      setCity('');
      setMessage('');
      showToast('Tile inquiry submitted to TilesHut.com');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Please provide your name, phone number, and tile requirement');
    }
  };

  return (
    <div className="flex flex-col">
      {/* Compact Top Logo Banner (Logo kept clear & full on clean white surface) */}
      <section className="bg-white border-b border-yellow-500/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <a
            href="https://www.tileshut.com"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit www.tileshut.com"
            aria-label="Visit www.tileshut.com"
            className="group lg:col-span-5 flex items-center justify-center bg-white rounded-xl p-2 border border-slate-200 hover:border-orange-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
          >
            <img
              src="/assets/aistudio/TilesHut.com_Home_and_Tile_Logo__1__a38d540d.png"
              alt="TilesHut.com Logo — Tiles for a Better Home"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-36 sm:max-h-44 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-orange-700">
              <Grid3X3 className="w-4 h-4 shrink-0" />
              <span>TilesHut.com</span>
              <span aria-hidden="true">·</span>
              <span>Sister Concern of {settings.company_name || 'Mak International'}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
              Tiles for a Better Home &amp; Modern Architecture
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-snug">
              Porcelain floor slabs, ceramic wall series, slip-resistant bathroom suites, and outdoor pavers across
              Bangladesh at <strong className="text-slate-900">www.tileshut.com</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <a
                href="https://www.tileshut.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Visit www.tileshut.com</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <button
                type="button"
                onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Request Tile Quote
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 hidden lg:block h-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <SafeImage
              src="/src/assets/images/tileshut_tile_showroom_1797320496669.jpg"
              alt="TilesHut Showroom"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Full-Width Yellow Background Area Under the Logo (Compact Half-Height Layout, Dark High-Contrast Text) */}
      <div className="w-full bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-300 text-slate-950 py-7 sm:py-8 space-y-6">
        {/* Featured Collections */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                Featured Tile Collections
              </h2>
              <p className="text-xs sm:text-sm text-slate-900 font-medium">
                Filter by room application to view standard slab dimensions and finishes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-yellow-200/90 border border-yellow-600/30 rounded-lg shrink-0">
              {[
                { id: 'all', label: 'All' },
                { id: 'floor', label: 'Floor' },
                { id: 'wall', label: 'Wall' },
                { id: 'bath', label: 'Bath' },
                { id: 'outdoor', label: 'Outdoor' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id as TileCollectionCategory)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    selectedCategory === tab.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-900 hover:bg-yellow-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleSeries.map((series) => (
              <div
                key={series.id}
                className="bg-yellow-200/85 border border-yellow-600/35 rounded-xl p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-900">
                    <span className="font-bold capitalize">{series.category} Series</span>
                    <Layers className="w-4 h-4 text-slate-800" />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-950">{series.name}</h3>
                  <p className="text-xs text-slate-900 leading-snug">{series.application}</p>
                </div>
                <div className="pt-2 border-t border-yellow-600/25 text-xs">
                  <div className="font-mono font-bold text-slate-950 tabular-nums">{series.sizes}</div>
                  <div className="text-slate-800">{series.finish}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Compact Tile Calculator + Quote Request Form */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 bg-yellow-200/85 border border-yellow-600/35 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-yellow-600/25 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Room Tile Area &amp; Box Calculator
                </h2>
                <p className="text-xs text-slate-900">
                  Calculate required tiles and boxes including cutting wastage.
                </p>
              </div>
              <Calculator className="w-5 h-5 text-slate-900 shrink-0" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-900">Length (ft)</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={roomLengthFt}
                  onChange={(e) => setRoomLengthFt(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-yellow-600/35 rounded-lg text-slate-950"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-900">Width (ft)</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={roomWidthFt}
                  onChange={(e) => setRoomWidthFt(Math.max(1, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-yellow-600/35 rounded-lg text-slate-950"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-900">Tile Size</span>
                <select
                  value={tileSizeId}
                  onChange={(e) => setTileSizeId(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs sm:text-sm bg-white border border-yellow-600/35 rounded-lg text-slate-950"
                >
                  {TILE_SIZES_SQFT.map((sz) => (
                    <option key={sz.id} value={sz.id}>
                      {sz.id.replace('x', '" × ') + '"'}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-900">Wastage</span>
                <select
                  value={wastagePct}
                  onChange={(e) => setWastagePct(Number(e.target.value))}
                  className="w-full px-2 py-1.5 text-sm font-mono tabular-nums bg-white border border-yellow-600/35 rounded-lg text-slate-950"
                >
                  <option value={5}>5%</option>
                  <option value={10}>10%</option>
                  <option value={15}>15%</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-white/85 border border-yellow-600/30 rounded-lg p-3">
              <div>
                <div className="text-[11px] text-slate-600">Area (+{wastagePct}%)</div>
                <div className="font-mono text-sm sm:text-base font-bold text-slate-950 tabular-nums">
                  {areaWithWastage.toLocaleString('en-US')} sq ft
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-600">Tiles Needed</div>
                <div className="font-mono text-sm sm:text-base font-bold text-orange-700 tabular-nums">
                  {tilesRequired.toLocaleString('en-US')} pcs
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-600">Est. Boxes</div>
                <div className="font-mono text-sm sm:text-base font-bold text-slate-950 tabular-nums">
                  {boxesRequired.toLocaleString('en-US')} boxes
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-900">
                {selectedTileSpec.label}
              </span>
              <button
                type="button"
                onClick={handleUseCalculatedArea}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Quote {boxesRequired} Boxes</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={formRef}
            className="lg:col-span-6 bg-white text-slate-900 border border-yellow-600/35 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Request Tile Quote &amp; Samples
              </h2>
              <span className="font-mono text-xs text-slate-600 tabular-nums">
                {settings.phone_primary || '+88 01772561925'}
              </span>
            </div>

            {sent ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Tile Inquiry Received
                </div>
                <p className="text-xs text-emerald-700">
                  Our TilesHut team will contact you with current per-sq-ft prices and stock shades.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-emerald-800 underline"
                >
                  Submit another request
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
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile / WhatsApp"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600"
                  />
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City / Project Site"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={collectionInterest}
                    onChange={(e) => setCollectionInterest(e.target.value)}
                    placeholder="Preferred Tile Size / Series"
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600"
                  />
                  <input
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Total sq ft needed & target delivery date..."
                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                    7/47 Eastern Plaza, Hatirpool, Dhaka
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Submit Tile Quotation Request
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
