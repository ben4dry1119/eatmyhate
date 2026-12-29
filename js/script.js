(() => {
  const button = document.getElementById('logoHit');
  const scan = document.getElementById('asciiCanvas');
  const sctx = scan.getContext('2d');
  const fx = document.getElementById('fxCanvas');
  const ctx = fx.getContext('2d');
  const chars = '▓▒░#%*@+=:;!?/\\|()[]{}<>~^_.,-';
  const tentacleChars = '╱╲╳╱╲▓▒░#%&*+=:;!?';
  const mask = document.createElement('canvas');
  const mctx = mask.getContext('2d', { willReadFrequently: true });
  const slow = matchMedia('(prefers-reduced-motion: reduce)').matches ? .25 : 1;

  // Телефон: то же условие, что у css/mobile.css. На ПК всё остаётся как было
  const phone = matchMedia('(pointer: coarse) and (max-width: 640px), (pointer: coarse) and (max-height: 500px)');
  let CW = 5, CH = 7; // размер ячейки ASCII-логотипа
  const logoSize = () => phone.matches ? Math.min(w * .152, h * .8) : Math.min(132, Math.max(42, w * .105));

  const ARMS = phone.matches ? 11 : 15;
  const MAX_SPARKS = phone.matches ? 500 : 1800;
  const BURST_MS = 2600;
  let W = 0, H = 0, cx = 0, cy = 0, w = 0, h = 0, pixels = null;
  let scanning = false, pointer = { x: .5, y: .5 };
  let burstAt = -1e9, tapAt = -1e9, taps = 0, hit = [], sparks = [], last = 0;

  function fit(canvas, context, width, height) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resize() {
    W = fx.clientWidth; H = fx.clientHeight;
    fit(fx, ctx, W, H);
    const r = button.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    cx = r.left + w / 2; cy = r.top + h / 2;
    const small = phone.matches && w < 500;
    CW = small ? 4 : 5; CH = small ? 5 : 7;
    fit(scan, sctx, w, h);
    mask.width = Math.ceil(w); mask.height = Math.ceil(h);
    mctx.font = `900 ${logoSize()}px Arial, Helvetica, sans-serif`;
    mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
    mctx.fillText('EATMYHATE', w / 2, h / 2, w * .98);
    pixels = mctx.getImageData(0, 0, mask.width, mask.height).data;
  }

  // Искры рождаются у края и летят обратно внутрь экрана
  function spray(x, y, amount) {
    for (let n = 0; n < amount; n++) {
      const inward = Math.atan2(cy - y, cx - x) + (Math.random() - .5) * 2.4;
      const speed = 120 + Math.random() * 480;
      sparks.push({ x, y, vx: Math.cos(inward) * speed, vy: Math.sin(inward) * speed,
        glyph: tentacleChars[Math.floor(Math.random() * tentacleChars.length)],
        life: 1, decay: .25 + Math.random() * .55 });
    }
    if (sparks.length > MAX_SPARKS) sparks.splice(0, sparks.length - MAX_SPARKS);
  }

  function drawTentacles(t) {
    const age = t - burstAt;
    // 0 = покой, 1 = щупальца достали до краёв
    let out = 0;
    if (age < 450) out = 1 - Math.pow(1 - age / 450, 3);
    else if (age < 1300) out = 1;
    else if (age < BURST_MS) out = Math.pow(1 - (age - 1300) / (BURST_MS - 1300), 2);

    const idle = Math.min(W * .42, 270);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < ARMS; i++) {
      const angle = i / ARMS * Math.PI * 2;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const edge = Math.min(
        Math.abs(dx) > .001 ? ((dx > 0 ? W - cx : cx) / Math.abs(dx)) : Infinity,
        Math.abs(dy) > .001 ? ((dy > 0 ? H - cy : cy) / Math.abs(dy)) : Infinity
      );
      const rest = idle * (.48 + .52 * Math.abs(Math.sin(i * 8.17)));
      const length = rest + (edge - rest) * out;
      const steps = Math.max(36, Math.ceil(length / 9));
      for (let j = 0; j < steps; j++) {
        const p = j / (steps - 1);
        const sway = Math.sin(t * .002 * slow + p * 9 + i * 1.7) * (8 + p * 19);
        const curl = Math.sin(p * Math.PI * 2.1 + i) * p * 16;
        const side = (sway + curl) * (1 - out * p * p * .7);
        const x = cx + dx * length * p - dy * side;
        const y = cy + dy * length * p + dx * side;
        const glyph = tentacleChars[Math.floor((i * 7 + j * 3 + t * .035 * slow) % tentacleChars.length)];
        const alpha = (.4 + .6 * (1 - p * .25)) * (phone.matches ? Math.min(1, .3 + p * 1.6) : 1);
        ctx.fillStyle = (i + j) % 4 === 0 ? `rgba(255,151,0,${alpha})` : `rgba(255,200,0,${alpha})`;
        ctx.font = `${phone.matches ? 10 : Math.max(8, 13 - p * 4)}px monospace`;
        ctx.fillText(glyph, x, y);
      }
      if (age >= 400 && age < 1300 && !hit[i]) {
        hit[i] = true;
        spray(cx + dx * (edge - 2), cy + dy * (edge - 2), Math.min(60, 3 + taps * 3));
      }
    }
  }

  function drawSparks(dt) {
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    sparks = sparks.filter(s => (s.life -= s.decay * dt) > 0);
    for (const s of sparks) {
      s.vy += 160 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.x < 0 || s.x > W) { s.x = Math.max(0, Math.min(W, s.x)); s.vx *= -.8; }
      if (s.y < 0 || s.y > H) { s.y = Math.max(0, Math.min(H, s.y)); s.vy *= -.8; }
      ctx.fillStyle = `rgba(255,${Math.round(120 + 110 * s.life)},0,${Math.min(1, s.life * 1.6)})`;
      ctx.fillText(s.glyph, s.x, s.y);
    }
  }

  function drawLogo(t, lit) {
    sctx.clearRect(0, 0, w, h);
    const size = logoSize();
    // 1 сразу после тапа, затухает до 0
    const g = Math.max(0, 1 - (t - tapAt) / 800);
    sctx.save();
    sctx.font = `900 ${size}px Arial, Helvetica, sans-serif`;
    sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
    sctx.fillStyle = `rgba(255,200,0,${lit ? .32 * (1 - g) : .14})`;
    sctx.fillText('EATMYHATE', w / 2, h / 2, w * .98);
    sctx.restore();
    sctx.font = `bold ${CH === 5 ? 6.5 : 8}px monospace`;
    const set = g > 0 ? tentacleChars : '#%&@$8';
    const scanX = pointer.x * w, scanY = pointer.y * h;
    const tick = Math.floor(t / 60);
    for (let y = 0; y < h; y += CH) {
      // горизонтальные срезы, которые прыгают при глитче
      const band = Math.sin(Math.floor(y / 14) * 91.7 + tick * 47.3);
      const shift = Math.abs(band) > .55 ? band * 34 * g : 0;
      for (let x = 0; x < w; x += CW) {
        let coverage = 0;
        for (const [ox, oy] of [[1,1], [4,1], [1,4], [4,4], [2,6]]) {
          const sx = Math.min(mask.width - 1, Math.floor(x + ox));
          const sy = Math.min(mask.height - 1, Math.floor(y + oy));
          coverage += pixels[(sy * mask.width + sx) * 4 + 3] / 255;
        }
        if (coverage / 5 < .4) continue;
        const glow = scanning ? Math.max(0, 1 - Math.hypot(x - scanX, y - scanY) / (w * .35)) : 0;
        const warm = Math.sin(t * .002 + x * .025 + y * .04) > .35;
        const glyph = set[Math.floor((t * .035 * slow + x * .9 + y * 1.7) % set.length)];
        // буквы разрываются наружу и собираются обратно
        const blow = g * g * (.2 + Math.abs(Math.sin(x * 12.9 + y * 78.2))) * .12;
        const px = x + shift + (x - w / 2) * blow;
        const py = y + CH + (y - h / 2) * blow * 4;
        if (shift) {
          sctx.fillStyle = 'rgba(255,70,0,.8)'; sctx.fillText(glyph, px - 6, py);
          sctx.fillStyle = 'rgba(255,255,190,.8)'; sctx.fillText(glyph, px + 6, py);
        }
        sctx.fillStyle = lit || glow > .3 ? '#ffe21f' : warm ? '#ffc800' : '#ff9700';
        sctx.fillText(glyph, px, py);
      }
    }
    if (!lit) {
      sctx.fillStyle = 'rgba(255,255,255,.22)';
      sctx.fillRect(0, (t * .055) % h, w, 1);
    }
  }

  // Символы вылетают прямо из букв
  function explode() {
    const cells = [];
    for (let y = 0; y < h; y += CH) {
      for (let x = 0; x < w; x += CW) {
        if (pixels[(y * mask.width + x) * 4 + 3] > 100) cells.push([x, y]);
      }
    }
    for (let n = 0; n < 160 && cells.length; n++) {
      const [x, y] = cells[Math.floor(Math.random() * cells.length)];
      const a = Math.atan2((y - h / 2) * 4, x - w / 2) + (Math.random() - .5);
      const speed = 150 + Math.random() * 600;
      sparks.push({ x: cx - w / 2 + x, y: cy - h / 2 + y,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        glyph: tentacleChars[Math.floor(Math.random() * tentacleChars.length)],
        life: 1, decay: .5 + Math.random() * .7 });
    }
    if (sparks.length > MAX_SPARKS) sparks.splice(0, sparks.length - MAX_SPARKS);
  }

  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    if (phone.matches) { // щупальца всегда растут из логотипа, в том числе при прокрутке
      const r = button.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    }
    drawTentacles(t);
    drawSparks(dt);
    const lit = t - burstAt < BURST_MS;
    button.classList.toggle('lit', lit);
    drawLogo(t, lit);
    requestAnimationFrame(frame);
  }

  function release() {
    const now = performance.now();
    taps++;
    tapAt = now;
    explode();
    // Повторный тап во время разлёта не сбрасывает щупальца, а держит их у краёв
    burstAt = now - burstAt < BURST_MS ? now - Math.min(now - burstAt, 450) : now;
    hit = [];
  }

  // Тап в любом месте, кроме ссылок
  document.addEventListener('pointerdown', e => {
    if (phone.matches && e.pointerType !== 'mouse') { down = e; return; }
    if (e.button === 0 && !e.target.closest('a, .skull')) release();
  });
  // Телефон: взрыв только от тапа, а не от прокрутки пальцем
  let down = null;
  document.addEventListener('pointercancel', () => { down = null; });
  document.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 12
      && !e.target.closest('a, .skull')) release();
    down = null;
  });
  // Клавиатура (Enter / пробел)
  button.addEventListener('click', e => { if (e.detail === 0) release(); });

  button.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    scanning = true;
  });
  button.addEventListener('pointermove', e => {
    const r = button.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width;
    pointer.y = (e.clientY - r.top) / r.height;
  });
  button.addEventListener('pointerleave', () => {
    scanning = false;
  });

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();

// Вампирская ASCII-пасть: один укус, взрыв надписи, стеклянная кнопка
(() => {
  const upper = "%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%\n/^\\/^\\/^^\\/^^^^\\/^^^^\\/^^\\/^\\/^\\\n|M||U||  ||    ||    ||  ||U||M|\n'-''-'\\  /'----''----'\\  /'-''-'\n       \\/              \\/       ";
  const lower = "          /\\        /\\          \n.-..-..-./  \\.----./  \\.-..-..-.\n|M||U||U||  ||    ||  ||U||U||M|\n\\v/\\v/\\v/\\vv/\\vvvv/\\vv/\\v/\\v/\\v/\n%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%";
  const bits = '▓▒░#%&*+=:;!?/\\<>^v';
  const links = [...document.querySelectorAll('.links a')];
  const resets = new Map();

  links.forEach(link => {
    const word = link.textContent.trim();
    link.setAttribute('aria-label', word);
    link.innerHTML = '<span class="word"></span><span class="maw" aria-hidden="true"><pre class="up"></pre><pre class="down"></pre></span><span class="glass" aria-hidden="true"></span>';
    link.querySelector('.word').textContent = word;
    link.querySelector('.glass').textContent = word;
    link.querySelector('.up').textContent = upper;
    link.querySelector('.down').textContent = lower;
    let timers = [], touch = false;

    function explode() {
      for (let n = 0; n < 36; n++) {
        const bit = document.createElement('span');
        bit.className = 'bit';
        bit.setAttribute('aria-hidden', 'true');
        const all = word + bits;
        bit.textContent = all[Math.floor(Math.random() * all.length)];
        link.appendChild(bit);
        const a = Math.random() * Math.PI * 2, d = 35 + Math.random() * 75;
        bit.animate([
          { transform: 'translate(-50%,-50%)', opacity: 1 },
          { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) rotate(${Math.random() * 360 - 180}deg)`, opacity: 0 }
        ], { duration: 450 + Math.random() * 350, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' })
          .onfinish = () => bit.remove();
      }
    }
    function start() {
      if (link.classList.contains('biting') || link.classList.contains('burst')) return;
      links.forEach(other => other !== link && resets.get(other)());
      link.classList.add('biting');
      // клацнула, пауза, взрыв
      timers = [
        setTimeout(() => link.classList.add('shut'), 120),
        setTimeout(() => { link.classList.remove('biting', 'shut'); link.classList.add('burst'); explode(); }, 420)
      ];
    }
    function reset() {
      timers.forEach(clearTimeout);
      link.classList.remove('biting', 'shut', 'burst');
    }
    resets.set(link, reset);

    link.addEventListener('pointerenter', e => e.pointerType === 'mouse' && start());
    link.addEventListener('pointerleave', e => e.pointerType === 'mouse' && reset());
    link.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
    link.addEventListener('focus', () => link.matches(':focus-visible') && start());
    link.addEventListener('blur', () => !touch && reset());
    // на телефоне: один тап кусает и сразу открывает ссылку
    link.addEventListener('click', e => {
      if (!touch) return;
      e.preventDefault();
      if (link.classList.contains('biting')) return;
      start();
      setTimeout(() => { location.href = link.href; }, 480);
    });
    // вернулись назад: кнопка снова обычная
    window.addEventListener('pageshow', e => e.persisted && reset());
  });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.links a')) resets.forEach(reset => reset());
  });
})();

// Череп: секретная кнопка
(() => {
  const skull = document.getElementById('skull');
  const out = document.getElementById('secret');
  const phrase = 'when hell is full the dead will walk the earth';
  const noise = '▓▒░#%&$@*+=?!<>/\\';
  const rand = () => noise[Math.floor(Math.random() * noise.length)];
  skull.querySelector('pre').textContent = "         _.,,,.._\n      ,d$$$$$$$SSIi:.\n    ,S$$$$$$$$$$$$SIIi:.\n   jI$$$$$$$$$$$$$SISSi:.\n  ,S$$$$$$$$$$$$$$$$$$Ii:\n jª?$$$$$$$$$$$$$$$S$$Ii\n :  ?$$$$$$$$$$S7IISS$$I:\nj_ /$$7`°4$$$$7:iIS$$$$I’\nª?\"?$$:   `$k :iIIS$$$7’\n ¦  ?$L,  ,d$     $$$7’\n,d._J$$$$S$$$L,_•’$$\n?$$$$$$k:?$$ª°,  °’\n\\:`°ºª°^`:jIS7\nj$k,i;/_,oSSI’\n?SSS$$$$$?ª`\n `ªºª°\"`";
  let timer;
  skull.addEventListener('click', () => {
    clearInterval(timer);
    const open = skull.getAttribute('aria-expanded') !== 'true';
    skull.setAttribute('aria-expanded', open);
    out.textContent = '';
    if (!open) return;
    out.setAttribute('aria-label', phrase);
    // пробелы не заменяются, чтобы строки не прыгали
    let step = 0;
    const n = phrase.length;
    timer = setInterval(() => {
      step++;
      const typed = Math.min(step, n), solved = Math.max(0, step - n - 8);
      out.textContent = [...phrase.slice(0, typed)]
        .map((c, i) => c === ' ' || i < solved ? c : rand()).join('');
      if (solved >= n) clearInterval(timer);
    }, 45);
  });
})();
