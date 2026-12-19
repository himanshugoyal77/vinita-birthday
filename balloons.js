/**
 * Interactive Cupid Bow & 23 Balloons Arrow-Bursting Mini-Game
 * Features:
 *  - Smooth mouse, touch, and keyboard aiming (ArrowUp/ArrowDown + Space)
 *  - Dashed trajectory preview arc
 *  - Multi-pop piercing arrows with combo callouts
 *  - 23 unique birthday notes unlocked as balloons burst
 *  - Golden sparkle balloons, shockwaves, particles, and victory celebration
 */
window.BalloonGame = (function () {
  const TOTAL_BALLOONS = window.BIRTHDAY_CONFIG.age || 23;
  const NOTES = window.BIRTHDAY_CONFIG.balloonNotes || [];

  const PALETTE = [
    { fill: "#e65b7d", shade: "#a92c4e", highlight: "#ffb8c9" },
    { fill: "#f28da7", shade: "#c45172", highlight: "#ffe0e8" },
    { fill: "#f3aa8a", shade: "#c46c4b", highlight: "#ffe5d6" },
    { fill: "#c69be0", shade: "#8455a6", highlight: "#efe0fa" },
    { fill: "#e884a2", shade: "#ae4266", highlight: "#ffd9e5" },
    { fill: "#f6b6c5", shade: "#c76e86", highlight: "#fff0f4" },
  ];
  const GOLD_COLOR = {
    fill: "#efc15c",
    shade: "#b37717",
    highlight: "#fff4cb",
    isGolden: true,
  };

  const canvas = document.getElementById("balloon-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  // HUD Elements
  const hudPopped = document.getElementById("hudPopped");
  const hudArrows = document.getElementById("hudArrows");
  const hudCombo = document.getElementById("hudCombo");
  const hudComboBadge = document.getElementById("hudComboBadge");
  const hudProgressBar = document.getElementById("hudProgressBar");
  const heroPoppedStat = document.getElementById("heroPoppedStat");
  const gameHint = document.getElementById("gameHint");
  const gameVictory = document.getElementById("gameVictory");
  const victoryStats = document.getElementById("victoryStats");
  const latestNoteBar = document.getElementById("latestNoteBar");
  const latestNoteNum = document.getElementById("latestNoteNum");
  const latestNoteText = document.getElementById("latestNoteText");
  const notesGrid = document.getElementById("notesGrid");
  const notesEmpty = document.getElementById("notesEmpty");
  const drawerCount = document.getElementById("drawerCount");
  const powerToggleBtn = document.getElementById("powerToggleBtn");
  const speedLabel = document.getElementById("speedLabel");
  const resetGameBtn = document.getElementById("resetGameBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");

  // Canvas logical dimensions
  let W = 900;
  let H = 460;
  let dpr = 1;

  // Game state
  let bow = { x: 82, y: 245, angle: -0.2, recoil: 0, drawPulse: 0 };
  let gravity = 0.24;
  let arrowSpeedMode = "normal"; // normal | swift
  let arrows = [];
  let balloons = [];
  let particles = [];
  let rings = [];
  let floatTexts = [];
  let clouds = [];
  let spawnedCount = 0;
  let poppedCount = 0;
  let arrowsFired = 0;
  let bestCombo = 1;
  let hasShotOnce = false;
  let gameWon = false;
  let nextSpawnTimer = 0;
  let lastTime = 0;
  let rafId = null;
  let keysHeld = { up: false, down: false };
  let cooldown = 0;

  function getLaunchSpeed() {
    const base = Math.max(12.2, Math.min(18.5, W * 0.0195));
    return arrowSpeedMode === "swift" ? base * 1.28 : base;
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10) return;
    W = rect.width;
    H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bow.x = Math.max(54, Math.min(92, W * 0.095));
    bow.y = H * 0.56;
  }

  function initClouds() {
    clouds = Array.from({ length: 5 }, (_, i) => ({
      x: (W / 4.5) * i + Math.random() * 80,
      y: 48 + Math.random() * (H * 0.42),
      scale: 0.65 + Math.random() * 0.65,
      speed: 0.14 + Math.random() * 0.16,
      alpha: 0.42 + Math.random() * 0.25,
    }));
  }

  function spawnBalloon(initialOffset = false) {
    if (spawnedCount >= TOTAL_BALLOONS) return;
    spawnedCount += 1;
    const noteIdx = spawnedCount - 1;
    const isGolden = spawnedCount % 6 === 0 || spawnedCount === TOTAL_BALLOONS;
    const theme = isGolden
      ? GOLD_COLOR
      : PALETTE[Math.floor(Math.random() * PALETTE.length)];

    const minX = Math.max(bow.x + 150, W * 0.34);
    const maxX = Math.max(minX + 60, W - 46);
    const rx = Math.max(19, Math.min(28, W * 0.028));
    const ry = rx * 1.22;

    balloons.push({
      id: spawnedCount,
      note: NOTES[noteIdx % NOTES.length] || "Happy 22nd Birthday, Vinita! ♥",
      x: minX + Math.random() * (maxX - minX),
      y: initialOffset
        ? H * 0.22 + Math.random() * (H * 0.65)
        : H + ry + 35 + Math.random() * 40,
      rx,
      ry,
      speedY: 0.52 + Math.random() * 0.44 + (isGolden ? 0.12 : 0),
      swayAmp: 0.45 + Math.random() * 0.55,
      swayFreq: 0.0016 + Math.random() * 0.0012,
      phase: Math.random() * Math.PI * 2,
      color: theme.fill,
      shade: theme.shade,
      highlight: theme.highlight,
      isGolden: Boolean(isGolden),
      popped: false,
      bornAt: performance.now(),
    });
  }

  function ensureActiveBalloons() {
    const active = balloons.length;
    const targetOnScreen = Math.min(7, TOTAL_BALLOONS - poppedCount);
    if (
      active < targetOnScreen &&
      spawnedCount < TOTAL_BALLOONS &&
      nextSpawnTimer <= 0
    ) {
      spawnBalloon(false);
      nextSpawnTimer = 0.55;
    }
  }

  function updateHUD() {
    if (hudPopped) hudPopped.textContent = `${poppedCount} / ${TOTAL_BALLOONS}`;
    if (hudArrows) hudArrows.textContent = `${arrowsFired}`;
    if (hudCombo) hudCombo.textContent = `×${bestCombo}`;
    if (heroPoppedStat)
      heroPoppedStat.textContent = `${poppedCount} / ${TOTAL_BALLOONS}`;
    if (drawerCount) drawerCount.textContent = `${poppedCount}`;
    if (hudProgressBar) {
      hudProgressBar.style.width = `${Math.round((poppedCount / TOTAL_BALLOONS) * 100)}%`;
    }
  }

  function addUnlockedNote(num, text, isGolden) {
    if (latestNoteNum) latestNoteNum.textContent = num;
    if (latestNoteText) latestNoteText.textContent = text;
    if (latestNoteBar) {
      latestNoteBar.classList.remove("highlight");
      void latestNoteBar.offsetWidth;
      latestNoteBar.classList.add("highlight");
    }

    if (notesEmpty) notesEmpty.hidden = true;
    if (notesGrid) {
      const card = document.createElement("div");
      card.className = "note-card";
      card.innerHTML = `<strong>${isGolden ? "★ " : "♥ "}Wish #${num}</strong><div>${escapeHtml(text)}</div>`;
      notesGrid.appendChild(card);
    }
  }

  function escapeHtml(str) {
    return str
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function aimAt(clientX, clientY) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const dx = Math.max(24, mx - bow.x);
    const dy = my - bow.y;
    const angle = Math.atan2(dy, dx);
    bow.angle = Math.max(-1.18, Math.min(0.62, angle));
  }

  function shootArrow() {
    if (gameWon || cooldown > 0) return;
    cooldown = 0.2;
    hasShotOnce = true;
    if (gameHint) gameHint.classList.add("hidden");

    const speed = getLaunchSpeed();
    const startX = bow.x + Math.cos(bow.angle) * 28;
    const startY = bow.y + Math.sin(bow.angle) * 28;

    arrows.push({
      x: startX,
      y: startY,
      vx: Math.cos(bow.angle) * speed,
      vy: Math.sin(bow.angle) * speed,
      angle: bow.angle,
      hits: 0,
      trail: [],
      alive: true,
    });

    arrowsFired += 1;
    bow.recoil = 1;
    updateHUD();

    if (window.BirthdayAudio) {
      window.BirthdayAudio.playBowRelease();
    }
  }

  function popBalloon(b, arrow) {
    b.popped = true;
    poppedCount += 1;
    arrow.hits += 1;

    if (arrow.hits > bestCombo) {
      bestCombo = arrow.hits;
      if (hudComboBadge) {
        hudComboBadge.classList.remove("pop-flash");
        void hudComboBadge.offsetWidth;
        hudComboBadge.classList.add("pop-flash");
      }
    }

    if (window.BirthdayAudio) {
      window.BirthdayAudio.playPop(b.isGolden);
    }

    // Shockwave ring
    rings.push({
      x: b.x,
      y: b.y,
      r: b.rx * 0.6,
      maxR: b.rx * (b.isGolden ? 3.2 : 2.5),
      color: b.isGolden ? "#efc15c" : b.color,
      alpha: 0.9,
    });

    // Latex & sparkle particles
    const count = b.isGolden ? 26 : 16;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2.2 + Math.random() * (b.isGolden ? 6.5 : 4.8);
      particles.push({
        x: b.x,
        y: b.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.2,
        size: 3.5 + Math.random() * 4.5,
        color: i % 3 === 0 ? "#fff4cb" : i % 2 === 0 ? b.highlight : b.color,
        life: 1,
        decay: 0.022 + Math.random() * 0.018,
        heart: b.isGolden && i % 4 === 0,
      });
    }

    // Floating popup text
    const shortTag =
      arrow.hits >= 2
        ? `×${arrow.hits} COMBO! ${b.isGolden ? "★" : "♥"}`
        : b.isGolden
          ? `★ Golden #${poppedCount}!`
          : `♥ #${poppedCount}`;
    floatTexts.push({
      x: Math.max(70, Math.min(W - 70, b.x)),
      y: b.y - 10,
      text: shortTag,
      color: b.isGolden ? "#9a6510" : "#8f2443",
      life: 1,
    });

    // Add note to tray
    addUnlockedNote(poppedCount, b.note, b.isGolden);
    updateHUD();

    // Small screen confetti for golden balloons
    if (b.isGolden && canvas && window.BirthdayEffects) {
      const rect = canvas.getBoundingClientRect();
      window.BirthdayEffects.launchConfetti(
        rect.left + b.x,
        rect.top + b.y,
        28,
        0.9,
      );
    }

    if (poppedCount >= TOTAL_BALLOONS && !gameWon) {
      handleVictory();
    }
  }

  function handleVictory() {
    gameWon = true;
    const accuracy =
      arrowsFired > 0
        ? Math.min(100, Math.round((TOTAL_BALLOONS / arrowsFired) * 100))
        : 100;
    if (victoryStats) {
      victoryStats.textContent = `${arrowsFired} arrows fired · ${accuracy}% accuracy · Best combo ×${bestCombo}`;
    }
    if (gameVictory) gameVictory.hidden = false;
    if (window.BirthdayAudio) window.BirthdayAudio.playFanfare();
    if (window.BirthdayEffects) window.BirthdayEffects.celebrateShower();
  }

  function resetGame() {
    arrows = [];
    balloons = [];
    particles = [];
    rings = [];
    floatTexts = [];
    spawnedCount = 0;
    poppedCount = 0;
    arrowsFired = 0;
    bestCombo = 1;
    gameWon = false;
    nextSpawnTimer = 0;
    if (gameVictory) gameVictory.hidden = true;
    if (notesGrid) {
      notesGrid.innerHTML = "";
      if (notesEmpty) {
        notesEmpty.hidden = false;
        notesGrid.appendChild(notesEmpty);
      }
    }
    if (latestNoteNum) latestNoteNum.textContent = "0";
    if (latestNoteText)
      latestNoteText.textContent =
        "Pop your first balloon to reveal a hidden message for Vinita…";
    if (latestNoteBar) latestNoteBar.classList.remove("highlight");
    if (gameHint && !hasShotOnce) gameHint.classList.remove("hidden");

    for (let i = 0; i < 6; i++) {
      spawnBalloon(true);
    }
    updateHUD();
  }

  // -------------------- Drawing Helpers --------------------
  function drawCloud(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.globalAlpha = c.alpha;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(22, -8, 28, 0, Math.PI * 2);
    ctx.arc(48, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTrajectoryPreview() {
    if (gameWon) return;
    const speed = getLaunchSpeed();
    let px = bow.x + Math.cos(bow.angle) * 28;
    let py = bow.y + Math.sin(bow.angle) * 28;
    let vx = Math.cos(bow.angle) * speed;
    let vy = Math.sin(bow.angle) * speed;

    ctx.save();
    for (let i = 0; i < 16; i++) {
      px += vx * 1.45;
      py += vy * 1.45;
      vy += gravity * 1.45;
      if (px > W * 0.72 || py > H || py < -20) break;
      ctx.globalAlpha = Math.max(0.06, 0.55 - i * 0.032);
      ctx.fillStyle = "#9e2a4b";
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, 3.6 - i * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBow() {
    ctx.save();
    ctx.translate(bow.x, bow.y);
    ctx.rotate(bow.angle);

    // Subtle decorative base pedestal
    const pull = bow.recoil * 10;

    // Bowstring
    ctx.strokeStyle = "rgba(143, 36, 67, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -44);
    ctx.quadraticCurveTo(-18 + pull * 1.5, 0, -4, 44);
    ctx.stroke();

    // Golden bow limbs
    ctx.strokeStyle = "#b87a1d";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(-28, 0, 50, -0.95, 0.95);
    ctx.stroke();

    ctx.strokeStyle = "#f2cb72";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-28, 0, 50, -0.9, 0.9);
    ctx.stroke();

    // Grip heart jewel
    ctx.fillStyle = "#d94d6f";
    ctx.beginPath();
    ctx.arc(21, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe6ee";
    ctx.beginPath();
    ctx.arc(19.5, -1.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Nocked preview arrow (when ready)
    if (!gameWon && cooldown <= 0.08) {
      drawArrowShape(-8 - pull * 0.4, 0, 0, 1);
    }

    ctx.restore();
  }

  function drawArrowShape(x, y, angle, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Shaft
    ctx.strokeStyle = "#7a3b2e";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();

    // Rose feathers
    ctx.fillStyle = "#e65b7d";
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-34, -6);
    ctx.lineTo(-20, -2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-34, 6);
    ctx.lineTo(-20, 2);
    ctx.closePath();
    ctx.fill();

    // Golden heart arrowhead
    ctx.fillStyle = "#d94d6f";
    ctx.beginPath();
    ctx.moveTo(31, 0);
    ctx.lineTo(18, -7);
    ctx.lineTo(21, 0);
    ctx.lineTo(18, 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f7cf73";
    ctx.beginPath();
    ctx.arc(24, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBalloon(b, now) {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Swaying curved string
    const stringSway = Math.sin(now * 0.004 + b.phase) * 9;
    ctx.strokeStyle = "rgba(122, 74, 88, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, b.ry + 3);
    ctx.quadraticCurveTo(stringSway, b.ry + 24, -stringSway * 0.4, b.ry + 44);
    ctx.stroke();

    // Subtle golden aura
    if (b.isGolden) {
      const glow = ctx.createRadialGradient(0, 0, b.rx * 0.4, 0, 0, b.rx * 1.9);
      glow.addColorStop(0, "rgba(255, 224, 128, 0.45)");
      glow.addColorStop(1, "rgba(255, 224, 128, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, b.rx * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Knot
    ctx.fillStyle = b.shade;
    ctx.beginPath();
    ctx.moveTo(-4.5, b.ry + 5);
    ctx.lineTo(4.5, b.ry + 5);
    ctx.lineTo(0, b.ry - 2);
    ctx.closePath();
    ctx.fill();

    // Balloon body
    const grad = ctx.createRadialGradient(
      -b.rx * 0.35,
      -b.ry * 0.35,
      2,
      0,
      0,
      b.ry * 1.15,
    );
    grad.addColorStop(0, b.highlight);
    grad.addColorStop(0.55, b.color);
    grad.addColorStop(1, b.shade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gloss specular shine
    ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
    ctx.beginPath();
    ctx.ellipse(
      -b.rx * 0.36,
      -b.ry * 0.32,
      b.rx * 0.18,
      b.ry * 0.28,
      -0.45,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Tiny symbol inside golden balloons
    if (b.isGolden) {
      ctx.fillStyle = "rgba(110, 68, 8, 0.72)";
      ctx.font = `700 ${Math.round(b.rx * 0.78)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★", 0, 2);
    }

    ctx.restore();
  }

  function drawHeartParticle(x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(
      -size,
      -size * 0.4,
      -size * 0.5,
      -size * 1.15,
      0,
      -size * 0.45,
    );
    ctx.bezierCurveTo(
      size * 0.5,
      -size * 1.15,
      size,
      -size * 0.4,
      0,
      size * 0.35,
    );
    ctx.fill();
    ctx.restore();
  }

  // -------------------- Main Game Loop --------------------
  function tick(now) {
    if (!ctx) return;
    const dt = Math.min(0.05, (now - (lastTime || now)) / 1000);
    lastTime = now;

    // Keyboard aim smoothly
    if (keysHeld.up) bow.angle = Math.max(-1.18, bow.angle - 1.7 * dt);
    if (keysHeld.down) bow.angle = Math.min(0.62, bow.angle + 1.7 * dt);
    if (cooldown > 0) cooldown = Math.max(0, cooldown - dt);
    if (bow.recoil > 0) bow.recoil = Math.max(0, bow.recoil - dt * 4.5);
    if (nextSpawnTimer > 0) nextSpawnTimer = Math.max(0, nextSpawnTimer - dt);

    ctx.clearRect(0, 0, W, H);

    // Background drifting clouds
    for (const c of clouds) {
      c.x += c.speed;
      if (c.x - 60 > W) c.x = -80;
      drawCloud(c);
    }

    // Subtle meadow horizon hills
    ctx.fillStyle = "rgba(235, 191, 180, 0.38)";
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.quadraticCurveTo(W * 0.25, H - 52, W * 0.55, H - 24);
    ctx.quadraticCurveTo(W * 0.82, H + 4, W, H - 38);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Ensure balloons keep floating in until all 23 are popped
    ensureActiveBalloons();

    // Update & draw balloons
    for (const b of balloons) {
      b.y -= b.speedY * (dt * 60);
      b.x += Math.sin(now * b.swayFreq + b.phase) * b.swayAmp;

      // Wrap missed balloons gently back from the bottom
      if (b.y + b.ry + 50 < 0) {
        const minX = Math.max(bow.x + 150, W * 0.34);
        const maxX = Math.max(minX + 60, W - 46);
        b.x = minX + Math.random() * (maxX - minX);
        b.y = H + b.ry + 35;
      }

      drawBalloon(b, now);
    }

    // Aim trajectory + bow
    drawTrajectoryPreview();
    drawBow();

    // Update & draw arrows
    for (const a of arrows) {
      if (!a.alive) continue;
      a.trail.push({ x: a.x, y: a.y });
      if (a.trail.length > 7) a.trail.shift();

      const step = dt * 60;
      a.x += a.vx * step;
      a.y += a.vy * step;
      a.vy += gravity * step;
      a.angle = Math.atan2(a.vy, a.vx);

      // Tip position for collision
      const tipX = a.x + Math.cos(a.angle) * 26;
      const tipY = a.y + Math.sin(a.angle) * 26;

      // Trail shimmer
      if (a.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(217, 77, 111, 0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.trail[0].x, a.trail[0].y);
        for (let i = 1; i < a.trail.length; i++) {
          ctx.lineTo(a.trail[i].x, a.trail[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Check collision with active balloons (piercing multi-pop!)
      for (const b of balloons) {
        if (b.popped) continue;
        const dx = (tipX - b.x) / (b.rx + 9);
        const dy = (tipY - b.y) / (b.ry + 9);
        if (dx * dx + dy * dy <= 1) {
          popBalloon(b, a);
        }
      }

      drawArrowShape(a.x, a.y, a.angle, 1);

      if (a.x > W + 80 || a.y > H + 80 || a.y < -180) {
        a.alive = false;
      }
    }

    arrows = arrows.filter((a) => a.alive);
    balloons = balloons.filter((b) => !b.popped);

    // Shockwave rings
    for (const r of rings) {
      r.r += (r.maxR - r.r) * 0.2;
      r.alpha -= 0.045;
      if (r.alpha > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    rings = rings.filter((r) => r.alpha > 0.02);

    // Particles
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.life -= p.decay;
      if (p.life <= 0) continue;

      if (p.heart) {
        drawHeartParticle(p.x, p.y, p.size * 1.4, p.color, p.life);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    particles = particles.filter((p) => p.life > 0);

    // Floating combo/pop labels
    for (const ft of floatTexts) {
      ft.y -= 1.1;
      ft.life -= 0.018;
      if (ft.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = "700 15px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
    floatTexts = floatTexts.filter((ft) => ft.life > 0);

    // Top-right mini counter when balloons remain
    if (!gameWon) {
      ctx.save();
      ctx.font = "600 12px 'DM Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(143, 36, 67, 0.7)";
      ctx.fillText(`${TOTAL_BALLOONS - poppedCount} balloons left`, W - 16, 24);
      ctx.restore();
    }

    rafId = requestAnimationFrame(tick);
  }

  function bindEvents() {
    if (!canvas) return;

    canvas.addEventListener("pointermove", (e) => {
      aimAt(e.clientX, e.clientY);
    });

    canvas.addEventListener("pointerdown", (e) => {
      aimAt(e.clientX, e.clientY);
      shootArrow();
    });

    canvas.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        keysHeld.up = true;
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        keysHeld.down = true;
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        shootArrow();
      }
    });

    canvas.addEventListener("keyup", (e) => {
      if (e.key === "ArrowUp") keysHeld.up = false;
      if (e.key === "ArrowDown") keysHeld.down = false;
    });

    if (powerToggleBtn) {
      powerToggleBtn.addEventListener("click", () => {
        arrowSpeedMode = arrowSpeedMode === "normal" ? "swift" : "normal";
        if (speedLabel)
          speedLabel.textContent =
            arrowSpeedMode === "swift" ? "Swift" : "Normal";
      });
    }

    if (resetGameBtn) resetGameBtn.addEventListener("click", resetGame);
    if (playAgainBtn) playAgainBtn.addEventListener("click", resetGame);

    window.addEventListener("resize", () => {
      resize();
    });
    window.addEventListener("load", () => {
      resize();
    });
  }

  function init() {
    if (!canvas || !ctx) return;
    resize();
    initClouds();
    resetGame();
    bindEvents();
    if (!rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  return { init, resetGame };
})();
