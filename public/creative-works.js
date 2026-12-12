const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
let opening = false;

export function connectWorkFolder(folder, dialog, stage, showGallery) {
  folder.addEventListener('click', async () => {
    if (opening || dialog.open) return;
    opening = true;

    try {
      if (motion.matches) {
        folder.classList.add('work-folder--opening');
        const previews = folder.getAnimations({ subtree: true })
          .filter(animation => animation.animationName === 'folder-preview-pop');
        await Promise.allSettled(previews.map(animation => animation.finished));
      }

      const origin = folder.querySelector('.work-folder__art').getBoundingClientRect();
      folder.focus({ preventScroll: true });
      showGallery();
      if (motion.matches) launchWorks(dialog, stage, origin);

      dialog.addEventListener('close', () => {
        folder.classList.remove('work-folder--opening');
      }, { once: true });
    } finally {
      if (!dialog.open) folder.classList.remove('work-folder--opening');
      opening = false;
    }
  });
}

function launchWorks(dialog, stage, origin) {
  const target = stage.getBoundingClientRect();
  const x = origin.left + origin.width / 2 - (target.left + target.width / 2);
  const y = origin.top + origin.height * .34 - (target.top + target.height / 2);
  dialog.classList.add('work-gallery--entering');

  const entrance = stage.animate([
    { translate: `${x}px ${y}px`, scale: .3, opacity: .15 },
    { translate: '0 -8px', scale: 1.025, opacity: 1, offset: .78 },
    { translate: '0 0', scale: 1, opacity: 1 },
  ], { duration: 460, easing: 'cubic-bezier(.18, .72, .28, 1)' });

  const finish = () => dialog.classList.remove('work-gallery--entering');
  entrance.finished.then(finish, finish);
  dialog.addEventListener('close', () => entrance.cancel(), { once: true });
}

const gallery = document.getElementById('folder-gallery');
const title = gallery.querySelector('h2');
const images = gallery.querySelector('.folder-gallery__images');

document.querySelectorAll('.work-folder[aria-controls="folder-gallery"]').forEach(folder => {
  connectWorkFolder(folder, gallery, images, () => {
    title.textContent = folder.querySelector('.work-folder__label').textContent;

    const previews = [...folder.querySelectorAll('.work-folder__photo')].map(thumbnail => {
      const preview = new Image(480, 480);
      preview.src = thumbnail.src;
      preview.alt = thumbnail.dataset.previewAlt;
      return preview;
    });

    images.replaceChildren(...previews);
    gallery.showModal();
  });
});
