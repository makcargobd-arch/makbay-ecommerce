export type MakBayTechCategorySlug =
  | 'website-design-development'
  | 'facebook-business-page'
  | 'youtube-channel-branding'
  | 'professional-video-editing'
  | 'monthly-social-media';

export interface MakBayTechCategoryMeta {
  slug: MakBayTechCategorySlug;
  number: string;
  name: string;
  shortLabel: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface MakBayTechServicePackage {
  sku: string;
  slug: string;
  categorySlug: MakBayTechCategorySlug;
  name: string;
  priceBdt: number;
  priceDisplay: string;
  included: string;
  imageUrl: string;
  featured?: boolean;
}

export const MAKBAYTECH_IMAGES = {
  logo: '/assets/aistudio/MAKBAYTECH_Digital_Innovation_Banner_84f6ecbd.png',
  websiteStudio: '/src/assets/images/makbaytech_software_studio_1797320495616.jpg',
  facebookService: '/assets/makbaytech/makbaytech-facebook-service.jpg',
  youtubeService: '/assets/makbaytech/makbaytech-youtube-service.jpg',
  videoService: '/assets/makbaytech/makbaytech-video-service.jpg',
} as const;

export const MAKBAYTECH_CATEGORIES: MakBayTechCategoryMeta[] = [
  {
    slug: 'website-design-development',
    number: '1',
    name: 'Website Design & Development',
    shortLabel: 'Websites & Apps',
    description:
      'Starter business sites, animated corporate sites, eCommerce stores with payment integration, and custom web applications.',
    imageUrl: MAKBAYTECH_IMAGES.websiteStudio,
    sortOrder: 13,
  },
  {
    slug: 'facebook-business-page',
    number: '2',
    name: 'Facebook Business Page Creation',
    shortLabel: 'Facebook Page',
    description:
      'Complete Facebook Business Page setup, branding visuals, WhatsApp CTA, starter posts, and Meta Business Suite configuration.',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
    sortOrder: 14,
  },
  {
    slug: 'youtube-channel-branding',
    number: '3',
    name: 'YouTube Channel Creation & Branding',
    shortLabel: 'YouTube Branding',
    description:
      'YouTube channel creation, custom channel banner, logo, playlists, SEO optimization, thumbnails, and channel trailer editing.',
    imageUrl: MAKBAYTECH_IMAGES.youtubeService,
    sortOrder: 15,
  },
  {
    slug: 'professional-video-editing',
    number: '4',
    name: 'Professional Video Editing',
    shortLabel: 'Video Editing',
    description:
      'Reels, Shorts, corporate videos, product advertisement edits, YouTube video editing, color grading, and intro/outro animation.',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
    sortOrder: 16,
  },
  {
    slug: 'monthly-social-media',
    number: '5',
    name: 'Monthly Social Media Content & Management',
    shortLabel: 'Monthly Social Media',
    description:
      'Ongoing channel branding, thumbnails, SEO setup, content visuals, and trailer production packages.',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
    sortOrder: 17,
  },
];

export const MAKBAYTECH_PACKAGES: MakBayTechServicePackage[] = [
  // 1. Website Design & Development
  {
    sku: 'MAK-TECH-WEB-01',
    slug: 'makbaytech-starter-website',
    categorySlug: 'website-design-development',
    name: 'Starter Website',
    priceBdt: 15000,
    priceDisplay: '৳15,000',
    included: 'Up to 5 pages, responsive design, contact form, WhatsApp button, basic SEO',
    imageUrl: MAKBAYTECH_IMAGES.websiteStudio,
    featured: true,
  },
  {
    sku: 'MAK-TECH-WEB-02',
    slug: 'makbaytech-professional-website',
    categorySlug: 'website-design-development',
    name: 'Professional Website',
    priceBdt: 30000,
    priceDisplay: '৳30,000',
    included: 'Up to 10 pages, premium design, animations, SEO, contact forms, social integration',
    imageUrl: MAKBAYTECH_IMAGES.websiteStudio,
  },
  {
    sku: 'MAK-TECH-WEB-03',
    slug: 'makbaytech-business-premium-website',
    categorySlug: 'website-design-development',
    name: 'Business Premium',
    priceBdt: 50000,
    priceDisplay: '৳50,000',
    included: 'Up to 15 pages, custom design, dynamic content, admin dashboard, advanced features',
    imageUrl: MAKBAYTECH_IMAGES.websiteStudio,
  },
  {
    sku: 'MAK-TECH-WEB-04',
    slug: 'makbaytech-ecommerce-website',
    categorySlug: 'website-design-development',
    name: 'eCommerce Website',
    priceBdt: 45000,
    priceDisplay: '৳45,000–৳85,000',
    included: 'Online shop, product management, cart, checkout, payment integration',
    imageUrl: MAKBAYTECH_IMAGES.websiteStudio,
    featured: true,
  },
  {
    sku: 'MAK-TECH-WEB-05',
    slug: 'makbaytech-custom-web-application',
    categorySlug: 'website-design-development',
    name: 'Custom Web Application',
    priceBdt: 80000,
    priceDisplay: '৳80,000+',
    included: 'Custom software, database, user accounts, admin panel and business solutions',
    imageUrl: MAKBAYTECH_IMAGES.websiteStudio,
  },

  // 2. Facebook Business Page Creation
  {
    sku: 'MAK-TECH-FB-01',
    slug: 'makbaytech-facebook-basic-setup',
    categorySlug: 'facebook-business-page',
    name: 'Facebook Basic Setup',
    priceBdt: 2500,
    priceDisplay: '৳2,500',
    included: 'Page creation, profile picture, cover photo, business information',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
  },
  {
    sku: 'MAK-TECH-FB-02',
    slug: 'makbaytech-facebook-professional-setup',
    categorySlug: 'facebook-business-page',
    name: 'Facebook Professional Setup',
    priceBdt: 4500,
    priceDisplay: '৳4,500',
    included: 'Complete branding, CTA button, contact details, WhatsApp integration, 5 starter posts',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
    featured: true,
  },
  {
    sku: 'MAK-TECH-FB-03',
    slug: 'makbaytech-facebook-business-premium',
    categorySlug: 'facebook-business-page',
    name: 'Facebook Business Premium',
    priceBdt: 7500,
    priceDisplay: '৳7,500',
    included: 'Complete page setup, branded graphics, 10 starter posts, Meta Business Suite configuration',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
  },

  // 3. YouTube Channel Creation & Branding
  {
    sku: 'MAK-TECH-YT-01',
    slug: 'makbaytech-youtube-basic-channel',
    categorySlug: 'youtube-channel-branding',
    name: 'Basic Channel (YouTube Branding)',
    priceBdt: 3000,
    priceDisplay: '৳3,000',
    included: 'Channel creation, profile picture, channel description',
    imageUrl: MAKBAYTECH_IMAGES.youtubeService,
  },
  {
    sku: 'MAK-TECH-YT-02',
    slug: 'makbaytech-youtube-professional-channel',
    categorySlug: 'youtube-channel-branding',
    name: 'Professional Channel (YouTube Branding)',
    priceBdt: 5000,
    priceDisplay: '৳5,000',
    included: 'Custom banner, logo, channel description, links, playlists, 3 thumbnails',
    imageUrl: MAKBAYTECH_IMAGES.youtubeService,
    featured: true,
  },
  {
    sku: 'MAK-TECH-YT-03',
    slug: 'makbaytech-youtube-premium-channel',
    categorySlug: 'youtube-channel-branding',
    name: 'Premium Channel (YouTube Branding)',
    priceBdt: 8000,
    priceDisplay: '৳8,000',
    included: 'Complete channel branding, SEO-friendly setup, 5 thumbnails, channel trailer editing up to 60 seconds',
    imageUrl: MAKBAYTECH_IMAGES.youtubeService,
  },

  // 4. Professional Video Editing
  {
    sku: 'MAK-TECH-VID-01',
    slug: 'makbaytech-basic-video-editing-1-min',
    categorySlug: 'professional-video-editing',
    name: 'Basic Video Editing (up to 1 minute)',
    priceBdt: 800,
    priceDisplay: '৳800',
    included: 'Clean cuts, audio sync, basic titles, and export for web & social (up to 1 min)',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },
  {
    sku: 'MAK-TECH-VID-02',
    slug: 'makbaytech-professional-reels-shorts',
    categorySlug: 'professional-video-editing',
    name: 'Professional Reels / Shorts (up to 60 sec)',
    priceBdt: 1200,
    priceDisplay: '৳1,200',
    included: 'Dynamic vertical editing, captions, sound effects, and color grading for Reels & Shorts',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
    featured: true,
  },
  {
    sku: 'MAK-TECH-VID-03',
    slug: 'makbaytech-advanced-promotional-video',
    categorySlug: 'professional-video-editing',
    name: 'Advanced Promotional Video (1–3 min)',
    priceBdt: 2500,
    priceDisplay: '৳2,500',
    included: 'Motion graphics, commercial color grading, music mixing, and branded promotional pacing',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },
  {
    sku: 'MAK-TECH-VID-04',
    slug: 'makbaytech-corporate-business-video',
    categorySlug: 'professional-video-editing',
    name: 'Corporate / Business Video (3–5 min)',
    priceBdt: 4000,
    priceDisplay: '৳4,000',
    included: 'Company profile editing, lower thirds, voiceover cleanup, and 4K corporate master',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },
  {
    sku: 'MAK-TECH-VID-05',
    slug: 'makbaytech-youtube-video-editing-5-10-min',
    categorySlug: 'professional-video-editing',
    name: 'YouTube Video Editing (5–10 min)',
    priceBdt: 3000,
    priceDisplay: '৳3,000',
    included: 'Storyline pacing, B-roll integration, subscribe callouts, and color polish',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },
  {
    sku: 'MAK-TECH-VID-06',
    slug: 'makbaytech-premium-youtube-video-10-20-min',
    categorySlug: 'professional-video-editing',
    name: 'Premium YouTube Video (10–20 min)',
    priceBdt: 5000,
    priceDisplay: '৳5,000',
    included: 'Long-form storytelling, advanced motion graphics, color grading, and sound design',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },
  {
    sku: 'MAK-TECH-VID-07',
    slug: 'makbaytech-product-advertisement-video',
    categorySlug: 'professional-video-editing',
    name: 'Product Advertisement Video',
    priceBdt: 3500,
    priceDisplay: '৳3,500',
    included: 'High-conversion ad cut, feature callouts, product highlight grading, and CTA end-card',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },
  {
    sku: 'MAK-TECH-VID-08',
    slug: 'makbaytech-intro-outro-animation',
    categorySlug: 'professional-video-editing',
    name: 'Intro & Outro Animation',
    priceBdt: 1500,
    priceDisplay: '৳1,500',
    included: 'Custom animated logo opener & branded end-screen outro for YouTube or business videos',
    imageUrl: MAKBAYTECH_IMAGES.videoService,
  },

  // 5. Monthly Social Media Content & Management
  {
    sku: 'MAK-TECH-SOC-01',
    slug: 'makbaytech-monthly-basic-channel',
    categorySlug: 'monthly-social-media',
    name: 'Monthly Basic Channel',
    priceBdt: 3000,
    priceDisplay: '৳3,000',
    included: 'Channel creation, profile picture, channel description',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
  },
  {
    sku: 'MAK-TECH-SOC-02',
    slug: 'makbaytech-monthly-professional-channel',
    categorySlug: 'monthly-social-media',
    name: 'Monthly Professional Channel',
    priceBdt: 5000,
    priceDisplay: '৳5,000',
    included: 'Custom banner, logo, channel description, links, playlists, 3 thumbnails',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
  },
  {
    sku: 'MAK-TECH-SOC-03',
    slug: 'makbaytech-monthly-premium-channel',
    categorySlug: 'monthly-social-media',
    name: 'Monthly Premium Channel',
    priceBdt: 8000,
    priceDisplay: '৳8,000',
    included: 'Complete channel branding, SEO-friendly setup, 5 thumbnails, channel trailer editing up to 60 seconds',
    imageUrl: MAKBAYTECH_IMAGES.facebookService,
  },
];

export function formatMakBayTechPriceListForAI(): string {
  const grouped = MAKBAYTECH_CATEGORIES.map((cat) => {
    const items = MAKBAYTECH_PACKAGES.filter((p) => p.categorySlug === cat.slug);
    const lines = items
      .map((item) => `  - ${item.name}: ${item.priceDisplay} (${item.included}) [SKU: ${item.sku}]`)
      .join('\n');
    return `${cat.number}. ${cat.name}:\n${lines}`;
  });
  return `MAKBAYTECH – Digital Services & Price List (Professional Digital Solutions | Website • Social Media • Video Production — Shop at /makbaytech-shop | Hub at /makbaytech):\n${grouped.join('\n')}`;
}
