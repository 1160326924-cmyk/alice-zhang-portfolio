import { connectWorkFolder } from './creative-works.js';

const dialog = document.getElementById('design-gallery');
const folder = document.querySelector('[aria-controls="design-gallery"]');
const carousel = dialog.querySelector('.focus-carousel');
const stage = carousel.querySelector('.focus-carousel__stage');
const indicators = carousel.querySelector('.focus-carousel__dots');
const play = carousel.querySelector('.focus-carousel__play');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const categories = [
  { number: '01', title: '公众号排版', images: [
    ['wechat-layout-01', 1080, 2704],
    ['wechat-layout-02', 1080, 2500],
    ['wechat-layout-03', 272, 590],
  ] },
  { number: '02', title: 'PPT排版', images: [
    ['ppt-layout-01', 2400, 2451],
    ['ppt-layout-02', 2346, 1809],
  ] },
  { number: '03', title: 'IP形象设计', images: [
    ['ip-01', 1414, 2000],
  ] },
  { number: '04', title: '海报设计', images: [
    ['poster-design-01', 2404, 3400],
    ['poster-design-02', 1417, 1890],
    ['poster-design-03', 1181, 1772],
    ['poster-design-04', 1280, 1810],
    ['scrapbook-poster-01', 1080, 720],
    ['scrapbook-poster-02', 1080, 720],
  ] },
  { number: '05', title: '手帐拼贴', images: [
    ['scrapbook-collage-01', 1900, 1900],
    ['scrapbook-collage-02', 1900, 1900],
    ['scrapbook-collage-03', 1900, 1900],
    ['scrapbook-collage-04', 592, 537],
    ['scrapbook-collage-05', 1900, 1900],
    ['scrapbook-collage-07', 1425, 1900],
  ] },
];
const works = categories.flatMap(({ number, title, images }) =>
  images.map(([file, width, height]) => ({
    number, title, width, height, src: `images/design/${file}.webp`,
  }))
);
const count = works.length;
const visibleRadius = Math.min(2, Math.floor((count - 1) / 2));
const transitionDuration = 600;
const wrap = index => ((index % count) + count) % count;

let position = count;
let pendingIndex;
let finishTimer;
let autoTimer;
let playing = true;
let hovering = false;

// Repeated slots let cards enter from the opposite edge without crossing the center.
const cards = Array.from({ length: count * 3 }, (_, slot) => {
  const index = wrap(slot);
  const work = works[index];
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'focus-carousel__card';
  card.style.setProperty('--work-ratio', work.width / work.height);
  card.setAttribute('aria-label', `第 ${index + 1} 张，${work.number} ${work.title}`);
  const image = new Image(work.width, work.height);
  image.alt = '';
  image.decoding = 'async';
  image.draggable = false;

  const caption = document.createElement('span');
  caption.className = 'focus-carousel__caption';
  const number = document.createElement('span');
  number.className = 'focus-carousel__number';
  number.textContent = work.number;
  const label = document.createElement('span');
  label.textContent = work.title;
  caption.append(number, label);
  card.append(image, caption);
  card.addEventListener('click', () => goTo(index));
  return card;
});

const dots = works.map((work, index) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', `查看第 ${index + 1} 张，${work.number} ${work.title}`);
  dot.addEventListener('click', () => goTo(index));
  return dot;
});

function render(instant = false) {
  stage.classList.toggle('is-resetting', instant);
  const focusedSlot = cards.indexOf(document.activeElement);
  if (focusedSlot >= 0 && Math.abs(focusedSlot - position) > visibleRadius) {
    cards[position].inert = false;
    cards[position].focus({ preventScroll: true });
  }

  cards.forEach((card, slot) => {
    const offset = slot - position;
    const distance = Math.abs(offset);
    const visible = distance <= visibleRadius;
    card.style.setProperty('--focus-slot', Math.max(-3, Math.min(3, offset)));
    card.dataset.distance = distance;
    card.dataset.visible = visible;
    card.inert = !visible;
    card.setAttribute('aria-current', String(distance === 0));
  });
  dots.forEach((dot, index) => dot.setAttribute('aria-current', String(wrap(position) === index)));

  if (instant) {
    // Resolve the new positions before re-enabling transitions.
    stage.getBoundingClientRect();
    stage.classList.remove('is-resetting');
  }
}

function scheduleAuto() {
  clearTimeout(autoTimer);
  const focus = document.activeElement;
  const focused = carousel.contains(focus) && focus !== play;
  if (!dialog.open || !playing || motion.matches || document.hidden || hovering || focused || finishTimer || count < 2) return;
  autoTimer = setTimeout(() => goTo(wrap(position + 1)), 3800);
}

function settle() {
  finishTimer = undefined;
  const centered = count + wrap(position);
  if (position !== centered) {
    position = centered;
    render(true);
  }
  const next = pendingIndex;
  pendingIndex = undefined;
  if (next === undefined) scheduleAuto();
  else goTo(next);
}

function goTo(index) {
  if (finishTimer) {
    pendingIndex = index;
    return;
  }
  let step = index - wrap(position);
  if (Math.abs(step) > count / 2) step -= Math.sign(step) * count;
  if (!step) {
    scheduleAuto();
    return;
  }

  clearTimeout(autoTimer);
  position += step;
  render(motion.matches);
  if (motion.matches) settle();
  else finishTimer = setTimeout(settle, transitionDuration);
}

function stepBy(step) {
  goTo(wrap((pendingIndex ?? position) + step));
}

function updatePlay() {
  const label = playing ? '暂停自动播放' : '开启自动播放';
  play.hidden = motion.matches || count < 2;
  play.textContent = playing ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', label);
  play.title = label;
  scheduleAuto();
}

connectWorkFolder(folder, dialog, stage, () => {
  if (!stage.childElementCount) {
    cards.forEach((card, slot) => {
      card.firstElementChild.src = works[wrap(slot)].src;
    });
    stage.append(...cards);
    indicators.append(...dots);
  }
  position = count;
  dialog.showModal();
  render(true);
  updatePlay();
});

dialog.addEventListener('close', () => {
  clearTimeout(finishTimer);
  clearTimeout(autoTimer);
  finishTimer = undefined;
  pendingIndex = undefined;
  hovering = false;
});

carousel.querySelectorAll('[data-design-step]').forEach(button => {
  button.addEventListener('click', () => stepBy(Number(button.dataset.designStep)));
});

play.addEventListener('click', () => {
  playing = !playing;
  updatePlay();
});

dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  stepBy(event.key === 'ArrowRight' ? 1 : -1);
});

stage.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  const overCard = !!event.target.closest('.focus-carousel__card');
  if (hovering !== overCard) {
    hovering = overCard;
    scheduleAuto();
  }
});

stage.addEventListener('pointerleave', () => {
  hovering = false;
  scheduleAuto();
});

dialog.addEventListener('focusin', scheduleAuto);
dialog.addEventListener('focusout', () => queueMicrotask(scheduleAuto));
document.addEventListener('visibilitychange', scheduleAuto);
motion.addEventListener('change', updatePlay);
