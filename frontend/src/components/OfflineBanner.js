import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

const OfflineBanner = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[100] py-2 px-4 flex items-center justify-center gap-2 text-sm"
      style={{ backgroundColor: '#D97757', color: '#FFFFFF' }}
      data-testid="offline-banner"
    >
      <WifiOff className="h-4 w-4" />
      <span>Mode hors ligne · Vos données restent consultables</span>
    </div>
  );
};

export default OfflineBanner;
