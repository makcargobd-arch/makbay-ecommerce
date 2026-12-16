import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Smartphone,
  Laptop,
  Monitor,
  Download,
  Copy,
  Check,
  QrCode,
  Wifi,
  ShieldCheck,
  ExternalLink,
  Share,
  PlusSquare,
  Globe,
  Zap,
  Fish,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useStore } from '../context/StoreContext';

type DeviceTab = 'android' | 'ios' | 'windows' | 'mac';

export function AppDownloadPage() {
  const { settings, showToast, t } = useStore();
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<DeviceTab>(() => {
    if (platform === 'ios') return 'ios';
    if (platform === 'android') return 'android';
    if (platform === 'mac') return 'mac';
    return 'windows';
  });
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const liveAppUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'https://www.makbay.com';
  }, []);

  useEffect(() => {
    if (platform === 'ios') setActiveTab('ios');
    else if (platform === 'android') setActiveTab('android');
    else if (platform === 'mac') setActiveTab('mac');
    else if (platform === 'windows' || platform === 'linux') setActiveTab('windows');
  }, [platform]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(liveAppUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [liveAppUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveAppUrl);
      setCopied(true);
      showToast(t('app.linkCopied'));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast(liveAppUrl);
    }
  };

  const tabs: { id: DeviceTab; label: string; icon: typeof Smartphone }[] = [
    { id: 'android', label: 'Android', icon: Smartphone },
    { id: 'ios', label: 'iPhone / iPad', icon: Smartphone },
    { id: 'windows', label: 'Windows Laptop / PC', icon: Monitor },
    { id: 'mac', label: 'Mac / Linux', icon: Laptop },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-slate-900 text-white p-8 sm:p-10 border border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-700 shadow-lg shrink-0 flex items-center justify-center p-1.5 overflow-hidden">
              <img
                src={settings.site_logo_url || '/assets/aistudio/Glossy_MAK_Online_Shop_Logo_e1cd20dd.png'}
                alt={settings.site_logo_alt || 'MAK App Icon'}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                {settings.company_name || 'Mak International'} · {t('app.crossDeviceBadge')}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                {t('app.pageTitle')}
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            {t('app.pageSubtitle')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isInstalled ? (
              <div className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
                <Check className="w-4 h-4 shrink-0" />
                <span>{t('app.alreadyInstalled')}</span>
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{t('app.installNowBtn')}</span>
              </button>
            ) : (
              <a
                href="#device-install-guide"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg transition-colors"
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{t('app.followGuideBtn')}</span>
              </a>
            )}

            <a
              href="/api/download-app/launcher"
              download="MakBay-App-Launcher.html"
              onClick={() => showToast(t('app.launcherDownloaded'))}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{t('app.downloadLauncherBtn')}</span>
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-300">
            <div className="flex items-center gap-2 bg-slate-800/70 px-3 py-2.5 rounded-xl border border-slate-700/70">
              <Wifi className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{t('app.featureOffline')}</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/70 px-3 py-2.5 rounded-xl border border-slate-700/70">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t('app.featureSynced')}</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/70 px-3 py-2.5 rounded-xl border border-slate-700/70">
              <Globe className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{t('app.featureMultilingual')}</span>
            </div>
          </div>
        </div>

        {/* QR Code Card for Mobile Pairing */}
        <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">{t('app.qrTitle')}</h2>
              <p className="text-xs text-slate-500">{t('app.qrSubtitle')}</p>
            </div>
          </div>

          <div className="flex justify-center py-2">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR code to install MakBay Mobile App"
                className="w-44 h-44 rounded-xl border border-slate-200 p-2 bg-white"
              />
            ) : (
              <div className="w-44 h-44 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
                {t('common.loading')}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2">
            <input
              type="text"
              readOnly
              value={liveAppUrl}
              aria-label="MakBay App URL"
              className="flex-1 bg-transparent text-xs font-mono text-slate-700 px-2 focus:outline-none truncate"
            />
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t('app.copied') : t('app.copyLink')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Separate Download Packages Section */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900">{t('app.card1Title')}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{t('app.card1Desc')}</p>
          </div>
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
            >
              {t('app.installNowBtn')}
            </button>
          ) : (
            <a
              href="#device-install-guide"
              className="w-full text-center py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              {t('app.viewSteps')}
            </a>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Laptop className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900">{t('app.card2Title')}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{t('app.card2Desc')}</p>
          </div>
          <a
            href="/api/download-app/launcher"
            download="MakBay-App-Launcher.html"
            onClick={() => showToast(t('app.launcherDownloaded'))}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>MakBay-App-Launcher.html</span>
          </a>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Monitor className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900">{t('app.card3Title')}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{t('app.card3Desc')}</p>
          </div>
          <a
            href="/api/download-app/shortcut"
            download="MakBay.url"
            onClick={() => showToast(t('app.shortcutDownloaded'))}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>MakBay.url</span>
          </a>
        </div>
      </section>

      {/* Step-by-Step Device Installation Guide */}
      <section id="device-install-guide" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {t('app.guideHeading')}
          </h2>
          <p className="text-sm text-slate-600">{t('app.guideSubheading')}</p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'android' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 01</div>
              <div className="font-semibold text-slate-900">{t('app.androidStep1Title')}</div>
              <p className="text-slate-600">{t('app.androidStep1Desc')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 02</div>
              <div className="font-semibold text-slate-900">{t('app.androidStep2Title')}</div>
              <p className="text-slate-600">{t('app.androidStep2Desc')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 03</div>
              <div className="font-semibold text-slate-900">{t('app.androidStep3Title')}</div>
              <p className="text-slate-600">{t('app.androidStep3Desc')}</p>
            </div>
          </div>
        )}

        {activeTab === 'ios' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 01</div>
              <div className="font-semibold text-slate-900">Safari Browser</div>
              <p className="text-slate-600">{t('app.iosFullStep1')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700 flex items-center gap-1.5">
                STEP 02 <Share className="w-3.5 h-3.5" />
              </div>
              <div className="font-semibold text-slate-900">Share Menu</div>
              <p className="text-slate-600">{t('app.iosStep1')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700 flex items-center gap-1.5">
                STEP 03 <PlusSquare className="w-3.5 h-3.5" />
              </div>
              <div className="font-semibold text-slate-900">Add to Home Screen</div>
              <p className="text-slate-600">{t('app.iosStep2')}</p>
            </div>
          </div>
        )}

        {activeTab === 'windows' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 01</div>
              <div className="font-semibold text-slate-900">{t('app.winStep1Title')}</div>
              <p className="text-slate-600">{t('app.winStep1Desc')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 02</div>
              <div className="font-semibold text-slate-900">{t('app.winStep2Title')}</div>
              <p className="text-slate-600">{t('app.winStep2Desc')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 03</div>
              <div className="font-semibold text-slate-900">{t('app.winStep3Title')}</div>
              <p className="text-slate-600">{t('app.winStep3Desc')}</p>
            </div>
          </div>
        )}

        {activeTab === 'mac' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 01</div>
              <div className="font-semibold text-slate-900">{t('app.macStep1Title')}</div>
              <p className="text-slate-600">{t('app.macStep1Desc')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 02</div>
              <div className="font-semibold text-slate-900">{t('app.macStep2Title')}</div>
              <p className="text-slate-600">{t('app.macStep2Desc')}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-mono text-xs font-bold text-blue-700">STEP 03</div>
              <div className="font-semibold text-slate-900">{t('app.macStep3Title')}</div>
              <p className="text-slate-600">{t('app.macStep3Desc')}</p>
            </div>
          </div>
        )}

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            to="/mak-power-generator"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Zap className="w-3.5 h-3.5 text-amber-600" />
            <span>{t('nav.generators')} (5–400 kW)</span>
          </Link>
          <Link
            to="/mak-ornamental-fish-farm"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Fish className="w-3.5 h-3.5 text-sky-600" />
            <span>{t('nav.fishFarm')}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
