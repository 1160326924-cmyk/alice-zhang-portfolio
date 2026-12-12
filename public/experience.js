const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let turning = false;

function unfoldPostcard(postcard, stamp) {
  const frame = postcard.getBoundingClientRect();
  const x = stamp.left + stamp.width / 2 - (frame.left + frame.width / 2);
  const y = stamp.top + stamp.height / 2 - (frame.top + frame.height / 2);
  const width = stamp.width / frame.width;
  const height = stamp.height / frame.height;

  postcard.animate([
    { transform: `translate(${x}px, ${y}px) perspective(1150px) rotateY(-87deg) scale(${width}, ${height})` },
    { transform: 'translate(0, 0) perspective(1150px) rotateY(0deg) scale(1, 1)' },
  ], { duration: 460, easing: 'cubic-bezier(.21, .74, .27, 1)' });
}

document.querySelectorAll('.experience-card').forEach(card => {
  const postcard = document.getElementById(card.getAttribute('aria-controls'));
  const front = card.querySelector('.experience-card__turn');
  const layout = postcard.querySelector('.experience-postcard__layout');
  const story = postcard.querySelector('.experience-postcard__story');

  function showPostcard() {
    for (const video of postcard.querySelectorAll('video[data-poster]')) {
      video.poster = video.dataset.poster;
      delete video.dataset.poster;
    }
    postcard.showModal();
  }

  card.addEventListener('click', async () => {
    if (turning || postcard.open) return;
    card.focus({ preventScroll: true });

    if (reducedMotion.matches) {
      showPostcard();
      return;
    }

    turning = true;
    const stamp = card.getBoundingClientRect();
    const flip = front.animate([
      { transform: 'rotateY(0deg)' },
      { transform: 'rotateY(87deg)' },
    ], { duration: 185, easing: 'ease-in', fill: 'forwards' });

    try {
      await flip.finished;
      showPostcard();
      unfoldPostcard(postcard, stamp);
    } finally {
      flip.cancel();
      turning = false;
    }
  });

  postcard.addEventListener('close', () => {
    layout.scrollTop = 0;
    story.scrollTop = 0;
  });
});
