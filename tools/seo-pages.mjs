import {primaryGenre, matchesGenre} from '../src/lib/game-genres.js';
import {canonicalGameUrl, escapeHtml, PLATFORM_SOFTWARE, universalGameUrl} from './software-index.mjs';

export const ORIGIN = 'https://slop.game';
export const DEFAULT_OG_IMAGE = `${ORIGIN}/assets/brand/game-wall-poster.jpg`;
export const FALLBACK_BADGE_IMAGE = `${ORIGIN}/assets/brand/slop-badge-512.png`;
const GAMES_STORAGE = 'https://api.slop.game/storage/v1/object/public/games/';
const TRUSTED_MEDIA_HOSTS = new Set(['api.slop.game', 'yqlolbebqfsodqgjlbeh.supabase.co']);
export const SAFE_HANDLE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;

export const SEO_GENRE_HUBS = Object.freeze([
  {
    id: 'action',
    label: 'Action',
    title: 'Free Action Games Online — Play Instant Browser & Mobile Games | Slop',
    heading: 'Free Action Games',
    description: 'Play free instant action, shooter, brawler, and arena games directly in your browser or on the Slop app — zero downloads required.',
    filter: game => primaryGenre(game) === 'action',
  },
  {
    id: 'runner',
    label: 'Runner',
    title: 'Free Endless Runner & Platformer Games Online — Slop Games',
    heading: 'Free Runner & Platformer Games',
    description: 'Jump, surf, glide, and dodge through free instant endless runner, flappy, and platformer games on Slop.',
    filter: game => primaryGenre(game) === 'runner',
  },
  {
    id: 'racing',
    label: 'Racing',
    title: 'Free Racing & Drift Games Online — Slop Games',
    heading: 'Free Racing & Drift Games',
    description: 'Play free instant car racing, drift, traffic run, kart, and stunt driving games in your browser and mobile app on Slop.',
    filter: game => primaryGenre(game) === 'racing',
  },
  {
    id: 'puzzle',
    label: 'Puzzle',
    title: 'Free Puzzle, Sort & Brain Games Online — Slop Games',
    heading: 'Free Puzzle & Brain Games',
    description: 'Relax and challenge your brain with free instant sorting, merge, match-3, block, and physics puzzle games on Slop.',
    filter: game => primaryGenre(game) === 'puzzle',
  },
  {
    id: 'sports',
    label: 'Sports',
    title: 'Free Sports, Bowling, Golf & Pool Games Online — Slop Games',
    heading: 'Free Sports Games',
    description: 'Play free instant bowling, mini-golf, pool, basketball, ping pong, and arcade sports games on Slop.',
    filter: game => primaryGenre(game) === 'sports',
  },
  {
    id: 'arcade',
    label: 'Arcade',
    title: 'Free Arcade Games Online — Play Instant Mini-Games | Slop',
    heading: 'Free Arcade Games',
    description: 'Play free instant one-tap arcade games, pinball, stackers, rhythm hops, and high-score classics in your browser on Slop.',
    filter: game => primaryGenre(game) === 'arcade',
  },
  {
    id: 'multiplayer',
    label: 'Multiplayer',
    title: 'Free Multiplayer Browser & Mobile Games — Slop Games',
    heading: 'Free Multiplayer Games',
    description: 'Challenge friends and live rivals in free instant multiplayer games across browser, iOS, and Android on Slop.',
    filter: game => matchesGenre(game, 'multiplayer'),
  },
  {
    id: 'worlds',
    label: 'Worlds',
    title: 'Persistent Game Worlds — Play Free Online Worlds | Slop',
    heading: 'Persistent Game Worlds',
    description: 'Explore persistent sandbox and progression Worlds built by the Slop community that save your progress across sessions.',
    filter: game => game.persistent === true,
  },
]);

export const APP_ROUTES = Object.freeze([
  {
    segment: 'play',
    title: 'Play Free Instant AI Games — Slop',
    heading: 'Play Instant AI Games',
    description: 'Swipe and play 190+ free community-made AI games right in your browser on Slop — no installs, instant loading.',
    indexable: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  {
    segment: 'create',
    title: 'Create & Publish AI Games — Slop Studio & MCP',
    heading: 'Make & Publish Your Own AI Games',
    description: 'Turn a prompt into a playable game or connect Claude, Codex, or Cursor with Slop MCP to build and publish games to web, iOS, and Android.',
    indexable: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    segment: 'multiplayer',
    title: 'Multiplayer Browser & Mobile Games — Slop',
    heading: 'Multiplayer Games on Slop',
    description: 'Play free instant multiplayer games, challenge friends, and compete for global crowns across browser, iOS, and Android on Slop.',
    indexable: true,
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    segment: 'download',
    title: 'Download Slop App (iOS, Android & Offline Games) — Slop',
    heading: 'Get the Slop App for iPhone & Android',
    description: 'Download Slop on iOS and Android to play hundreds of instant AI games, save games for offline play, and create your own games anywhere.',
    indexable: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    segment: 'offline',
    title: 'Play Offline Browser & Mobile Games — Slop',
    heading: 'Play Slop Games Offline Anywhere',
    description: 'Save your favorite Slop games to your device and play anywhere without Wi-Fi or cell service — great for flights and commutes.',
    indexable: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    segment: 'social',
    title: 'Community, Creators & Crown Rivals — Slop',
    heading: 'Slop Community & Crown Leaderboard',
    description: 'Follow indie AI game creators, chase #1 crown holders, beat high scores, and challenge rivals on Slop.',
    indexable: true,
    priority: '0.7',
    changefreq: 'daily',
  },
  {
    segment: 'quests',
    title: 'Daily Quests & Challenges — Slop',
    heading: 'Daily & Weekly Game Quests',
    description: 'Complete daily and weekly gameplay missions on Slop to earn XP, Slop Coins, and collectible character looks.',
    indexable: true,
    priority: '0.6',
    changefreq: 'daily',
  },
  {
    segment: 'shop',
    title: 'Character Shop — Customize Your Slop Avatar',
    heading: 'Slop Character Shop',
    description: 'Customize your Slop avatar with collectible shells, glowing finishes, faces, and world backdrops.',
    indexable: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  {
    segment: 'you',
    title: 'Your Profile — Slop',
    heading: 'Your Slop Profile',
    description: 'Manage your Slop character, published games, saved offline library, and favorite games.',
    indexable: false,
  },
  {
    segment: 'settings',
    title: 'Account Settings — Slop',
    heading: 'Account Settings',
    description: 'Manage your Slop account settings and preferences.',
    indexable: false,
  },
  {
    segment: 'embed',
    title: 'Play Embedded Game — Slop',
    heading: 'Play on Slop',
    description: 'Play community-made AI games embedded from Slop.',
    indexable: false,
  },
]);

export function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function resolveGameImage(thumb) {
  if (typeof thumb !== 'string' || !thumb.trim() || thumb.length > 3000) return FALLBACK_BADGE_IMAGE;
  try {
    const url = new URL(thumb.trim(), GAMES_STORAGE);
    if (
      url.protocol === 'https:' &&
      TRUSTED_MEDIA_HOSTS.has(url.hostname) &&
      !url.username && !url.password && !url.port &&
      url.pathname.startsWith('/storage/v1/object/public/')
    ) {
      return url.href;
    }
  } catch {}
  return FALLBACK_BADGE_IMAGE;
}

export function resolveProfileImage(avatarUrl) {
  if (typeof avatarUrl !== 'string' || !avatarUrl.trim() || avatarUrl.length > 2000) return FALLBACK_BADGE_IMAGE;
  try {
    const url = new URL(avatarUrl.trim());
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port) return url.href;
  } catch {}
  return FALLBACK_BADGE_IMAGE;
}

function isoDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function trimCopy(text, max = 160) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

function genreHubFor(game) {
  const id = primaryGenre(game);
  return SEO_GENRE_HUBS.find(hub => hub.id === id) || SEO_GENRE_HUBS.find(hub => hub.id === 'arcade');
}

function platformLabels(platforms) {
  const set = new Set(['Web Browser']);
  for (const p of platforms || []) {
    if (p === 'mobile') { set.add('iOS'); set.add('Android'); }
    if (p === 'desktop') set.add('Desktop');
  }
  return [...set];
}

function profileHandle(game) {
  const raw = Array.isArray(game?.profiles) ? game.profiles[0]?.username : game?.profiles?.username;
  return typeof raw === 'string' && SAFE_HANDLE.test(raw) ? raw : null;
}

function injectPageDocument(html, {title, description, canonical, image, ogType = 'website', robots = null, jsonLd = null, rootHtml = ''}) {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(trimCopy(description, 240));
  const safeImage = escapeHtml(image || DEFAULT_OG_IMAGE);
  const safeUrl = canonical ? escapeHtml(canonical) : '';
  const robotsTag = robots ? `<meta name="robots" content="${escapeHtml(robots)}">` : '';
  const jsonLdBlock = jsonLd ? `<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>` : '';

  let out = html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${safeTitle}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${safeDesc}">`)
    .replace(/<!-- SEO:ROBOTS -->/, () => robotsTag)
    .replace(/<meta property="og:type" content="[^"]*">/, () => `<meta property="og:type" content="${escapeHtml(ogType)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${safeTitle}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${safeDesc}">`)
    .replace(/<meta property="og:image" content="[^"]*">/, () => `<meta property="og:image" content="${safeImage}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, () => `<meta name="twitter:title" content="${safeTitle}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, () => `<meta name="twitter:description" content="${safeDesc}">`)
    .replace(/<meta name="twitter:image" content="[^"]*">/, () => `<meta name="twitter:image" content="${safeImage}">`)
    .replace(/<!-- SEO:JSONLD:START -->[\s\S]*?<!-- SEO:JSONLD:END -->/, () => jsonLdBlock);

  if (image && image !== DEFAULT_OG_IMAGE) {
    out = out
      .replace(/\s*<meta property="og:image:width" content="[^"]*">/, '')
      .replace(/\s*<meta property="og:image:height" content="[^"]*">/, '');
  }
  if (canonical) {
    out = out
      .replace(/<meta property="og:url" content="[^"]*">/, () => `<meta property="og:url" content="${safeUrl}">`)
      .replace(/<link rel="canonical" href="[^"]*">/, () => `<link rel="canonical" href="${safeUrl}">`);
  } else {
    out = out
      .replace(/\s*<meta property="og:url" content="[^"]*">/, '')
      .replace(/\s*<link rel="canonical" href="[^"]*">/, '');
  }
  out = out.replace(/<!-- SEO:ROOT -->/, () => rootHtml);
  return out;
}

export function sortFeaturedGames(games) {
  return [...games].sort((a, b) => {
    const qa = Number(a.qualified_play_count || 0), qb = Number(b.qualified_play_count || 0);
    if (qb !== qa) return qb - qa;
    const pa = Number(a.play_count || 0), pb = Number(b.play_count || 0);
    if (pb !== pa) return pb - pa;
    return String(b.created_at || '').localeCompare(String(a.created_at || '')) || String(a.name || '').localeCompare(String(b.name || ''));
  });
}

export function renderHomePage(appHtml, games, activeHubs = SEO_GENRE_HUBS) {
  const featured = sortFeaturedGames(games).slice(0, 24);
  const genreLinks = activeHubs.map(hub => `<li><a href="/games/${escapeHtml(hub.id)}/">${escapeHtml(hub.heading)}</a></li>`).join('');
  const gameLinks = featured.map(game => {
    const url = canonicalGameUrl(game);
    const desc = game.description ? ` — ${escapeHtml(trimCopy(game.description, 110))}` : '';
    return `<li><a href="${escapeHtml(url)}">${escapeHtml(game.name)}</a>${desc}</li>`;
  }).join('');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${ORIGIN}/#organization`,
        name: 'AI Slop Inc.',
        alternateName: 'Slop',
        url: `${ORIGIN}/`,
        logo: {'@type': 'ImageObject', url: FALLBACK_BADGE_IMAGE, width: 512, height: 512},
        sameAs: ['https://aislopinc.com'],
      },
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#website`,
        name: 'Slop',
        alternateName: ['Slop Games', 'slop.game'],
        url: `${ORIGIN}/`,
        publisher: {'@id': `${ORIGIN}/#organization`},
        description: `Play ${games.length}+ free instant browser and mobile AI games, save games offline, and create your own games on Slop.`,
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${ORIGIN}/#app`,
        name: 'Slop',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web, iOS, Android',
        url: `${ORIGIN}/`,
        publisher: {'@id': `${ORIGIN}/#organization`},
        offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'},
      },
      {
        '@type': 'ItemList',
        name: 'Popular Free Games on Slop',
        numberOfItems: featured.length,
        itemListElement: featured.map((game, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: canonicalGameUrl(game),
          name: game.name,
        })),
      },
    ],
  };
  const rootHtml = `<main class="seo-ssr"><nav aria-label="Primary"><a href="/">Slop.game</a><a href="/play/">Play</a><a href="/games/">All Games (${games.length + PLATFORM_SOFTWARE.length})</a><a href="/create/">Make a Game</a><a href="/multiplayer/">Multiplayer</a><a href="/download/">Download App</a><a href="/about/">About</a></nav><h1>Play &amp; Make Free Instant AI Games</h1><p>Explore ${games.length}+ free playable browser and mobile games built by the Slop community. Jump straight into arcade hits, endless runners, racers, puzzles, and persistent Worlds — or prompt your own game.</p><h2>Browse by Genre</h2><ul>${genreLinks}</ul><h2>Popular Games on Slop</h2><ul>${gameLinks}</ul><p><a href="/games/">View the complete Slop games directory</a></p></main>`;

  return injectPageDocument(appHtml, {
    title: 'Slop Games — Play & Make Free Instant AI Games',
    description: `Play ${games.length}+ free instant browser and mobile games, chase global crowns, save games for offline play, and make your own AI games on Slop (slop.game).`,
    canonical: `${ORIGIN}/`,
    image: DEFAULT_OG_IMAGE,
    jsonLd,
    rootHtml,
  });
}

export function renderGamePage(appHtml, game, canonical, relatedGames = []) {
  const hub = genreHubFor(game);
  const image = resolveGameImage(game.thumb);
  const handle = profileHandle(game);
  const rawDesc = (game.description || '').trim();
  const gameTitle = game.name.length <= 36
    ? `Play ${game.name} Free Online — Slop Games`
    : `${game.name} — Play Free on Slop`;
  const metaDesc = rawDesc
    ? `Play ${game.name} free in your browser on Slop. ${rawDesc}`
    : `Play ${game.name}, a free instant ${hub.label.toLowerCase()} game${handle ? ` by @${handle}` : ''} on Slop. Works right in your browser and on iOS & Android.`;
  const platforms = platformLabels(game.supported_platforms);
  const datePublished = isoDate(game.created_at);
  const dateModified = isoDate(game.updated_at);

  const videoGameNode = {
    '@type': 'VideoGame',
    name: game.name,
    description: trimCopy(rawDesc || metaDesc, 320),
    url: canonical,
    image,
    genre: hub.label,
    applicationCategory: 'Game',
    operatingSystem: platforms.join(', '),
    gamePlatform: platforms,
    playMode: game.multiplayer_mode ? 'MultiPlayer' : 'SinglePlayer',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
    publisher: {
      '@type': 'Organization',
      name: 'AI Slop Inc.',
      url: `${ORIGIN}/`,
    },
    ...(handle ? {author: {'@type': 'Person', name: `@${handle}`, url: `${ORIGIN}/@${handle}/`}} : {}),
    ...(datePublished ? {datePublished} : {}),
    ...(dateModified ? {dateModified} : {}),
  };

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'Slop Games', item: `${ORIGIN}/`},
      {'@type': 'ListItem', position: 2, name: 'All Games', item: `${ORIGIN}/games/`},
      {'@type': 'ListItem', position: 3, name: `${hub.label} Games`, item: `${ORIGIN}/games/${hub.id}/`},
      {'@type': 'ListItem', position: 4, name: game.name, item: canonical},
    ],
  };

  const relatedList = relatedGames.slice(0, 6).map(other =>
    `<li><a href="${escapeHtml(canonicalGameUrl(other))}">${escapeHtml(other.name)}</a>${other.description ? ` — ${escapeHtml(trimCopy(other.description, 90))}` : ''}</li>`
  ).join('');

  const rootHtml = `<main class="seo-ssr"><nav aria-label="Breadcrumb"><a href="/">Slop</a> / <a href="/games/">Games</a> / <a href="/games/${escapeHtml(hub.id)}/">${escapeHtml(hub.label)} Games</a> / <span>${escapeHtml(game.name)}</span></nav><article><h1>${escapeHtml(game.name)}</h1>${image !== FALLBACK_BADGE_IMAGE ? `<p><img src="${escapeHtml(image)}" alt="${escapeHtml(game.name)} cover art" width="400"></p>` : ''}<p>${escapeHtml(rawDesc || `Play ${game.name} free online right in your browser on Slop.`)}</p><p>Genre: <a href="/games/${escapeHtml(hub.id)}/">${escapeHtml(hub.label)}</a> · Type: ${game.persistent ? 'Persistent World' : 'Instant Arcade'} · Platforms: ${escapeHtml(platforms.join(', '))}${handle ? ` · Creator: <a href="/@${escapeHtml(handle)}/">@${escapeHtml(handle)}</a>` : ''}</p>${relatedList ? `<h2>More Free ${escapeHtml(hub.label)} Games on Slop</h2><ul>${relatedList}</ul>` : ''}<p><a href="/games/">Browse all Slop games</a> · <a href="/create/">Make your own game</a></p></article></main>`;

  return injectPageDocument(appHtml, {
    title: gameTitle,
    description: metaDesc,
    canonical,
    image,
    jsonLd: {'@context': 'https://schema.org', '@graph': [videoGameNode, breadcrumbNode]},
    rootHtml,
  });
}

export function renderProfilePage(appHtml, profile, authoredGames = [], featuredGames = []) {
  const username = profile.username;
  const displayName = (profile.display_name || '').trim();
  const bio = (profile.bio || '').trim();
  const canonical = `${ORIGIN}/@${username}/`;
  const image = resolveProfileImage(profile.avatar_url);
  const title = displayName && displayName.toLowerCase() !== username.toLowerCase()
    ? `@${username} (${displayName}) — Creator Profile | Slop Games`
    : `@${username} — Creator Profile | Slop Games`;
  const description = authoredGames.length > 0
    ? `Play ${authoredGames.length} free ${authoredGames.length === 1 ? 'game' : 'games'} created by @${username} on Slop${bio ? ` — ${bio}` : ''}, including ${authoredGames.slice(0, 3).map(g => g.name).join(', ')}.`
    : `${displayName ? `${displayName} (@${username})` : `@${username}`} on Slop.${bio ? ` ${bio}` : ''} Explore free instant browser and mobile games, crowns, and creators on slop.game.`;

  const personNode = {
    '@type': 'Person',
    name: displayName || `@${username}`,
    alternateName: `@${username}`,
    url: canonical,
    ...(bio ? {description: trimCopy(bio, 240)} : {}),
    ...(image !== FALLBACK_BADGE_IMAGE ? {image} : {}),
  };
  const profilePageNode = {
    '@type': 'ProfilePage',
    url: canonical,
    name: title,
    mainEntity: personNode,
  };
  const graph = [profilePageNode];
  if (authoredGames.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: `Games created by @${username}`,
      numberOfItems: authoredGames.length,
      itemListElement: authoredGames.slice(0, 50).map((game, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: game.name,
        url: canonicalGameUrl(game),
      })),
    });
  }

  const gamesSection = authoredGames.length > 0
    ? `<h2>Games by @${escapeHtml(username)} (${authoredGames.length})</h2><ul>${authoredGames.map(g => `<li><a href="${escapeHtml(canonicalGameUrl(g))}">${escapeHtml(g.name)}</a>${g.description ? ` — ${escapeHtml(trimCopy(g.description, 100))}` : ''}</li>`).join('')}</ul>`
    : `<h2>Popular Games on Slop</h2><ul>${featuredGames.slice(0, 8).map(g => `<li><a href="${escapeHtml(canonicalGameUrl(g))}">${escapeHtml(g.name)}</a></li>`).join('')}</ul>`;

  const rootHtml = `<main class="seo-ssr"><nav aria-label="Breadcrumb"><a href="/">Slop</a> / <a href="/social/">Community</a> / <span>@${escapeHtml(username)}</span></nav><h1>${escapeHtml(displayName ? `${displayName} (@${username})` : `@${username}`)}</h1>${bio ? `<p>${escapeHtml(bio)}</p>` : ''}${gamesSection}<p><a href="/games/">Browse all Slop games</a> · <a href="/play/">Play random game</a></p></main>`;

  return injectPageDocument(appHtml, {
    title,
    description,
    canonical,
    image,
    ogType: 'profile',
    jsonLd: {'@context': 'https://schema.org', '@graph': graph},
    rootHtml,
  });
}

export function renderAppRoutePage(appHtml, route, featuredGames = []) {
  const canonical = `${ORIGIN}/${route.segment}/`;
  const robots = route.indexable ? null : 'noindex, follow';
  const jsonLd = route.indexable ? {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: route.title,
        description: route.description,
        url: canonical,
        isPartOf: {'@type': 'WebSite', name: 'Slop', url: `${ORIGIN}/`},
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Slop Games', item: `${ORIGIN}/`},
          {'@type': 'ListItem', position: 2, name: route.heading, item: canonical},
        ],
      },
    ],
  } : null;

  const gameLinks = route.indexable
    ? `<h2>Featured Games on Slop</h2><ul>${featuredGames.slice(0, 10).map(g => `<li><a href="${escapeHtml(canonicalGameUrl(g))}">${escapeHtml(g.name)}</a></li>`).join('')}</ul>`
    : '';
  const rootHtml = `<main class="seo-ssr"><nav aria-label="Primary"><a href="/">Slop.game</a><a href="/games/">All Games</a><a href="/play/">Play</a><a href="/create/">Create</a><a href="/multiplayer/">Multiplayer</a><a href="/download/">Download</a></nav><h1>${escapeHtml(route.heading)}</h1><p>${escapeHtml(route.description)}</p>${gameLinks}</main>`;

  return injectPageDocument(appHtml, {
    title: route.title,
    description: route.description,
    canonical,
    image: DEFAULT_OG_IMAGE,
    robots,
    jsonLd,
    rootHtml,
  });
}

export function renderNotFoundPage(appHtml) {
  return injectPageDocument(appHtml, {
    title: 'Page Not Found — Slop Games',
    description: 'The requested page could not be found on Slop. Explore hundreds of free instant browser and mobile games on slop.game.',
    canonical: null,
    image: FALLBACK_BADGE_IMAGE,
    robots: 'noindex',
    jsonLd: null,
    rootHtml: '<main class="seo-ssr"><h1>Page not found.</h1><p>Explore free instant browser and mobile games on <a href="/">Slop</a> or browse the <a href="/games/">complete game index</a>.</p></main>',
  });
}

const hubStyle = `@font-face{font-family:Slop Sans;src:url('/assets/fonts/SlopSans-Latin.woff2') format('woff2');font-weight:100 1000;font-display:swap}*{box-sizing:border-box}body{margin:0;background:#0a101b;color:#f3f7ff;font-family:Slop Sans,system-ui,-apple-system,sans-serif;line-height:1.6}main{max-width:1080px;margin:auto;padding:28px 24px 64px}nav,footer{display:flex;gap:18px;flex-wrap:wrap;align-items:center}nav.top{margin-bottom:36px}a{color:#7cc0ff;text-underline-offset:4px}h1{font-size:clamp(32px,5.5vw,54px);line-height:1.08;letter-spacing:-1px;margin:10px 0 14px}h2{font-size:20px;line-height:1.25;margin:0 0 8px}.muted{color:#a8b5cc}.pills{display:flex;gap:10px;flex-wrap:wrap;margin:22px 0 32px}.pills a{padding:8px 14px;border:1px solid #24324a;border-radius:999px;text-decoration:none;font-size:14px;font-weight:600;color:#dbe7ff}.pills a[aria-current="page"],.pills a:hover{border-color:#7cc0ff;background:rgba(124,192,255,.12);color:#fff}.grid{list-style:none;padding:0;margin:0 0 44px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:18px}.card{border:1px solid #202d44;background:#101827;border-radius:18px;overflow:hidden;display:flex;flex-direction:column}.card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:#0c1320}.card-body{padding:18px;display:flex;flex-direction:column;gap:8px;flex:1}.card-body p{margin:0;font-size:14px;color:#c7d4ea}.card-meta{font-size:13px;color:#8fa1bf;margin-top:auto;padding-top:8px}.brand{font-size:22px;font-weight:800;text-decoration:none;color:#fff;margin-right:auto}footer{border-top:1px solid #202d44;padding-top:24px;font-size:14px;color:#8fa1bf}`;

export function renderGenreHubPage(hub, games, allHubs = SEO_GENRE_HUBS, generatedAt = new Date().toISOString()) {
  const canonical = `${ORIGIN}/games/${hub.id}/`;
  const sorted = sortFeaturedGames(games);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: hub.heading,
        description: hub.description,
        url: canonical,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: sorted.length,
          itemListElement: sorted.map((game, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: game.name,
            url: canonicalGameUrl(game),
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Slop Games', item: `${ORIGIN}/`},
          {'@type': 'ListItem', position: 2, name: 'All Games', item: `${ORIGIN}/games/`},
          {'@type': 'ListItem', position: 3, name: hub.heading, item: canonical},
        ],
      },
    ],
  };

  const pills = `<nav class="pills" aria-label="Game genres"><a href="/games/">All Games</a>${allHubs.map(other =>
    `<a href="/games/${escapeHtml(other.id)}/"${other.id === hub.id ? ' aria-current="page"' : ''}>${escapeHtml(other.label)}</a>`
  ).join('')}</nav>`;

  const cards = sorted.map(game => {
    const url = canonicalGameUrl(game);
    const img = resolveGameImage(game.thumb);
    const handle = profileHandle(game);
    const desc = trimCopy(game.description || `Play ${game.name} free online on Slop.`, 140);
    return `<li class="card"><a href="${escapeHtml(url)}"><img src="${escapeHtml(img)}" alt="${escapeHtml(game.name)} cover" loading="lazy" width="320" height="200"></a><div class="card-body"><h2><a href="${escapeHtml(url)}">${escapeHtml(game.name)}</a></h2><p>${escapeHtml(desc)}</p><div class="card-meta">${handle ? `by <a href="/@${escapeHtml(handle)}/">@${escapeHtml(handle)}</a> · ` : ''}${escapeHtml((game.supported_platforms || ['mobile']).join(', '))}</div></div></li>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(hub.title)}</title>
  <meta name="description" content="${escapeHtml(hub.description)}">
  <meta property="og:site_name" content="Slop">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(hub.title)}">
  <meta property="og:description" content="${escapeHtml(hub.description)}">
  <meta property="og:image" content="${escapeHtml(DEFAULT_OG_IMAGE)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="icon" type="image/svg+xml" sizes="any" href="/favicon-slop-cobalt.svg">
  <style>${hubStyle}</style>
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body>
<main>
  <nav class="top" aria-label="Main"><a class="brand" href="/">Slop.game</a><a href="/games/">All Games</a><a href="/play/">Play</a><a href="/create/">Create</a><a href="/download/">Get Slop</a></nav>
  <p class="muted"><a href="/">Home</a> / <a href="/games/">Games</a> / ${escapeHtml(hub.label)}</p>
  <h1>${escapeHtml(hub.heading)} (${sorted.length})</h1>
  <p class="muted">${escapeHtml(hub.description)}</p>
  ${pills}
  <ul class="grid">${cards}</ul>
  <footer><span>© 2026 AI Slop Inc. · Updated ${escapeHtml(generatedAt.slice(0, 10))}</span><a href="/about/">About</a><a href="/support/">Support</a><a href="/privacy/">Privacy</a><a href="/tos/">Terms</a></footer>
</main>
</body>
</html>
`;
}

export function renderSitemapXml({appRoutes = APP_ROUTES, genreHubs = [], games = [], platformGames = PLATFORM_SOFTWARE, profiles = [], generatedAt = new Date().toISOString()}) {
  const today = isoDate(generatedAt)?.slice(0, 10) || new Date().toISOString().slice(0, 10);
  const seen = new Set();
  const entries = [];
  const add = (loc, lastmod, changefreq, priority) => {
    if (!loc || seen.has(loc)) return;
    seen.add(loc);
    const parts = [`<loc>${escapeHtml(loc)}</loc>`];
    if (lastmod) parts.push(`<lastmod>${escapeHtml(lastmod)}</lastmod>`);
    if (changefreq) parts.push(`<changefreq>${escapeHtml(changefreq)}</changefreq>`);
    if (priority) parts.push(`<priority>${escapeHtml(priority)}</priority>`);
    entries.push(`  <url>${parts.join('')}</url>`);
  };

  add(`${ORIGIN}/`, today, 'daily', '1.0');
  add(`${ORIGIN}/games/`, today, 'daily', '0.9');
  for (const route of appRoutes) {
    if (!route.indexable) continue;
    add(`${ORIGIN}/${route.segment}/`, today, route.changefreq || 'weekly', route.priority || '0.7');
  }
  for (const staticPath of ['about', 'support', 'privacy', 'tos']) {
    add(`${ORIGIN}/${staticPath}/`, today, 'monthly', '0.5');
  }
  for (const hub of genreHubs) {
    add(`${ORIGIN}/games/${hub.id}/`, today, 'daily', '0.8');
  }
  for (const game of sortFeaturedGames(games)) {
    const mod = (isoDate(game.updated_at) || isoDate(game.created_at) || `${today}T00:00:00.000Z`).slice(0, 10);
    add(canonicalGameUrl(game), mod, 'weekly', '0.8');
  }
  for (const platformGame of platformGames) {
    add(universalGameUrl(platformGame.slug), today, 'monthly', '0.6');
  }
  for (const profile of profiles) {
    if (!profile?.username || !SAFE_HANDLE.test(profile.username)) continue;
    add(`${ORIGIN}/@${profile.username}/`, today, 'weekly', '0.6');
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}
