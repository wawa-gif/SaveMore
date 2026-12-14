# SaveMore

SaveMore is a personal savings, allowance tracking, and predictive purchase-planning website built with Next.js, React, TypeScript, and Tailwind CSS.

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
