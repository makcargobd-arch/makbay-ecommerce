import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Capture beforeinstallprompt globally as early as possible so navigating to /app never misses it.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    (window as unknown as { __makbayDeferredPrompt?: Event }).__makbayDeferredPrompt = e;
    window.dispatchEvent(new CustomEvent('makbay-pwa-prompt-ready'));
  });
}

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
