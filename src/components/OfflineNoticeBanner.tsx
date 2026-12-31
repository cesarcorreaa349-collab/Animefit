import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineNoticeBanner() {
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="px-3 py-1.5 rounded-xl af-card border border-amber-500/45 flex items-center justify-center gap-2 text-[11px] font-semibold text-amber-300 mx-auto my-1.5 max-w-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Sin conexión · tus cambios se guardan localmente</span>
    </div>
  );
}
