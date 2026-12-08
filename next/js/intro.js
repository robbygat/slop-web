// The app's cold start, once per session: the S cycles its five print fills, then flies into
// the nav mark. Loaded before three.js so nothing delays it. Skipped under reduced motion.
import {playIntro} from './brand-s.js';

playIntro({
  onDone() {
    document.documentElement.classList.add('intro-done');
    dispatchEvent(new Event('slop:intro-done'));
  },
});
