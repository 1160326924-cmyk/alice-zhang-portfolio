const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const particleCount = 7;
const shapes = [
  { symbol: '♥︎', name: 'heart' },
  { symbol: '★︎', name: 'star' },
  { symbol: '✿︎', name: 'flower' },
];

function popConfetti(x, y) {
  const { gsap } = window;
  if (!gsap || reducedMotion.matches) return;
  const burst = document.createElement('span');
  burst.className = 'confetti-pop';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = `${x}px`;
  burst.style.top = `${y}px`;

  const ring = document.createElement('span');
  ring.className = 'confetti-pop__ring';
  burst.append(ring);
  const modal = [...document.querySelectorAll('dialog:modal')].at(-1);
  (modal || document.body).append(burst);

  const random = gsap.utils.random;
  const timeline = gsap.timeline({ onComplete: () => burst.remove() });
  timeline.fromTo(ring,
    { scale: .4, opacity: .65 },
    { scale: 3.2, opacity: 0, duration: .48, ease: 'power2.out' },
    0,
  );

  const firstShape = random(0, shapes.length - 1, 1);
  for (let index = 0; index < particleCount; index++) {
    const shape = shapes[(firstShape + index) % shapes.length];
    const particle = document.createElement('span');
    particle.className = `confetti-pop__particle confetti-pop__particle--${shape.name}`;
    particle.textContent = shape.symbol;
    particle.style.fontSize = `${random(11, 20, 1)}px`;
    burst.append(particle);

    const angle = (-64 + index * 128 / (particleCount - 1) + random(-6, 6)) * Math.PI / 180;
    const distance = random(48, 102);
    const peakX = Math.sin(angle) * distance;
    const peakY = -Math.cos(angle) * distance;
    const turn = random(-60, 60);
    timeline.fromTo(particle,
      { x: 0, y: 0, scale: 0, rotation: 0, opacity: 1 },
      {
        keyframes: [
          { x: peakX, y: peakY, scale: random(.85, 1.15), rotation: turn, duration: random(.27, .35), ease: 'power3.out' },
          { x: peakX * 1.18, y: peakY + random(35, 62), rotation: turn * 1.6, opacity: 0, duration: random(.32, .45), ease: 'power2.in' },
        ],
      },
      0,
    );
  }
}

document.addEventListener('click', event => {
  let { clientX: x, clientY: y } = event;
  // Keyboard activation does not supply pointer coordinates.
  if (event.detail === 0 && event.target instanceof Element) {
    const bounds = event.target.getBoundingClientRect();
    x = bounds.left + bounds.width / 2;
    y = bounds.top + bounds.height / 2;
  }
  // Resolve the topmost layer after any click action opens or closes a dialog.
  requestAnimationFrame(() => popConfetti(x, y));
}, { capture: true, passive: true });
