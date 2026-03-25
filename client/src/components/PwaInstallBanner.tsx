import { usePwaInstall } from "@/hooks/use-pwa-install";
import { X, Share, Plus } from "lucide-react";

const D = (props: React.HTMLAttributes<HTMLSpanElement>) => (
  <span {...props} style={{ fontFamily: "var(--font-display)", ...props.style }} />
);

export function PwaInstallBanner() {
  const { showBanner, install, dismiss, isIos, canInstall } = usePwaInstall();

  if (!showBanner) return null;

  return (
    <div
      className="fixed bottom-[72px] left-0 right-0 z-50 px-4 pb-1"
      style={{ paddingBottom: "max(4px, env(safe-area-inset-bottom))" }}
      data-testid="pwa-install-banner"
    >
      <div
        className="rounded-2xl px-4 py-3.5 shadow-xl flex items-start gap-3"
        style={{ background: "#059467" }}
      >
        {/* App icon */}
        <img
          src="/logo-192.png"
          alt="Cleanny"
          className="w-11 h-11 rounded-xl shrink-0 mt-0.5"
        />

        {/* Text */}
        <div className="flex-1 min-w-0">
          <D className="text-white font-bold text-sm block leading-snug">
            Add Cleanny to your home screen
          </D>
          {isIos ? (
            <p className="text-white/80 text-xs mt-0.5 leading-snug">
              Tap <Share className="w-3 h-3 inline mx-0.5 -mt-0.5" /> then{" "}
              <strong className="text-white">Add to Home Screen</strong>
            </p>
          ) : (
            <p className="text-white/80 text-xs mt-0.5 leading-snug">
              Install for a faster, app-like experience
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0 mt-0.5">
          {canInstall && (
            <button
              onClick={install}
              className="flex items-center gap-1 bg-white rounded-xl px-3 py-1.5 text-xs font-bold"
              style={{ color: "#059467" }}
              data-testid="button-install-app"
            >
              <Plus className="w-3.5 h-3.5" />
              Install
            </button>
          )}
          <button
            onClick={dismiss}
            className="w-7 h-7 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.15)" }}
            data-testid="button-dismiss-install"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
