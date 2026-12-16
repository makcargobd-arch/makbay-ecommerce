import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { StoreSettings, HeroSlide, Category, CartItem, Product, Customer } from '../types';
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  translateKey,
  type LanguageCode,
  type TranslationKey,
} from '../i18n/translations';
import { heroMusicPlayer } from '../utils/heroMusicPlayer';

interface StoreContextValue {
  settings: StoreSettings;
  slides: HeroSlide[];
  categories: Category[];
  cartItems: CartItem[];
  cartSubtotal: number;
  cartCount: number;
  wishlist: Product[];
  compareIds: number[];
  customer: Customer | null;
  customerToken: string | null;
  adminUser: { id: number; username: string } | null;
  adminToken: string | null;
  toast: string | null;
  loadingStore: boolean;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  tr: (sourceText: string) => string;
  queueDynamicTranslations: (texts: string[]) => void;
  showToast: (msg: string) => void;
  refreshStoreInfo: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number, includeAts?: boolean) => Promise<void>;
  updateCartItem: (itemId: number, quantity?: number, includeAts?: boolean) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  toggleCompare: (productId: number) => void;
  clearCompare: () => void;
  setCustomerAuth: (token: string | null, customer: Customer | null) => void;
  setAdminAuth: (token: string | null, admin: { id: number; username: string } | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function getSavedLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem('makbay_language') as LanguageCode | null;
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function getAnonymousSessionId(): string {
  try {
    const key = 'makbay_guest_session';
    let existing = window.sessionStorage.getItem(key);
    if (!existing) {
      existing = `mb_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
      window.sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'guest-session';
  }
}

export function formatBdt(amount: number): string {
  return `Tk. ${Math.round(amount).toLocaleString('en-US')}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [sessionId] = useState<string>(() => getAnonymousSessionId());
  const [language, setLanguageState] = useState<LanguageCode>(() => getSavedLanguage());
  const [dynamicTranslations, setDynamicTranslations] = useState<Record<string, string>>({});
  const inflightTranslationKeys = React.useRef<Set<string>>(new Set());
  const [settings, setSettings] = useState<StoreSettings>({
    company_name: 'Mak International',
    site_name: 'makbay.com',
    site_logo_url: '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png',
    site_logo_alt: 'MAK International',
    generator_brand_name: 'Mak Power Generator',
    fish_farm_name: 'Mak Ornamental Fish Farm',
    office_address: 'Mak Power Generator, 7/47 Eastern Plaza, Hatirpool, Dhaka, Bangladesh',
    secondary_office: '9/3A Eastern Plaza, Hatirpool, Sonargaon Road, Dhaka-1205',
    fish_farm_address: 'Jotbani Bazaar, Birampur, Dinajpur, Bangladesh',
    ceo_name: 'Maksedul Islam (MBA-IT)',
    phone_primary: '+88 01772561925',
    phone_secondary: '+88 01819216338, +88 01711698893',
    email: 'makcargobd@gmail.com',
    whatsapp: '+8801772561925',
    facebook_url: 'https://www.facebook.com/share/1Kfo81ySue/',
    youtube_url: 'https://youtu.be/poy5ltmIntE?si=VShDCiSW54gkdTXM',
    website: 'www.makbay.com',
    hero_music_url: '/assets/aistudio/1a27306f5d26ee3297da_e6b69563.mp3',
    hero_music_title: 'MakBay Smart Generator Theme',
    hero_music_autoplay: '1',
  });
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSubtotal, setCartSubtotal] = useState<number>(0);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<{ id: number; username: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loadingStore, setLoadingStore] = useState<boolean>(true);

  useEffect(() => {
    const opt = getLanguageOption(language);
    document.documentElement.lang = opt.code;
    document.documentElement.dir = opt.dir;
    try {
      window.localStorage.setItem('makbay_language', language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => translateKey(language, key),
    [language]
  );

  const tr = useCallback(
    (sourceText: string): string => {
      if (!sourceText || language === 'en') return sourceText;
      return dynamicTranslations[`${language}:${sourceText}`] || sourceText;
    },
    [language, dynamicTranslations]
  );

  const queueDynamicTranslations = useCallback(
    (texts: string[]) => {
      if (language === 'en') return;
      const missing: string[] = [];
      for (const raw of texts) {
        const clean = (raw || '').trim();
        if (!clean || clean.length < 2) continue;
        const cacheKey = `${language}:${clean}`;
        if (dynamicTranslations[cacheKey] || inflightTranslationKeys.current.has(cacheKey)) {
          continue;
        }
        inflightTranslationKeys.current.add(cacheKey);
        missing.push(clean);
      }
      if (missing.length === 0) return;

      const targetLang = getLanguageOption(language);
      const chunks: string[][] = [];
      for (let i = 0; i < missing.length; i += 20) {
        chunks.push(missing.slice(i, i + 20));
      }

      for (const batch of chunks) {
        fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetLanguage: targetLang.code,
            targetLanguageName: `${targetLang.englishName} (${targetLang.nativeName})`,
            texts: batch,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data?.translations || !Array.isArray(data.translations)) return;
            setDynamicTranslations((prev) => {
              const next = { ...prev };
              batch.forEach((src, idx) => {
                const translated = data.translations[idx];
                if (typeof translated === 'string' && translated.trim()) {
                  next[`${targetLang.code}:${src}`] = translated.trim();
                }
              });
              return next;
            });
          })
          .catch(() => {})
          .finally(() => {
            for (const src of batch) {
              inflightTranslationKeys.current.delete(`${targetLang.code}:${src}`);
            }
          });
      }
    },
    [language, dynamicTranslations]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshStoreInfo = useCallback(async () => {
    try {
      const res = await fetch('/api/store-info');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings || {});
        setSlides(data.slides || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoadingStore(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    const [cartRes, wishRes] = await Promise.all([
      fetch('/api/cart', { headers: { 'X-Cart-Session': sessionId } }),
      fetch('/api/wishlist', { headers: { 'X-Cart-Session': sessionId } }),
    ]);
    if (cartRes.ok) {
      const data = await cartRes.json();
      setCartItems(data.items || []);
      setCartSubtotal(data.subtotal_bdt || 0);
    }
    if (wishRes.ok) {
      const wdata = await wishRes.json();
      setWishlist(wdata.items || []);
    }
  }, [sessionId]);

  useEffect(() => {
    refreshStoreInfo();
    refreshCart();
  }, [refreshStoreInfo, refreshCart]);

  useEffect(() => {
    if (loadingStore) return;
    heroMusicPlayer.configure(settings.hero_music_url || '', settings.hero_music_autoplay !== '0');
  }, [loadingStore, settings.hero_music_url, settings.hero_music_autoplay]);

  const addToCart = async (productId: number, quantity = 1, includeAts = false) => {
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Cart-Session': sessionId,
      },
      body: JSON.stringify({ productId, quantity, includeAts }),
    });
    if (res.ok) {
      const data = await res.json();
      setCartItems(data.items || []);
      setCartSubtotal(data.subtotal_bdt || 0);
      showToast('Added to cart');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Could not add item to cart');
    }
  };

  const updateCartItem = async (itemId: number, quantity?: number, includeAts?: boolean) => {
    const res = await fetch(`/api/cart/${itemId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Cart-Session': sessionId,
      },
      body: JSON.stringify({ quantity, includeAts }),
    });
    if (res.ok) {
      const data = await res.json();
      setCartItems(data.items || []);
      setCartSubtotal(data.subtotal_bdt || 0);
    }
  };

  const removeCartItem = async (itemId: number) => {
    const res = await fetch(`/api/cart/${itemId}`, {
      method: 'DELETE',
      headers: { 'X-Cart-Session': sessionId },
    });
    if (res.ok) {
      const data = await res.json();
      setCartItems(data.items || []);
      setCartSubtotal(data.subtotal_bdt || 0);
      showToast('Item removed');
    }
  };

  const toggleWishlist = async (productId: number) => {
    const res = await fetch('/api/wishlist/toggle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Cart-Session': sessionId,
      },
      body: JSON.stringify({ productId }),
    });
    if (res.ok) {
      const data = await res.json();
      setWishlist(data.items || []);
      showToast(data.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist');
    }
  };

  const toggleCompare = (productId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 items at once');
        return prev;
      }
      showToast('Added to comparison');
      return [...prev, productId];
    });
  };

  const clearCompare = () => setCompareIds([]);

  const setCustomerAuth = (token: string | null, nextCustomer: Customer | null) => {
    setCustomerToken(token);
    setCustomer(nextCustomer);
  };

  const setAdminAuth = (token: string | null, admin: { id: number; username: string } | null) => {
    setAdminToken(token);
    setAdminUser(admin);
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        settings,
        slides,
        categories,
        cartItems,
        cartSubtotal,
        cartCount,
        wishlist,
        compareIds,
        customer,
        customerToken,
        adminUser,
        adminToken,
        toast,
        loadingStore,
        language,
        setLanguage,
        t,
        tr,
        queueDynamicTranslations,
        showToast,
        refreshStoreInfo,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        toggleWishlist,
        toggleCompare,
        clearCompare,
        setCustomerAuth,
        setAdminAuth,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
