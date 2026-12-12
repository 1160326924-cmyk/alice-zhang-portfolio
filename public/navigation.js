const header = document.querySelector('.site-header');
const links = Array.from(document.querySelectorAll('.site-nav a'));
const destinations = links.map(link => document.querySelector(link.hash));
const homeScene = destinations[0].querySelector('.home-scene');
const greeting = document.querySelector('.introduction h1');
const envelope = homeScene.querySelector('.sticker--envelope');
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const experienceEntrance = window.matchMedia('(max-width: 600px)').matches ? '.experience-card' : '.experience-cards';
const entranceSelector = [
  '.section-placeholder h2',
  '.about-profile__name', '.about-profile__intro', '.about-education', '.about-traits',
  '.about-portrait', '.about-skills',
  '.experience-heading p', '.experience-summary', experienceEntrance,
  '.creative-heading p', '.work-folders', '.contact-heading p', '.contact-scene',
].join(', ');
const pendingEntrances = new Set();
const activeEntrances = new Map();
const pendingEntrance = 'section-content-pending';
let entranceObserver;
let entranceInset;
let currentIndex = links.findIndex(link => link.hasAttribute('aria-current'));
let framePending = false;
let envelopeNavigation;

function updatePage() {
  framePending = false;
  const headerBottom = header.getBoundingClientRect().bottom;
  const sectionTops = destinations.map(section => section.getBoundingClientRect().top);
  const sectionIndex = sectionTops.findLastIndex(top => top <= headerBottom + 24);
  const nextIndex = Math.max(0, sectionIndex);

  if (motion.matches) updateHomeScroll(headerBottom);
  if (nextIndex > 0 && !envelopeNavigation) envelope.classList.remove('is-opening');
  if (nextIndex === currentIndex) return;
  links[currentIndex]?.removeAttribute('aria-current');
  links[nextIndex].setAttribute('aria-current', 'location');
  currentIndex = nextIndex;
}

function updateHomeScroll(headerBottom) {
  const viewportHeight = window.innerHeight;
  const scroll = window.scrollY;
  const scene = homeScene.getBoundingClientRect();
  const fullViewScroll = Math.max(0, scene.bottom + scroll - viewportHeight);
  const travel = Math.min(scene.height, Math.max(0, scroll - fullViewScroll));
  homeScene.style.setProperty('--home-travel', `${travel}px`);
  homeScene.style.setProperty('--home-clip-top', `${headerBottom - scene.top}px`);
  homeScene.classList.toggle('home-scene--scrolling', travel > 0);
}

function prepareSectionContent() {
  if (!motion.matches || typeof IntersectionObserver !== 'function' || !Element.prototype.animate) return;
  document.querySelectorAll(entranceSelector).forEach(element => {
    element.classList.add(pendingEntrance);
    pendingEntrances.add(element);
  });
  syncEntranceObserver();
}

function syncEntranceObserver() {
  if (!motion.matches) {
    pendingEntrances.forEach(element => revealContent(element, false));
    activeEntrances.forEach(entrance => entrance.cancel());
    return;
  }
  if (!pendingEntrances.size) return;

  const bottomInset = Math.round(window.innerHeight * .12);
  if (bottomInset === entranceInset) return;
  entranceInset = bottomInset;
  entranceObserver?.disconnect();
  entranceObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) revealContent(target, true);
    });
  }, {
    rootMargin: `0px 0px -${bottomInset}px 0px`,
  });
  pendingEntrances.forEach(element => entranceObserver.observe(element));
}

function revealContent(element, animate) {
  if (!pendingEntrances.delete(element)) return;
  element.classList.remove(pendingEntrance);
  entranceObserver.unobserve(element);
  if (!animate || !motion.matches || element.matches(':focus-within')) return;

  const entrance = element.animate([
    { opacity: 0, translate: '0 28px' },
    { opacity: 1, translate: '0 0' },
  ], {
    duration: 440,
    easing: 'cubic-bezier(.22, .72, .26, 1)',
  });
  activeEntrances.set(element, entrance);
  const clear = () => activeEntrances.delete(element);
  entrance.finished.then(clear, clear);
}

function prepareGreeting() {
  const image = greeting.querySelector('img');
  const imageWidth = Number(image.getAttribute('width'));
  // Each cut is [top, bottom] in image pixels. The last angled cuts follow the italic glyphs.
  const cuts = [
    [0, 0], [192, 192], [286, 286], [401, 401], [575, 575], [812, 812],
    [1062, 1062], [1207, 1143], [1299, 1235], [1438, 1374], [1582, 1518], [1641, 1641],
  ];
  const rates = [-.12, -.22, -.28, .06, .2, -.08, -.19, .17, -.23, .23, -.16];
  const percent = x => `${x / imageWidth * 100}%`;
  const letters = document.createElement('span');
  letters.className = 'greeting-glyphs';
  letters.setAttribute('aria-hidden', 'true');
  rates.forEach((rate, index) => {
    const [leftTop, leftBottom] = cuts[index];
    const [rightTop, rightBottom] = cuts[index + 1];
    const glyph = image.cloneNode();
    glyph.alt = '';
    glyph.removeAttribute('fetchpriority');
    glyph.style.clipPath = `polygon(${percent(leftTop)} 0, ${percent(rightTop)} 0, ${percent(rightBottom)} 100%, ${percent(leftBottom)} 100%)`;
    glyph.style.setProperty('--scroll-rate', rate);
    letters.append(glyph);
  });
  greeting.append(letters);
}

function scheduleUpdate() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(updatePage);
}

envelope.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  envelope.classList.add('is-opening');
  if (!motion.matches) return;

  event.preventDefault();
  if (envelopeNavigation) return;
  envelopeNavigation = window.setTimeout(() => {
    envelopeNavigation = undefined;
    if (location.hash === envelope.hash) {
      const contact = document.querySelector(envelope.hash);
      contact.scrollIntoView();
      contact.focus({ preventScroll: true });
    } else {
      location.hash = envelope.hash;
    }
  }, 430);
});

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('resize', syncEntranceObserver);
window.addEventListener('pageshow', scheduleUpdate);
window.addEventListener('hashchange', scheduleUpdate);
window.addEventListener('hashchange', () => {
  if (location.hash === envelope.hash) return;
  clearTimeout(envelopeNavigation);
  envelopeNavigation = undefined;
  envelope.classList.remove('is-opening');
});
motion.addEventListener('change', scheduleUpdate);
motion.addEventListener('change', syncEntranceObserver);
document.addEventListener('focusin', event => {
  const element = event.target.closest(entranceSelector);
  if (!element) return;
  revealContent(element, false);
  activeEntrances.get(element)?.cancel();
});
prepareGreeting();
prepareSectionContent();
updatePage();
