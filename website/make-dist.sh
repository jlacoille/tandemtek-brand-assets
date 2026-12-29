#!/bin/bash
# Builds dist/ — only the files the public site needs — and zips it for Cloudflare Pages.
# Cloudflare Pages (connected to GitHub) runs it: build command `bash website/make-dist.sh`, output directory `website/dist`.
# By hand: run it, then upload dist/ (or tandemtek-site.zip) to the project in Cloudflare.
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
# the zip is only for uploading by hand; Cloudflare's own build (connected to GitHub) uses dist/ directly
if command -v zip >/dev/null; then (cd dist && zip -qr ../tandemtek-site.zip .); fi
echo "dist/ ready: $(du -sh dist | cut -f1)"
