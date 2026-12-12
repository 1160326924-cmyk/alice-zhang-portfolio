import { connectWorkFolder } from './creative-works.js';

const works = [
  ['01', '暗色背景前的红色郁金香'],
  ['03', '树荫下的湖面和沿岸座椅'],
  ['04', '阳光逆照下的街边人影'],
  ['05', '蓝天下的金色银杏和路灯'],
  ['06', '从枯树枝后望见的古建筑'],
  ['07', '斜阳照亮一排尖顶建筑'],
  ['08', '湖对岸的白塔'],
  ['10', '阳光下粉色与橙色相间的花田'],
  ['11', '泰晤士河岸边的伦敦眼'],
  ['13', '泰晤士河上的船和远处的城市天际线'],
  ['15', '从垂柳枝间望见的白色拱桥'],
  ['16', '绿叶间波光粼粼的水面和一群海鸥'],
  ['17', '蓝天下招牌旁的黄色与紫色小黄人雕塑'],
  ['02', '金黄的银杏叶与红墙彩檐'],
  ['09', '秋日树林里穿过树干的阳光'],
  ['12', '深色叶片间盛开的粉黄渐变月季'],
  ['14', '蓝天下的伦敦塔桥'],
  ['18', '湖畔的粉色花丛与远处的喷泉'],
];

const dialog = document.getElementById('photo-gallery');
const folder = document.querySelector('[aria-controls="photo-gallery"]');
const carousel = dialog.querySelector('.depth-carousel');
const viewport = carousel.querySelector('.depth-carousel__viewport');
const stage = viewport.querySelector('.depth-carousel__stage');
const play = carousel.querySelector('.depth-carousel__play');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const { gsap } = window;
const count = works.length;
const state = { position: 0 };
let active = 0;
let playing = true;
let hover = false;
let drag;
let tween;
let autoTimer;
let wheelTimer;
let advanceDistance = 150;

const wrap = index => ((index % count) + count) % count;
const signedDistance = offset => wrap(offset + count / 2) - count / 2;

const photos = works.map(([, description]) => {
  const photo = document.createElement('img');
  photo.className = 'depth-carousel__photo';
  photo.alt = description;
  photo.decoding = 'async';
  photo.draggable = false;
  return photo;
});

function layout() {
  photos.forEach((photo, index) => {
    const distance = signedDistance(index - state.position);
    const depth = Math.max(0, distance);
    const opacity = Math.max(0, Math.min(1, 1 + distance, 5 - distance));
    photo.hidden = opacity === 0;
    if (photo.hidden) return;

    if (!photo.hasAttribute('src')) {
      const [file] = works[index];
      photo.src = `images/photography/${file}.webp`;
    }

    photo.style.transform = `translate(-50%, -50%) translateX(${distance * advanceDistance}px) translateZ(${-distance * 220}px) rotateY(${Math.min(depth, 1) * 22}deg)`;
    photo.style.filter = `brightness(${Math.max(0.15, 1 - depth * 0.2)}) blur(${Math.min(6, depth * 1.5)}px)`;
    photo.style.opacity = opacity;
    photo.style.zIndex = Math.round(2000 - distance * 20);
  });
}

function select(index) {
  active = index;
  photos.forEach((photo, i) => photo.setAttribute('aria-hidden', String(i !== index)));
}

function scheduleAuto() {
  clearTimeout(autoTimer);
  const focus = document.activeElement;
  const focused = carousel.contains(focus) && focus !== play;
  if (!dialog.open || !playing || reducedMotion.matches || document.hidden || hover || focused || drag || wheelTimer) return;
  autoTimer = setTimeout(() => goTo(active + 1), 3200);
}

function goTo(index) {
  clearTimeout(wheelTimer);
  wheelTimer = undefined;
  tween?.kill();
  select(wrap(index));
  if (gsap && !reducedMotion.matches) {
    tween = gsap.to(state, {
      position: state.position + signedDistance(index - state.position),
      duration: 0.7,
      ease: 'power3.out',
      onUpdate: layout,
      onComplete: () => {
        state.position = active;
        layout();
      },
    });
  } else {
    state.position = active;
    layout();
  }
  scheduleAuto();
}

function updatePlayButton() {
  const label = playing ? '暂停自动播放' : '开启自动播放';
  play.hidden = reducedMotion.matches;
  play.textContent = playing ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', label);
  play.title = label;
  scheduleAuto();
}

function resizeStage() {
  if (!dialog.open) return;
  advanceDistance = Math.min(150, viewport.clientWidth * 0.17);
  layout();
}

new ResizeObserver(resizeStage).observe(viewport);

connectWorkFolder(folder, dialog, stage, () => {
  stage.append(...photos);
  state.position = 0;
  select(0);
  dialog.showModal();
  resizeStage();
  updatePlayButton();
});

dialog.addEventListener('close', () => {
  tween?.kill();
  clearTimeout(autoTimer);
  clearTimeout(wheelTimer);
  wheelTimer = undefined;
  drag = undefined;
  hover = false;
  viewport.classList.remove('is-dragging');
});

carousel.querySelectorAll('[data-photo-step]').forEach(button => {
  button.addEventListener('click', () => goTo(active + Number(button.dataset.photoStep)));
});

play.addEventListener('click', () => {
  playing = !playing;
  updatePlayButton();
});

dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  goTo(active + (event.key === 'ArrowRight' ? 1 : -1));
});

dialog.addEventListener('focusin', scheduleAuto);
dialog.addEventListener('focusout', () => queueMicrotask(scheduleAuto));
document.addEventListener('visibilitychange', scheduleAuto);
reducedMotion.addEventListener('change', updatePlayButton);

viewport.addEventListener('pointerleave', () => {
  hover = false;
  scheduleAuto();
});

viewport.addEventListener('wheel', event => {
  if (event.ctrlKey) return;
  event.preventDefault();
  tween?.kill();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  const pixels = delta * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? viewport.clientWidth : 1);
  state.position += Math.max(-0.6, Math.min(0.6, pixels / 185));
  layout();
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => goTo(Math.round(state.position)), 130);
  scheduleAuto();
}, { passive: false });

viewport.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  viewport.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX };
  scheduleAuto();
});

viewport.addEventListener('pointermove', event => {
  if (!drag && event.pointerType === 'mouse') {
    const photo = photos[active].getBoundingClientRect();
    const overPhoto = event.clientX >= photo.left && event.clientX <= photo.right
      && event.clientY >= photo.top && event.clientY <= photo.bottom;
    if (hover !== overPhoto) {
      hover = overPhoto;
      scheduleAuto();
    }
  }
  if (drag?.id !== event.pointerId) return;
  const offset = event.clientX - drag.x;
  if (drag.start === undefined && Math.abs(offset) < 5) return;
  if (drag.start === undefined) {
    tween?.kill();
    clearTimeout(wheelTimer);
    wheelTimer = undefined;
    drag.start = state.position;
    viewport.classList.add('is-dragging');
  }
  state.position = drag.start - offset / Math.max(125, viewport.clientWidth * 0.3);
  layout();
});

function finishDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const moved = drag.start !== undefined;
  drag = undefined;
  viewport.classList.remove('is-dragging');
  if (moved) goTo(Math.round(state.position));
  else scheduleAuto();
}

viewport.addEventListener('pointerup', finishDrag);
viewport.addEventListener('pointercancel', finishDrag);
viewport.addEventListener('lostpointercapture', finishDrag);
