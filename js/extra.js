// Плеер в углу: пауза, время и полоска прогресса.
(() => {
  const music = document.getElementById('bgm');
  const button = document.getElementById('player');
  const label = button.querySelector('b');
  const time = button.querySelector('span');
  const bar = button.querySelector('i');
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function paint() {
    const on = !music.paused && !music.ended;
    label.textContent = on ? '❚❚ PAUSE' : '▶ PLAY';
    button.setAttribute('aria-label', on ? 'Пауза' : 'Включить музыку');
    time.textContent = clock(music.currentTime);
    bar.style.transform = `scaleX(${music.currentTime / (music.duration || 1)})`;
  }
  ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata'].forEach(n => music.addEventListener(n, paint));
  button.addEventListener('click', () => {
    if (music.paused) music.play().catch(() => {});
    else music.pause();
  });
  paint();

})();
