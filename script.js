(() => {
  const deadline = Date.parse("2026-12-09T18:00:00+05:30");
  const cover = document.getElementById("cover");
  const locked = document.getElementById("lockedArt");
  const unlocked = document.getElementById("unlockedArt");
  const audio = document.getElementById("music");
  const toggle = document.getElementById("musicToggle");
  const begin = document.getElementById("begin");
  const opening = document.getElementById("opening");
  const begun = document.getElementById("begun");
  let invitationStarted = false;
  let hasUnlocked = false;
  let unlockedOnce = false;

  const pad = n => String(n).padStart(2, "0");
  function updateCountdown() {
    const now = Date.now();
    const left = Math.max(0, deadline - now);
    const seconds = Math.floor(left / 1000);
    const vals = {
      days: Math.floor(seconds / 86400),
      hours: Math.floor(seconds % 86400 / 3600),
      minutes: Math.floor(seconds % 3600 / 60),
      seconds: seconds % 60
    };
    document.querySelectorAll("[data-unit]").forEach(el => {
      el.textContent = pad(vals[el.dataset.unit]);
    });
    const isUnlocked = now >= deadline;
    if (isUnlocked && !hasUnlocked) {
      hasUnlocked = true;
      cover.classList.add("unlocked");
      if (!unlockedOnce) {
        cover.classList.add("revealing");
        unlockedOnce = true;
        window.setTimeout(() => cover.classList.remove("revealing"), 1500);
      }
      locked.setAttribute("aria-hidden", "true");
      unlocked.removeAttribute("aria-hidden");
    }
    begun.hidden = !hasUnlocked;
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  function setupScratchCircles() {
    document.querySelectorAll(".scratch-surface").forEach(surface => {
      const canvas = surface.querySelector("canvas");
      if (!canvas || !canvas.getContext("2d")) return;
      let context = null;
      let size = 0;
      let pixelRatio = 1;
      let scratching = false;
      let activePath = null;
      const paths = [];

      const drawFoil = () => {
        if (surface.classList.contains("cleared")) return;
        const bounds = surface.getBoundingClientRect();
        const nextSize = Math.max(1, Math.min(bounds.width, bounds.height));
        const nextRatio = Math.min(window.devicePixelRatio || 1, 3);
        if (Math.abs(nextSize - size) < .5 && nextRatio === pixelRatio && context) return;
        size = nextSize;
        pixelRatio = nextRatio;
        canvas.width = Math.max(1, Math.round(size * pixelRatio));
        canvas.height = Math.max(1, Math.round(size * pixelRatio));
        context = canvas.getContext("2d");
        if (!context) return;
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        context.beginPath();
        context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        context.clip();

        const foil = context.createLinearGradient(0, 0, size, size);
        foil.addColorStop(0, "#9d671f");
        foil.addColorStop(.23, "#f7d783");
        foil.addColorStop(.48, "#c18a31");
        foil.addColorStop(.7, "#ffe9a8");
        foil.addColorStop(1, "#a86b20");
        context.globalCompositeOperation = "source-over";
        context.fillStyle = foil;
        context.fillRect(0, 0, size, size);
        context.strokeStyle = "rgba(255,244,198,.36)";
        context.lineWidth = 1;
        for (let stripe = -size; stripe < size * 2; stripe += Math.max(7, size * .045)) {
          context.beginPath();
          context.moveTo(stripe, 0);
          context.lineTo(stripe - size, size);
          context.stroke();
        }
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "#5a3516";
        context.font = "600 " + Math.max(9, size * .105) + "px Georgia, serif";
        context.fillText("SCRATCH", size / 2, size / 2);
        context.font = Math.max(9, size * .13) + "px Georgia, serif";
        context.fillText("✧", size / 2, size * .34);
        paths.forEach(path => erasePath(path));
      };
      const erasePath = path => {
        if (!context || !path.length) return;
        context.globalCompositeOperation = "destination-out";
        context.lineWidth = Math.max(20, size * .3);
        context.lineCap = "round";
        context.lineJoin = "round";
        context.beginPath();
        if (path.length === 1) {
          context.arc(path[0].x * size, path[0].y * size, context.lineWidth / 2, 0, Math.PI * 2);
          context.fill();
        } else {
          context.moveTo(path[0].x * size, path[0].y * size);
          for (let i = 1; i < path.length; i++) context.lineTo(path[i].x * size, path[i].y * size);
          context.stroke();
        }
      };
      const checkReveal = () => {
        if (!context || surface.classList.contains("cleared")) return;
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const step = Math.max(3, Math.floor(canvas.width / 48));
        const center = canvas.width / 2;
        const radius = center;
        let checked = 0;
        let erased = 0;
        for (let y = step; y < canvas.height; y += step) {
          for (let x = step; x < canvas.width; x += step) {
            const dx = x - center;
            const dy = y - center;
            if (dx * dx + dy * dy > radius * radius) continue;
            checked++;
            if (pixels[(y * canvas.width + x) * 4 + 3] < 24) erased++;
          }
        }
        if (checked && erased / checked >= .28) reveal();
      };
      const reveal = () => {
        surface.classList.add("cleared");
        surface.setAttribute("aria-label", surface.getAttribute("aria-label").replace("Scratch to reveal", "Revealed"));
      };
      const readPoint = event => {
        const rect = canvas.getBoundingClientRect();
        return {x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))};
      };
      const eraseTo = event => {
        const point = readPoint(event);
        activePath.push(point);
        erasePath(activePath.slice(-2));
      };
      drawFoil();
      if ("ResizeObserver" in window) new ResizeObserver(drawFoil).observe(surface);
      else window.addEventListener("resize", drawFoil);

      surface.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (!context || surface.classList.contains("cleared")) return;
        scratching = true;
        activePath = [];
        paths.push(activePath);
        try { surface.setPointerCapture(event.pointerId); } catch {}
        eraseTo(event);
      });
      surface.addEventListener("pointermove", event => {
        if (!scratching) return;
        eraseTo(event);
        checkReveal();
      });
      const stopScratching = event => {
        if (!scratching) return;
        scratching = false;
        activePath = null;
        checkReveal();
        try { if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId); } catch {}
      };
      surface.addEventListener("pointerup", stopScratching);
      surface.addEventListener("pointercancel", stopScratching);
      surface.addEventListener("click", event => {
        if (event.detail === 0) reveal();
      });
    });
  }
  setupScratchCircles();

  async function startMusic() {
    try {
      audio.volume = 0.72;
      await audio.play();
      toggle.querySelector("i").textContent = "Music on";
      toggle.setAttribute("aria-label", "Mute background music");
    } catch (error) {
      toggle.querySelector("i").textContent = "Play music";
      toggle.setAttribute("aria-label", "Play background music");
    }
  }
  begin.addEventListener("click", () => {
    if (invitationStarted) return;
    invitationStarted = true;
    void startMusic();
    opening.classList.add("roll-away");
    let transitionFinished = false;
    const finishOpening = () => {
      if (transitionFinished) return;
      transitionFinished = true;
      opening.hidden = true;
      document.documentElement.classList.remove("locked");
      document.body.classList.remove("locked");
      cover.scrollIntoView({behavior:"smooth", block:"start"});
    };
    opening.addEventListener("animationend", event => {
      if (event.target === opening && event.animationName === "opening-roll-away") finishOpening();
    }, {once:true});
    window.setTimeout(finishOpening, 1000);
  });
  toggle.addEventListener("click", async () => {
    if (audio.paused || audio.muted) {
      audio.muted = false;
      await startMusic();
    } else {
      audio.muted = true;
      toggle.querySelector("i").textContent = "Music off";
      toggle.setAttribute("aria-label", "Unmute background music");
    }
  });
  audio.addEventListener("error", () => {
    toggle.querySelector("i").textContent = "Music unavailable";
    toggle.disabled = true;
    toggle.setAttribute("aria-label", "Background music unavailable");
  });
  // Support opening the invitation cover on touch or click.
  unlocked.addEventListener("click", () => {
    if (hasUnlocked) document.getElementById("welcome").scrollIntoView({behavior:"smooth"});
  });

  // Play the closing copy once when the final invitation page enters view.
  const closingPage = document.getElementById("closing");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (closingPage && !reducedMotion) {
    const pause = ms => new Promise(resolve => window.setTimeout(resolve, ms));
    const prepareWords = element => {
      const words = element.textContent.trim().split(/\s+/);
      element.textContent = "";
      words.forEach((word, index) => {
        const span = document.createElement("span");
        span.className = "write-word";
        span.setAttribute("aria-hidden", "true");
        span.textContent = word;
        element.appendChild(span);
        if (index < words.length - 1) element.appendChild(document.createTextNode(" "));
      });
    };
    const title = closingPage.querySelector(".closing-title");
    const invitation = closingPage.querySelector(".closing-copy");
    const calligraphy = [...closingPage.querySelectorAll(".calligraphy-line")];
    const blessingLines = [...closingPage.querySelectorAll(".blessing-line")];
    const date = closingPage.querySelector(".event-date");
    const finale = closingPage.querySelector(".closing-finale");
    [title, invitation, ...calligraphy].forEach(prepareWords);
    closingPage.classList.add("sequence-ready");

    const showWords = async (element, speed) => {
      const words = [...element.querySelectorAll(".write-word")];
      words.forEach((word, index) => {
        window.setTimeout(() => word.classList.add("is-visible"), index * speed);
      });
      await pause(words.length * speed + 180);
    };
    let sequenceStarted = false;
    const runSequence = async () => {
      if (sequenceStarted) return;
      sequenceStarted = true;
      date.classList.add("is-visible");
      await pause(420);
      await showWords(title, 150);
      await pause(180);
      await showWords(invitation, 78);
      await pause(160);
      for (const line of calligraphy) {
        await showWords(line, 150);
        await pause(160);
      }
      await pause(180);
      for (const line of blessingLines) {
        line.classList.add("is-visible");
        await pause(380);
      }
      await pause(180);
      finale.classList.add("is-visible");
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer.disconnect();
          void runSequence();
        }
      }, {threshold: 0.12});
      observer.observe(closingPage);
    } else {
      void runSequence();
    }
  }
})();
