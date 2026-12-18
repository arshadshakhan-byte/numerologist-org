const carousel = document.querySelector('.reader-carousel');
const stories = carousel.querySelector('.reader-stories');
const cards = Array.from(stories.querySelectorAll('.reader-letter'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const rotationDelay = 5000;

let current = 0;
let inView = !('IntersectionObserver' in window);
let timer;

// Pause only while a keyboard user has focused the reviews, so a tap or
// click never leaves the carousel stuck on a single review.
function keyboardPaused() {
  return stories === document.activeElement && stories.matches(':focus-visible');
}

function scheduleRotation() {
  window.clearTimeout(timer);
  if (reducedMotion.matches || !inView || keyboardPaused() || document.hidden) return;
  timer = window.setTimeout(() => {
    cards[current].removeAttribute('data-active');
    current = (current + 1) % cards.length;
    cards[current].setAttribute('data-active', '');
    scheduleRotation();
  }, rotationDelay);
}

function updateMotionPreference() {
  if (reducedMotion.matches) stories.removeAttribute('tabindex');
  else stories.tabIndex = 0;
  scheduleRotation();
}

stories.addEventListener('focus', scheduleRotation);
stories.addEventListener('blur', scheduleRotation);
document.addEventListener('visibilitychange', scheduleRotation);
reducedMotion.addEventListener('change', updateMotionPreference);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.3;
    scheduleRotation();
  }, { threshold: 0.3 });
  observer.observe(stories);
}

cards[current].setAttribute('data-active', '');
carousel.classList.add('is-ready');
updateMotionPreference();
