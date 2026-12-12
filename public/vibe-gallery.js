import { connectWorkFolder } from './creative-works.js';

const dialog = document.getElementById('vibe-gallery');
const folder = document.querySelector('[aria-controls="vibe-gallery"]');
const scroller = dialog.querySelector('.vibe-gallery__scroll');
const travelCode = dialog.querySelector('.vibe-story__travel-code');
const timeline = dialog.querySelector('.skill-workflow__timeline');
const stepScroller = dialog.querySelector('.skill-workflow__steps');
const steps = [...stepScroller.querySelectorAll('.skill-workflow__step')];
const chapters = [...dialog.querySelectorAll('.vibe-story__chapter')];
const previews = [...dialog.querySelectorAll('[data-vibe-preview]')];
const nodes = [...timeline.querySelectorAll('button')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const slideAppearance = [
  { scale: 1, opacity: 1 },
  { scale: .82, opacity: .54 },
  { scale: .66, opacity: .24 },
  { scale: .55, opacity: 0 },
];

function connectCarousel(carousel) {
  const stage = carousel.querySelector('.vibe-carousel__stage');
  const slides = [...stage.querySelectorAll('.vibe-carousel__slide')];
  const dots = [...carousel.querySelectorAll('.vibe-carousel__dots button')];
  const status = carousel.querySelector('.vibe-carousel__status');

  let activeSlide = 0;
  let drag;
  let wheelGesture;

  function selectSlide(index, announce = false) {
    const count = slides.length;
    activeSlide = (index + count) % count;
    slides.forEach((slide, position) => {
      let offset = (position - activeSlide + count) % count;
      if (offset > count / 2) offset -= count;
      const distance = Math.min(Math.abs(offset), slideAppearance.length - 1);
      const { scale, opacity } = slideAppearance[distance];
      const current = position === activeSlide;
      slide.style.setProperty('--slide-offset', Math.sign(offset) * distance);
      slide.style.setProperty('--slide-scale', scale);
      slide.style.setProperty('--slide-opacity', opacity);
      slide.style.setProperty('--slide-depth', slideAppearance.length - distance);
      slide.setAttribute('aria-hidden', String(!current));
      if (current) dots[position].setAttribute('aria-current', 'true');
      else dots[position].removeAttribute('aria-current');
    });
    status.textContent = announce ? dots[activeSlide].getAttribute('aria-label') : '';
  }

  carousel.querySelectorAll('[data-direction]').forEach(arrow => {
    arrow.addEventListener('click', () => selectSlide(activeSlide + Number(arrow.dataset.direction), true));
  });
  dots.forEach((dot, index) => dot.addEventListener('click', () => selectSlide(index, true)));

  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    selectSlide(activeSlide + (event.key === 'ArrowRight' ? 1 : -1), true);
  });

  carousel.addEventListener('wheel', event => {
    if (drag || event.ctrlKey) return;

    const { deltaMode, deltaX, deltaY, shiftKey, timeStamp } = event;
    const shiftScroll = shiftKey && deltaX === 0;
    const horizontal = shiftScroll ? deltaY : deltaX;
    const vertical = shiftScroll ? 0 : deltaY;
    if (Math.abs(horizontal) <= Math.abs(vertical)) return;
    event.preventDefault();

    // Momentum events belong to the same swipe until the wheel stream goes idle.
    if (!wheelGesture || timeStamp - wheelGesture.lastEvent >= 180) {
      wheelGesture = { distance: 0, advanced: false, lastEvent: timeStamp };
    }
    wheelGesture.lastEvent = timeStamp;
    if (wheelGesture.advanced) return;

    const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? stage.clientWidth : 1;
    wheelGesture.distance += horizontal * unit;
    if (Math.abs(wheelGesture.distance) >= 36) {
      wheelGesture.advanced = true;
      selectSlide(activeSlide + Math.sign(wheelGesture.distance), true);
    }
  }, { passive: false });

  function endDrag() {
    if (!drag) return;
    const { pointerId } = drag;
    drag = undefined;
    stage.classList.remove('is-dragging');
    stage.style.removeProperty('--drag-offset');
    if (stage.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
  }

  stage.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      step: slides[activeSlide].offsetWidth * .51,
      axis: null,
    };
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.axis && Math.max(Math.abs(x), Math.abs(y)) >= 8) {
      drag.axis = Math.abs(x) > Math.abs(y) ? 'x' : 'y';
    }
    if (drag.axis !== 'x') return;

    const offset = Math.max(-drag.step, Math.min(drag.step, x));
    stage.classList.add('is-dragging');
    stage.style.setProperty('--drag-offset', `${offset}px`);
  });

  stage.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.pointerId) return;
    const distance = event.clientX - drag.x;
    const shouldAdvance = drag.axis === 'x' && Math.abs(distance) >= Math.min(44, drag.step * .45);
    endDrag();
    if (shouldAdvance) selectSlide(activeSlide + (distance < 0 ? 1 : -1), true);
  });

  function cancelDrag(event) {
    if (event.pointerId === drag?.pointerId) endDrag();
  }

  stage.addEventListener('pointercancel', cancelDrag);
  stage.addEventListener('lostpointercapture', cancelDrag);
  stage.addEventListener('dragstart', event => event.preventDefault());

  selectSlide(0);
  return {
    reset() {
      endDrag();
      wheelGesture = undefined;
      selectSlide(0);
    },
  };
}

let activeStep = -1;
let activePreview = -1;

function selectStep(index) {
  if (index === activeStep) return;
  activeStep = index;
  timeline.style.setProperty('--step-progress', index / (steps.length - 1));
  nodes.forEach((node, position) => {
    if (position === index) node.setAttribute('aria-current', 'step');
    else node.removeAttribute('aria-current');
  });
}

function syncTimeline() {
  const threshold = stepScroller.getBoundingClientRect().top + stepScroller.clientHeight * .36;
  const index = steps.findLastIndex(step => step.getBoundingClientRect().top <= threshold);
  selectStep(Math.max(0, index));
}

function selectPreview(index) {
  if (index === activePreview) return;
  const previous = previews[activePreview];
  if (previous?.contains(document.activeElement)) scroller.focus({ preventScroll: true });
  activePreview = index;
  if (index !== 0) travelCode.open = false;
  previews.forEach((preview, position) => {
    const current = position === index;
    preview.classList.toggle('is-active', current);
    preview.inert = !current;
    preview.setAttribute('aria-hidden', String(!current));
  });
}

function syncPreview() {
  if (!dialog.open) return;
  const threshold = scroller.getBoundingClientRect().top + scroller.clientHeight * .55;
  const index = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= threshold);
  selectPreview(Math.max(0, index));
}

nodes.forEach((node, index) => {
  node.addEventListener('click', () => {
    const delta = steps[index].getBoundingClientRect().top - stepScroller.getBoundingClientRect().top;
    stepScroller.scrollTo({
      top: stepScroller.scrollTop + delta,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  });
});

const carousels = [...dialog.querySelectorAll('.vibe-carousel')].map(connectCarousel);
const entrance = previews[0].querySelector('.vibe-carousel__slide');
connectWorkFolder(folder, dialog, entrance, () => {
  carousels.forEach(carousel => carousel.reset());
  selectPreview(0);
  dialog.showModal();
  scroller.scrollTop = 0;
  stepScroller.scrollTop = 0;
  selectStep(0);
});

travelCode.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !travelCode.open) return;
  event.preventDefault();
  travelCode.open = false;
});

dialog.addEventListener('close', () => { travelCode.open = false; });
scroller.addEventListener('scroll', syncPreview, { passive: true });
stepScroller.addEventListener('scroll', syncTimeline, { passive: true });
window.addEventListener('resize', () => {
  if (!dialog.open) return;
  syncPreview();
  syncTimeline();
});
