import { useCallback, useEffect, useRef, useState } from 'react';

const UPDATE_MESSAGE = 'SKIP_WAITING';
const UPDATE_CHECK_MS = 30 * 60 * 1000;

/**
 * Registers the offline shell worker in production builds and reports when a
 * newer version is waiting. The worker never takes over an open page on its
 * own: the user taps the notice, the waiting worker activates, and the page
 * reloads once onto the new build.
 */
export function useAppUpdate() {
  const [updateReady, setUpdateReady] = useState(false);
  const [applying, setApplying] = useState(false);
  const reloading = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const container = navigator.serviceWorker;
    let cancelled = false;
    let registration: ServiceWorkerRegistration | null = null;

    // A worker that reaches "installed" while a controller already exists is
    // an update waiting for the user. The first install has no controller.
    const watchWorker = (worker: ServiceWorker | null | undefined) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (!cancelled && worker.state === 'installed' && container.controller) {
          setUpdateReady(true);
        }
      });
    };

    const onUpdateFound = () => watchWorker(registration?.installing);
    const onControllerChange = () => {
      if (reloading.current) window.location.reload();
    };

    const register = () => {
      container
        .register(new URL('./sw.js', document.baseURI).href)
        .then((reg) => {
          if (cancelled) return;
          registration = reg;
          if (reg.waiting) setUpdateReady(true);
          reg.addEventListener('updatefound', onUpdateFound);
          watchWorker(reg.installing);
        })
        .catch(() => {
          // The offline shell is optional; the app still loads online.
        });
    };

    const checkForUpdate = () => {
      if (!registration) return;
      registration
        .update()
        .then((reg) => {
          if (!cancelled && reg.waiting) setUpdateReady(true);
        })
        .catch(() => {
          // Offline or the check failed; the next try checks again.
        });
    };

    // Phone browsers keep an installed app alive in the background. Check
    // again on return, so a waiting update can show up without a reopen.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };

    // A long session that never leaves the foreground also needs checks, so
    // run one on a timer. Hidden pages skip it and check on return instead.
    const updateTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') checkForUpdate();
    }, UPDATE_CHECK_MS);

    container.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });

    return () => {
      cancelled = true;
      window.clearInterval(updateTimer);
      container.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('load', register);
      registration?.removeEventListener('updatefound', onUpdateFound);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (applying) return;
    setApplying(true);
    reloading.current = true;
    // Reload even if the worker never reports back, so the notice cannot stick.
    window.setTimeout(() => {
      if (reloading.current) window.location.reload();
    }, 3000);

    navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        const waiting = registration?.waiting;
        if (waiting) {
          waiting.postMessage({ type: UPDATE_MESSAGE });
          return;
        }
        if (navigator.serviceWorker.controller) {
          window.location.reload();
          return;
        }
        reloading.current = false;
        setApplying(false);
      })
      .catch(() => window.location.reload());
  }, [applying]);

  return { updateReady, applying, applyUpdate };
}
