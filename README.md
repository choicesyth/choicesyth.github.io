# Choices: A Ministry for Teens (PWA)

Installable Progressive Web App for **Choices: A Ministry for Teens** (with Jeff Watters and Christy Chesnut). Built with plain HTML, CSS, ES modules, and JSON data files so it is fast, tracker-free, free to host anywhere, and easy to maintain without a complex build pipeline.

## Run Locally

From `/workspace/choices-app`:

```bash
python3 -m http.server 4173
```

(Or `npm run serve` if `serve` is available.) Then open `http://localhost:4173`.

## Refreshing YouTube Videos

YouTube does not allow browsers to fetch `https://www.youtube.com/feeds/videos.xml` directly because of cross-origin (CORS) restrictions. This project solves that with a zero-dependency script:

```bash
node scripts/fetch-videos.mjs
# or: npm run refresh-videos
```

This fetches the public RSS feed for `@ChoicesYth` (`UCH7S3UcQNMgNnj2b16xqqVA`) and updates `data/videos.json`.

- **Automatic updates on GitHub Pages:** Copy `docs/refresh-videos.yml` to `.github/workflows/refresh-videos.yml` in your repo so GitHub refreshes `data/videos.json` automatically every 12 hours.
- **Serverless proxy option:** If you prefer live client-side fetching on Cloudflare Workers / Pages or Netlify, see `docs/cloudflare-worker-proxy.js`.

## Adding Verses to Scripture for Strength

Edit `data/scripture.json` in any text editor. Each topic entry looks like this:

```json
{
  "id": "topic-slug",
  "topic": "Topic Name",
  "episodeType": "short",
  "episodeTitle": "Episode Title",
  "guest": "Optional Guest Name",
  "youtubeId": "OPTIONAL_YOUTUBE_VIDEO_ID",
  "verses": [
    {
      "reference": "Romans 12:2",
      "text": "Verse text here..."
    }
  ]
}
```

- Put short-episode topics under the `"short-episodes"` section and full-length guest episodes under `"full-episodes"`.
- Adding `"youtubeId"` automatically adds a **Watch Episode** button to that verse card.

## Adding Devotionals & the Book Link

Edit `data/devotionals.json`:

- **Book Spotlight (`bookSpotlight`)**: When Christy's devotional book has a free sample URL and a purchase link, fill in `"sampleUrl"` and `"buyUrl"` (and update `"badge"` / button labels). Leave them blank (`""`) while coming soon.
- **Episode Devotionals (`episodeDevotionals`)**: Replace the `[Sample Layout ...]` placeholders in `readingPlaceholder`, `prompts`, and `prayerPlaceholder` with Christy's written devotional content, and set `"isSample": false` and `"statusLabel": "Episode Devotional"`.

## Free Hosting Next Steps

Because this app is 100% static files (no server or database), you can host it for **$0/month** with HTTPS (required for phone "Add to Home Screen" PWA install):

1. **GitHub Pages (Recommended):** Create a free GitHub account, push this folder to a repository, and enable **Settings → Pages** (plus the `refresh-videos.yml` Action for automatic video updates).
2. **Cloudflare Pages or Netlify:** Connect a GitHub repo or drag-and-drop the `/workspace/choices-app` folder to deploy with automatic HTTPS.
