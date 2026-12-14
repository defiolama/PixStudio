import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import Landing from "./landing/Landing";
import LoginGate, { StudioSplash } from "./components/LoginGate";
import { AuthProvider, useAuth } from "./auth";

const APP_HASH = "#/app";
const view = () => (window.location.hash.startsWith(APP_HASH) ? "app" : "landing");

/**
 * Landing page is the front door; the full studio lives at #/app and is only
 * rendered for a signed-in account.
 */
function Root() {
  const [v, setV] = useState(view);
  const { user, loading } = useAuth();

  useEffect(() => {
    const onHash = () => setV(view());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (v !== "app") return <Landing />;
  if (loading) return <StudioSplash />;
  if (!user) return <LoginGate />;
  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <Root />
    </AuthProvider>
  </StrictMode>
);
