# SaveMore

SaveMore is a personal savings and purchase-planning website built with Next.js, React, TypeScript, and Tailwind CSS.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to GitHub Pages

This repository is configured for a static export. GitHub Actions builds and publishes the site automatically whenever changes are pushed to `main`.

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

The current app stores interactions in browser memory. Authentication, a database, and server-side product extraction will need a backend deployment separate from GitHub Pages.
