(function () {
  const navToggle = document.querySelector("[data-nav-toggle]");
  const navLinks = document.querySelector("[data-nav-links]");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(value);
      } catch (error) {
        const field = document.createElement("textarea");
        field.value = value;
        document.body.appendChild(field);
        field.select();
        document.execCommand("copy");
        field.remove();
      }
      const previous = button.textContent;
      button.textContent = "복사됨";
      window.setTimeout(() => {
        button.textContent = previous;
      }, 1400);
    });
  });

  const cards = Array.from(document.querySelectorAll(".grid .card"));
  const openers = Array.from(document.querySelectorAll("[data-type]"));
  const eras = Array.from(document.querySelectorAll("[data-era-block]"));
  const groups = Array.from(document.querySelectorAll("[data-group-block]"));
  const eraButtons = Array.from(document.querySelectorAll("[data-era-filter]"));
  const groupRows = Array.from(document.querySelectorAll("[data-group-row]"));
  const search = document.querySelector("[data-search]");
  const count = document.querySelector("[data-count]");
  let era = "all";
  let group = "all";

  function applyFilters() {
    const query = (search && search.value ? search.value : "").trim().toLowerCase();
    cards.forEach((card) => {
      const eraOk = era === "all" || card.getAttribute("data-era") === era;
      const groupOk = group === "all" || card.getAttribute("data-group") === group;
      const text = (card.getAttribute("data-q") || "").toLowerCase();
      const queryOk = !query || text.includes(query);
      card.hidden = !(eraOk && groupOk && queryOk);
    });
    groups.forEach((block) => {
      const visible = block.querySelector(".card:not([hidden])");
      block.hidden = !visible;
    });
    eras.forEach((block) => {
      const eraOk = era === "all" || block.getAttribute("data-era-block") === era;
      const visible = block.querySelector(".card:not([hidden])");
      block.hidden = !(eraOk && visible);
    });
    groupRows.forEach((row) => {
      row.hidden = era === "all" || row.getAttribute("data-group-row") !== era;
    });
    const shown = cards.filter((card) => !card.hidden).length;
    if (count) count.textContent = shown + "개 표시";
    const empty = document.querySelector("[data-empty]");
    if (empty) empty.hidden = shown !== 0;
  }

  eraButtons.forEach((button) => {
    button.addEventListener("click", () => {
      era = button.getAttribute("data-era-filter") || "all";
      group = "all";
      eraButtons.forEach((item) => item.setAttribute("aria-pressed", item === button ? "true" : "false"));
      document.querySelectorAll("[data-group-filter]").forEach((item) => {
        item.setAttribute("aria-pressed", item.getAttribute("data-group-filter") === "all" ? "true" : "false");
      });
      applyFilters();
    });
  });

  document.querySelectorAll("[data-group-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      group = button.getAttribute("data-group-filter") || "all";
      const row = button.closest("[data-group-row]");
      if (row) {
        row.querySelectorAll("[data-group-filter]").forEach((item) => {
          item.setAttribute("aria-pressed", item === button ? "true" : "false");
        });
      }
      applyFilters();
    });
  });

  if (search) search.addEventListener("input", applyFilters);

  const dialog = document.querySelector("#lightbox");
  const stage = document.querySelector("[data-stage]");
  const meta = document.querySelector("[data-meta]");
  if (!dialog || !stage || !meta) return;

  let active = [];
  let index = 0;

  function visibleCards() {
    return cards.filter((card) => !card.hidden);
  }

  function render() {
    const card = active[index];
    if (!card) return;
    const type = card.getAttribute("data-type");
    const youtube = card.getAttribute("data-youtube") || "";
    const availability = card.getAttribute("data-availability") || "ok";
    const title = card.getAttribute("data-heading") || "";
    const detail = card.getAttribute("data-detail") || "";
    const caption = card.getAttribute("data-caption") || "";
    stage.replaceChildren();
    if (type === "youtube" && youtube && availability === "ok") {
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(youtube) + "?autoplay=1&rel=0";
      frame.title = title || "영상";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      stage.appendChild(frame);
    } else if (type === "youtube") {
      const note = document.createElement("div");
      note.className = "lb-missing";
      note.textContent = "이 영상은 지금 유튜브에서 열리지 않습니다. 비공개이거나 삭제된 것으로 보입니다. 아래에 남겨 둔 제목과 설명은 원래 사이트에 있던 내용입니다.";
      stage.appendChild(note);
    } else {
      const source = card.querySelector("img");
      if (source) {
        const image = document.createElement("img");
        image.src = source.currentSrc || source.src;
        image.alt = source.alt || title;
        stage.appendChild(image);
      }
    }
    meta.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = title;
    meta.appendChild(heading);
    if (detail.trim()) {
      const line = document.createElement("p");
      line.textContent = detail;
      meta.appendChild(line);
    }
    if (caption.trim()) {
      const line = document.createElement("p");
      line.textContent = caption;
      meta.appendChild(line);
    }
    const link = card.getAttribute("data-href");
    if (link) {
      const anchor = document.createElement("a");
      anchor.href = link;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.textContent = "외부 페이지 열기";
      meta.appendChild(anchor);
    }
    const pos = document.createElement("p");
    pos.textContent = (index + 1) + " / " + active.length + "  ·  ←  →  ·  Esc";
    meta.appendChild(pos);
    if (youtube) history.replaceState(null, "", "#v=" + encodeURIComponent(youtube));
  }

  function openAt(card) {
    active = card.closest(".grid") ? visibleCards() : [card];
    index = Math.max(0, active.indexOf(card));
    if (!dialog.open) dialog.showModal();
    render();
    const close = dialog.querySelector("[data-close]");
    if (close) close.focus();
  }

  function close() {
    stage.replaceChildren();
    if (dialog.open) dialog.close();
    if (location.hash.startsWith("#v=")) history.replaceState(null, "", location.pathname + location.search);
  }

  function step(delta) {
    if (!active.length) return;
    index = (index + delta + active.length) % active.length;
    render();
  }

  openers.forEach((card) => {
    card.addEventListener("click", () => openAt(card));
  });
  dialog.querySelector("[data-close]")?.addEventListener("click", close);
  dialog.querySelector("[data-prev]")?.addEventListener("click", () => step(-1));
  dialog.querySelector("[data-next]")?.addEventListener("click", () => step(1));
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) close();
  });
  document.addEventListener("keydown", (event) => {
    if (!dialog.open) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
  });

  if (location.hash.startsWith("#v=")) {
    const hash = decodeURIComponent(location.hash.slice(3));
    const match = openers.find((card) => card.getAttribute("data-youtube") === hash);
    if (match) openAt(match);
  }

  applyFilters();
})();

(() => {
  const list = document.querySelector("[data-path-list]");
  if (!list) return;
  const main = list.querySelector("[data-path-main]");
  const early = list.querySelector("[data-path-early]");
  const earlyList = early.querySelector("ol");
  const buttons = document.querySelectorAll("[data-path-sort]");
  let order = "new";
  const flip = (ol) => Array.from(ol.children).reverse().forEach((li) => ol.appendChild(li));
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.pathSort;
      if (next === order) return;
      order = next;
      flip(main);
      flip(earlyList);
      if (order === "old") list.insertBefore(early, main);
      else list.appendChild(early);
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pathSort === order)));
    });
  });
})();
