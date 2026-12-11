# CLAUDE.md – Color Commander

## Promo-Webseite synchronisieren

- Die Promo-Webseite für Color Commander wird auf `krocon.de` über das lokale Astro-CV-Projekt unter
  `/Users/marckronberg/dev.nosync/astro-krocon-de/public/products/color-commander/` ausgeliefert.
- **Pflicht bei jeder Änderung an einer Promo-Webseite im Repo (z. B. unter `site/`):** Den aktualisierten Inhalt als
  Kopie nach `/Users/marckronberg/dev.nosync/astro-krocon-de/public/products/color-commander/` synchronisieren (sofern der
  Zielpfad lokal vorhanden ist), z. B. mit
  `rsync -a --delete --exclude 'build.mjs' --exclude 'README.md' site/ /Users/marckronberg/dev.nosync/astro-krocon-de/public/products/color-commander/`.
