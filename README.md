# ematille.com

The Imprint homepage, served by GitHub Pages as the `ematille` organization site. Keep the Imprint editor at `/imprint/app/`. Its release also hosts the guides and samples under `/imprint/`. Scheme remains at `/scheme/`. The homepage uses local screenshots, EB Garamond under the bundled OFL, and page 5 of each Salt Ledger sample PDF. This repo also holds the shared top bar (`shared/`), forwarding pages for old addresses, the shared privacy policy, and the vote counter Worker (`worker/`).

Run the tests with `node --test tests/` (and `cd worker && npm test`). Preview the whole site, with Scheme at `/scheme/`, with `tools/preview.sh`.
