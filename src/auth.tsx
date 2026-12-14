import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth, firebaseConfigured, googleProvider } from "./firebase";

interface AuthContextValue {
  user: User | null;
  /** true while the initial session is being restored */
  loading: boolean;
  /** false when the VITE_FIREBASE_* env vars are missing */
  configured: boolean;
  /** URL + display name of the signed-in account */
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function describeAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorised in Firebase. Add it under Authentication → Settings → Authorized domains.";
    case "auth/operation-not-allowed":
      return "Google sign-in is disabled. Enable it under Firebase Authentication → Sign-in method.";
    case "auth/configuration-not-found":
      return "This Firebase project has no Authentication set up yet. Open the Firebase console → Authentication → Get started, then try again.";
    case "auth/api-key-not-valid":
    case "auth/invalid-api-key":
      return "The Firebase API key is invalid. Check the VITE_FIREBASE_* values in .env.local.";
    case "auth/network-request-failed":
      return "Network error — check your connection and try again.";
    default:
      return (
        (err as Error)?.message?.replace(/^Firebase: /, "") ??
        "Sign-in failed. Please try again."
      );
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(firebaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(
      auth,
      (u) => {
        setUser(u);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(describeAuthError(err));
        setLoading(false);
      }
    );
  }, []);

  const signIn = useCallback(async () => {
    if (!auth || !googleProvider) {
      setError(
        "Firebase is not configured yet. Add the VITE_FIREBASE_* keys to .env.local and restart the dev server."
      );
      return;
    }
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(describeAuthError(err));
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!auth) return;
    setError(null);
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      setError(describeAuthError(err));
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured: firebaseConfigured,
      displayName: user?.displayName ?? null,
      email: user?.email ?? null,
      photoURL: user?.photoURL ?? null,
      error,
      signIn,
      signOut,
    }),
    [user, loading, error, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
