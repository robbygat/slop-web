// Game and World pages: the Play button opens the shared player in place (its href, the game
// in the Slop web app, is the no-JavaScript fallback), and the preview plays while on screen.
import {openGame, openWorld, wirePlayer} from './player.js';

wirePlayer();

const name = document.querySelector('h1')?.textContent.trim() || 'Slop';

for (const a of document.querySelectorAll('[data-world], [data-game]')) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // "open in a new tab" keeps working
    e.preventDefault();
    if (a.dataset.world) openWorld({id: a.dataset.world, name});
    else openGame({slug: a.dataset.game, name, wide: 'wide' in a.dataset});
  });
}

const video = document.querySelector('.gp-media video');
if (video && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!video.getAttribute('src')) video.src = video.dataset.src;
      video.play().catch(() => {});
    } else if (!video.paused) video.pause();
  }, {threshold: 0.2}).observe(video);
}
