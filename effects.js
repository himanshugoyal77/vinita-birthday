/**
 * Global visual effects:
 *  - Fixed confetti burst overlay canvas
 *  - Gentle drifting rose petals background
 *  - IntersectionObserver scroll reveal
 */
window.BirthdayEffects = (function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -------------------- Confetti Canvas --------------------
  const confettiCanvas = document.getElementById("confetti-canvas");
  const cCtx = confettiCanvas ? confettiCanvas.getContext("2d") : null;
  let confettiPieces = [];
  let confettiRaf = null;

  const CONFETTI_COLORS = [
    "#d94d6f", "#f4a4b8", "#cf9636", "#f5d07a", "#f5b99d", "#fff5f0", "#b84f86"
  ];

  function resizeConfetti() {
    if (!confettiCanvas) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  function launchConfetti(originX, originY, count = 80, spread = 1.2) {
    if (!cCtx || !confettiCanvas) return;
    const x = originX ?? confettiCanvas.width * 0.5;
    const y = originY ?? confettiCanvas.height * 0.35;

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * spread;
      const speed = 5 + Math.random() * 9.5;
      confettiPieces.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 2.5,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.25,
        shape: Math.random() < 0.22 ? "heart" : Math.random() < 0.5 ? "rect" : "circle",
        life: 1,
        decay: 0.006 + Math.random() * 0.007
      });
    }

    if (!confettiRaf) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    }
  }

  function celebrateShower() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    launchConfetti(w * 0.22, h * 0.32, 65, 1.0);
    window.setTimeout(() => launchConfetti(w * 0.78, h * 0.32, 65, 1.0), 160);
    window.setTimeout(() => launchConfetti(w * 0.5, h * 0.22, 85, 1.35), 320);
  }

  function drawMiniHeart(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size, -size * 0.4, -size * 0.5, -size * 1.15, 0, -size * 0.45);
    ctx.bezierCurveTo(size * 0.5, -size * 1.15, size, -size * 0.4, 0, size * 0.35);
    ctx.fill();
  }

  function tickConfetti() {
    if (!cCtx || !confettiCanvas) return;
    cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiPieces = confettiPieces.filter((p) => p.life > 0 && p.y < confettiCanvas.height + 40);

    for (const p of confettiPieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gentle gravity
      p.vx *= 0.99;
      p.rotation += p.rotSpeed;
      p.life -= p.decay;

      cCtx.save();
      cCtx.translate(p.x, p.y);
      cCtx.rotate(p.rotation);
      cCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
      cCtx.fillStyle = p.color;

      if (p.shape === "heart") {
        drawMiniHeart(cCtx, p.w * 0.65);
      } else if (p.shape === "circle") {
        cCtx.beginPath();
        cCtx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
        cCtx.fill();
      } else {
        cCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      cCtx.restore();
    }

    if (confettiPieces.length > 0) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    } else {
      confettiRaf = null;
      cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  // -------------------- Ambient Drifting Petals --------------------
  const petalsCanvas = document.getElementById("petals-canvas");
  const pCtx = petalsCanvas ? petalsCanvas.getContext("2d") : null;
  let petals = [];

  function resizePetals() {
    if (!petalsCanvas) return;
    petalsCanvas.width = window.innerWidth;
    petalsCanvas.height = window.innerHeight;
  }

  function initPetals() {
    if (!pCtx || !petalsCanvas || prefersReducedMotion) return;
    resizePetals();
    const count = Math.min(20, Math.max(10, Math.floor(window.innerWidth / 75)));
    petals = Array.from({ length: count }, () => createPetal(true));
    requestAnimationFrame(tickPetals);
  }

  function createPetal(randomY = false) {
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : -20,
      size: 6 + Math.random() * 8,
      speedY: 0.45 + Math.random() * 0.65,
      swayAmp: 0.5 + Math.random() * 1.1,
      swayFreq: 0.008 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.02,
      alpha: 0.22 + Math.random() * 0.32,
      color: Math.random() < 0.7 ? "#f4a4b8" : "#f7cbb0"
    };
  }

  function tickPetals(t) {
    if (!pCtx || !petalsCanvas) return;
    pCtx.clearRect(0, 0, petalsCanvas.width, petalsCanvas.height);

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.y += p.speedY;
      p.x += Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
      p.rot += p.rotSpeed;

      if (p.y > petalsCanvas.height + 24) {
        petals[i] = createPetal(false);
        continue;
      }

      pCtx.save();
      pCtx.translate(p.x, p.y);
      pCtx.rotate(p.rot);
      pCtx.globalAlpha = p.alpha;
      pCtx.fillStyle = p.color;
      pCtx.beginPath();
      pCtx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
      pCtx.fill();
      pCtx.restore();
    }

    requestAnimationFrame(tickPetals);
  }

  // -------------------- Scroll Reveals --------------------
  function initReveals() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    items.forEach((el) => observer.observe(el));
  }

  function init() {
    resizeConfetti();
    initPetals();
    initReveals();
    window.addEventListener("resize", () => {
      resizeConfetti();
      resizePetals();
    });
  }

  return { init, launchConfetti, celebrateShower };
})();
