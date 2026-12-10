import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/mukta/latin-400.css';
import '@fontsource/mukta/latin-600.css';
import './styles/app.css';
import App from './App.jsx';
import { registerSW } from 'virtual:pwa-register';

// Offline copy of the app. When a new version is deployed, it downloads in the
// background and the page reloads into it (the current screen is kept).
// Installed apps are often resumed rather than reopened, so also check for a
// new version whenever the app comes back to the screen, and every 30 minutes.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    const check = () => navigator.onLine && reg.update().catch(() => {});
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  }
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
