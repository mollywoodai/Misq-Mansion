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
    if (begin.disabled) return;
    begin.disabled = true;
    void startMusic();
    opening.classList.add("leaving");
    window.setTimeout(() => {
      opening.hidden = true;
      cover.scrollIntoView({behavior:"smooth"});
    }, 450);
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
