# Forma

Mobile-first workout tracker and planner. Install it on your phone and use it offline. Your data stays on your device.

**Live app:** https://flazeglaze.github.io/forma/

## Install on your phone

1. Open the live link in Chrome (Android) or Safari (iPhone). Do not use an in-app browser.
2. Android: tap the menu (three dots) and choose **Install app** or **Add to Home screen**.
3. iPhone: tap **Share** and choose **Add to Home Screen**.
4. Open Forma from the new home screen icon. It opens fullscreen and works offline after the first load.

Your data stays on the phone. To move it to another device, use **Export backup** on the old device and **Import backup** on the new one.

## Updates

The app deploys from the `main` branch with GitHub Actions (`.github/workflows/deploy.yml`). Each push to `main` installs dependencies, builds the app, and publishes `dist` to GitHub Pages.

To get a new version on your phone:

1. Open the app online. It checks for a new version when it opens, each time you switch back to it, and every 30 minutes while it stays open. The new version downloads in the background.
2. When the **New version ready** notice appears, tap it. The app reloads with the new version.
3. If no notice appears, close all Forma tabs and open the app again. The new version then starts.

If the network drops while the new version downloads, open the app online again later. The update then finishes on a later try.
