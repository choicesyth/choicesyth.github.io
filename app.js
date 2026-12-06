const ROUTES = ['home', 'watch', 'scripture', 'devotionals', 'connect'];

const LINKS = {
  spotify: 'https://open.spotify.com/show/1Gd9pnLRQuuOpWe5BRQQZW',
  youtube: 'https://www.youtube.com/@ChoicesYth',
  instagram: 'https://www.instagram.com/choicesyth/',
  tiktok: 'https://www.tiktok.com/@choicesyth',
  facebook: 'https://www.facebook.com/p/Choices-A-Ministry-for-Teens-61593033181540/',
  email: 'ChoicesMatt71314@gmail.com',
  website: 'https://sites.google.com/view/choicesteenministry'
};

const TEAM = [
  {
    name: 'Jeff Watters',
    role: 'Executive Director & Host',
    bio: 'Jeff has a passion for sharing the stories of his choices growing up in rural Tennessee so that today’s youth can find hope for the future and guidance toward choosing the right path.'
  },
  {
    name: 'Christy Chesnut',
    role: 'Associate Director',
    bio: 'Across her career, Miss Christy has worked alongside children and families through her work in youth ministry, community outreach, education, and the performing arts.'
  }
];

const state = {
  route: 'home',
  videosData: null,
  scriptureData: null,
  devotionalsData: null,
  videoFilter: 'all',
  videoQuery: '',
  scriptureSection: 'all',
  scriptureTopic: 'all',
  scriptureQuery: '',
  deferredPrompt: null
};

const viewContainer = document.getElementById('view-container');
const toastEl = document.getElementById('toast');
const installBtn = document.getElementById('install-btn');
let toastTimer = null;

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


function formatMultilineHtml(str = '', paragraphClass = '') {
  const text = String(str).replace(/\r\n/g, '\n').trim();
  if (!text) return '';
  const classAttr = paragraphClass ? ` class="${paragraphClass}"` : '';
  return text
    .split(/\n\s*\n/)
    .map((para) => {
      const html = para
        .split('\n')
        .map((line) => escapeHtml(line))
        .join('<br>');
      return `<p${classAttr}>${html}</p>`;
    })
    .join('');
}

function getDevotionalVideos(devo) {
  if (Array.isArray(devo.videos) && devo.videos.length) {
    return devo.videos.filter((video) => video && video.youtubeId);
  }
  if (devo.youtubeId) {
    return [{ label: 'Watch Episode', youtubeId: devo.youtubeId }];
  }
  return [];
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg || 'Copied!');
  } catch {
    showToast('Copy not supported here — select and copy manually.');
  }
}

function getAllScriptureItems() {
  if (!state.scriptureData) return [];
  return state.scriptureData.sections.flatMap((sec) =>
    sec.items.map((item) => ({ ...item, sectionId: sec.id, sectionLabel: sec.label }))
  );
}

function findVideoById(videoId) {
  return state.videosData?.videos?.find((v) => v.id === videoId) || null;
}

function openVideoModal(videoOrId) {
  const video =
    typeof videoOrId === 'string'
      ? findVideoById(videoOrId) || {
          id: videoOrId,
          title: 'Choices Episode Video',
          published: '',
          description: '',
          url: `https://www.youtube.com/watch?v=${videoOrId}`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoOrId}?rel=0`
        }
      : videoOrId;

  const modal = document.getElementById('video-modal');
  const titleEl = document.getElementById('video-modal-title');
  const dateEl = document.getElementById('video-modal-date');
  const descEl = document.getElementById('video-modal-desc');
  const iframe = document.getElementById('video-iframe');
  const extLink = document.getElementById('video-external-link');

  titleEl.textContent = video.title;
  dateEl.textContent = video.published ? `Published ${formatDate(video.published)}` : '';
  descEl.textContent = video.description || '';
  iframe.src = video.embedUrl || `https://www.youtube-nocookie.com/embed/${video.id}?rel=0`;
  extLink.href = video.url || `https://www.youtube.com/watch?v=${video.id}`;

  modal.hidden = false;
  modal.querySelector('.modal-close').focus();
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.hidden = true;
  if (id === 'video-modal') {
    document.getElementById('video-iframe').src = '';
  }
}

function openInstallModal() {
  const modal = document.getElementById('install-modal');
  modal.hidden = false;
  modal.querySelector('.modal-close').focus();
}

function setRoute(route, { updateHash = true } = {}) {
  const clean = ROUTES.includes(route) ? route : 'home';
  state.route = clean;
  if (updateHash && window.location.hash !== `#${clean}`) {
    window.location.hash = clean;
  }

  document.querySelectorAll('[data-route]').forEach((el) => {
    const active = el.dataset.route === clean;
    if (el.classList.contains('nav-link') || el.classList.contains('tab-btn')) {
      el.classList.toggle('active', active);
      if (active) {
        el.setAttribute('aria-current', 'page');
      } else {
        el.removeAttribute('aria-current');
      }
    }
  });

  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderVideoCard(video) {
  const badge = video.category === 'short' ? 'Short' : 'Episode';
  return `
    <article class="card video-card">
      <button class="video-thumb-btn" type="button" data-play-video="${escapeHtml(video.id)}" aria-label="Watch ${escapeHtml(video.title)}">
        <div class="video-thumb-wrap">
          <img class="video-thumb" src="${escapeHtml(video.thumbnail)}" alt="" loading="lazy" />
          <span class="video-type-pill">${badge}</span>
          <div class="play-badge" aria-hidden="true">
            <span class="play-circle">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </span>
          </div>
        </div>
        <div class="video-card-body">
          <span class="video-date">${escapeHtml(formatDate(video.published))}</span>
          <h3 class="video-title">${escapeHtml(video.title)}</h3>
          ${video.description ? `<p class="video-snippet">${escapeHtml(video.description)}</p>` : ''}
        </div>
      </button>
    </article>
  `;
}

function renderHome() {
  const videos = state.videosData?.videos || [];
  const latest = videos[0];
  const topics = getAllScriptureItems();

  return `
    <section class="hero" aria-label="Choices podcast introduction">
      <div class="hero-cover-wrap">
        <img class="hero-cover" src="./assets/cover-800.jpg" alt="Choices: A Ministry for Teens cover art featuring Matthew 7:13-14" width="240" height="240" />
      </div>
      <div class="hero-body">
        <span class="hero-tag">Choices: A Ministry for Teens</span>
        <h1 class="hero-title">Real conversations. Biblical truth. Choosing the narrow gate.</h1>
        <blockquote class="hero-verse">
          “Enter by the narrow gate. For the gate is wide and the way is easy that leads to destruction, and those who enter by it are many. For the gate is narrow and the way is hard that leads to life, and those who find it are few.”
          <cite>Matthew 7:13–14 (ESV)</cite>
        </blockquote>
        <div class="btn-row">
          <button class="btn btn-primary" type="button" data-route="watch">Watch Latest Videos</button>
          <a class="btn btn-blue" href="${LINKS.spotify}" target="_blank" rel="noopener noreferrer">Listen on Spotify</a>
        </div>
      </div>
    </section>

    ${latest ? `
      <section aria-labelledby="home-latest-heading">
        <div class="section-head">
          <h2 id="home-latest-heading" class="section-title">Latest on YouTube</h2>
          <button class="link-btn" type="button" data-route="watch">See all (${videos.length}) →</button>
        </div>
        <div class="grid-2">
          ${renderVideoCard(latest)}
          <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
            <div>
              <span class="badge badge-blue">Auto-Synced Channel</span>
              <h3 style="margin:10px 0 6px;font-size:1.1rem;">Choices with Jeff Watters</h3>
              <p class="muted" style="margin:0;font-size:0.93rem;">
                New episodes, guest testimonies, and quick shorts pull straight from the @ChoicesYth YouTube feed — plus full audio episodes on Spotify.
              </p>
            </div>
            <div class="btn-row">
              <a class="btn btn-secondary btn-sm" href="${LINKS.youtube}" target="_blank" rel="noopener noreferrer">YouTube @ChoicesYth</a>
              <a class="btn btn-secondary btn-sm" href="${LINKS.spotify}" target="_blank" rel="noopener noreferrer">Spotify Podcast</a>
            </div>
          </div>
        </div>
      </section>
    ` : ''}

    <section aria-labelledby="home-scripture-heading">
      <div class="section-head">
        <h2 id="home-scripture-heading" class="section-title">What are you wrestling with today?</h2>
        <button class="link-btn" type="button" data-route="scripture">All Scripture →</button>
      </div>
      <div class="card">
        <p class="muted" style="margin:0 0 12px;font-size:0.93rem;">
          Tap a topic to jump straight to Scripture for Strength from Choices episodes:
        </p>
        <div class="chip-row">
          ${topics
            .map(
              (item) => `
              <button class="chip" type="button" data-jump-topic="${escapeHtml(item.topic)}">
                ${escapeHtml(item.topic)}
              </button>`
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="grid-2" aria-label="Devotionals and topic suggestions">
      <div class="card card-ember">
        <span class="badge badge-ember">Coming Soon</span>
        <h2 class="section-title" style="margin:10px 0 6px;">The Choices Devotional Book</h2>
        <p class="muted" style="margin:0 0 12px;font-size:0.92rem;">
          Christy is writing a teen devotional and journal book to pair with Choices episodes. Read the first episode-based devotional now.
        </p>
        <button class="btn btn-secondary btn-sm" type="button" data-route="devotionals">Explore Devotionals</button>
      </div>

      <div class="card">
        <span class="badge badge-blue">Reach Out</span>
        <h2 class="section-title" style="margin:10px 0 6px;">Suggest a Topic or Invite Jeff</h2>
        <p class="muted" style="margin:0 0 12px;font-size:0.92rem;">
          What are you battling? Jeff wants to talk about what matters to you — or invite him to speak at your youth group or event.
        </p>
        <button class="btn btn-primary btn-sm" type="button" data-route="connect">Contact Choices</button>
      </div>
    </section>
  `;
}

function renderWatch() {
  const allVideos = state.videosData?.videos || [];
  const q = state.videoQuery.trim().toLowerCase();
  const filtered = allVideos.filter((v) => {
    const matchesCat = state.videoFilter === 'all' || v.category === state.videoFilter;
    const matchesQ =
      !q ||
      v.title.toLowerCase().includes(q) ||
      (v.description || '').toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const lastFetched = state.videosData?.fetchedAt
    ? formatDate(state.videosData.fetchedAt)
    : '';

  return `
    <div class="page-header">
      <span class="page-eyebrow">Videos &amp; Audio</span>
      <h1 class="page-title">Watch Choices</h1>
      <p class="page-lead">
        Synced from YouTube’s public feed for <a href="${LINKS.youtube}" target="_blank" rel="noopener noreferrer">@ChoicesYth</a>${lastFetched ? ` • Updated ${escapeHtml(lastFetched)}` : ''}. Tap any video to watch inside the app.
      </p>
    </div>

    <div class="card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
      <div>
        <strong style="display:block;">Prefer audio on the go?</strong>
        <span class="muted small">Listen to full podcast episodes anytime on Spotify.</span>
      </div>
      <div class="btn-row">
        <a class="btn btn-blue btn-sm" href="${LINKS.spotify}" target="_blank" rel="noopener noreferrer">Open Spotify Show</a>
        <a class="btn btn-secondary btn-sm" href="${LINKS.youtube}" target="_blank" rel="noopener noreferrer">YouTube Channel</a>
      </div>
    </div>

    <div class="controls-bar">
      <input
        id="video-search"
        class="search-input"
        type="search"
        placeholder="Search videos by topic, guest, or title…"
        value="${escapeHtml(state.videoQuery)}"
        aria-label="Search videos"
      />
      <div class="chip-row" role="group" aria-label="Filter videos by format">
        <button class="chip ${state.videoFilter === 'all' ? 'active' : ''}" type="button" data-video-filter="all">All (${allVideos.length})</button>
        <button class="chip ${state.videoFilter === 'episode' ? 'active' : ''}" type="button" data-video-filter="episode">Episodes (${allVideos.filter((v) => v.category === 'episode').length})</button>
        <button class="chip ${state.videoFilter === 'short' ? 'active' : ''}" type="button" data-video-filter="short">Shorts (${allVideos.filter((v) => v.category === 'short').length})</button>
      </div>
    </div>

    ${
      filtered.length
        ? `<div class="grid-3">${filtered.map(renderVideoCard).join('')}</div>`
        : `<div class="card"><p class="muted" style="margin:0;">No videos matched “${escapeHtml(state.videoQuery)}”. Try clearing the search or filter.</p></div>`
    }
  `;
}

function renderScripture() {
  const sections = state.scriptureData?.sections || [];
  const allItems = getAllScriptureItems();
  const q = state.scriptureQuery.trim().toLowerCase();

  const filtered = allItems.filter((item) => {
    const secOk = state.scriptureSection === 'all' || item.sectionId === state.scriptureSection;
    const topicOk = state.scriptureTopic === 'all' || item.topic === state.scriptureTopic;
    const queryOk =
      !q ||
      item.topic.toLowerCase().includes(q) ||
      (item.guest || '').toLowerCase().includes(q) ||
      item.verses.some(
        (v) => v.reference.toLowerCase().includes(q) || v.text.toLowerCase().includes(q)
      );
    return secOk && topicOk && queryOk;
  });

  return `
    <div class="page-header">
      <span class="page-eyebrow">God’s Word</span>
      <h1 class="page-title">Scripture for Strength</h1>
      <p class="page-lead">${escapeHtml(state.scriptureData?.subtitle || "Find strength in God's word.")}</p>
      <p class="esv-attribution">${escapeHtml(state.scriptureData?.attribution || "Scripture quotations are from the ESV")}</p>
    </div>

    <div class="controls-bar">
      <input
        id="scripture-search"
        class="search-input"
        type="search"
        placeholder="Search by topic, verse reference, or keyword…"
        value="${escapeHtml(state.scriptureQuery)}"
        aria-label="Search Scripture for Strength"
      />
      <div class="chip-row" role="group" aria-label="Filter by episode length">
        <button class="chip ${state.scriptureSection === 'all' ? 'active' : ''}" type="button" data-scripture-sec="all">All</button>
        ${sections
          .map(
            (s) => `
            <button class="chip ${state.scriptureSection === s.id ? 'active' : ''}" type="button" data-scripture-sec="${escapeHtml(s.id)}">
              ${escapeHtml(s.label)}
            </button>`
          )
          .join('')}
      </div>
      <div class="chip-row" role="group" aria-label="Filter by topic">
        <button class="chip ${state.scriptureTopic === 'all' ? 'active' : ''}" type="button" data-scripture-topic="all">All Topics</button>
        ${allItems
          .map(
            (item) => `
            <button class="chip ${state.scriptureTopic === item.topic ? 'active' : ''}" type="button" data-scripture-topic="${escapeHtml(item.topic)}">
              ${escapeHtml(item.topic)}
            </button>`
          )
          .join('')}
      </div>
    </div>

    <div class="grid-2">
      ${
        filtered.length
          ? filtered
              .map((item) => {
                const isFull = item.episodeType === 'full';
                return `
                  <article class="card scripture-card">
                    <div class="scripture-top">
                      <div>
                        <span class="badge ${isFull ? 'badge-ember' : 'badge-blue'}">
                          ${isFull ? 'Full Episode' : 'Short Episode'}
                        </span>
                        <h2 style="margin:8px 0 2px;font-size:1.15rem;">${escapeHtml(item.topic)}</h2>
                        ${item.guest ? `<p class="muted small" style="margin:0;">Special guest: ${escapeHtml(item.guest)}</p>` : ''}
                      </div>
                      ${
                        (item.youtubeId || item.spotifyUrl)
                          ? `<div class="btn-row" style="justify-content:flex-end;">
                        ${
                          item.youtubeId
                            ? `<button class="btn btn-secondary btn-sm" type="button" data-play-video="${escapeHtml(item.youtubeId)}">Watch Episode</button>`
                            : ''
                        }
                        ${
                          item.spotifyUrl
                            ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(item.spotifyUrl)}" target="_blank" rel="noopener noreferrer">Listen on Spotify</a>`
                            : ''
                        }
                      </div>`
                          : ''
                      }
                    </div>

                    ${item.verses
                      .map((v) => {
                        const copyPayload = `${v.reference} (ESV) — "${v.text}"`;
                        return `
                          <div class="verse-block">
                            <div class="verse-ref">${escapeHtml(v.reference)}</div>
                            <blockquote class="verse-quote">“${escapeHtml(v.text)}”</blockquote>
                            <div class="verse-actions">
                              <button class="btn btn-secondary btn-sm" type="button" data-copy="${escapeHtml(copyPayload)}">Copy Verse</button>
                            </div>
                          </div>
                        `;
                      })
                      .join('')}

                    ${item.seeAlso ? `<p class="see-also">${escapeHtml(item.seeAlso)}</p>` : ''}
                  </article>
                `;
              })
              .join('')
          : `<div class="card"><p class="muted" style="margin:0;">No verses matched your filter. Tap “All Topics” to see everything.</p></div>`
      }
    </div>
    <p class="esv-attribution esv-attribution-footer">${escapeHtml(state.scriptureData?.attribution || "Scripture quotations are from the ESV")}</p>
  `;
}

function renderPromptGroups(devo) {
  if (Array.isArray(devo.promptGroups) && devo.promptGroups.length) {
    return devo.promptGroups
      .map(
        (group) => `
          <div class="devo-section">
            <h4 class="devo-section-title">${escapeHtml(group.heading)}</h4>
            ${
              group.intro
                ? `<p class="devo-prompt-intro">${escapeHtml(group.intro)}</p>`
                : ''
            }
            <ol class="prompt-list">
              ${(group.prompts || []).map((prompt) => `<li>${escapeHtml(prompt)}</li>`).join('')}
            </ol>
          </div>
        `
      )
      .join('');
  }

  const prompts = devo.prompts || [];
  if (!prompts.length) return '';
  return `
    <div class="devo-section">
      <h4 class="devo-section-title">${devo.isSample ? 'Journal &amp; Youth Group Prompts (Placeholder)' : 'Journal Prompts'}</h4>
      <ol class="prompt-list">
        ${prompts.map((prompt) => `<li>${escapeHtml(prompt)}</li>`).join('')}
      </ol>
    </div>
  `;
}

function renderDevotionalCard(devo) {
  const isSample = !!devo.isSample;
  const reading = devo.reading || devo.readingPlaceholder || '';
  const readingLabel = isSample ? 'Devotional Reading (Placeholder)' : 'Devotional Reading';
  const authorLine = devo.author || '';
  const guestLine = devo.guest ? `Special guest: ${devo.guest}` : '';
  const translation = devo.anchorVerseTranslation ? ` (${devo.anchorVerseTranslation})` : '';
  const videos = getDevotionalVideos(devo);
  const watchButtons = videos.length
    ? `<div class="btn-row devo-watch-buttons">${videos
        .map(
          (video) =>
            `<button class="btn btn-secondary btn-sm" type="button" data-play-video="${escapeHtml(video.youtubeId)}">${escapeHtml(video.label || 'Watch Episode')}</button>`
        )
        .join('')}</div>`
    : '';

  return `
    <article class="card devo-card${isSample ? '' : ' devo-card-published'}" data-devo-id="${escapeHtml(devo.id || '')}">
      <div class="scripture-top">
        <div>
          ${
            isSample
              ? `<span class="badge badge-ember">${escapeHtml(devo.statusLabel || 'Sample Layout')}</span>`
              : ''
          }
          <p class="small devo-episode-tag">${escapeHtml(devo.episodeTag || '')}</p>
          <h3 class="devo-title">${escapeHtml(devo.title)}</h3>
          ${authorLine ? `<p class="muted small" style="margin:4px 0 0;">${escapeHtml(authorLine)}</p>` : ''}
          ${guestLine ? `<p class="muted small" style="margin:2px 0 0;">${escapeHtml(guestLine)}</p>` : ''}
        </div>
        ${watchButtons}
      </div>

      ${
        devo.anchorVerse
          ? `
        <div class="verse-block">
          <div class="verse-ref">${escapeHtml(devo.anchorVerse)}${escapeHtml(translation)}</div>
          ${
            devo.anchorVerseText
              ? `<blockquote class="verse-quote">“${escapeHtml(devo.anchorVerseText)}”</blockquote>`
              : ''
          }
        </div>
      `
          : ''
      }

      ${
        reading
          ? `
        <div class="${isSample ? 'sample-box' : 'devo-reading'}">
          <strong class="devo-section-title">${readingLabel}</strong>
          <div class="devo-reading-body">
            ${formatMultilineHtml(reading, 'devo-reading-text')}
          </div>
        </div>
      `
          : ''
      }

      ${renderPromptGroups(devo)}

      ${
        devo.weeklyChallenge
          ? `
        <div class="devo-section devo-challenge">
          <h4 class="devo-section-title">Weekly Challenge</h4>
          <p>${escapeHtml(devo.weeklyChallenge)}</p>
        </div>
      `
          : ''
      }

      ${
        devo.weeklyPrayer
          ? `
        <div class="devo-section devo-prayer">
          <h4 class="devo-section-title">Weekly Prayer</h4>
          <p>${escapeHtml(devo.weeklyPrayer)}</p>
        </div>
      `
          : isSample && devo.prayerPlaceholder
            ? `
        <div class="sample-box">
          <strong class="devo-section-title">Prayer / Action Step (Placeholder)</strong>
          <p>${escapeHtml(devo.prayerPlaceholder)}</p>
        </div>
      `
            : ''
      }
    </article>
  `;
}

function renderDevotionals() {
  const book = state.devotionalsData?.bookSpotlight;
  const allItems = state.devotionalsData?.episodeDevotionals || [];
  const published = allItems.filter((devo) => !devo.isSample);
  // Hide sample placeholders once a real devotional exists; if none are published yet, show placeholders.
  const items = published.length ? published : allItems;
  const showingSamples = items.some((devo) => devo.isSample);

  return `
    <div class="page-header">
      <span class="page-eyebrow">Episode Study &amp; Journal</span>
      <h1 class="page-title">Devotionals</h1>
      <p class="page-lead">
        Episode-based devotionals for teens, families, and youth groups. New devotionals added regularly.
      </p>
    </div>

    ${
      book
        ? `
      <section class="card card-ember" aria-labelledby="book-spotlight-title">
        <span class="badge badge-ember">${escapeHtml(book.badge)}</span>
        <h2 id="book-spotlight-title" style="margin:10px 0 4px;font-size:1.3rem;">${escapeHtml(book.title)}</h2>
        <p class="small" style="margin:0 0 8px;color:var(--ember-soft);font-weight:700;">${escapeHtml(book.author)}</p>
        <p class="muted" style="margin:0 0 14px;font-size:0.95rem;">${escapeHtml(book.summary)}</p>
        <div class="btn-row">
          ${
            book.sampleUrl
              ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(book.sampleUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(book.sampleButtonLabel)}</a>`
              : `<button class="btn btn-secondary btn-sm" type="button" disabled aria-disabled="true">${escapeHtml(book.sampleButtonLabel)}</button>`
          }
          ${
            book.buyUrl
              ? `<a class="btn btn-blue btn-sm" href="${escapeHtml(book.buyUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(book.buyButtonLabel)}</a>`
              : `<button class="btn btn-secondary btn-sm" type="button" disabled aria-disabled="true">${escapeHtml(book.buyButtonLabel)}</button>`
          }
        </div>
      </section>
    `
        : ''
    }

    <section aria-labelledby="episode-devos-heading">
      <div class="section-head">
        <h2 id="episode-devos-heading" class="section-title">${showingSamples ? 'Episode Devotional Layout (Sample)' : 'Episode Devotionals'}</h2>
      </div>
      <div class="${showingSamples ? 'grid-2' : 'devo-list'}">
        ${
          items.length
            ? items.map(renderDevotionalCard).join('')
            : `<div class="card"><p class="muted" style="margin:0;">New episode devotionals will appear here as they are added.</p></div>`
        }
      </div>
    </section>
  `;
}

function renderConnect() {
  return `
    <div class="page-header">
      <span class="page-eyebrow">About &amp; Reach Out</span>
      <h1 class="page-title">Who We Are &amp; Connect</h1>
      <p class="page-lead">
        Choices is a Christian ministry for teens, youth groups, and parents. No chat rooms or public comments — reach out directly anytime.
      </p>
    </div>

    <section aria-labelledby="team-heading">
      <div class="section-head">
        <h2 id="team-heading" class="section-title">Meet the Choices Team</h2>
      </div>
      <div class="grid-2">
        ${TEAM.map(
          (member) => `
          <article class="card">
            <span class="badge badge-blue">${escapeHtml(member.role)}</span>
            <h3 style="margin:10px 0 6px;font-size:1.15rem;">${escapeHtml(member.name)}</h3>
            <p class="muted" style="margin:0;font-size:0.94rem;">${escapeHtml(member.bio)}</p>
          </article>
        `
        ).join('')}
      </div>
    </section>

    <section class="card card-ember" aria-labelledby="suggest-heading">
      <span class="badge badge-ember">Suggest a Topic</span>
      <h2 id="suggest-heading" class="section-title" style="margin:10px 0 6px;">What are you battling?</h2>
      <p class="muted" style="margin:0 0 14px;font-size:0.94rem;">
        Jeff wants to talk about what matters to you — or invite Jeff to speak at your youth group or function. Submitting opens your email app addressed to <strong>${LINKS.email}</strong>.
      </p>

      <form id="topic-form" class="form-stack">
        <label class="field-label">
          How can we help?
          <select id="topic-kind" class="field-select" name="kind">
            <option value="Topic Suggestion">Suggest an episode topic</option>
            <option value="Speaking Invite">Invite Jeff to speak at a function</option>
            <option value="Parent / Youth Leader Question">Parent or youth leader note</option>
          </select>
        </label>

        <label class="field-label">
          Your name (optional)
          <input id="topic-name" class="field-input" type="text" name="name" placeholder="First name or youth group" />
        </label>

        <label class="field-label">
          What’s on your heart?
          <textarea id="topic-message" class="field-textarea" name="message" required placeholder="Share a topic idea, question, or event details…"></textarea>
        </label>

        <div class="btn-row">
          <button class="btn btn-primary" type="submit">Open Email Draft</button>
          <a class="btn btn-secondary" href="mailto:${LINKS.email}">Email ${LINKS.email}</a>
          <button class="btn btn-secondary" type="button" data-copy="${LINKS.email}">Copy Email</button>
        </div>
      </form>
    </section>

    <section aria-labelledby="social-heading">
      <div class="section-head">
        <h2 id="social-heading" class="section-title">Listen &amp; Follow Choices</h2>
      </div>
      <div class="social-grid">
        <a class="social-tile" href="${LINKS.spotify}" target="_blank" rel="noopener noreferrer">
          <span class="social-name">Spotify</span>
          <span class="social-handle">Choices: A Ministry for Teens</span>
        </a>
        <a class="social-tile" href="${LINKS.youtube}" target="_blank" rel="noopener noreferrer">
          <span class="social-name">YouTube</span>
          <span class="social-handle">@ChoicesYth</span>
        </a>
        <a class="social-tile" href="${LINKS.tiktok}" target="_blank" rel="noopener noreferrer">
          <span class="social-name">TikTok</span>
          <span class="social-handle">@choicesyth</span>
        </a>
        <a class="social-tile" href="${LINKS.instagram}" target="_blank" rel="noopener noreferrer">
          <span class="social-name">Instagram</span>
          <span class="social-handle">@choicesyth</span>
        </a>
        <a class="social-tile" href="${LINKS.facebook}" target="_blank" rel="noopener noreferrer">
          <span class="social-name">Facebook</span>
          <span class="social-handle">Choices: A Ministry for Teens</span>
        </a>
        <a class="social-tile" href="mailto:${LINKS.email}">
          <span class="social-name">Email</span>
          <span class="social-handle">${LINKS.email}</span>
        </a>
      </div>
    </section>
  `;
}

function render() {
  let html = '';
  switch (state.route) {
    case 'watch':
      html = renderWatch();
      break;
    case 'scripture':
      html = renderScripture();
      break;
    case 'devotionals':
      html = renderDevotionals();
      break;
    case 'connect':
      html = renderConnect();
      break;
    case 'home':
    default:
      html = renderHome();
  }
  viewContainer.innerHTML = html;
  attachViewListeners();
}

function attachViewListeners() {
  const videoSearch = document.getElementById('video-search');
  if (videoSearch) {
    videoSearch.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      state.videoQuery = e.target.value;
      render();
      const next = document.getElementById('video-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }

  const scriptureSearch = document.getElementById('scripture-search');
  if (scriptureSearch) {
    scriptureSearch.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      state.scriptureQuery = e.target.value;
      render();
      const next = document.getElementById('scripture-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }

  const topicForm = document.getElementById('topic-form');
  if (topicForm) {
    topicForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const kind = document.getElementById('topic-kind').value;
      const name = document.getElementById('topic-name').value.trim();
      const msg = document.getElementById('topic-message').value.trim();
      const subject = encodeURIComponent(`[Choices App] ${kind}`);
      const bodyLines = [
        name ? `From: ${name}` : null,
        `Type: ${kind}`,
        '',
        msg
      ].filter((line) => line !== null);
      const body = encodeURIComponent(bodyLines.join('\n'));
      window.location.href = `mailto:${LINKS.email}?subject=${subject}&body=${body}`;
      showToast('Opening your email app…');
    });
  }
}

document.addEventListener('click', (e) => {
  const routeBtn = e.target.closest('[data-route]');
  if (routeBtn) {
    e.preventDefault();
    setRoute(routeBtn.dataset.route);
    return;
  }

  const jumpBtn = e.target.closest('[data-jump-topic]');
  if (jumpBtn) {
    state.scriptureSection = 'all';
    state.scriptureTopic = jumpBtn.dataset.jumpTopic;
    state.scriptureQuery = '';
    setRoute('scripture');
    return;
  }

  const playBtn = e.target.closest('[data-play-video]');
  if (playBtn) {
    openVideoModal(playBtn.dataset.playVideo);
    return;
  }

  const videoFilterBtn = e.target.closest('[data-video-filter]');
  if (videoFilterBtn) {
    state.videoFilter = videoFilterBtn.dataset.videoFilter;
    render();
    return;
  }

  const secBtn = e.target.closest('[data-scripture-sec]');
  if (secBtn) {
    state.scriptureSection = secBtn.dataset.scriptureSec;
    state.scriptureTopic = 'all';
    render();
    return;
  }

  const topicBtn = e.target.closest('[data-scripture-topic]');
  if (topicBtn) {
    state.scriptureTopic = topicBtn.dataset.scriptureTopic;
    render();
    return;
  }

  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn) {
    copyText(copyBtn.dataset.copy, 'Copied to clipboard!');
    return;
  }

  const closeTarget = e.target.closest('[data-close-modal]');
  if (closeTarget) {
    closeModal(closeTarget.dataset.closeModal);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal('video-modal');
    closeModal('install-modal');
  }
});

window.addEventListener('hashchange', () => {
  const hash = window.location.hash.replace('#', '');
  if (ROUTES.includes(hash) && hash !== state.route) {
    setRoute(hash, { updateHash: false });
  }
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredPrompt = e;
});

installBtn.addEventListener('click', async () => {
  if (state.deferredPrompt) {
    state.deferredPrompt.prompt();
    const { outcome } = await state.deferredPrompt.userChoice;
    state.deferredPrompt = null;
    if (outcome === 'accepted') {
      showToast('Installing Choices…');
    }
  } else {
    openInstallModal();
  }
});

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

async function init() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  try {
    const [videos, scripture, devotionals] = await Promise.all([
      loadJson('./data/videos.json'),
      loadJson('./data/scripture.json'),
      loadJson('./data/devotionals.json')
    ]);
    state.videosData = videos;
    state.scriptureData = scripture;
    state.devotionalsData = devotionals;
  } catch (err) {
    viewContainer.innerHTML = `
      <div class="card">
        <h1 style="margin-top:0;">Unable to load app content</h1>
        <p class="muted">Please serve this folder over HTTP (for example <code>npm run serve</code>) rather than opening the file directly.</p>
      </div>
    `;
    return;
  }

  const initialHash = window.location.hash.replace('#', '');
  setRoute(ROUTES.includes(initialHash) ? initialHash : 'home', { updateHash: false });
}

init();
