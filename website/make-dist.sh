#!/bin/bash
# Builds dist/ — only the files the public site needs — and zips it for Cloudflare Pages.
# Run from website/. Upload dist/ (or tandemtek-site.zip) in Cloudflare: Workers & Pages > Create > Pages > Upload assets.
set -e
cd "$(dirname "$0")"
rm -rf dist tandemtek-site.zip
mkdir -p dist/assets
cp index.html dist/
cp assets/scene.js assets/three.min.js assets/tandemtek-mark-light-1024.png assets/tandemtek-wordmark-ink.png assets/tandemtek-wordmark-reversed.png dist/assets/
# keep the big animation library cached; always re-check the page itself
cat > dist/_headers <<'H'
/assets/*
  Cache-Control: public, max-age=86400
/
  Cache-Control: no-cache
H
(cd dist && zip -qr ../tandemtek-site.zip .)
echo "dist/ ready: $(du -sh dist | cut -f1); zip: $(du -h tandemtek-site.zip | cut -f1)"
