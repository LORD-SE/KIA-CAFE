# KIA Café Brand Assets

Place verified brand assets in the directories below. No placeholder photography, logos, or invented branding files are included in this setup.

## Directory Guide

- `logos/` — Primary wordmark, monochrome mark, dark/light SVG lockups, and favicon assets.
- `images/` — Approved café photography, food & beverage photography, founder/community imagery, and hero visuals (prefer WebP/AVIF for optimized delivery).
- `fonts/` — Optional self-hosted font files (e.g., Inter Black `.woff2` if migrating off Google Fonts).

## Usage

Import assets via the `@/assets/...` alias inside TypeScript components so Vite bundles and fingerprints them automatically:

```ts
import heroImage from '@/assets/images/hero.webp';
import kiaLogo from '@/assets/logos/kia-cafe-logo.svg';
```
