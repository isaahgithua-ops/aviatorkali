
'use client';

import { useEffect, useState } from 'react';

export function PredatorInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Detect Android
    setIsAndroid(/android/i.test(navigator.userAgent));
    setIsStandalone(window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as any).standalone));

    // Show the shortcut banner on every dashboard entry (new page load/session).
    setShowInstallBanner(true);
    setShowHelp(false);

    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silently fail
      });
    }

    // PWA install prompt handler
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setShowInstallBanner(false);
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowHelp(true);
      return;
    }
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      setShowInstallBanner(false);
    }
  };

  if (!showInstallBanner || !isAndroid || isStandalone) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 bg-gradient-to-r from-[#ff0058] to-[#ff4d6d] px-4 py-3 sm:px-6 shadow-lg">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/icons/predator-icon.svg" alt="Predator app icon" className="h-9 w-9 rounded-lg border border-white/25 bg-white/10 p-1" />
          <div className="flex-1">
            <div className="text-sm font-bold text-white">Install Predator App</div>
            <div className="text-xs text-white/80">Install shortcut to access Predator instantly after login</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleInstall}
            className="px-4 py-2 rounded-lg bg-white text-sm font-bold text-[#ff0058] hover:bg-white/90 transition"
          >
            Install
          </button>
          <button
            onClick={() => setShowInstallBanner(false)}
            className="px-3 py-2 text-white/80 hover:text-white"
          >
            ✕
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="mt-2 rounded-lg bg-black/25 px-3 py-2 text-xs text-white/90">
          If install popup does not open: tap Chrome menu (⋮) and choose <span className="font-semibold">Add to Home screen</span> or <span className="font-semibold">Install app</span>.
        </div>
      )}
    </div>
  );
}
