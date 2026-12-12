const about = document.querySelector('.section-about');

for (const card of about.querySelectorAll('.about-skill')) {
  const detail = card.querySelector('.about-skill__back');

  function setFlipped(flipped) {
    card.setAttribute('aria-pressed', String(flipped));
    detail.setAttribute('aria-hidden', String(!flipped));
    if (flipped) card.setAttribute('aria-describedby', detail.id);
    else card.removeAttribute('aria-describedby');
  }

  card.addEventListener('click', () => {
    setFlipped(card.getAttribute('aria-pressed') === 'false');
  });

  card.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') setFlipped(false);
  });
}

const traits = about.querySelector('.about-traits');
let pinnedTrait;

function hideTrait() {
  pinnedTrait?.classList.remove('about-trait--pinned');
  pinnedTrait = undefined;
}

traits.addEventListener('click', event => {
  const trait = event.target.closest('button')?.closest('.about-trait');
  if (!trait) return;
  const shouldPin = pinnedTrait !== trait;
  hideTrait();
  if (shouldPin) {
    trait.classList.remove('about-trait--dismissed');
    trait.classList.add('about-trait--pinned');
    pinnedTrait = trait;
  }
});

document.addEventListener('click', event => {
  if (!traits.contains(event.target)) hideTrait();
});

traits.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  hideTrait();
  event.target.closest('.about-trait')?.classList.add('about-trait--dismissed');
});

for (const trait of traits.children) {
  trait.addEventListener('focusout', () => trait.classList.remove('about-trait--dismissed'));
  trait.addEventListener('pointerleave', () => trait.classList.remove('about-trait--dismissed'));
}
