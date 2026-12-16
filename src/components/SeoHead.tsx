import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export interface SeoOverrideProps {
  title?: string;
  description?: string;
  image?: string;
  type?: 'website' | 'product' | 'article';
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown> | Record<string, unknown>[] | null) {
  const id = 'makbay-route-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!data) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function SeoHead({ title, description, image, type = 'website', structuredData }: SeoOverrideProps) {
  const location = useLocation();
  const { settings } = useStore();

  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${location.pathname}`;
    const defaultLogo = `${origin}${
      settings.site_logo_url?.startsWith('/')
        ? settings.site_logo_url
        : '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png'
    }`;

    const path = location.pathname;
    let routeTitle = 'MakBay — Diesel Generator Bangladesh & Ornamental Fish Farm';
    let routeDesc =
      'Buy Ricardo, Cummins & Perkins diesel generators (5 kW–400 kW) at 7/47 Eastern Plaza, Hatirpool Dhaka, plus Japanese Koi & ornamental fish in Dinajpur.';
    let routeImage = defaultLogo;
    let routeJsonLd: Record<string, unknown> | Record<string, unknown>[] | null = null;

    if (path === '/mak-power-generator') {
      routeTitle = 'Mak Power Generator — Diesel Generator 5–400 kW Dhaka';
      routeDesc =
        'Ready-stock Ricardo, Cummins, Perkins, Honda & Evol diesel generators (5 kW to 400 kW) with 5% ATS panel & Dhaka installation at 7/47 Eastern Plaza, Hatirpool.';
      routeImage = `${origin}/assets/aistudio/Cummins_1_952d7224.jpeg`;
      routeJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Where is Mak Power Generator located in Dhaka, Bangladesh?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Mak Power Generator head office is at 7/47 Eastern Plaza, Hatirpool, Dhaka-1205, Bangladesh, with showroom at 9/3A Eastern Plaza, Sonargaon Road. Call +88 01772561925.',
            },
          },
          {
            '@type': 'Question',
            name: 'Which diesel generator capacities and brands are available?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'We supply 5 kW to 400 kW diesel generators from Ricardo, Cummins, Perkins, Smart Gen, Honda, Yanghang, Evol, and Lambert with optional +5% ATS panels.',
            },
          },
          {
            '@type': 'Question',
            name: 'How fast is diesel generator delivery in Dhaka and outside Dhaka?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Ready-stock generators dispatch within 2 to 3 hours in Dhaka after payment confirmation, with nationwide truck delivery and commissioning across Bangladesh.',
            },
          },
        ],
      };
    } else if (path === '/mak-ornamental-fish-farm') {
      routeTitle = 'Mak Ornamental Fish Farm — Koi & Goldfish Bangladesh';
      routeDesc =
        'Commercial ornamental fish production & sales in Jotbani Bazaar, Birampur, Dinajpur & Dhaka: Japanese Koi, Oranda Goldfish, Guppy, Molly, Platy & Angelfish.';
      routeImage = `${origin}/assets/aistudio/file_00000000d59882118812232cc6d1a3ce_714a6651.png`;
      routeJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Where is Mak Ornamental Fish Farm located?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Our breeding hatchery is located at Jotbani Bazaar, Birampur, Dinajpur, Bangladesh, coordinated through our Dhaka office at 7/47 Eastern Plaza, Hatirpool (+88 01772561925).',
            },
          },
          {
            '@type': 'Question',
            name: 'Do you ship live ornamental fish across Bangladesh?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, quarantined Japanese Koi, Oranda Goldfish, Fancy Guppy, Molly, Platy, and Angelfish ship in double-oxygenated thermal boxes nationwide from Dinajpur and Dhaka.',
            },
          },
        ],
      };
    } else if (path === '/makbaytech') {
      routeTitle = 'MakBayTech — Software, Web Development & IT Solutions (makbaytech.com)';
      routeDesc =
        'MakBayTech division of Mak International delivers website design, Facebook & YouTube branding, video editing, and managed IT solutions.';
      routeImage = `${origin}/assets/aistudio/MAKBAYTECH_Digital_Innovation_Banner_84f6ecbd.png`;
    } else if (path === '/makbaytech-shop' || path === '/makbaytech/shop') {
      routeTitle = 'MakBayTech Shop — Digital Services & Price List | Mak International';
      routeDesc =
        'Order MakBayTech digital solutions online: Websites (৳15,000+), Facebook Page Setup (৳2,500+), YouTube Branding (৳3,000+), and Video Editing (৳800+).';
      routeImage = `${origin}/assets/makbaytech/makbaytech-video-service.jpg`;
    } else if (path === '/tileshut') {
      routeTitle = 'TilesHut.com — Tiles for a Better Home (Sister Concern)';
      routeDesc =
        'TilesHut (www.tileshut.com), sister concern of Mak International, supplies glazed porcelain floor slabs, ceramic wall tiles, and anti-skid bathroom tiles.';
      routeImage = `${origin}/assets/aistudio/TilesHut.com_Home_and_Tile_Logo__1__a38d540d.png`;
    } else if (path === '/shop' || path === '/categories' || path.startsWith('/category/')) {
      routeTitle = 'Shop Diesel Generators & Ornamental Fish — MakBay';
      routeDesc =
        'Browse 2025 retail prices for Ricardo, Cummins & Perkins diesel generators (5–400 kW) and quarantined Japanese Koi & aquarium fish with delivery across Bangladesh.';
    } else if (path === '/blog') {
      routeTitle = 'Generator & Ornamental Fish Guides — MakBay Blog';
      routeDesc =
        'Technical sizing guides for Ricardo, Cummins & Perkins diesel generators, ATS panels, and ornamental fish pond care from Mak International Dhaka.';
    } else if (path === '/about' || path === '/contact') {
      routeTitle = 'Contact & Location — Mak International Hatirpool Dhaka';
      routeDesc =
        'Visit Mak Power Generator at 7/47 Eastern Plaza, Hatirpool, Dhaka or Mak Ornamental Fish Farm at Birampur, Dinajpur. Call +88 01772561925.';
    } else if (path === '/track-order') {
      routeTitle = 'Track Your Order — MakBay Bangladesh';
      routeDesc =
        'Check real-time dispatch and installation status for your Mak Power Generator or Mak Ornamental Fish Farm order in Bangladesh.';
    } else if (path === '/app' || path === '/download-app') {
      routeTitle = 'Download MakBay App — Android, iPhone, Windows & Mac';
      routeDesc =
        'Install the official MakBay app in one click for instant access to 5–400 kW diesel generators, ornamental fish catalog, order tracking, and voice support.';
    }

    const finalTitle = title || routeTitle;
    const finalDesc = (description || routeDesc).slice(0, 165);
    const finalImage = image
      ? /^https?:\/\//i.test(image)
        ? image
        : `${origin}${image.startsWith('/') ? image : `/${image}`}`
      : routeImage;

    document.title = finalTitle;
    upsertCanonical(canonicalUrl);
    upsertMeta('name', 'description', finalDesc);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', finalTitle);
    upsertMeta('property', 'og:description', finalDesc);
    upsertMeta('property', 'og:image', finalImage);
    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDesc);
    upsertMeta('name', 'twitter:image', finalImage);
    upsertJsonLd(structuredData || routeJsonLd);
  }, [
    location.pathname,
    title,
    description,
    image,
    type,
    structuredData,
    settings.site_logo_url,
  ]);

  return null;
}
