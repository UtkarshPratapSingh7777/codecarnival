import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const NotificationBanner = ({ message, type = 'error', onClose }) => {
  useEffect(() => {
    if (!message) return undefined;

    const timer = window.setTimeout(() => {
      onClose?.();
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  const styles = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    error: 'border-red-200 bg-red-50 text-red-700',
    info: 'border-sky-200 bg-sky-50 text-sky-700',
  };

  const icons = {
    success: <CheckCircle2 className="h-5 w-5" />,
    error: <AlertCircle className="h-5 w-5" />,
    info: <Info className="h-5 w-5" />,
  };

  return (
    <div className={`fixed right-4 top-4 z-[120] flex max-w-md items-start gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur ${styles[type] || styles.error}`}>
      <div className="mt-0.5">{icons[type] || icons.error}</div>
      <div className="flex-1 text-sm font-medium">{message}</div>
      <button
        type="button"
        onClick={onClose}
        className="rounded-full p-1 transition hover:bg-black/5"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export default NotificationBanner;
