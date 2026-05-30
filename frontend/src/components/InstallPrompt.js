import { useState, useEffect } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "pwa-install-dismissed";

const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches
      || window.navigator.standalone === true;
    
    setIsIOS(isIOSDevice && !isStandalone);

    // Check if already dismissed recently
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (dismissed) {
      const dismissedDate = new Date(dismissed);
      const daysSince = (Date.now() - dismissedDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 7) return; // wait 7 days before re-showing
    }

    // Show iOS install hint after delay
    if (isIOSDevice && !isStandalone) {
      const timer = setTimeout(() => setShowPrompt(true), 3000);
      return () => clearTimeout(timer);
    }

    // Listen for Android/Chrome install prompt
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };
    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 lg:left-auto lg:right-4 lg:w-96 z-[90] rounded-xl shadow-lg p-4 border"
      style={{ backgroundColor: '#FFFFFF', borderColor: '#2C5E4E' }}
      data-testid="install-prompt"
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: '#2C5E4E' }}
        >
          <Download className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1">
          <div className="font-semibold text-sm mb-1" style={{ color: '#2A2A2A' }}>
            Installer l'application
          </div>
          {isIOS ? (
            <div className="text-xs mb-3" style={{ color: '#6B6A65' }}>
              Touchez <span className="font-bold">Partager</span> ⎙ puis <span className="font-bold">"Sur l'écran d'accueil"</span> pour installer cette app.
            </div>
          ) : (
            <div className="text-xs mb-3" style={{ color: '#6B6A65' }}>
              Installez l'app sur votre écran d'accueil pour un accès rapide quotidien.
            </div>
          )}
          <div className="flex gap-2">
            {!isIOS && (
              <Button
                data-testid="install-btn"
                onClick={handleInstall}
                size="sm"
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
              >
                Installer
              </Button>
            )}
            <Button
              data-testid="dismiss-install-btn"
              onClick={handleDismiss}
              size="sm"
              variant="ghost"
              style={{ color: '#6B6A65' }}
            >
              Plus tard
            </Button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 hover:opacity-70"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" style={{ color: '#6B6A65' }} />
        </button>
      </div>
    </div>
  );
};

export default InstallPrompt;
