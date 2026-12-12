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
  autoplayFallback.abort();
  if (music.paused) playMusic();
  else music.pause();
});

document.addEventListener('click', event => {
  if (!event.isTrusted || control.contains(event.target)) return;
  autoplayFallback.abort();
  if (music.paused) playMusic();
}, { capture: true, signal: autoplayFallback.signal });

updateControl();
if (music.paused) playMusic();
else autoplayFallback.abort();
