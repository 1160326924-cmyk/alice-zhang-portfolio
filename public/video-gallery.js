import { connectWorkFolder } from './creative-works.js';

const dialog = document.getElementById('video-gallery');
const folder = document.querySelector('[aria-controls="video-gallery"]');
const content = dialog.querySelector('.video-gallery__content');
const intro = document.getElementById('video-gallery-intro');
const stage = dialog.querySelector('.video-gallery__stage');
const deck = stage.querySelector('.video-film-deck');
const films = [...deck.querySelectorAll('.video-film')];
const details = stage.querySelector('.video-gallery__details');
const projects = [...details.querySelectorAll('.video-detail')];
const closeForm = dialog.querySelector('form');
const back = dialog.querySelector('.video-gallery__back');
const timeline = dialog.querySelector('.video-timeline');
const stops = [...timeline.querySelectorAll('.video-timeline__stop')];
const nodes = [...timeline.querySelectorAll('.video-timeline__node')];
const dragSurfaces = [timeline, deck];
const players = [...dialog.querySelectorAll('.video-stills__frame--play')].map(button => {
  const player = document.getElementById(button.getAttribute('aria-controls'));
  const video = player.querySelector('video');
  button.addEventListener('click', () => {
    if (!video.poster) video.poster = video.dataset.poster;
    player.showModal();
    video.play().catch(() => {
      // The native controls remain available when playback requires a second gesture.
    });
  });
  player.addEventListener('close', () => video.pause());
  return player;
});

let active = 0;
let expanded = false;
let drag;
let wheelTimer;
let wheelDistance = 0;
let wheelSelected = false;

function positionWorks(center) {
  stops.forEach((stop, index) => {
    const offset = index - center;
    stop.style.setProperty('--offset', offset);
    films[index].style.setProperty('--offset', offset);
  });
}

function setExpanded(next, moveFocus = false) {
  expanded = next;
  intro.hidden = next;
  deck.hidden = next;
  films[active].setAttribute('aria-expanded', String(next));
  details.hidden = !next;
  timeline.hidden = next;
  closeForm.hidden = next;
  back.hidden = !next;
  projects.forEach((project, index) => { project.hidden = !next || index !== active; });
  if (next) {
    dialog.setAttribute('aria-labelledby', projects[active].getAttribute('aria-labelledby'));
    dialog.removeAttribute('aria-describedby');
  } else {
    dialog.removeAttribute('aria-labelledby');
    dialog.setAttribute('aria-describedby', intro.id);
  }
  content.scrollTop = 0;
  if (moveFocus) (next ? projects[active] : films[active]).focus({ preventScroll: true });
}

function select(index) {
  active = index;
  setExpanded(false);
  positionWorks(active);
  nodes.forEach((node, item) => {
    const current = item === index;
    const distance = Math.abs(item - index);
    if (current) node.setAttribute('aria-current', 'true');
    else node.removeAttribute('aria-current');
    films[item].dataset.distance = distance;
    films[item].style.setProperty('--film-layer', films.length - distance);
    films[item].classList.toggle('is-current', current);
    films[item].setAttribute('aria-label', current
      ? `查看${node.textContent}详情`
      : `切换到${node.textContent}`);
  });
}

function step(direction) {
  const index = Math.max(0, Math.min(nodes.length - 1, active + direction));
  if (index !== active) select(index);
}

films.forEach((film, index) => film.addEventListener('click', () => {
  if (index === active) setExpanded(true, true);
  else select(index);
}));
back.addEventListener('click', () => setExpanded(false, true));
nodes.forEach((node, index) => node.addEventListener('click', () => {
  if (index !== active) select(index);
}));

function navigateWorks(event) {
  if (!event.target.closest('button')) return;
  switch (event.key) {
    case 'ArrowLeft': step(-1); break;
    case 'ArrowRight': step(1); break;
    case 'Home': select(0); break;
    case 'End': select(nodes.length - 1); break;
    default: return;
  }
  event.preventDefault();
  const controls = event.currentTarget === deck ? films : nodes;
  controls[active].focus({ preventScroll: true });
}

deck.addEventListener('keydown', navigateWorks);
timeline.addEventListener('keydown', navigateWorks);

function resetWheel() {
  wheelDistance = 0;
  wheelSelected = false;
}

dialog.addEventListener('wheel', event => {
  const overTimeline = timeline.contains(event.target);
  const contentCanScroll = content.scrollHeight > content.clientHeight + 1;
  const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
  if (event.ctrlKey || expanded || (!overTimeline && !horizontal && contentCanScroll)) return;

  const delta = horizontal ? event.deltaX : event.deltaY;
  if (!delta) return;
  event.preventDefault();
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(resetWheel, 150);
  if (wheelSelected) return;

  wheelDistance += event.deltaMode === 0 ? delta : delta * 20;
  if (Math.abs(wheelDistance) >= 22) {
    step(Math.sign(wheelDistance));
    wheelSelected = true;
  }
}, { passive: false });

function startDrag(event) {
  if (drag || !event.isPrimary || event.button !== 0) return;
  const surface = event.currentTarget;
  drag = {
    id: event.pointerId,
    surface,
    x: event.clientX,
    y: event.clientY,
    travel: Math.min(surface.clientWidth * .3, 120),
    captured: false,
  };
}

function ownsDrag(event) {
  return drag?.id === event.pointerId && drag.surface === event.currentTarget;
}

function moveDrag(event) {
  if (!ownsDrag(event)) return;
  const dx = event.clientX - drag.x;
  if (!drag.captured) {
    const dy = Math.abs(event.clientY - drag.y);
    if (Math.abs(dx) < 12 || Math.abs(dx) <= dy) return;
    drag.captured = true;
    drag.surface.setPointerCapture(event.pointerId);
    dragSurfaces.forEach(surface => surface.classList.add('is-dragging'));
  }
  const center = active - dx / drag.travel;
  positionWorks(Math.max(0, Math.min(nodes.length - 1, center)));
}

function clearDrag() {
  drag = undefined;
  dragSurfaces.forEach(surface => surface.classList.remove('is-dragging'));
  positionWorks(active);
}

function endDrag(event) {
  if (!ownsDrag(event)) return;
  const distance = event.clientX - drag.x;
  const shouldStep = drag.captured && Math.abs(distance) >= drag.travel / 2;
  clearDrag();
  if (shouldStep) step(-Math.sign(distance));
}

for (const surface of dragSurfaces) {
  surface.addEventListener('pointerdown', startDrag);
  surface.addEventListener('pointermove', moveDrag);
  surface.addEventListener('pointerup', endDrag);
  surface.addEventListener('pointerleave', event => {
    if (ownsDrag(event) && !drag.captured) clearDrag();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    surface.addEventListener(type, event => {
      if (ownsDrag(event)) clearDrag();
    });
  }
}

dialog.addEventListener('cancel', event => {
  if (!expanded) return;
  event.preventDefault();
  setExpanded(false, true);
});

connectWorkFolder(folder, dialog, stage, () => {
  select(0);
  dialog.showModal();
});

dialog.addEventListener('close', () => {
  players.forEach(player => { if (player.open) player.close(); });
  clearTimeout(wheelTimer);
  resetWheel();
  clearDrag();
});
