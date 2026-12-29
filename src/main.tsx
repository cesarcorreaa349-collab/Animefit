import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

declare const __APP_BUILD_ID__: string;

const AUTO_RELOAD_STORAGE_KEY = 'animefit_last_auto_reload_at';
const AUTO_RELOAD_COOLDOWN_MS = 30_000;
const UPDATE_CHECK_THROTTLE_MS = 60_000;
const UPDATE_POLL_INTERVAL_MS = 10 * 60 * 1000;

let reloadingForUpdate = false;
let lastUpdateCheckAt = 0;
let activeSwRegistration: ServiceWorkerRegistration | undefined;

const hadController =
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  Boolean(navigator.serviceWorker.controller);

function canAutoReload(): boolean {
  try {
    const raw = window.sessionStorage.getItem(AUTO_RELOAD_STORAGE_KEY);
    if (!raw) return true;
    const lastTs = Number(raw);
    if (!Number.isFinite(lastTs)) return true;
    return Date.now() - lastTs > AUTO_RELOAD_COOLDOWN_MS;
  } catch {
    return true;
  }
}

function markAutoReload(): void {
  try {
    window.sessionStorage.setItem(AUTO_RELOAD_STORAGE_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

function activateWaitingWorker(registration?: ServiceWorkerRegistration): void {
  const waiting = registration?.waiting;
  if (waiting) {
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }
}

async function clearAppShellPrecaches(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith('animefit-precache-'))
        .map((k) => caches.delete(k))
    );
  } catch {
    // ignore cache cleanup errors
  }
}

async function performAutoUpdate(
  registration?: ServiceWorkerRegistration
): Promise<void> {
  if (reloadingForUpdate || !canAutoReload()) return;
  reloadingForUpdate = true;
  markAutoReload();

  activateWaitingWorker(registration);
  await clearAppShellPrecaches();
  if (registration) {
    try {
      await Promise.race([
        registration.update().catch(() => {}),
        new Promise((resolve) => window.setTimeout(resolve, 2500)),
      ]);
    } catch {
      // continue reload even if update check stalls
    }
  }
  window.location.reload();
}

async function checkServerBuildVersion(
  registration?: ServiceWorkerRegistration
): Promise<void> {
  if (!import.meta.env.PROD || reloadingForUpdate) return;
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return;
    const data = (await res.json()) as { buildId?: unknown };
    if (
      typeof data?.buildId === 'string' &&
      data.buildId.length > 0 &&
      typeof __APP_BUILD_ID__ === 'string' &&
      data.buildId !== __APP_BUILD_ID__
    ) {
      await performAutoUpdate(registration);
    }
  } catch {
    // offline or transient network error — keep running cached app
  }
}

function checkForUpdatesNow(force = false): void {
  const now = Date.now();
  if (!force && now - lastUpdateCheckAt < UPDATE_CHECK_THROTTLE_MS) return;
  lastUpdateCheckAt = now;

  if (activeSwRegistration) {
    activateWaitingWorker(activeSwRegistration);
    activeSwRegistration.update().catch(() => {});
  }
  void checkServerBuildVersion(activeSwRegistration);
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloadingForUpdate || !canAutoReload()) return;
    reloadingForUpdate = true;
    markAutoReload();
    window.location.reload();
  });
}

if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForUpdatesNow();
    }
  });
  window.addEventListener('focus', () => checkForUpdatesNow());
  window.addEventListener('online', () => checkForUpdatesNow(true));
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      checkForUpdatesNow(true);
    }
  });
  window.setInterval(() => checkForUpdatesNow(true), UPDATE_POLL_INTERVAL_MS);
  // Check immediately on entry even before SW registration resolves
  void checkServerBuildVersion();
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    activeSwRegistration = registration;

    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (
          installing.state === 'installed' &&
          navigator.serviceWorker.controller
        ) {
          activateWaitingWorker(registration);
        }
      });
    });

    // Check immediately when entering the app
    checkForUpdatesNow(true);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
