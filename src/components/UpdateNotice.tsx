import { RefreshCw } from 'lucide-react';

interface UpdateNoticeProps {
  applying: boolean;
  onReload: () => void;
}

/** Tappable notice that applies a waiting app update and reloads the page. */
export function UpdateNotice({ applying, onReload }: UpdateNoticeProps) {
  return (
    <button
      type="button"
      className="update-notice"
      onClick={onReload}
      disabled={applying}
      aria-live="polite"
    >
      <span className="update-notice-icon" aria-hidden="true">
        <RefreshCw size={15} strokeWidth={2.6} />
      </span>
      <span className="update-notice-copy">
        <strong>{applying ? 'Updating…' : 'New version ready'}</strong>
        <span>{applying ? 'Reloading the app.' : 'Tap to reload and get the update.'}</span>
      </span>
    </button>
  );
}
