// Красный нимб из крестов вокруг черепа. Двигается по анализу трека (js/spectrum.js),
// кадр берётся по music.currentTime, поэтому всегда совпадает со звуком.
(() => {
  const canvas = document.getElementById('halo');
  const music = document.getElementById('bgm');
  const ctx = canvas.getContext('2d');
  const { fps, bands, data } = window.SPECTRUM;
  const spec = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const frames = spec.length / bands;
  const SIZE = 300, HALF = 16, COUNT = HALF * 2, R = 100;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .35 : 1;
  const level = new Float32Array(bands);
  let bass = 0, last = 0, flip = 0, spin = 0, speed = 0;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.height = SIZE * dpr;

  // один крест со свечением рисуется заранее: так плавно даже на слабом телефоне
  const sprite = document.createElement('canvas');
  sprite.width = 80; sprite.height = 104;
  const s = sprite.getContext('2d');
  s.shadowColor = '#ff0012'; s.shadowBlur = 12; s.fillStyle = '#ff2233';
  for (let i = 0; i < 2; i++) {
    s.fillRect(35, 20, 10, 64);
    s.fillRect(20, 35, 40, 10);
  }

  function draw(now) {
    const dt = Math.min((now - last) / 1000 || 0, .1);
    last = now;
    const playing = !music.paused && !music.ended;
    const frame = Math.min(frames - 1, Math.floor(music.currentTime * fps));
    for (let b = 0; b < bands; b++) {
      const target = playing ? spec[frame * bands + b] / 255 : 0;
      // резкий удар, мягкий спад
      level[b] += (target - level[b]) * (1 - Math.exp(-dt / (target > level[b] ? .015 : .12)));
    }
    const low = (level[0] + level[1] + level[2] + level[3]) / 4;
    bass += (low - bass) * (1 - Math.exp(-dt / .05));
    const idle = playing ? 0 : (Math.sin(now / 700) + 1) / 2;
    const radius = R + (bass * bass * 9 + idle * 3) * calm;

    // музыка пошла: кресты один раз переворачиваются, потом запускается карусель
    flip = Math.max(0, Math.min(1, flip + (playing ? dt : -dt) / .9));
    const turn = flip * flip * (3 - 2 * flip) * Math.PI;
    const wanted = playing && flip === 1 ? (.55 + bass * .7) * calm : 0;
    speed += (wanted - speed) * (1 - Math.exp(-dt / .6));
    spin = (spin + speed * dt) % (Math.PI * 2);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.translate(SIZE / 2, SIZE / 2);

    // красное сияние и само кольцо
    const glow = ctx.createRadialGradient(0, 0, radius - 34, 0, 0, radius + 40);
    glow.addColorStop(0, 'rgba(255,0,20,0)');
    glow.addColorStop(.46, `rgba(255,0,20,${.08 + bass * bass * .32 + idle * .07})`);
    glow.addColorStop(1, 'rgba(255,0,20,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-SIZE / 2, -SIZE / 2, SIZE, SIZE);
    ctx.beginPath();
    ctx.arc(0, 0, radius - 9, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,35,50,${.35 + bass * .65})`;
    ctx.lineWidth = 1.2 + bass * 2;
    ctx.stroke();

    // у каждого креста своя частота, она едет по кругу вместе с ним
    for (let i = 0; i < COUNT; i++) {
      const k = i < HALF ? i : COUNT - 1 - i;
      const v = level[Math.round(k * (bands - 1) / (HALF - 1))] ** 2.4; // контраст: громкое выделяется
      const a = Math.PI / 2 + (i + .5) / COUNT * Math.PI * 2 + spin;
      const size = .18 + v * .32 * calm + idle * .03;
      const d = radius + v * 15 * calm;
      ctx.globalAlpha = .4 + v * .6;
      ctx.save();
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
      ctx.rotate(turn);
      ctx.drawImage(sprite, -40 * size, -52 * size, 80 * size, 104 * size);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
