const scene = document.querySelector('.contact-scene');
const answer = scene.querySelector('.contact-phone__answer');
const details = document.getElementById('contact-details');
const art = scene.querySelector('.contact-phone__art');
const socket = art.querySelector('.contact-phone__socket');
const canvas = art.querySelector('.contact-phone__cord');
const brush = canvas.getContext('2d');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const lift = { progress: 0 };

let pickup;
let answered = false;
let onScreen = false;
let ringFinished = false;
let audio;
let ringVolume;

function cubic(t, a, b, c, d) {
  const inverse = 1 - t;
  return inverse ** 3 * a + 3 * inverse ** 2 * t * b + 3 * inverse * t ** 2 * c + t ** 3 * d;
}

function drawCord() {
  if (!brush || !canvas.width) return;
  const frame = art.getBoundingClientRect();
  const jack = socket.getBoundingClientRect();
  const width = art.clientWidth;
  const height = art.clientHeight;
  const x = jack.left - frame.left;
  const y = jack.top - frame.top;
  const ratio = canvas.width / width;
  brush.setTransform(ratio, 0, 0, ratio, 0, 0);
  brush.clearRect(0, 0, width, height);
  brush.beginPath();

  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const coil = Math.sin(Math.PI * t) * width * .019;
    const turn = t * Math.PI * 26;
    const px = cubic(t, x, -width * .06, width * .035, width * .29)
      + Math.sin(turn) * coil;
    const py = cubic(t, y, height * .54, height * .95, height * .74)
      + Math.cos(turn) * coil;
    if (i === 0) brush.moveTo(px, py);
    else brush.lineTo(px, py);
  }

  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  brush.lineWidth = width * .014;
  brush.strokeStyle = '#82575e';
  brush.stroke();
  brush.lineWidth = width * .006;
  brush.strokeStyle = '#d4a0a3';
  brush.stroke();
}

function drawPhone() {
  art.style.setProperty('--pickup', lift.progress);
  drawCord();
}

new ResizeObserver(() => {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(art.clientWidth * scale);
  canvas.height = Math.round(art.clientHeight * scale);
  drawCord();
}).observe(art);

function soundRing() {
  const start = audio.currentTime;
  for (const offset of [0, .31]) {
    const pulse = audio.createGain();
    pulse.gain.setValueAtTime(.001, start + offset);
    pulse.gain.exponentialRampToValueAtTime(.105, start + offset + .025);
    pulse.gain.exponentialRampToValueAtTime(.001, start + offset + .235);
    pulse.connect(ringVolume);

    let remainingNotes = 2;
    for (const frequency of [420, 480]) {
      const note = audio.createOscillator();
      note.type = 'triangle';
      note.frequency.value = frequency;
      note.connect(pulse);
      note.start(start + offset);
      note.stop(start + offset + .24);
      note.onended = () => {
        note.disconnect();
        remainingNotes--;
        if (remainingNotes === 0) pulse.disconnect();
      };
    }
  }
}

function syncRinging() {
  const ringing = onScreen && !answered && !document.hidden;
  scene.classList.toggle('is-ringing', ringing);
  if (!ringing) {
    if (ringVolume) ringVolume.gain.value = 0;
    return;
  }

  if (ringFinished || audio?.state !== 'running') return;
  ringFinished = true;
  ringVolume.gain.value = .55;
  soundRing();
}

async function enableSound(event) {
  if (ringFinished || !event.isTrusted || answer.contains(event.target)) return;
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || audio?.state === 'running') return;
  try {
    if (!audio) {
      audio = new Audio();
      ringVolume = audio.createGain();
      ringVolume.gain.value = 0;
      ringVolume.connect(audio.destination);
      audio.addEventListener('statechange', syncRinging);
    }
    await audio.resume();
    syncRinging();
  } catch {
    // The motion still indicates the incoming call if audio is blocked.
  }
}

new IntersectionObserver(([entry]) => {
  const visible = entry.intersectionRatio >= .55;
  if (onScreen && !visible) ringFinished = true;
  onScreen = visible;
  syncRinging();
}, { threshold: .55 }).observe(scene);

document.addEventListener('visibilitychange', syncRinging);
document.addEventListener('click', enableSound, { capture: true, passive: true });
document.addEventListener('keydown', enableSound, { capture: true, passive: true });

answer.addEventListener('click', () => {
  answered = !answered;
  ringFinished = true;
  answer.setAttribute('aria-expanded', String(answered));
  if (answered) answer.setAttribute('aria-label', '收起联系方式');
  else answer.removeAttribute('aria-label');
  details.inert = !answered;
  scene.classList.toggle('is-answered', answered);
  syncRinging();

  const progress = answered ? 1 : 0;
  pickup?.kill();
  if (window.gsap && !reduced.matches) {
    pickup = window.gsap.to(lift, { progress, duration: .48, ease: 'power2.inOut', onUpdate: drawPhone });
  } else {
    lift.progress = progress;
    drawPhone();
  }
});
