import {useEffect, useState} from 'react';

let deferredPrompt = null;
const installListeners = new Set();
const notifyInstall = () => {
  for (const fn of installListeners) {
    try { fn(!!deferredPrompt); } catch {}
  }
};

export function registerPwa() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    notifyInstall();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyInstall();
  });
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', {scope: '/'}).catch(() => {});
    }, {once: true});
  }
}

export async function promptPwaInstall() {
  if (!deferredPrompt) return {outcome: 'unavailable'};
  const prompt = deferredPrompt;
  deferredPrompt = null;
  notifyInstall();
  await prompt.prompt();
  const choice = await prompt.userChoice.catch(() => ({outcome: 'dismissed'}));
  return choice;
}

export function useInstallPrompt() {
  const [available, setAvailable] = useState(() => !!deferredPrompt);
  useEffect(() => {
    installListeners.add(setAvailable);
    setAvailable(!!deferredPrompt);
    return () => installListeners.delete(setAvailable);
  }, []);
  return {available, install: promptPwaInstall};
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}
