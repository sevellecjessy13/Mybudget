import { useState, useEffect } from "react";
import { Bell, BellOff, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";

const PERMISSION_KEY = "notification-reminder-enabled";
const LAST_CHECK_KEY = "last-reminder-check";

/**
 * Schedule a monthly reminder using the Notification API.
 * Strategy: check daily if we're at the end of the month, and trigger a notification.
 */
const scheduleNextCheck = () => {
  // Check every time the app is opened if a reminder should be triggered
  const lastCheck = localStorage.getItem(LAST_CHECK_KEY);
  const today = new Date();
  const dayOfMonth = today.getDate();
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

  // Trigger reminder on last 3 days of month
  if (dayOfMonth >= lastDayOfMonth - 2) {
    const todayKey = today.toISOString().split("T")[0];
    if (lastCheck !== todayKey) {
      if (Notification.permission === "granted") {
        const monthName = today.toLocaleDateString("fr-FR", { month: "long" });
        new Notification("Suivi Financier", {
          body: `Pensez à saisir votre épargne réelle pour ${monthName} !`,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: "monthly-reminder",
          requireInteraction: false,
        });
        localStorage.setItem(LAST_CHECK_KEY, todayKey);
      }
    }
  }
};

const NotificationSettings = () => {
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "denied"
  );
  const [enabled, setEnabled] = useState(
    localStorage.getItem(PERMISSION_KEY) === "true"
  );
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (typeof Notification === "undefined") {
      setSupported(false);
      return;
    }
    // Run check on mount
    if (enabled && Notification.permission === "granted") {
      scheduleNextCheck();
    }
  }, [enabled]);

  const handleEnable = async () => {
    if (!("Notification" in window)) {
      toast.error("Votre navigateur ne supporte pas les notifications");
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === "granted") {
        localStorage.setItem(PERMISSION_KEY, "true");
        setEnabled(true);
        toast.success("Rappels activés ! Vous serez notifié en fin de mois.");
        // Show a test notification
        new Notification("Rappels activés", {
          body: "Vous recevrez un rappel en fin de mois pour saisir votre épargne réelle.",
          icon: "/icons/icon-192.png",
        });
        setOpen(false);
      } else if (result === "denied") {
        toast.error("Permission refusée. Activez les notifications dans les paramètres de votre navigateur.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l'activation des notifications");
    }
  };

  const handleDisable = () => {
    localStorage.setItem(PERMISSION_KEY, "false");
    setEnabled(false);
    toast.success("Rappels désactivés");
    setOpen(false);
  };

  if (!supported) return null;

  const isActive = enabled && permission === "granted";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-3 px-4 py-3 rounded-lg transition-all w-full"
        style={{
          backgroundColor: 'transparent',
          color: '#6B6A65',
        }}
        data-testid="notification-settings-btn"
      >
        {isActive ? (
          <Bell className="h-5 w-5" style={{ color: '#2C5E4E' }} />
        ) : (
          <BellOff className="h-5 w-5" />
        )}
        <span className="flex-1 text-left">Rappels</span>
        {isActive && (
          <Check className="h-4 w-4" style={{ color: '#2C5E4E' }} />
        )}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E0D8' }}>
          <DialogHeader>
            <DialogTitle style={{ color: '#2A2A2A' }} className="flex items-center gap-2">
              <Bell className="h-5 w-5" style={{ color: '#2C5E4E' }} />
              Rappels de fin de mois
            </DialogTitle>
            <DialogDescription style={{ color: '#6B6A65' }}>
              Recevez une notification les derniers jours du mois pour ne pas oublier de saisir votre épargne réelle.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div
              className="p-4 rounded-lg"
              style={{ backgroundColor: '#F2EFE9' }}
            >
              <div className="text-sm font-medium mb-2" style={{ color: '#2A2A2A' }}>
                Comment ça marche ?
              </div>
              <ul className="text-xs space-y-1" style={{ color: '#6B6A65' }}>
                <li>• Notification les 3 derniers jours de chaque mois</li>
                <li>• Rappel pour saisir votre épargne réelle</li>
                <li>• Fonctionne en arrière-plan si l'app est installée</li>
              </ul>
            </div>

            {permission === "denied" && (
              <div
                className="p-3 rounded-lg text-xs"
                style={{ backgroundColor: '#FEF2F2', color: '#B91C1C' }}
              >
                ⚠️ Les notifications ont été refusées. Vous devez les autoriser dans les paramètres de votre navigateur.
              </div>
            )}

            {isActive ? (
              <div className="flex flex-col gap-2">
                <div
                  className="flex items-center gap-2 p-3 rounded-lg"
                  style={{ backgroundColor: '#F0F4F2', color: '#2C5E4E' }}
                >
                  <Check className="h-4 w-4" />
                  <span className="text-sm font-medium">Rappels activés</span>
                </div>
                <Button
                  data-testid="disable-notifications-btn"
                  onClick={handleDisable}
                  variant="outline"
                  style={{ backgroundColor: '#F2EFE9', color: '#2A2A2A', borderColor: '#E5E0D8' }}
                >
                  Désactiver les rappels
                </Button>
              </div>
            ) : (
              <Button
                data-testid="enable-notifications-btn"
                onClick={handleEnable}
                disabled={permission === "denied"}
                style={{ backgroundColor: '#2C5E4E', color: '#FFFFFF' }}
                className="w-full"
              >
                <Bell className="h-4 w-4 mr-2" />
                Activer les rappels
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default NotificationSettings;
