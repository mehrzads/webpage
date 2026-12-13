// Positions read from the two recorded runs in episode 50 (game.gif and hook.gif).
// Each square is 8 * row + column. The starting tail and middle are 34 and 35.
// https://github.com/mehrzads/slides/tree/main/50_reinforcement_learning/clips
const recordings = {
  game: {
    heads: [
      36, 37, 38, 30, 22, 14, 6, 7, 15, 23, 31, 30, 38, 37, 36, 35, 34, 33, 41, 42, 43, 44, 45, 46, 47,
      39, 31, 23, 22, 21, 29, 37, 45, 44, 43, 42, 41, 40, 32, 33, 34, 35, 36, 37, 38, 30, 22, 21, 13,
      14, 14,
    ],
    apples: [6, 33, 46, 23, 40, 38, 21, 28],
    outcome:
      'Seven apples. This model takes a few detours, but it keeps coming back for the next apple until it runs into itself.',
  },
  loop: {
    heads: [
      36, 28, 20, 12, 4, 5, 13, 21, 29, 37, 45, 53, 61, 60, 52, 44, 36, 28, 20, 12, 4, 5, 6, 14, 22, 30,
      38, 46, 54, 62, 61, 53, 45, 37, 29, 21, 13, 5, 6, 14, 22, 30, 38, 46, 54, 62, 61, 53, 45, 37, 29,
      21, 13, 5, 6, 14, 22, 30, 38, 46, 54, 62, 61, 53, 45, 37, 29, 21, 13, 5, 6, 14, 22, 30, 38, 46,
      54, 62, 61, 53, 45, 37, 29, 21, 13, 5, 6, 7, 15, 23, 31, 39, 47, 55, 63, 62, 54, 46, 38, 30, 22,
      14, 6, 7, 15, 23, 31, 39, 39,
    ],
    apples: [6, 33],
    outcome:
      'One apple. The reward model had learned to value longer games. Going in circles kept the snake alive and the reward high.',
  },
};

function replayFrames({ heads, apples }) {
  const body = [35, 34];
  let score = 0;
  return heads.map((head) => {
    if (head === apples[score]) score++;
    // The final frame holds the previous position.
    if (head !== body[0]) body.unshift(head);
    body.length = 3 + score;
    return { body: [...body], apple: apples[score], score };
  });
}

function drawBoard(canvas, { body, apple, score }) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 64; i++) {
    const x = (i % 8) * 12,
      y = Math.floor(i / 8) * 12;
    ctx.fillStyle = '#202724';
    ctx.fillRect(x + 1, y + 1, 11, 11);
    if (i === apple) {
      ctx.fillStyle = '#ff5827';
      ctx.fillRect(x + 2, y + 4, 9, 6);
      ctx.fillRect(x + 3, y + 3, 7, 8);
      ctx.fillRect(x + 7, y + 1, 3, 2);
    } else if (body.includes(i)) {
      ctx.fillStyle = i === body[0] ? '#ffbd75' : '#fff2d4';
      ctx.fillRect(x + 1, y + 1, 11, 11);
      if (i === body[0]) {
        ctx.fillStyle = '#141513';
        ctx.fillRect(x + 3, y + 4, 2, 3);
        ctx.fillRect(x + 8, y + 4, 2, 3);
      }
    }
  }
  if (score !== undefined) {
    ctx.fillStyle = '#fff2d4';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('SCORE', 100, 40);
    ctx.fillStyle = '#ff6936';
    // 3 × 5 bitmap digits, kept sharp even on the small CRT.
    const digits = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111'];
    [...String(score).padStart(2, '0')].forEach((digit, column) => {
      [...digits[digit]].forEach((row, y) => {
        for (let x = 0; x < 3; x++)
          if (row & (4 >> x)) ctx.fillRect(103 + column * 12 + x * 3, 46 + y * 3, 3, 3);
      });
    });
  }
}

function setupWorkshop(select, root, motion) {
  const weather = select('.weather').getContext('2d');
  function atmosphere(t) {
    weather.clearRect(0, 0, 368, 267);
    const dark = root.classList.contains('dark');
    if (dark) {
      weather.fillStyle = '#fff5bd';
      for (const [x, y] of [
        [134, 41],
        [207, 32],
        [184, 38],
      ]) {
        const n = Math.round(1 + Math.sin(t * 0.12 + x));
        weather.fillRect(x - n, y, 2 * n + 1, 1);
        weather.fillRect(x, y - n, 1, 2 * n + 1);
      }
    } else {
      weather.fillStyle = '#181915';
      for (const [x, y] of [
        [132, 40],
        [145, 44],
        [150, 36],
        [159, 40],
      ]) {
        const dx = Math.round(10 * Math.sin(t * 0.04 + x / 60));
        const dy = Math.round(Math.sin(t * 0.46 + x) + 1);
        weather.fillRect(x + dx, y, 2, 1);
        weather.fillRect(x + dx - 2, y - dy, 2, 1);
        weather.fillRect(x + dx + 2, y - dy, 2, 1);
      }
    }
    // A curl of steam over the coffee.
    for (let i = 0; i < 16; i++) {
      weather.fillStyle = 'rgba(255,235,193,' + (0.75 - i * 0.045) + ')';
      weather.fillRect(228 + Math.round(Math.sin(t * 0.24 - i * 0.45) * 1.6), 225 - i, 2, 1);
    }
  }
  const explore = select('#explore');
  explore.hidden = false;
  explore.addEventListener('click', () => {
    const revealed = explore.getAttribute('aria-pressed') === 'true';
    explore.setAttribute('aria-pressed', String(!revealed));
    explore.querySelector('span').firstChild.textContent = revealed ? 'Explore' : 'Hide hints';
  });
  for (const button of document.querySelectorAll('[data-panel]')) {
    const panel = document.getElementById(button.dataset.panel);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => panel.showModal());
  }
  for (const panel of document.querySelectorAll('.note, .retreat')) {
    panel.querySelector('.close').addEventListener('click', () => panel.close());
    panel.addEventListener('click', (e) => {
      const box = panel.getBoundingClientRect();
      if (
        e.clientX < box.left ||
        e.clientX > box.right ||
        e.clientY < box.top ||
        e.clientY > box.bottom
      )
        panel.close();
    });
  }
  drawBoard(select('.prediction canvas'), { body: [36, 35, 34], apple: 38 });
  const game = replayFrames(recordings.game);
  const loop = replayFrames(recordings.loop);
  const screen = select('.monitor canvas');
  const replay = select('#experiment');
  const move = select('#move');
  const playback = select('#playback');
  let frames = loop;
  let timer, monitorTimer;
  let index = 34,
    elapsed = 0;
  let onScreen = false;
  function monitor() {
    clearInterval(monitorTimer);
    drawBoard(screen, game[index]);
    atmosphere(elapsed);
    if (onScreen && !motion.matches && !document.hidden && !select('dialog[open]')) {
      monitorTimer = setInterval(() => {
        atmosphere(++elapsed);
        if (elapsed % 2 === 0) {
          index = (index + 1) % game.length;
          drawBoard(screen, game[index]);
        }
      }, 110);
    }
  }
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    monitor();
  }).observe(screen);
  new MutationObserver(monitor).observe(root, { attributes: true, attributeFilter: ['class'] });
  motion.addEventListener('change', monitor);
  document.addEventListener('visibilitychange', monitor);
  for (const panel of document.querySelectorAll('dialog')) {
    panel.addEventListener('toggle', monitor);
  }

  function render() {
    const state = frames[move.valueAsNumber];
    move.setAttribute('aria-valuetext', 'Frame ' + (+move.value + 1) + ', score ' + state.score);
    drawBoard(select('.replay canvas'), state);
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    playback.textContent = +move.value === frames.length - 1 ? 'Replay' : 'Play';
  }
  function play() {
    if (+move.value === frames.length - 1) move.value = 0;
    render();
    playback.textContent = 'Pause';
    timer = setInterval(() => {
      move.stepUp();
      render();
      if (+move.value === frames.length - 1) pause();
    }, 150);
  }
  function choose(name) {
    frames = name === 'game' ? game : loop;
    select('#outcome').textContent = recordings[name].outcome;
    move.max = frames.length - 1;
    move.value = 0;
    for (const button of document.querySelectorAll('[data-run]')) {
      button.setAttribute('aria-pressed', String(button.dataset.run === name));
    }
    pause();
    render();
    if (!motion.matches) play();
  }
  for (const button of document.querySelectorAll('[data-run]')) {
    button.addEventListener('click', () => choose(button.dataset.run));
  }
  select('.monitor').addEventListener('click', () => choose('loop'));
  playback.addEventListener('click', () => (timer ? pause() : play()));
  move.addEventListener('input', () => {
    pause();
    render();
  });
  replay.addEventListener('close', pause);
  motion.addEventListener('change', pause);
}
