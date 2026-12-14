# SomeDay

SomeDay is a personal savings, allowance tracking, and predictive purchase-planning website built with Next.js, React, TypeScript, and Tailwind CSS.

## Features

- **100% Browser-Based (`localStorage`)**: All transactions, savings goals, wishlist items, and allowance preferences stay privately in your browser's `localStorage` with JSON backup export/import.
- **Allowance-Aware Predictive Budget Planner**: Paste a product link from **Shopee**, **Lazada**, **Amazon**, **TikTok Shop**, **Zalora**, or other online stores to generate **Fast**, **Balanced**, and **Relaxed** saving schedules tailored to your **daily**, **monthly**, or **yearly** allowance and spending history.
- **Optional Gemini AI Advisor (BYOK)**: Optionally add your own Gemini API key in **Settings** (stored locally in your browser) for AI-refined product names, estimated PHP prices, and personalized budget strategies.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to GitHub Pages

This repository is configured for a static export (`output: "export"`). GitHub Actions builds and publishes the site automatically whenever changes are pushed to `main`.

1. Push the repository to GitHub.
2. Open **Settings > Pages** in the repository.
3. Under **Build and deployment**, choose **GitHub Actions** as the source.
4. Push to `main`, or run the **Deploy to GitHub Pages** workflow manually from the **Actions** tab.

The site will be available at:

https://wawa-gif.github.io/SaveMore/

To test the production export locally:

```bash
npm run export
npx serve out
```

## Set Up Your Own URL (Custom Domain)

1. Buy a domain (or use Cloudflare / Vercel for a free custom subdomain like `someday.vercel.app` or `someday.pages.dev`).
2. **Option A — GitHub Pages Custom Domain**:
   - Create `public/CNAME` containing your domain (for example, `someday.yourdomain.com` or `yourdomain.com`) and commit/push. `next.config.ts` automatically disables the repo `basePath` when `public/CNAME` is present.
   - In your domain registrar's DNS settings, add a `CNAME` record pointing `www` (or your subdomain) to `wawa-gif.github.io`, or `A` records pointing your apex domain to GitHub Pages' IPs (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`).
   - Open your GitHub repository **Settings > Pages**, enter your custom domain, and enable **Enforce HTTPS**.
3. **Option B — Rename Repository on GitHub**:
   - In GitHub **Settings > General > Repository name**, rename `SaveMore` to `SomeDay` so the default GitHub Pages URL becomes `https://wawa-gif.github.io/SomeDay/` (`next.config.ts` reads `GITHUB_REPOSITORY` automatically).
4. **Option C — Vercel or Cloudflare Pages (Free Root URL)**:
   - Connect the GitHub repository to Vercel or Cloudflare Pages (`npm run export`, output directory `out`) to get a clean root URL such as `https://someday.vercel.app` or connect a custom domain with automatic SSL.
