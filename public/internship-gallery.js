const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.postcard-gallery').forEach(gallery => {
  const track = gallery.querySelector('.postcard-gallery__track');
  const slides = [...track.children];
  const dots = [...gallery.querySelectorAll('.postcard-gallery__dots button')];
  const videos = [...gallery.querySelectorAll('video')];
  let currentSlide = 0;

  function showSlide(index) {
    track.scrollTo({
      left: index * track.clientWidth,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));

  track.addEventListener('scroll', () => {
    if (!track.clientWidth) return;
    const nextSlide = Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth));
    if (nextSlide === currentSlide) return;
    slides[currentSlide].querySelector('video')?.pause();
    dots[currentSlide].removeAttribute('aria-current');
    dots[nextSlide].setAttribute('aria-current', 'true');
    currentSlide = nextSlide;
  }, { passive: true });

  track.addEventListener('keydown', event => {
    if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const nextSlide = currentSlide + (event.key === 'ArrowRight' ? 1 : -1);
    showSlide(Math.max(0, Math.min(slides.length - 1, nextSlide)));
  });

  gallery.closest('dialog').addEventListener('close', () => {
    videos.forEach(video => video.pause());
  });
});
