import { useEffect, useState } from 'react';
import { Check, Copy, Download, Pin, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showChromeGuide, setShowChromeGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!showIOSGuide && !showChromeGuide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIOSGuide(false);
        setShowChromeGuide(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showIOSGuide, showChromeGuide]);

  if (isInstalled) {
    return null;
  }

  const buttonClasses = `inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
    compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs'
  } ${className}`;

  const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = async () => {
    if (!siteUrl) return;
    try {
      await navigator.clipboard.writeText(siteUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = siteUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClasses}>
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={buttonClasses}>
          <Share className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 dark:bg-black/65 p-4 backdrop-blur-[1px]"
            onClick={() => setShowIOSGuide(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Install WorldPulse Atlas on iPhone or iPad"
          >
            <div
              className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Add to Home Screen
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Install WorldPulse Atlas for quick offline access on iPhone or iPad.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
                <li>
                  Tap the <span className="font-semibold text-slate-900 dark:text-slate-100">Share</span> icon in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">Add to Home Screen</span>.
                </li>
                <li>
                  Tap <span className="font-semibold text-slate-900 dark:text-slate-100">Add</span> to finish.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-md bg-slate-900 dark:bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowChromeGuide(true)}
        className={buttonClasses}
        title="Bookmark or open WorldPulse Atlas when Chrome starts"
      >
        <Pin className="w-3.5 h-3.5" />
        <span>Pin to Chrome</span>
      </button>

      {showChromeGuide && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 dark:bg-black/65 p-4 backdrop-blur-[1px]"
          onClick={() => setShowChromeGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pin WorldPulse Atlas in Chrome"
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Keep WorldPulse One Click Away
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Open this atlas instantly whenever you launch Chrome.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowChromeGuide(false)}
                aria-label="Close Chrome pin guide"
                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">Quick Bookmark or Install:</span>{' '}
                Press <kbd className="px-1.5 py-0.5 text-xs font-mono bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded">Ctrl+D</kbd>{' '}
                (or <kbd className="px-1.5 py-0.5 text-xs font-mono bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded">Cmd+D</kbd>)
                or click the Install icon in Chrome&apos;s address bar.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-slate-100">Auto-open on Chrome startup:</span>{' '}
                Go to Chrome{' '}
                <span className="font-medium text-slate-900 dark:text-slate-100">Settings → On startup → Open a specific page</span>{' '}
                and paste this link.
              </li>
            </ol>

            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate flex-1">
                {siteUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowChromeGuide(false)}
              className="w-full rounded-md bg-slate-900 dark:bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
