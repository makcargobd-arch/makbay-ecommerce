import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Music2, Volume2, VolumeX } from 'lucide-react';
import type { HeroSlide, StoreSettings } from '../types';
import { heroMusicPlayer, type HeroMusicState } from '../utils/heroMusicPlayer';
import type { TranslationKey } from '../i18n/translations';

interface HeroAnimatedBannerProps {
  slides: HeroSlide[];
  settings: StoreSettings;
  tr: (text: string) => string;
  t: (key: TranslationKey) => string;
}

const DEFAULT_GENERATOR_GALLERY = [
  '/assets/aistudio/Smart_Power_618c0d63.jpeg',
  '/assets/aistudio/Cummins_1_952d7224.jpeg',
  '/assets/aistudio/Gen_pic1_f0d2e046.jpg',
  '/assets/aistudio/Ricardo_diesel_eb05bcf2.jpeg',
  '/assets/aistudio/wechai-550-midle__1__c0813098.jpg',
  '/assets/aistudio/all_genrator_1516cd3b.jpeg',
  '/src/assets/images/product_ricardo_generator_1796643636249.jpg',
  '/src/assets/images/product_cummins_generator_1796643636193.jpg',
  '/src/assets/images/product_perkins_generator_1796643637294.jpg',
];

const DEFAULT_FISH_GALLERY = [
  '/src/assets/images/hero_ornamental_fish_1796643637066.jpg',
  '/src/assets/images/product_ornamental_koi_1796643637547.jpg',
  '/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png',
];

function isVideoMedia(url: string): boolean {
  return /\.(mp4|webm)(\?|#|$)/i.test(url || '');
}

function KoiCarpSvg({
  patch = '#ef4444',
  fin = '#fb923c',
  accent = '#0f172a',
  delay = '0s',
}: {
  patch?: string;
  fin?: string;
  accent?: string;
  delay?: string;
}) {
  return (
    <svg
      viewBox="0 0 146 74"
      fill="none"
      aria-hidden="true"
      style={{ animationDelay: delay }}
      className="w-[96px] sm:w-[126px] h-[48px] sm:h-[64px] drop-shadow-[0_3px_5px_rgba(0,0,0,0.28)] animate-mak-fish-bob shrink-0"
    >
      {/* Flowing Veil Tail Fin (live wagging) */}
      <g className="animate-mak-tail-wag" style={{ transformOrigin: '38px 37px', animationDelay: delay }}>
        <path
          d="M40 37 C26 22 10 10 4 15 C12 27 16 32 10 37 C16 42 12 48 4 60 C11 64 26 52 40 37 Z"
          fill="#ffffff"
          fillOpacity="0.92"
          stroke={fin}
          strokeWidth="1.6"
        />
        <path d="M36 37 C23 28 14 21 9 21" stroke={patch} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        <path d="M36 37 C23 46 14 53 9 53" stroke={patch} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* Top Dorsal Fin */}
      <path
        d="M54 22 Q74 5 94 21 Q78 24 54 22 Z"
        fill={fin}
        fillOpacity="0.92"
        stroke="#ffffff"
        strokeWidth="1.2"
      />

      {/* Fluttering Pectoral / Butterfly Side Fins */}
      <g className="animate-mak-fin-flutter" style={{ transformOrigin: '88px 46px', animationDelay: delay }}>
        <path
          d="M90 44 C82 57 68 65 59 58 C66 50 76 43 90 44 Z"
          fill="#ffffff"
          fillOpacity="0.94"
          stroke={fin}
          strokeWidth="1.4"
        />
        <path
          d="M66 46 C60 56 51 60 45 55 C50 49 57 45 66 46 Z"
          fill={fin}
          fillOpacity="0.88"
        />
      </g>

      {/* Koi Carp Body */}
      <path
        d="M36 37 C46 21 76 16 108 23 C124 27 132 33 132 37 C132 41 124 47 108 51 C76 58 46 53 36 37 Z"
        fill="#ffffff"
        stroke="#e2e8f0"
        strokeWidth="1.2"
      />

      {/* Nishikigoi Color Patches (Kohaku / Sanke markings) */}
      <path d="M88 21 C99 21 112 24 118 30 C110 36 96 36 86 30 C84 26 85 23 88 21 Z" fill={patch} />
      <ellipse cx="64" cy="31" rx="13" ry="7.5" fill={patch} />
      <ellipse cx="47" cy="37" rx="6" ry="5" fill={fin} />
      <ellipse cx="77" cy="40" rx="5.5" ry="3.6" fill={accent} opacity="0.88" />
      <ellipse cx="55" cy="43" rx="4" ry="2.8" fill={accent} opacity="0.85" />

      {/* Glossy dorsal highlight */}
      <path d="M62 24 Q88 20 112 27" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />

      {/* Koi Barbels / Whiskers */}
      <path d="M131 39 Q138 43 141 47" stroke={fin} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M130 41 Q135 46 136 51" stroke={fin} strokeWidth="1.3" strokeLinecap="round" />

      {/* Eye */}
      <circle cx="118" cy="33" r="3.4" fill="#ffffff" />
      <circle cx="118.6" cy="33" r="2.1" fill="#0f172a" />
      <circle cx="119.3" cy="32.2" r="0.8" fill="#ffffff" />
    </svg>
  );
}

function ButterflyFishSvg({
  primary = '#0284c7',
  secondary = '#f97316',
  wing = '#fef9c3',
  delay = '0.25s',
}: {
  primary?: string;
  secondary?: string;
  wing?: string;
  delay?: string;
}) {
  return (
    <svg
      viewBox="0 0 136 76"
      fill="none"
      aria-hidden="true"
      style={{ animationDelay: delay }}
      className="w-[90px] sm:w-[118px] h-[50px] sm:h-[64px] drop-shadow-[0_3px_5px_rgba(0,0,0,0.28)] animate-mak-fish-bob shrink-0"
    >
      {/* Flowing Butterfly Double-Wing Tail (live wagging) */}
      <g className="animate-mak-tail-wag" style={{ transformOrigin: '38px 38px', animationDelay: delay }}>
        <path
          d="M40 38 C28 16 10 5 5 16 C12 27 20 33 22 38 C20 43 12 49 5 60 C10 71 28 60 40 38 Z"
          fill={wing}
          fillOpacity="0.94"
          stroke={primary}
          strokeWidth="1.8"
        />
        <path d="M35 38 C22 25 14 19 9 19" stroke={secondary} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M35 38 C22 51 14 57 9 57" stroke={secondary} strokeWidth="1.6" strokeLinecap="round" />
      </g>

      {/* Butterfly Upper & Lower Trailing Wing Fins (live fluttering) */}
      <g className="animate-mak-fin-flutter" style={{ transformOrigin: '72px 38px', animationDelay: delay }}>
        <path
          d="M46 25 C52 7 78 3 94 16 C82 22 66 25 46 25 Z"
          fill={primary}
          fillOpacity="0.94"
          stroke="#ffffff"
          strokeWidth="1.4"
        />
        <path
          d="M46 51 C52 69 78 73 94 60 C82 54 66 51 46 51 Z"
          fill={primary}
          fillOpacity="0.94"
          stroke="#ffffff"
          strokeWidth="1.4"
        />
        <path
          d="M84 42 C76 56 60 62 53 55 C60 47 71 42 84 42 Z"
          fill="#ffffff"
          fillOpacity="0.92"
          stroke={secondary}
          strokeWidth="1.4"
        />
      </g>

      {/* Butterfly Fish Discus Body */}
      <path
        d="M36 38 C44 17 72 13 96 22 C110 28 122 35 122 38 C122 41 110 48 96 54 C72 63 44 59 36 38 Z"
        fill="#ffffff"
        stroke={primary}
        strokeWidth="1.5"
      />

      {/* Crisp Ornamental Butterfly Stripes */}
      <path d="M62 19 Q56 38 62 57" stroke={primary} strokeWidth="6" strokeLinecap="round" opacity="0.9" />
      <path d="M80 18 Q75 38 80 58" stroke={secondary} strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
      <path d="M97 23 Q93 38 97 53" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" opacity="0.82" />

      {/* Bright Wing Spot & Snout Highlight */}
      <circle cx="52" cy="36" r="4" fill={secondary} />
      <circle cx="52" cy="36" r="1.8" fill="#ffffff" />

      {/* Eye */}
      <circle cx="107" cy="34" r="3.4" fill="#ffffff" />
      <circle cx="107.6" cy="34" r="2.1" fill="#0f172a" />
      <circle cx="108.3" cy="33.2" r="0.8" fill="#ffffff" />
    </svg>
  );
}

export function HeroAnimatedBanner({ slides, settings, tr, t }: HeroAnimatedBannerProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [musicState, setMusicState] = useState<HeroMusicState>(() => heroMusicPlayer.getState());

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  useEffect(() => {
    const unsub = heroMusicPlayer.subscribe(setMusicState);
    return unsub;
  }, []);

  useEffect(() => {
    const musicUrl = (settings.hero_music_url || '').trim();
    const autoplay = settings.hero_music_autoplay !== '0';
    heroMusicPlayer.configure(musicUrl, autoplay);
  }, [settings.hero_music_url, settings.hero_music_autoplay]);

  const currentSlide = slides[activeSlide] || {
    id: 0,
    title: 'Industrial Diesel Generators from 5 kW to 400 kW',
    subtitle: 'Ready stock in Dhaka & Mak Ornamental Fish Farm in Dinajpur.',
    cta_label: 'Explore Mak Power Generator',
    cta_link: '/mak-power-generator',
    image_url: '/src/assets/images/hero_power_generator_1796643635540.jpg',
    division: 'generator' as const,
    sort_order: 1,
    is_active: 1,
  };

  const generatorMediaList = useMemo(() => {
    const fromSlides = slides.filter((s) => s.division === 'generator').map((s) => s.image_url);
    return Array.from(new Set([...fromSlides, ...DEFAULT_GENERATOR_GALLERY])).filter(Boolean);
  }, [slides]);

  const fishMediaList = useMemo(() => {
    const fromSlides = slides.filter((s) => s.division === 'fish').map((s) => s.image_url);
    return Array.from(new Set([...fromSlides, ...DEFAULT_FISH_GALLERY])).filter(Boolean);
  }, [slides]);

  const fishLoopHalf = useMemo(() => {
    if (fishMediaList.length === 0) return [];
    return fishMediaList.length < 4 ? [...fishMediaList, ...fishMediaList] : fishMediaList;
  }, [fishMediaList]);

  const trackTitle = settings.hero_music_title || 'MakBay Smart Generator Theme';

  return (
    <section
      className="relative bg-sky-100 overflow-hidden border-b border-sky-200"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Mak International Animated Showcase"
    >
      {/* Keep Half-Height Banner Size (230px mobile / 270px desktop) with NO dark shade */}
      <div className="relative h-[230px] sm:h-[270px] w-full overflow-hidden">
        {/* Bright Sky-to-Ocean Background (no dark overlay) */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-sky-100 via-cyan-100 to-cyan-700"
          aria-hidden="true"
        />

        {/* UPPER LANE: Bright-Color Generators Moving Left & Up */}
        <div
          className="pointer-events-none -top-2 -left-[12%] -right-[12%] absolute h-[75%] overflow-hidden"
          style={{ transform: 'rotate(3.2deg)' }}
          aria-hidden="true"
        >
          <div className="flex items-center gap-4 w-max h-full animate-mak-gen-left-up">
            {[...generatorMediaList, ...generatorMediaList].map((src, idx) => (
              <div
                key={`gen-${idx}`}
                className="relative h-[146px] sm:h-[180px] w-[224px] sm:w-[280px] rounded-xl overflow-hidden border-2 border-white bg-white shadow-md shrink-0"
              >
                {isVideoMedia(src) ? (
                  <video
                    src={src}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover brightness-110 saturate-125 contrast-105"
                  />
                ) : (
                  <img
                    src={src}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover brightness-110 saturate-125 contrast-105"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* LOWER LANE: Golden Base Strip + Fewer Bigger Ornamental Fish Cards + Live-Swimming Koi Carp & Butterfly Fish */}
        <div
          className="pointer-events-none absolute bottom-0 -left-[10%] -right-[10%] h-[29%] overflow-hidden bg-gradient-to-b from-[#F6D365] via-[#FFD700] to-[#E5A01D] border-t border-amber-200/80"
          aria-hidden="true"
        >
          {/* Bright shimmering bubbles */}
          <div className="absolute left-[22%] bottom-1 w-1.5 h-1.5 rounded-full bg-white/85 animate-mak-bubble" />
          <div
            className="absolute left-[48%] bottom-1 w-2 h-2 rounded-full bg-amber-100/90 animate-mak-bubble"
            style={{ animationDelay: '1.8s' }}
          />
          <div
            className="absolute left-[74%] bottom-0 w-1.5 h-1.5 rounded-full bg-white/85 animate-mak-bubble"
            style={{ animationDelay: '3.4s' }}
          />
          <div
            className="absolute left-[88%] bottom-1 w-1.5 h-1.5 rounded-full bg-amber-100/90 animate-mak-bubble"
            style={{ animationDelay: '5.1s' }}
          />

          {/* Angled Swimming Stream: fewer, bigger cards + big live-swimming Koi Carp & Butterfly Fish filling gap */}
          <div className="h-full flex items-center" style={{ transform: 'rotate(1.6deg)' }}>
            <div className="flex items-center w-max animate-mak-fish-right-down">
              {[...fishLoopHalf, ...fishLoopHalf].map((src, idx) => (
                <div key={`fish-lane-${idx}`} className="flex items-center gap-5 sm:gap-8 pr-6 sm:pr-10 shrink-0">
                  <div className="h-[54px] sm:h-[64px] w-[124px] sm:w-[162px] rounded-lg overflow-hidden border-2 border-white bg-amber-600 shadow-md shrink-0">
                    {isVideoMedia(src) ? (
                      <video
                        src={src}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="w-full h-full object-cover brightness-105 saturate-125"
                      />
                    ) : (
                      <img
                        src={src}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover brightness-105 saturate-125"
                      />
                    )}
                  </div>
                  {idx % 2 === 0 ? (
                    <>
                      <KoiCarpSvg
                        patch="#ef4444"
                        fin="#fb923c"
                        accent="#0f172a"
                        delay={`${(idx % 3) * 0.25}s`}
                      />
                      <ButterflyFishSvg
                        primary="#0284c7"
                        secondary="#f97316"
                        wing="#e0f2fe"
                        delay={`${((idx + 1) % 3) * 0.25}s`}
                      />
                    </>
                  ) : (
                    <>
                      <ButterflyFishSvg
                        primary="#e11d48"
                        secondary="#0284c7"
                        wing="#ffe4e6"
                        delay={`${(idx % 3) * 0.25}s`}
                      />
                      <KoiCarpSvg
                        patch="#ea580c"
                        fin="#0284c7"
                        accent="#1e293b"
                        delay={`${((idx + 1) % 3) * 0.25}s`}
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Foreground Content & Controls (Transparent overlay — crisp white lettering) */}
        <div className="relative z-10 max-w-7xl mx-auto h-full px-3 sm:px-6 flex flex-col justify-between py-2.5 sm:py-3">
          {/* Top-Right Music / Sound Off Control & Crisp Brand Tag */}
          <div className="flex items-center justify-between gap-2">
            <div className="text-[10px] sm:text-xs font-bold text-white [text-shadow:0_1px_5px_rgba(15,23,42,0.95),0_0_2px_rgba(15,23,42,0.95)] truncate">
              {settings.company_name || 'Mak International'} · {settings.website || 'www.makbay.com'}
            </div>

            <button
              type="button"
              onClick={() => heroMusicPlayer.toggleMute()}
              aria-label={musicState.isMuted ? 'Turn banner music sound on' : 'Turn banner music sound off'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border shadow-sm transition-colors shrink-0 ${
                musicState.isMuted
                  ? 'bg-white/95 text-slate-800 border-slate-300 hover:bg-white'
                  : 'bg-blue-700 text-white border-blue-500 hover:bg-blue-600'
              }`}
              title={trackTitle}
            >
              {musicState.isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>Sound On</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-sky-100 shrink-0" />
                  <span>Sound Off</span>
                </>
              )}
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] opacity-90 font-normal border-l border-current/25 pl-2 max-w-[200px] truncate">
                <Music2 className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {musicState.needsInteraction && !musicState.isMuted ? 'Tap anywhere to play' : trackTitle}
                </span>
              </span>
            </button>
          </div>

          {/* Bottom Row: Clear Transparent White Overlay Banner + Slide Arrows */}
          <div className="flex items-end justify-between gap-3">
            <div className="max-w-xs sm:max-w-md space-y-1 min-w-0">
              <h1 className="font-display text-xs sm:text-base font-bold text-white leading-tight line-clamp-1 [text-shadow:0_2px_6px_rgba(15,23,42,0.95),0_0_2px_rgba(15,23,42,0.95)]">
                {tr(currentSlide.title)}
              </h1>
              <p className="text-[10px] sm:text-xs font-medium text-sky-50 leading-snug line-clamp-1 [text-shadow:0_1px_5px_rgba(15,23,42,0.95),0_0_2px_rgba(15,23,42,0.95)]">
                {tr(currentSlide.subtitle)}
              </p>
              <div className="pt-0.5 flex flex-wrap items-center gap-2">
                <Link
                  to={currentSlide.cta_link}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 border border-blue-400/70 rounded-md shadow-sm transition-colors whitespace-nowrap"
                >
                  {tr(currentSlide.cta_label)}
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <Link
                  to="/shop"
                  className="inline-flex items-center px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-white hover:text-sky-200 hover:underline [text-shadow:0_1px_5px_rgba(15,23,42,0.95),0_0_2px_rgba(15,23,42,0.95)] transition-colors whitespace-nowrap"
                >
                  {t('common.browseFullCatalog')}
                </Link>
              </div>
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-1 shrink-0 p-1">
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                  className="p-1 rounded text-white hover:bg-slate-900/35 [filter:drop-shadow(0_1px_3px_rgba(15,23,42,0.95))]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono text-[11px] font-semibold text-white px-1 tabular-nums [text-shadow:0_1px_4px_rgba(15,23,42,0.95)]">
                  {activeSlide + 1}/{slides.length}
                </span>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                  className="p-1 rounded text-white hover:bg-slate-900/35 [filter:drop-shadow(0_1px_3px_rgba(15,23,42,0.95))]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
