// Optional tiny serverless proxy (Cloudflare Worker or Cloudflare Pages Function)
// if you ever want live browser-side YouTube RSS fetching without a build step.
const CHANNEL_ID = 'UCH7S3UcQNMgNnj2b16xqqVA';

export default {
  async fetch() {
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`
    );
    const xml = await res.text();
    return new Response(xml, {
      headers: {
        'content-type': 'application/xml; charset=utf-8',
        'access-control-allow-origin': '*',
        'cache-control': 'public, max-age=900'
      }
    });
  }
};
