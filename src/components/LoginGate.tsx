import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";
import Logo from "./Logo";
import { GoogleMark } from "./UserMenu";
import { useAuth } from "../auth";
import { applyTheme, loadTheme } from "../themes";

/** Leave #/app without a reload so the landing page takes over. */
function goHome() {
  history.replaceState(null, "", window.location.pathname + window.location.search);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/** Shown while Firebase restores an existing session — avoids a login flash. */
export function StudioSplash() {
  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center gap-4">
      <div className="animate-pulse">
        <Logo size={44} />
      </div>
      <span className="flex items-center gap-2 text-[12px] font-semibold text-dim">
        <Loader2 size={13} className="animate-spin" />
        Restoring your session…
      </span>
    </div>
  );
}

/**
 * Studio access screen. The dashboard only renders once a Google account is
 * signed in; this is what someone sees at #/app before that.
 */
export default function LoginGate() {
  const { configured, error, signIn } = useAuth();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applyTheme(loadTheme());
  }, []);

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await signIn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[400px] glass glass-sheen border border-linelight rounded-[22px] p-7 shadow-[0_24px_60px_var(--clay-drop)] toast-pop">
        <div className="flex items-center gap-2.5">
          <Logo size={34} />
          <div className="flex flex-col leading-none">
            <span className="text-[16px] font-bold tracking-[-0.3px] text-ink-strong">PixStudio</span>
            <span className="text-[9px] tracking-[0.18em] text-faint mt-1 uppercase">Studio access</span>
          </div>
        </div>

        <h1 className="mt-6 text-[22px] font-bold leading-tight tracking-[-0.4px] text-ink-strong">
          Sign in to open the studio
        </h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-dim">
          One Google account unlocks the editor, layers, batch export and every theme. Your photos
          still never leave this device.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-[var(--clay-face-b)] px-3 py-2.5"
          >
            <AlertCircle size={13} className="text-[#ff3b30] mt-0.5 shrink-0" />
            <p className="text-[11px] leading-snug text-dim">{error}</p>
          </div>
        )}

        {configured ? (
          <button
            onClick={() => void handleSignIn()}
            disabled={busy}
            className="btn-accent mt-6 w-full h-11 rounded-[14px] flex items-center justify-center gap-2.5 text-[13px] font-bold text-white disabled:opacity-70"
          >
            {busy ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Signing in…
              </>
            ) : (
              <>
                <GoogleMark size={16} />
                Continue with Google
              </>
            )}
          </button>
        ) : (
          <div className="mt-6 rounded-xl border border-line bg-[var(--clay-face-b)] px-3 py-2.5">
            <p className="text-[11px] leading-snug text-dim">
              Sign-in is unavailable because Firebase is not configured. Add the{" "}
              <code className="text-[10.5px] font-semibold text-accent">VITE_FIREBASE_*</code> keys to{" "}
              <code className="text-[10.5px] font-semibold text-accent">.env.local</code> and restart
              the dev server.
            </p>
          </div>
        )}

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-faint">
          <Lock size={11} />
          Secured by Firebase Authentication
        </p>
      </div>

      <button
        onClick={goHome}
        className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-dim hover:text-accent transition-colors"
      >
        <ArrowLeft size={13} />
        Back to PixStudio
      </button>
    </div>
  );
}
