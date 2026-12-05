(() => {
  const home = document.getElementById("amadeus-home");
  const consolePanel = home.querySelector(".console");
  const canvas = home.querySelector("#game-screen");
  const context = canvas.getContext("2d");
  if (!context) return;

  const overlay = home.querySelector("#game-overlay");
  const message = home.querySelector("#game-message");
  const startButton = home.querySelector("#game-start");
  const resetButton = home.querySelector("#game-reset");
  const missionStatus = home.querySelector("#mission-status");
  const keycardStatus = home.querySelector("#keycard-status");
  const directionButtons = [...home.querySelectorAll("[data-direction]")];

  const map = [
    "####################",
    "#..#.......#.......#",
    "#..#.......#...#K..#",
    "#..#####...#...#...#",
    "#......#.......#...#",
    "#......###.....#...#",
    "###....#.......#...#",
    "#......#...#####...#",
    "#...#..#...........#",
    "#.S.#......#......E#",
    "#...#......#.......#",
    "####################",
  ];

  const routes = [
    [[5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [8, 2], [7, 2], [6, 2]],
    [[10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [13, 6], [12, 6], [11, 6]],
    [[17, 4], [17, 5], [17, 6], [17, 7], [17, 8], [17, 7], [17, 6], [17, 5]],
  ];

  const directions = { up: [0, -1], left: [-1, 0], right: [1, 0], down: [0, 1] };
  const keyboard = {
    ArrowUp: "up", w: "up", ArrowLeft: "left", a: "left",
    ArrowRight: "right", d: "right", ArrowDown: "down", s: "down",
  };
  const tile = 12;
  const patrolDelay = 510;
  const ink = "#190d2a";
  let player;
  let keycard;
  let caught;
  let guardStep;
  let state = "ready";
  let timer;
  let repeatTimer;

  function findTile(marker) {
    const y = map.findIndex(row => row.includes(marker));
    return [map[y].indexOf(marker), y];
  }

  function isWall(x, y) {
    return !map[y]?.[x] || map[y][x] === "#";
  }

  function guards() {
    return routes.map(route => {
      const [x, y] = route[guardStep % route.length];
      const [nextX, nextY] = route[(guardStep + 1) % route.length];
      return { x, y, dx: nextX - x, dy: nextY - y };
    });
  }

  function clearPath(x, y, targetX, targetY) {
    const distance = Math.max(Math.abs(targetX - x), Math.abs(targetY - y));
    for (let step = 1; step <= distance; step++) {
      const atX = Math.round(x + (targetX - x) * step / distance);
      const atY = Math.round(y + (targetY - y) * step / distance);
      if (isWall(atX, atY)) return false;
    }
    return true;
  }

  function sightline({ x, y, dx, dy }) {
    const seen = [];
    for (let depth = 1; depth <= 4; depth++) {
      const margin = depth > 1 ? 1 : 0;
      for (let offset = -margin; offset <= margin; offset++) {
        const atX = x + dx * depth - dy * offset;
        const atY = y + dy * depth + dx * offset;
        if (clearPath(x, y, atX, atY)) seen.push([atX, atY]);
      }
    }
    return seen;
  }

  function rect(color, x, y, width, height) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }

  function drawTile(cell, column, row) {
    const x = column * tile;
    const y = row * tile;
    if (cell === "#") {
      rect("#382350", x, y, tile, tile);
      rect("#8056af", x, y, tile, 2);
      rect("#5b3a8b", x, y + 2, 1, 8);
      rect("#241634", x, y + 9, tile, 3);
      if ((row + column) % 2 === 0) {
        rect("#2d1c4b", x + 2, y + 3, 7, 4);
        rect("#ac78df", x + 3, y + 6, 2, 1);
      }
      return;
    }

    rect((row + column) % 2 === 0 ? "#62547d" : "#6d5b88", x, y, tile, tile);
    rect("#514267", x, y + 11, tile, 1);
    rect("#514267", x + 11, y + 9, 1, 2);
    if (cell === "E") {
      rect(ink, x + 1, y + 1, 10, 10);
      rect(keycard ? "#9fff45" : "#925ae6", x + 3, y + 2, 6, 8);
      rect(ink, x + 7, y + 5, 1, 1);
    }
    if (cell === "K" && !keycard) {
      rect(ink, x + 2, y + 4, 8, 5);
      rect("#f6ff30", x + 3, y + 5, 6, 3);
      rect("#4c4035", x + 3, y + 5, 2, 3);
    }
  }

  function drawGuard({ x, y, dx, dy }) {
    const px = x * tile;
    const py = y * tile;
    rect("#6a114e", px + 4, py + 2, 4, 4);
    rect("#ff4abc", px + 3, py + 6, 6, 3);
    rect("#6a114e", px + 3, py + 9, 2, 2);
    rect("#6a114e", px + 7, py + 9, 2, 2);
    rect("#f6ff30", px + 5 + 2 * dx, py + 4 + 2 * dy, 2, 1);
  }

  function render() {
    map.forEach((row, y) => [...row].forEach((cell, x) => drawTile(cell, x, y)));
    for (const guard of guards()) {
      for (const [x, y] of sightline(guard)) {
        const px = x * tile;
        const py = y * tile;
        rect("#e828bc90", px, py, tile, tile);
        rect("#ff98df", px + 3, py + 3, 1, 1);
        rect("#ff98df", px + 8, py + 7, 1, 1);
      }
      drawGuard(guard);
    }

    const [x, y] = player.map(point => point * tile);
    rect(ink, x + 3, y + 1, 6, 6);
    rect(ink, x + 1, y + 5, 10, 5);
    rect(caught ? "#f42b97" : "#a6ff51", x + 4, y + 2, 4, 4);
    rect(caught ? "#f42b97" : "#a6ff51", x + 2, y + 6, 8, 3);
    rect(ink, x + 4, y + 9, 2, 2);
    rect(ink, x + 7, y + 9, 2, 2);
    rect(ink, x + 5, y + 4, 2, 1);
  }

  function stopRepeat() {
    clearInterval(repeatTimer);
  }

  function setButtons(active) {
    resetButton.disabled = !active;
    for (const button of directionButtons) button.disabled = !active;
  }

  function finish(won) {
    state = won ? "won" : "lost";
    caught = !won;
    clearInterval(timer);
    stopRepeat();
    missionStatus.textContent = won ? "Mission complete" : "Detected";
    message.textContent = won
      ? "Keycard secured. You made it out."
      : "A guard spotted you. Use the walls for cover.";
    startButton.textContent = won ? "Play again" : "Try again";
    overlay.hidden = false;
    startButton.focus({ preventScroll: true });
    setButtons(false);
    render();
  }

  function checkPosition() {
    const [x, y] = player;
    const detected = guards().some(guard =>
      (guard.x === x && guard.y === y) ||
      sightline(guard).some(([atX, atY]) => atX === x && atY === y)
    );
    if (detected) {
      finish(false);
      return;
    }
    if (map[y][x] === "K" && !keycard) {
      keycard = true;
      keycardStatus.textContent = "Keycard: secured";
      missionStatus.textContent = "Find the exit";
    }
    if (map[y][x] === "E") {
      if (keycard) {
        finish(true);
        return;
      }
      missionStatus.textContent = "Exit locked";
    }
    render();
  }

  function move(direction) {
    if (state !== "playing") return;
    const [dx, dy] = directions[direction];
    const x = player[0] + dx;
    const y = player[1] + dy;
    if (isWall(x, y)) return;
    player = [x, y];
    if (missionStatus.textContent === "Exit locked") missionStatus.textContent = "Find the keycard";
    checkPosition();
  }

  function resetScene() {
    player = findTile("S");
    keycard = false;
    caught = false;
    guardStep = 0;
    keycardStatus.textContent = "Keycard: missing";
    render();
  }

  function start() {
    clearInterval(timer);
    stopRepeat();
    resetScene();
    state = "playing";
    overlay.hidden = true;
    missionStatus.textContent = "Find the keycard";
    setButtons(true);
    resetButton.focus({ preventScroll: true });
    timer = setInterval(() => {
      if (document.hidden) return;
      guardStep++;
      checkPosition();
    }, patrolDelay);
  }

  consolePanel.addEventListener("keydown", event => {
    const direction = keyboard[event.key] ?? keyboard[event.key.toLowerCase()];
    if (!direction || state !== "playing" || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    move(direction);
  });

  for (const button of directionButtons) {
    const { direction } = button.dataset;
    button.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      stopRepeat();
      button.setPointerCapture(event.pointerId);
      move(direction);
      if (state === "playing") repeatTimer = setInterval(() => move(direction), 165);
    });
    button.addEventListener("pointerup", stopRepeat);
    button.addEventListener("pointercancel", stopRepeat);
    button.addEventListener("lostpointercapture", stopRepeat);
    button.addEventListener("click", event => {
      if (event.detail === 0) move(direction);
    });
  }

  startButton.addEventListener("click", start);
  resetButton.addEventListener("click", start);
  startButton.disabled = false;
  resetScene();
})();
