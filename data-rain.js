(() => {
  const site = document.getElementById("amadeus-home");
  const canvas = site.querySelector("#data-rain");
  const toggle = site.querySelector("#rain-toggle");
  const drawing = canvas.getContext("2d");
  if (!drawing) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const symbols = "01ABCDEF01#:+-01";
  const spacing = 18;
  const rowHeight = 15;
  let channels = [];
  let width = 0;
  let height = 0;
  let elapsed = 0;
  let lastFrame = 0;
  let frame = 0;
  let running = !reduceMotion.matches;

  function paint() {
    drawing.clearRect(0, 0, width, height);
    drawing.font = "12px ui-monospace, monospace";
    drawing.textBaseline = "middle";
    for (const channel of channels) {
      const length = channel.rows * rowHeight;
      const travel = height + length;
      const head = (channel.offset * travel + elapsed * channel.speed) % travel;
      const step = Math.floor(head / rowHeight);
      for (let tail = 0; tail < channel.rows; tail++) {
        const y = head - tail * rowHeight;
        if (y < -rowHeight || y > height + rowHeight) continue;
        const fade = 1 - tail / channel.rows;
        drawing.globalAlpha = channel.brightness * fade ** 1.85;
        drawing.fillStyle = tail === 0 ? "#e7ff64" : "#8eea38";
        const seed = channel.seed + (step + tail * 7) % channel.code.length;
        const glyph = channel.code[seed % channel.code.length];
        if (glyph === "#") drawing.fillRect(channel.x + 1, Math.round(y) - 3, 6, 6);
        else drawing.fillText(glyph, channel.x, Math.round(y));
      }
    }
    drawing.globalAlpha = 1;
  }

  function resize() {
    const rect = site.getBoundingClientRect();
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    drawing.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.ceil(width / spacing);
    channels = Array.from({ length: count }, (_, i) => ({
      x: i * spacing + 2,
      offset: Math.random(),
      speed: 22 + Math.random() * 54,
      rows: 11 + Math.floor(Math.random() * 16),
      brightness: 0.29 + Math.random() * 0.40,
      seed: Math.floor(Math.random() * 33),
      code: Array.from({ length: 47 }, () => symbols[Math.floor(Math.random() * symbols.length)]),
    }));
    paint();
  }

  function update(now) {
    if (!running) return;
    if (!lastFrame) lastFrame = now;
    if (now - lastFrame >= 42) {
      elapsed += Math.min(now - lastFrame, 90) / 1000;
      lastFrame = now;
      paint();
    }
    frame = requestAnimationFrame(update);
  }

  function setRunning(next) {
    running = next;
    cancelAnimationFrame(frame);
    toggle.textContent = running ? "Pause background" : "Play background";
    if (running) {
      lastFrame = 0;
      frame = requestAnimationFrame(update);
    }
  }

  toggle.hidden = false;
  toggle.addEventListener("click", () => setRunning(!running));
  reduceMotion.addEventListener("change", event => setRunning(!event.matches));
  resize();
  new ResizeObserver(resize).observe(site);
  setRunning(running);
})();
