/**
 * Main application controller for Vinita's 22nd Birthday Website.
 * Wires up: nav/audio, hero stats, cake & mic blow, 3D reasons deck,
 * sealed love letter envelope, and twilight wish lantern sky.
 */
(function () {
  const CFG = window.BIRTHDAY_CONFIG;
  const Audio = window.BirthdayAudio;
  const FX = window.BirthdayEffects;

  // -------------------- Populate Editable Config Content --------------------
  const heroTagline = document.getElementById("heroTagline");
  if (heroTagline && CFG.heroTagline) heroTagline.textContent = CFG.heroTagline;

  // Populate letter
  const letterDate = document.getElementById("letterDate");
  const letterSalutation = document.getElementById("letterSalutation");
  const letterBody = document.getElementById("letterBody");
  const letterClosing = document.getElementById("letterClosing");
  const letterSignature = document.getElementById("letterSignature");

  if (CFG.letter) {
    if (letterDate) letterDate.textContent = CFG.letter.dateLabel;
    if (letterSalutation) letterSalutation.textContent = CFG.letter.salutation;
    if (letterClosing) letterClosing.textContent = CFG.letter.closing;
    if (letterSignature) letterSignature.textContent = CFG.letter.signature;
    if (letterBody) {
      letterBody.innerHTML = "";
      CFG.letter.paragraphs.forEach((pText) => {
        const p = document.createElement("p");
        p.textContent = pText;
        letterBody.appendChild(p);
      });
    }
  }

  // -------------------- Top Nav & Audio Controls --------------------
  const musicBtn = document.getElementById("musicBtn");
  const soundBtn = document.getElementById("soundBtn");
  const headerConfettiBtn = document.getElementById("headerConfettiBtn");

  if (musicBtn) {
    musicBtn.addEventListener("click", () => {
      const playing = Audio.toggleMusic();
      musicBtn.classList.toggle("is-playing", playing);
      musicBtn.setAttribute(
        "aria-label",
        playing
          ? "Pause Happy Birthday music box"
          : "Play Happy Birthday music box",
      );
      if (playing && soundBtn) {
        soundBtn.classList.remove("is-muted");
        soundBtn.setAttribute("aria-pressed", "true");
      }
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener("click", () => {
      const nextState = !Audio.isEnabled();
      Audio.setEnabled(nextState);
      soundBtn.classList.toggle("is-muted", !nextState);
      soundBtn.setAttribute("aria-pressed", String(nextState));
      soundBtn.title = nextState ? "Sound effects on" : "Sound effects muted";
      if (!nextState && musicBtn) {
        musicBtn.classList.remove("is-playing");
      }
    });
  }

  if (headerConfettiBtn) {
    headerConfettiBtn.addEventListener("click", () => {
      FX.celebrateShower();
      Audio.playFanfare();
    });
  }

  // Highlight active section in floating nav
  const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((a) =>
              a.classList.toggle("active", a.getAttribute("href") === id),
            );
          }
        });
      },
      { rootMargin: "-40% 0px -45% 0px" },
    );
    sections.forEach((s) => spy.observe(s));
  }

  // -------------------- Interactive Birthday Cake --------------------
  const cakeStage = document.getElementById("cakeStage");
  const candles = Array.from(document.querySelectorAll(".candle"));
  const blowAllBtn = document.getElementById("blowAllBtn");
  const micBlowBtn = document.getElementById("micBlowBtn");
  const relightBtn = document.getElementById("relightBtn");
  const wishReveal = document.getElementById("wishReveal");
  const micStatus = document.getElementById("micStatus");
  const heroCakeStat = document.getElementById("heroCakeStat");

  let micStream = null;
  let micCtx = null;
  let micRaf = null;
  let cakeCompleted = false;

  function spawnSmoke(candleEl) {
    const box = candleEl.querySelector(".smoke-container");
    if (!box) return;
    for (let i = 0; i < 3; i++) {
      window.setTimeout(() => {
        const puff = document.createElement("span");
        puff.className = "smoke-puff";
        puff.style.left = `${(Math.random() - 0.5) * 6}px`;
        box.appendChild(puff);
        window.setTimeout(() => puff.remove(), 1450);
      }, i * 130);
    }
  }

  function extinguishCandle(candleEl, silent = false) {
    if (candleEl.classList.contains("blown")) return;
    candleEl.classList.add("blown");
    const label = candleEl.getAttribute("aria-label") || "Candle";
    candleEl.setAttribute(
      "aria-label",
      label.replace("lit. Click to blow out.", "blown out."),
    );
    spawnSmoke(candleEl);
    if (!silent) Audio.playBlow();
    checkAllCandlesBlown();
  }

  function checkAllCandlesBlown() {
    const remaining = candles.filter((c) => !c.classList.contains("blown"));
    if (remaining.length === 0 && !cakeCompleted) {
      cakeCompleted = true;
      stopMicListening();
      if (cakeStage) cakeStage.classList.add("all-blown");
      if (wishReveal) wishReveal.hidden = false;
      if (blowAllBtn) blowAllBtn.hidden = true;
      if (micBlowBtn) micBlowBtn.hidden = true;
      if (relightBtn) relightBtn.hidden = false;
      if (micStatus) micStatus.textContent = "";
      if (heroCakeStat) heroCakeStat.textContent = "Made! ✨";
      Audio.playFanfare();
      FX.celebrateShower();
    }
  }

  function blowAllCandles() {
    candles.forEach((c, i) => {
      window.setTimeout(() => {
        extinguishCandle(c, i > 0);
      }, i * 95);
    });
    Audio.playBlow();
  }

  function relightCandles() {
    cakeCompleted = false;
    candles.forEach((c) => {
      c.classList.remove("blown");
      const label = c.getAttribute("aria-label") || "Candle";
      c.setAttribute(
        "aria-label",
        label.replace("blown out.", "lit. Click to blow out."),
      );
    });
    if (cakeStage) cakeStage.classList.remove("all-blown");
    if (wishReveal) wishReveal.hidden = true;
    if (blowAllBtn) blowAllBtn.hidden = false;
    if (micBlowBtn) micBlowBtn.hidden = false;
    if (relightBtn) relightBtn.hidden = true;
    if (heroCakeStat) heroCakeStat.textContent = "Waiting";
    Audio.playFlip();
  }

  function stopMicListening() {
    if (micRaf) {
      cancelAnimationFrame(micRaf);
      micRaf = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (micCtx) {
      micCtx.close().catch(() => {});
      micCtx = null;
    }
    if (micBlowBtn)
      micBlowBtn.innerHTML = `<span aria-hidden="true">🎤</span> Blow with Mic`;
  }

  async function toggleMicBlow() {
    if (micStream) {
      stopMicListening();
      if (micStatus) micStatus.textContent = "Microphone listening stopped.";
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (micStatus)
        micStatus.textContent =
          "Microphone isn't available here — tap the candles or use the Blow Out button!";
      return;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      micCtx = new AudioCtx();
      const source = micCtx.createMediaStreamSource(micStream);
      const analyser = micCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      if (micBlowBtn)
        micBlowBtn.innerHTML = `<span aria-hidden="true">⏹</span> Stop Mic`;
      if (micStatus)
        micStatus.textContent =
          "Listening… blow gently toward your microphone! 🌬️";

      let lastBlow = 0;
      const listen = (now) => {
        if (!micStream) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;

        if (avg > 52 && now - lastBlow > 220) {
          lastBlow = now;
          const lit = candles.filter((c) => !c.classList.contains("blown"));
          if (lit.length > 0) {
            const pick = lit[Math.floor(Math.random() * lit.length)];
            extinguishCandle(pick);
          }
        }
        if (!cakeCompleted) {
          micRaf = requestAnimationFrame(listen);
        }
      };
      micRaf = requestAnimationFrame(listen);
    } catch {
      if (micStatus)
        micStatus.textContent =
          "Mic permission wasn't granted — just tap each candle or click 'Blow Out Candles'!";
      stopMicListening();
    }
  }

  candles.forEach((c) =>
    c.addEventListener("click", () => extinguishCandle(c)),
  );
  if (blowAllBtn) blowAllBtn.addEventListener("click", blowAllCandles);
  if (relightBtn) relightBtn.addEventListener("click", relightCandles);
  if (micBlowBtn) micBlowBtn.addEventListener("click", toggleMicBlow);

  // -------------------- 23 Reasons Interactive Deck + Grid --------------------
  const reasons = CFG.reasons || [];
  let currentIdx = 0;

  const deckViewBtn = document.getElementById("deckViewBtn");
  const gridViewBtn = document.getElementById("gridViewBtn");
  const deckArea = document.getElementById("deckArea");
  const reasonsGrid = document.getElementById("reasonsGrid");
  const reasonsCounter = document.getElementById("reasonsCounter");
  const activeFlipCard = document.getElementById("activeFlipCard");
  const cardNumTop = document.getElementById("cardNumTop");
  const cardNumLabel = document.getElementById("cardNumLabel");
  const cardBackNum = document.getElementById("cardBackNum");
  const cardBackTitle = document.getElementById("cardBackTitle");
  const cardBackText = document.getElementById("cardBackText");
  const prevReasonBtn = document.getElementById("prevReasonBtn");
  const nextReasonBtn = document.getElementById("nextReasonBtn");
  const shuffleReasonBtn = document.getElementById("shuffleReasonBtn");

  function renderReasonCard(keepClosed = true) {
    if (!reasons.length) return;
    const item = reasons[currentIdx];
    if (keepClosed && activeFlipCard)
      activeFlipCard.classList.remove("is-flipped");
    if (cardNumTop) cardNumTop.textContent = item.num;
    if (cardNumLabel) cardNumLabel.textContent = item.num;
    if (cardBackNum) cardBackNum.textContent = `Reason ${item.num}`;
    if (cardBackTitle) cardBackTitle.textContent = item.title;
    if (cardBackText) cardBackText.textContent = item.text;
    if (reasonsCounter)
      reasonsCounter.textContent = `Card ${currentIdx + 1} of ${reasons.length}`;
  }

  function populateReasonsGrid() {
    if (!reasonsGrid) return;
    reasonsGrid.innerHTML = "";
    reasons.forEach((r) => {
      const card = document.createElement("article");
      card.className = "reason-mini-card";
      card.innerHTML = `<span class="reason-mini-num">Reason ${r.num}</span><h4>${escapeHtml(r.title)}</h4><p>${escapeHtml(r.text)}</p>`;
      reasonsGrid.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return str
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  if (activeFlipCard) {
    activeFlipCard.addEventListener("click", () => {
      activeFlipCard.classList.toggle("is-flipped");
      Audio.playFlip();
    });
  }
  if (prevReasonBtn) {
    prevReasonBtn.addEventListener("click", () => {
      currentIdx = (currentIdx - 1 + reasons.length) % reasons.length;
      renderReasonCard(true);
      Audio.playFlip();
    });
  }
  if (nextReasonBtn) {
    nextReasonBtn.addEventListener("click", () => {
      currentIdx = (currentIdx + 1) % reasons.length;
      renderReasonCard(true);
      Audio.playFlip();
    });
  }
  if (shuffleReasonBtn) {
    shuffleReasonBtn.addEventListener("click", () => {
      let next = currentIdx;
      while (next === currentIdx && reasons.length > 1) {
        next = Math.floor(Math.random() * reasons.length);
      }
      currentIdx = next;
      renderReasonCard(true);
      Audio.playFlip();
      window.setTimeout(() => {
        if (activeFlipCard) activeFlipCard.classList.add("is-flipped");
      }, 240);
    });
  }

  if (deckViewBtn && gridViewBtn) {
    deckViewBtn.addEventListener("click", () => {
      deckViewBtn.classList.add("active");
      gridViewBtn.classList.remove("active");
      deckViewBtn.setAttribute("aria-selected", "true");
      gridViewBtn.setAttribute("aria-selected", "false");
      if (deckArea) deckArea.hidden = false;
      if (reasonsGrid) reasonsGrid.hidden = true;
      if (reasonsCounter)
        reasonsCounter.textContent = `Card ${currentIdx + 1} of ${reasons.length}`;
    });
    gridViewBtn.addEventListener("click", () => {
      gridViewBtn.classList.add("active");
      deckViewBtn.classList.remove("active");
      gridViewBtn.setAttribute("aria-selected", "true");
      deckViewBtn.setAttribute("aria-selected", "false");
      if (deckArea) deckArea.hidden = true;
      if (reasonsGrid) reasonsGrid.hidden = false;
      if (reasonsCounter)
        reasonsCounter.textContent = `Showing all ${reasons.length} reasons`;
    });
  }

  renderReasonCard(true);
  populateReasonsGrid();

  // -------------------- Sealed Love Letter Envelope --------------------
  const envelopeWrap = document.getElementById("envelopeWrap");
  const waxSealBtn = document.getElementById("waxSealBtn");
  const toggleLetterBtn = document.getElementById("toggleLetterBtn");
  const heroLetterStat = document.getElementById("heroLetterStat");
  let letterOpen = false;

  function setLetterOpen(open) {
    letterOpen = open;
    if (envelopeWrap) envelopeWrap.classList.toggle("is-open", open);
    if (waxSealBtn) waxSealBtn.setAttribute("aria-expanded", String(open));
    if (toggleLetterBtn) {
      toggleLetterBtn.innerHTML = open
        ? `<span aria-hidden="true">✉️</span> Fold Envelope`
        : `<span aria-hidden="true">💌</span> Open Envelope`;
    }
    if (open) {
      if (heroLetterStat) heroLetterStat.textContent = "Opened ♥";
      Audio.playFlip();
      if (envelopeWrap) {
        const rect = envelopeWrap.getBoundingClientRect();
        FX.launchConfetti(rect.left + rect.width / 2, rect.top + 80, 42, 0.95);
      }
    }
  }

  if (waxSealBtn)
    waxSealBtn.addEventListener("click", () => setLetterOpen(true));
  if (toggleLetterBtn)
    toggleLetterBtn.addEventListener("click", () => setLetterOpen(!letterOpen));

  // -------------------- Twilight Wish Lantern Sky --------------------
  const lanternCanvas = document.getElementById("lantern-canvas");
  const lCtx = lanternCanvas ? lanternCanvas.getContext("2d") : null;
  const lanternForm = document.getElementById("lanternForm");
  const wishInput = document.getElementById("wishInput");
  const releasedChips = document.getElementById("releasedChips");

  let stars = [];
  let lanterns = [];

  function resizeLanternCanvas() {
    if (!lanternCanvas) return;
    const parent = lanternCanvas.parentElement;
    if (!parent) return;
    lanternCanvas.width = parent.clientWidth;
    lanternCanvas.height = parent.clientHeight;
    stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * lanternCanvas.width,
      y: Math.random() * (lanternCanvas.height * 0.78),
      r: 0.7 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.002 + Math.random() * 0.003,
    }));
  }

  function spawnLantern(label = "", randomY = false) {
    if (!lanternCanvas) return;
    lanterns.push({
      x: 50 + Math.random() * Math.max(100, lanternCanvas.width - 100),
      y: randomY
        ? 40 + Math.random() * (lanternCanvas.height - 120)
        : lanternCanvas.height - 20,
      scale: 0.65 + Math.random() * 0.55,
      speedY: 0.35 + Math.random() * 0.45,
      swayAmp: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      label,
    });
  }

  function tickLanterns(t) {
    if (!lCtx || !lanternCanvas) return;
    lCtx.clearRect(0, 0, lanternCanvas.width, lanternCanvas.height);

    // Twinkling stars
    for (const s of stars) {
      const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      lCtx.fillStyle = `rgba(255, 240, 210, ${alpha})`;
      lCtx.beginPath();
      lCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Floating glowing paper lanterns
    for (let i = 0; i < lanterns.length; i++) {
      const ln = lanterns[i];
      ln.y -= ln.speedY;
      ln.x += Math.sin(t * 0.0014 + ln.phase) * ln.swayAmp;

      if (ln.y < -80) {
        ln.y = lanternCanvas.height + 40;
        ln.x = 50 + Math.random() * Math.max(100, lanternCanvas.width - 100);
      }

      lCtx.save();
      lCtx.translate(ln.x, ln.y);
      lCtx.scale(ln.scale, ln.scale);

      // Halo glow
      const glow = lCtx.createRadialGradient(0, 0, 4, 0, 0, 42);
      glow.addColorStop(0, "rgba(255, 206, 118, 0.55)");
      glow.addColorStop(1, "rgba(255, 166, 92, 0)");
      lCtx.fillStyle = glow;
      lCtx.beginPath();
      lCtx.arc(0, 0, 42, 0, Math.PI * 2);
      lCtx.fill();

      // Lantern paper body
      const bodyGrad = lCtx.createLinearGradient(0, -18, 0, 18);
      bodyGrad.addColorStop(0, "#ffe49e");
      bodyGrad.addColorStop(0.65, "#f39f49");
      bodyGrad.addColorStop(1, "#c85b42");
      lCtx.fillStyle = bodyGrad;
      lCtx.beginPath();
      lCtx.roundRect(-12, -16, 24, 32, 7);
      lCtx.fill();

      // Tiny inner flame
      lCtx.fillStyle = "#fffbe0";
      lCtx.beginPath();
      lCtx.arc(0, 6, 3.6, 0, Math.PI * 2);
      lCtx.fill();

      if (ln.label) {
        lCtx.font = "500 11px 'DM Sans', sans-serif";
        lCtx.textAlign = "center";
        lCtx.fillStyle = "rgba(255, 238, 204, 0.85)";
        lCtx.fillText(ln.label, 0, 31);
      }

      lCtx.restore();
    }

    requestAnimationFrame(tickLanterns);
  }

  if (lanternCanvas && lCtx) {
    resizeLanternCanvas();
    for (let i = 0; i < 6; i++) spawnLantern("", true);
    requestAnimationFrame(tickLanterns);
    window.addEventListener("resize", resizeLanternCanvas);
  }

  if (lanternForm && wishInput) {
    lanternForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = wishInput.value.trim();
      if (!text) return;
      spawnLantern(text.length > 22 ? text.slice(0, 22) + "…" : text, false);
      if (releasedChips) {
        const chip = document.createElement("span");
        chip.className = "wish-chip";
        chip.textContent = `🏮 ${text}`;
        releasedChips.prepend(chip);
      }
      wishInput.value = "";
      Audio.playPop(true);
      if (lanternCanvas) {
        const rect = lanternCanvas.getBoundingClientRect();
        FX.launchConfetti(
          rect.left + rect.width * 0.5,
          rect.top + rect.height * 0.65,
          26,
          0.7,
        );
      }
    });
  }

  // -------------------- Initialize Modules --------------------
  FX.init();
  if (window.BalloonGame) window.BalloonGame.init();
})();
