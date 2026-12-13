const music = document.getElementById('portfolio-music');
const control = document.querySelector('.site-nav__music');
const autoplayFallback = new AbortController();

function updateControl() {
  const playing = !music.paused && !music.ended;
  control.classList.toggle('is-playing', playing);
  control.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} Taylor Swift-Daylight`);
}

function playMusic() {
  music.play().catch(updateControl);
}

music.volume = .5;
music.addEventListener('play', () => {
  autoplayFallback.abort();
  updateControl();
});
music.addEventListener('pause', updateControl);
music.addEventListener('ended', updateControl);

control.addEventListener('click', () => {
  if (music.paused) {
    playMusic();
  } else {
    autoplayFallback.abort();
    music.pause();
  }
});

function resumeOnInteraction(event) {
  if (!event.isTrusted || control.contains(event.target)) return;
  if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
  if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
  if (event.type === 'keydown' && navigator.userActivation?.isActive === false) return;
  if (music.paused) playMusic();
}

for (const type of ['pointerdown', 'pointerup', 'keydown', 'click']) {
  document.addEventListener(type, resumeOnInteraction, {
    capture: true,
    signal: autoplayFallback.signal,
  });
}

updateControl();
if (music.paused) playMusic();
else autoplayFallback.abort();
