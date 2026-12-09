# Jiselle Atlas 3D

An interactive 3D atlas of blood, blood cells and body fluids for medical technologists. Every specimen is shown in its real tube or container, and again under the microscope with the cells, crystals and organisms you would report.

It is a static website that can also be **installed** as an app (Progressive Web App). After the first visit it works offline.

## Features

- 43 specimens and cells with 139 appearance variants (normal and abnormal)
- Microscope views: blood cells, RBC inclusions, the urine sediment atlas, stool parasites and wet mounts
- Stained-slide view for every blood cell: the cell as it looks on a Wright–Giemsa smear (or new methylene blue / brilliant cresyl blue for supravital stains), in a field of red cells. The cell quiz uses this view.
- Tap any part of a model to name it
- Quiz mode on 3D microscope views: name the cell, or name the body-fluid sample
- Glossary of 374 terms, each linked to its 3D model
- Installable on Android, iPhone/iPad and desktop, and works offline
- Android APK in `downloads/`

## Project structure

```
index.html               Page markup
manifest.webmanifest     App name, icons and colors used when installing
sw.js                    Service worker: offline cache
css/
  fonts.css              Self-hosted fonts
  base.css               Design tokens, reset, shared elements
  nav.css                Top bar, global search, install button and dialog
  explorer.css           Sidebar, title bar, 3D stage, lab card
  glossary.css           Paged glossary
  about.css              About page and footer
  quiz.css               Quiz mode
  android.css            Compact sizes for the installed phone app
js/
  boot.js                Runs before first paint (compact mode)
  app.js                 Entry point
  ui.js                  Pages, explorer, glossary, search and routing
  pwa.js                 Service worker registration and Install button
  quiz.js                Quiz mode (uses the explorer's 3D stage)
  data/specimens.js      Specimens, variants and reference values
  data/glossary.js       Glossary terms
  viewer/main.js         Renderer, scene building, picking, render loop
  viewer/materials.js    Shared materials and geometry helpers
  viewer/cells.js        Blood cells, red-cell shapes and inclusions
  viewer/smear.js        Stained-slide painter: Wright–Giemsa smear fields for blood cells
  viewer/micro.js        Crystals, casts, epithelial cells, organisms, parasites
  viewer/containers.js   Tubes, cups, blood bags, labels
vendor/three/            three.js r160 (MIT license)
assets/fonts/            Archivo and IBM Plex Sans (SIL Open Font License)
icons/                   App and maskable icons
downloads/               Android APK
android/                 Android app source (WebView wrapper) and build script
```

## Run it locally

Service workers and ES modules need a web server, so opening `index.html` directly from disk will not work.

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish on GitHub Pages

1. Create a public repository and push these files to the `main` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<username>.github.io/<repository>/`.

## Updating the site

When you change any file, open `sw.js` and bump `VERSION` (for example `jiselle-atlas-v2`) so installed copies pick up the new files. If you add a new file, add it to the `ASSETS` list too.

## Android app

The APK in `downloads/` opens the live site (`https://makikkk12.github.io/jiselle-atlas-3d/`), so website updates reach the app automatically. When the site can't be reached and nothing is cached yet, it falls back to an offline copy built into the APK.

Rebuild the APK only when the app name, icon or site address changes: `KEYSTORE=/path/release.jks KS_PASS=... ./android/build-apk.sh`. Always sign with the same keystore, or phones will refuse the update. Keep the keystore out of this repository.

## Disclaimer

For education and review only. Reference values are typical adult teaching ranges; every laboratory sets its own. Not a diagnostic device.
