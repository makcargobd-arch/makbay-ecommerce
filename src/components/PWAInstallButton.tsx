import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Smartphone, Share, PlusSquare, X, WifiOff } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { useStore } from '../context/StoreContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'prominent' | 'mobile-drawer';
  showAppHubFallback?: boolean;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  showAppHubFallback = false,
  onAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { settings, t } = useStore();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseClass =
    variant === 'prominent'
      ? 'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap'
      : variant === 'mobile-drawer'
      ? 'w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors'
      : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={async () => {
          await install();
          onAction?.();
        }}
        className={baseClass}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{t('app.installBtn')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={baseClass}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{t('app.installIosBtn')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={settings.site_logo_url || '/pwa-192x192.png'}
                    alt={settings.site_logo_alt || 'MAK App'}
                    className="w-12 h-10 object-contain bg-white rounded-xl border border-slate-200 p-1"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{t('app.iosGuideTitle')}</h3>
                    <p className="text-xs text-slate-500">MakBay Mobile App (iPhone / iPad)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-2.5 text-sm text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <li className="flex items-start gap-2.5">
                  <Share className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>{t('app.iosStep1')}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>{t('app.iosStep2')}</span>
                </li>
              </ol>

              <div className="flex items-center gap-2">
                <Link
                  to="/app"
                  onClick={() => {
                    setShowIOSGuide(false);
                    onAction?.();
                  }}
                  className="flex-1 text-center py-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t('app.openDownloadCenter')}
                </Link>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex-1 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  {t('common.clear')}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  if (showAppHubFallback) {
    return (
      <Link
        to="/app"
        onClick={onAction}
        className={baseClass}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        {variant === 'header' ? (
          <>
            <span className="hidden sm:inline">{t('app.getApp')}</span>
            <span className="sm:hidden">App</span>
          </>
        ) : (
          <span>{t('app.getApp')}</span>
        )}
      </Link>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useStore();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-amber-500"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t('app.offlineNotice')}</span>
    </div>
  );
};
