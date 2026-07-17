"use client";

import { useState, useEffect } from "react";
import { InfoCircle } from "iconoir-react";

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOnline(window.navigator.onLine);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) {
    return null;
  }

  return (
    <div
      className="bg-danger text-foreground px-4 py-2 text-center text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 z-50 sticky top-0"
    >
      <InfoCircle className="size-4 animate-pulse" />
      Connection lost. You are currently offline. Working in read-only mode.
    </div>
  );
}
