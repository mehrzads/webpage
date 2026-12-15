const root = document.documentElement;
const select = (selector) => document.querySelector(selector);
const theme = select('#theme-toggle');
const disc = select('.light');

disc.addEventListener('click', () => theme.click());
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
select('#current-year').textContent = new Date().getFullYear();

// Only the public timestamp is fetched here. The API token stays in GitHub Actions.
const availability = select('#availability');
const snapshot = 'https://raw.githubusercontent.com/mehrzads/webpage/availability/next.json';
const minute = 60000;
let expires = 0;
let lastCheck = 0;

async function showAvailability() {
  if (!availability || document.hidden) return;
  const now = Date.now();
  if (now >= expires) availability.replaceChildren();
  if (now - lastCheck < 5 * minute) return;
  lastCheck = now;
  try {
    const response = await fetch(snapshot, { credentials: 'omit', signal: AbortSignal.timeout(8000) });
    if (!response.ok) return;
    const { checkedAt, next } = await response.json();
    const checked = Date.parse(checkedAt);
    const deadline = checked + 60 * minute;
    if (!Number.isFinite(checked) || deadline <= Date.now() || checked > Date.now() + minute) return;
    const line = document.createElement('small');
    if (next === null) {
      line.textContent = 'No openings in the next 14 days';
      expires = deadline;
    } else {
      const time = Date.parse(next);
      if (!Number.isFinite(time) || time <= Date.now() || time > checked + 14 * 86400000 + minute) return;
      const slot = document.createElement('time');
      slot.dateTime = new Date(time).toISOString();
      slot.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: 'short', month: 'short', day: 'numeric',
        hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
      }).format(time);
      line.append('Next available: ', slot);
      expires = Math.min(deadline, time);
    }
    availability.replaceChildren(line);
  } catch {
    // The booking button always opens the live calendar, even if the snapshot fails.
  }
}
showAvailability();
setInterval(showAvailability, minute);
document.addEventListener('visibilitychange', showAvailability);

function setTheme(dark) {
  root.classList.toggle('dark', dark);
  theme.setAttribute('aria-label', dark ? 'Switch to day' : 'Switch to night');
  disc.setAttribute('aria-label', theme.getAttribute('aria-label'));
  select('meta[name="theme-color"]').content = dark ? '#151820' : '#f8f6ed';
  drawScene();
}
theme.addEventListener('click', () => {
  const dark = !root.classList.contains('dark');
  setTheme(dark);
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch {}
});
systemTheme.addEventListener('change', (event) => {
  try {
    if (localStorage.getItem('theme')) return;
  } catch {}
  setTheme(event.matches);
});

const nav = select('#navigation');
const menu = select('#menu');
function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', (event) => {
  showMenu(!nav.classList.contains('open'));
  if (!event.detail && nav.classList.contains('open')) nav.querySelector('a').focus();
});
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', (event) => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) showMenu(false);
});

// One quiet, slowly changing score. Schedule the notes in audio time
// so the rhythm is independent of the frame rate of the landscape.
const sound = select('#sound');
let audio, volume, scoreTimer;
function playPhrase() {
  const scale = [146.83, 220, 293.66, 329.63, 369.99, 440, 587.33, 659.26];
  const bass = scale[Math.floor(Math.random() * 3)] / 2;
  function note(frequency, delay, attack, duration, level) {
    const voice = audio.createOscillator();
    const envelope = audio.createGain();
    const t = audio.currentTime + delay;
    voice.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(level, t + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    voice.connect(envelope).connect(volume);
    voice.start(t);
    voice.stop(t + duration);
  }
  note(bass, 0, 3, 15, 0.085);
  note(bass * 2.005, 0, 4, 15, 0.046);
  for (let beat = 0; beat < 8; beat++) {
    if (beat && Math.random() < 0.38) continue;
    const pitch = scale[2 + Math.floor(Math.random() * 6)];
    note(pitch, beat, 0.075, 5, 0.038);
    note(pitch * 2, beat, 0.035, 1.6, 0.006);
    note(pitch, beat + 0.55, 0.15, 5, 0.011);
  }
}
function setSound(enabled) {
  if (enabled) {
    audio = new AudioContext();
    audio.resume();
    volume = audio.createGain();
    volume.connect(audio.destination);
    playPhrase();
    scoreTimer = setInterval(playPhrase, 8000);
  } else if (audio) {
    clearInterval(scoreTimer);
    const previous = audio;
    volume.gain.setTargetAtTime(0, audio.currentTime, 0.045);
    setTimeout(() => previous.close(), 300);
    audio = null;
  }
  sound.setAttribute('aria-pressed', String(enabled));
  select('.music').setAttribute('aria-pressed', String(enabled));
  select('.music').textContent = select('#sound-label').textContent = enabled
    ? 'Sound on'
    : 'Sound off';
}
select('.music').hidden = sound.hidden = !window.AudioContext;
select('.music').addEventListener('click', () => sound.click());
sound.addEventListener('click', () => setSound(!audio));
addEventListener('pagehide', () => setSound(false));

// Keep real watch links for modified clicks and browsers without a dialog.
const player = select('#player');
const playing = select('#playing');
for (const link of document.querySelectorAll('.video-frame, .gpu-episode')) {
  const id = new URL(link.href).searchParams.get('v');
  link.setAttribute('aria-haspopup', 'dialog');
  link.querySelector('img[src$="maxresdefault.jpg"]')?.addEventListener(
    'error',
    (event) => {
      event.target.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
    },
    { once: true },
  );
  link.addEventListener('click', (event) => {
    if (!player.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setSound(false);
    const title = link.querySelector('strong') || link.parentElement.querySelector('h3');
    select('#playing-title').textContent = title.textContent;
    playing.href = link.href;
    const frame = document.createElement('iframe');
    frame.title = select('#playing-title').textContent;
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.append(frame);
    player.showModal();
  });
}
select('#player button').addEventListener('click', () => player.close());
player.addEventListener('click', (event) => {
  if (event.target === player) player.close();
});
player.addEventListener('close', () => player.querySelector('iframe')?.remove());

// A transparent layer over the static print, in the same pixel coordinates.
const canvas = select('.retreat canvas');
const brush = canvas.getContext('2d');
const flock = [
  [201, 96, 5],
  [222, 76, 7],
  [239, 88, 4],
  [259, 69, 5],
  [189, 80, 3],
  [274, 99, 4],
];
let time = 0;
function drawScene() {
  const night = root.classList.contains('dark');
  brush.clearRect(0, 0, 620, 360);
  brush.fillStyle = night ? '#fff1cc' : '#181915';
  if (night) {
    for (let i = 1; i < 30; i++) {
      const x = 145 + ((i * 167) % 400);
      const y = 9 + ((i * 43) % 100);
      const size = Math.round(Math.sin(time * 1.8 + i) + 1);
      if (x > 240 && x < 390 && y > 44) continue;
      brush.fillRect(x - size, y, size * 2 + 1, 1);
      brush.fillRect(x, y - size, 1, size * 2 + 1);
    }
  } else {
    flock.forEach(([x, y, span], i) => {
      const phase = time * 0.22 + i * 0.35;
      x += Math.round(30 * Math.sin(phase));
      y += Math.round(8 * Math.sin(phase * 2 + i));
      const flap = Math.sin(time * 3 + i * 2);
      for (let j = -span; j <= span; j++) {
        const dy = Math.round(Math.sqrt(Math.abs(j) * span) * (0.42 + 0.18 * flap));
        brush.fillRect(x + j, y - dy, 1, Math.abs(j) < span * 0.72 ? 2 : 1);
      }
    });
  }
  if (disc.matches(':hover, :focus-visible')) {
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * i) / 10;
      const r = 76 + 2 * Math.sin(time * 3);
      brush.fillStyle = night ? '#ffe5a4' : '#ff4f1f';
      for (let step = 0; step < (i % 2 ? 4 : 10); step++) {
        brush.fillRect(
          Math.round(318 + (r + step) * Math.cos(angle)),
          Math.round(119 + (r + step) * Math.sin(angle)),
          2,
          2,
        );
      }
    }
  }
  // Broken lines of light on the lake.
  for (let i = 0; i < 80; i++) {
    const phase = time * 0.9 + i * 23;
    const length = Math.round(5 + 5 * Math.cos(phase));
    brush.fillStyle = night ? '#ffdfa9' : i % 3 ? '#f8f6ed' : '#ff4f1f';
    const x = 269 + ((i * 53) % 85) + Math.round(Math.sin(phase) * 6);
    brush.fillRect(x, 266 + ((i * 29) % 93), length, 1);
  }
}
for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
  disc.addEventListener(event, drawScene);
}
let frame,
  visible,
  last = 0;
function tick(now) {
  if (now - last >= 80) {
    time += Math.min((now - last) / 1000, 0.12);
    last = now;
    drawScene();
  }
  frame = requestAnimationFrame(tick);
}
function animate() {
  cancelAnimationFrame(frame);
  if (visible && !motion.matches) frame = requestAnimationFrame(tick);
}
motion.addEventListener('change', animate);
setTheme(root.classList.contains('dark'));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  animate();
}).observe(canvas);
setupWorkshop(select, motion);
