import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronDown, Loader2, LogOut, X } from "lucide-react";
import { useAuth } from "../auth";
import { cn } from "../utils/cn";

/** Google "G" mark — lucide has no brand icons. */
export function GoogleMark({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M17.64 9.2045c0-.6381-.0573-1.2518-.1636-1.8409H9v3.4814h4.8436c-.2086 1.125-.8427 2.0782-1.7959 2.7164v2.2581h2.9087c1.7018-1.5668 2.6836-3.874 2.6836-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.4673-.806 5.9564-2.1805l-2.9087-2.2581c-.8059.54-1.8368.859-3.0477.859-2.344 0-4.3282-1.5831-5.036-3.7104H.9574v2.3318C2.4382 15.9832 5.4818 18 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71c-.18-.54-.2822-1.1168-.2822-1.71s.1023-1.17.2823-1.71V4.9582H.9573A8.9965 8.9965 0 0 0 0 9c0 1.4523.3477 2.8268.9573 4.0418L3.964 10.71z"
      />
      <path
        fill="#EA4335"
        d="M9 3.5795c1.3214 0 2.5077.4541 3.4405 1.346l2.5813-2.5814C13.4636.8918 11.4264 0 9 0 5.4818 0 2.4382 2.0168.9573 4.9582L3.964 7.29C4.6718 5.1627 6.656 3.5795 9 3.5795z"
      />
    </svg>
  );
}

function initials(name: string | null, email: string | null) {
  const base = name?.trim() || email?.split("@")[0] || "?";
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || base[0]!.toUpperCase();
}

/**
 * Google sign-in / account menu. Signed out it shows a "Continue with Google"
 * chip; signed in it shows the account avatar plus a small dropdown.
 */
export default function UserMenu({ className }: { className?: string }) {
  const { user, loading, configured, displayName, email, photoURL, error, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setDismissed(true);
      }
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const showError = error && !dismissed;

  return (
    <div ref={ref} className={cn("relative flex items-center", className)}>
      {loading ? (
        <span className="h-7 px-2.5 rounded-[10px] clay clay-sm flex items-center justify-center text-dim">
          <Loader2 size={13} className="animate-spin" />
        </span>
      ) : user ? (
        <button
          onClick={() => setOpen((o) => !o)}
          title={email ?? "Account"}
          aria-label="Account menu"
          className="h-7 pl-0.5 pr-1.5 rounded-full clay clay-sm flex items-center gap-1"
        >
          {photoURL ? (
            <img
              src={photoURL}
              alt={displayName ?? "Profile"}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover border border-line"
            />
          ) : (
            <span className="w-6 h-6 rounded-full bg-accent/15 text-accent text-[10px] font-bold flex items-center justify-center border border-line">
              {initials(displayName, email)}
            </span>
          )}
          <ChevronDown
            size={11}
            className={cn("text-dim transition-transform duration-200", open && "rotate-180")}
          />
        </button>
      ) : (
        <button
          onClick={() => {
            setDismissed(false);
            void signIn();
          }}
          title={configured ? "Sign in with Google" : "Firebase is not configured yet"}
          className="h-7 px-2.5 rounded-[10px] clay clay-sm flex items-center gap-1.5 text-[11px] font-semibold text-dim hover:text-accent whitespace-nowrap"
        >
          <GoogleMark />
          <span className="hidden sm:inline">Continue</span> with Google
        </button>
      )}

      {open && user && (
        <div className="absolute top-[34px] right-0 w-[220px] glass glass-sheen border border-linelight rounded-xl shadow-[0_16px_40px_var(--clay-drop)] p-1 z-[130] toast-pop">
          <div className="px-2 py-2">
            <p className="text-[11.5px] font-bold text-ink-strong leading-tight truncate">
              {displayName ?? "Signed in"}
            </p>
            {email && (
              <p className="text-[9.5px] text-faint leading-tight truncate mt-0.5">{email}</p>
            )}
          </div>
          <div className="h-px bg-line mx-1" />
          <button
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="mt-1 w-full px-2 py-1.5 rounded-lg flex items-center gap-2 text-[11px] font-medium text-dim hover:text-accent hover:bg-accent/10 transition-colors"
          >
            <LogOut size={12} />
            Sign out
          </button>
        </div>
      )}

      {showError && (
        <div className="absolute top-[36px] right-0 w-[250px] rounded-xl border border-line bg-[var(--clay-face-a)] shadow-[0_16px_40px_var(--clay-drop)] p-2.5 z-[130] toast-pop">
          <div className="flex items-start gap-1.5">
            <AlertCircle size={12} className="text-[#ff3b30] mt-0.5 shrink-0" />
            <p className="flex-1 text-[10.5px] leading-snug text-dim">{error}</p>
            <button
              onClick={() => setDismissed(true)}
              aria-label="Dismiss"
              className="text-faint hover:text-accent"
            >
              <X size={11} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
