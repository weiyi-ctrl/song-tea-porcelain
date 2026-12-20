/* ==========================================================================
   宋器茶录 · 主控逻辑
   整合：顶部滚动联动 + 3D 名窑器物旋转鉴赏台 + 沉浸式击拂点茶茶盏 + 茶器微解
   ========================================================================== */

import { KILN_VESSELS, DIANCHA_STEPS, TEA_UTENSILS } from "./data.js?v=12";
import { ERA_COMPARISONS, MODERN_TEAS } from "./modernData.js?v=12";
import { Vessel3DViewer } from "./vessel3d.js?v=12";
import { DianchaWhisk3D } from "./dianchaInteractive.js?v=12";
import { ChabaixiStudio } from "./chabaixi.js?v=12";
import { initCinematicMotion, animatePlacardSwap, playEraCurtainTransition } from "./motion.js?v=29";

function initHeaderScroll() {
  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress");

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 36);

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    const activeNav = document.querySelector(".site-nav:not([hidden])");
    if (!activeNav) return;
    const navLinks = Array.from(activeNav.querySelectorAll(".nav-link"));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    const scrollPos = window.scrollY + window.innerHeight * 0.35;
    let activeId = sections[0]?.id || "";
    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) {
        activeId = sec.id;
      }
    }
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${activeId}`;
      link.classList.toggle("is-active", isActive);
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  return onScroll;
}

function initKiln3DGallery() {
  const tabList = document.getElementById("kiln-tablist");
  const container3D = document.getElementById("vessel-3d-container");
  const modeButtons = Array.from(document.querySelectorAll("[data-view-mode]"));
  const presetButtons = Array.from(document.querySelectorAll("[data-camera-preset]"));
  const lightSlider = document.getElementById("light-angle-slider");

  const nameEl = document.getElementById("vessel-name");
  const eraEl = document.getElementById("vessel-era");
  const quoteEl = document.getElementById("vessel-quote-text");
  const quoteSourceEl = document.getElementById("vessel-quote-source");
  const descEl = document.getElementById("vessel-desc");
  const glazeSwatchEl = document.getElementById("vessel-glaze-swatch");
  const glazeNameEl = document.getElementById("vessel-glaze-name");
  const firingEl = document.getElementById("vessel-firing");
  const dimensionsEl = document.getElementById("vessel-dimensions");

  const viewer = new Vessel3DViewer(container3D);
  let activeIndex = 0;

  const indicator = document.createElement("span");
  indicator.className = "kiln-tab-indicator";
  indicator.setAttribute("aria-hidden", "true");
  tabList.appendChild(indicator);

  function moveIndicator(tabEl) {
    if (!tabEl) return;
    indicator.style.width = `${tabEl.offsetWidth}px`;
    indicator.style.transform = `translateX(${tabEl.offsetLeft}px)`;
  }

  KILN_VESSELS.forEach((vessel, idx) => {
    const btn = document.createElement("button");
    btn.className = "kiln-tab";
    btn.type = "button";
    btn.role = "tab";
    btn.id = `tab-${vessel.id}`;
    btn.setAttribute("aria-selected", idx === 0 ? "true" : "false");
    btn.setAttribute("aria-controls", "vessel-panel");
    btn.tabIndex = idx === 0 ? 0 : -1;
    btn.textContent = vessel.tabLabel;

    btn.addEventListener("click", () => selectVessel(idx));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        selectVessel((idx + 1) % KILN_VESSELS.length, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectVessel((idx - 1 + KILN_VESSELS.length) % KILN_VESSELS.length, true);
      }
    });

    tabList.appendChild(btn);
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.getAttribute("data-view-mode");
      modeButtons.forEach((b) =>
        b.setAttribute("aria-pressed", b === btn ? "true" : "false")
      );
      viewer.setViewMode(mode);
    });
  });

  lightSlider.addEventListener("input", (e) => {
    viewer.setLightAngle(Number(e.target.value));
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      viewer.setCameraPreset(btn.getAttribute("data-camera-preset"));
    });
  });

  function renderPlacard(vessel) {
    nameEl.textContent = vessel.name;
    eraEl.textContent = vessel.era;
    quoteEl.textContent = `“${vessel.quote}”`;
    quoteSourceEl.textContent = `—— ${vessel.quoteSource}`;
    descEl.textContent = vessel.description;
    glazeSwatchEl.style.backgroundColor = vessel.glazeHex;
    glazeNameEl.textContent = vessel.glazeName;
    firingEl.textContent = vessel.firingTemp;
    dimensionsEl.textContent = vessel.dimensions;
  }

  function selectVessel(index, moveFocus = false) {
    if (index === activeIndex && !moveFocus) return;
    activeIndex = index;

    const tabs = tabList.querySelectorAll(".kiln-tab");
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
      if (selected) {
        moveIndicator(tab);
        if (moveFocus) tab.focus();
      }
    });

    const vessel = KILN_VESSELS[index];
    renderPlacard(vessel);
    animatePlacardSwap();
    viewer.loadVessel(vessel.id);
  }

  renderPlacard(KILN_VESSELS[0]);
  window.requestAnimationFrame(() => moveIndicator(tabList.querySelector(".kiln-tab")));
  window.addEventListener("resize", () => {
    const activeTab = tabList.querySelector('.kiln-tab[aria-selected="true"]');
    moveIndicator(activeTab);
  });

  return viewer;
}

function initDianchaInteractive() {
  const listEl = document.getElementById("diancha-step-list");
  const titleEl = document.getElementById("diancha-detail-title");
  const classicEl = document.getElementById("diancha-classic");
  const proseEl = document.getElementById("diancha-prose");
  const waterEl = document.getElementById("diancha-water");
  const foamEl = document.getElementById("diancha-foam");

  const stageEl = document.getElementById("whisk-stage");
  const progressFill = document.getElementById("whisk-progress-fill");
  const percentEl = document.getElementById("whisk-percent");
  const nudgeBtn = document.getElementById("whisk-nudge-btn");
  const resetBtn = document.getElementById("whisk-reset-btn");
  const toArtBtn = document.getElementById("whisk-to-art-btn");

  DIANCHA_STEPS.forEach((step, idx) => {
    const btn = document.createElement("button");
    btn.className = "diancha-step-btn";
    btn.type = "button";
    btn.setAttribute("aria-current", idx === 0 ? "step" : "false");
    btn.innerHTML = `
      <span class="step-ordinal">${step.ordinal}</span>
      <span class="step-name">${step.name}</span>
      <span class="step-state-tag">${step.stateTag}</span>
    `;

    btn.addEventListener("click", () => {
      applyStageUI(idx);
      whiskSim.setStage(idx);
    });
    listEl.appendChild(btn);
  });

  function applyStageUI(index) {
    const step = DIANCHA_STEPS[index];
    const buttons = listEl.querySelectorAll(".diancha-step-btn");
    buttons.forEach((b, i) => {
      b.setAttribute("aria-current", i === index ? "step" : "false");
    });

    titleEl.textContent = `${step.ordinal} · ${step.name}`;
    classicEl.textContent = step.classic;
    proseEl.textContent = step.prose;
    waterEl.textContent = step.waterRatio;
    foamEl.textContent = step.foamState;
  }

  const whiskSim = new DianchaWhisk3D(stageEl, {
    onStageChange: (stageIndex) => applyStageUI(stageIndex),
    onProgressChange: (p) => {
      const pct = Math.round(p * 100);
      progressFill.style.width = `${Math.max(4, pct)}%`;
      percentEl.textContent = `${pct}%`;
      if (toArtBtn) {
        toArtBtn.classList.toggle("is-ready", pct >= 90);
      }
    },
  });

  nudgeBtn.addEventListener("click", () => whiskSim.nudgeWhisk());
  resetBtn.addEventListener("click", () => whiskSim.reset());

  applyStageUI(0);
  return whiskSim;
}

function initUtensilsList() {
  const container = document.getElementById("utensils-list");
  TEA_UTENSILS.forEach((item) => {
    const row = document.createElement("article");
    row.className = "utensil-row";
    row.innerHTML = `
      <div class="utensil-icon">${item.icon}</div>
      <div>
        <div class="utensil-head">
          <h3 class="utensil-name">${item.name}</h3>
          <span class="utensil-material">${item.material}</span>
        </div>
        <p class="utensil-desc">${item.desc}</p>
      </div>
    `;
    container.appendChild(row);
  });
}

function initChabaixiStudio() {
  const canvas = document.getElementById("chabaixi-canvas");
  if (!canvas) return;

  const studio = new ChabaixiStudio(canvas);
  const pigmentBtns = Array.from(document.querySelectorAll("[data-pigment]"));
  const brushBtns = Array.from(document.querySelectorAll("[data-brush]"));
  const templateBtns = Array.from(document.querySelectorAll("[data-template]"));
  const inscriptionInput = document.getElementById("chabaixi-inscription");
  const undoBtn = document.getElementById("chabaixi-undo");
  const clearBtn = document.getElementById("chabaixi-clear");
  const exportBtn = document.getElementById("chabaixi-export");
  const statusEl = document.getElementById("chabaixi-status");

  pigmentBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      pigmentBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      studio.setPigment(btn.getAttribute("data-pigment"));
    });
  });

  brushBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      brushBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      studio.setBrushSize(btn.getAttribute("data-brush"));
    });
  });

  templateBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      studio.applyTemplate(btn.getAttribute("data-template"));
      if (statusEl) statusEl.textContent = "已起稿宋画意象，可在盏面继续手绘添韵";
    });
  });

  undoBtn?.addEventListener("click", () => studio.undo());
  clearBtn?.addEventListener("click", () => {
    studio.clear();
    if (statusEl) statusEl.textContent = "盏面已拭净，可重新落笔";
  });

  exportBtn?.addEventListener("click", () => {
    studio.exportPostcard(inscriptionInput?.value);
    if (statusEl) statusEl.textContent = "已导出《宋器茶录 · 茶百戏》高清宣纸纪念卡（PNG）";
  });

  // 默认起一枝清雅寒梅示意，进入页面即有雅致画意
  studio.applyTemplate("plum");
}

function initModernVolume() {
  // 1. Rikumo 风格错落实物茶鉴画报
  const spreadsContainer = document.getElementById("rk-tea-spreads");
  if (spreadsContainer) {
    const featuredIds = [
      { id: "longjing", short: ["龙", "井"], photo: "assets/images/tea-longjing.jpg", alt: "明前西湖龙井绿茶玻璃杯实拍" },
      { id: "coldbrew", short: ["冷", "萃"], photo: "assets/images/tea-coldbrew.jpg", alt: "冷萃茉莉花茶冰饮玻璃杯实拍" },
      { id: "dahongpao", short: ["岩", "茶"], photo: "assets/images/tea-oolong.jpg", alt: "武夷岩茶白瓷品茗杯与琥珀茶汤实拍" },
      { id: "matcha", short: ["抹", "茶"], photo: "assets/images/tea-matcha.jpg", alt: "白瓷茶碗中翠绿细腻的现点抹茶实拍" },
    ];

    featuredIds.forEach((cfg, idx) => {
      const tea = MODERN_TEAS.find((t) => t.id === cfg.id);
      if (!tea) return;
      const reversed = idx % 2 === 1;
      const spread = document.createElement("article");
      spread.className = `rk-spread${reversed ? " is-reversed" : ""}`;
      spread.setAttribute("data-stack-card", "");

      const photoHtml = `
        <div class="rk-spread-photo">
          <img src="${cfg.photo}" alt="${cfg.alt}" loading="lazy" />
        </div>
      `;

      const titleHtml = `
        <div class="rk-vertical-name" aria-hidden="true">
          ${cfg.short.map((ch) => `<span>${ch}</span>`).join("")}
          <span class="rk-vertical-cat">${tea.category.split(" · ")[0]}</span>
        </div>
      `;

      const asideHtml = `
        <div class="rk-spread-aside">
          <span class="rk-aside-meta">${tea.category} · ${tea.origin}</span>
          <h3 class="rk-aside-title">${tea.name}</h3>
          <p class="rk-aside-desc">${tea.scene}</p>
          <div class="rk-aside-specs">
            <span>水温 <strong>${tea.temp}</strong></span>
            <span>汤色 <strong>${tea.liquorName}</strong></span>
          </div>
          <button type="button" class="rk-box-btn" aria-expanded="false">冲泡详录</button>
          <div class="rk-brew-drawer" hidden>
            <div><strong>茶水比例：</strong>${tea.ratio}</div>
            <div><strong>出汤节奏：</strong>${tea.time}</div>
            <div><strong>适饮器物：</strong>${tea.vessel}</div>
            <div><strong>风味笔记：</strong>${tea.aroma}</div>
          </div>
        </div>
      `;

      spread.innerHTML = reversed ? asideHtml + titleHtml + photoHtml : photoHtml + titleHtml + asideHtml;

      const btn = spread.querySelector(".rk-box-btn");
      const drawer = spread.querySelector(".rk-brew-drawer");
      btn.addEventListener("click", () => {
        const open = drawer.hidden;
        drawer.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.textContent = open ? "收起详录" : "冲泡详录";
      });

      spreadsContainer.appendChild(spread);
    });
  }

  // 2. 古今茶事对照
  const cmpTabList = document.getElementById("compare-tablist");
  const songTitle = document.getElementById("cmp-song-title");
  const songSub = document.getElementById("cmp-song-sub");
  const songDesc = document.getElementById("cmp-song-desc");
  const modTitle = document.getElementById("cmp-modern-title");
  const modSub = document.getElementById("cmp-modern-sub");
  const modDesc = document.getElementById("cmp-modern-desc");
  const echoEl = document.getElementById("cmp-echo");

  if (cmpTabList) {
    ERA_COMPARISONS.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "kiln-tab";
      btn.role = "tab";
      btn.setAttribute("aria-selected", idx === 0 ? "true" : "false");
      btn.textContent = item.tab;
      btn.addEventListener("click", () => selectCompare(idx));
      cmpTabList.appendChild(btn);
    });

    function selectCompare(index) {
      const d = ERA_COMPARISONS[index];
      cmpTabList.querySelectorAll(".kiln-tab").forEach((b, i) => {
        b.setAttribute("aria-selected", i === index ? "true" : "false");
      });
      songTitle.textContent = d.songTitle;
      songSub.textContent = d.songSubtitle;
      songDesc.textContent = d.songDesc;
      modTitle.textContent = d.modernTitle;
      modSub.textContent = d.modernSubtitle;
      modDesc.textContent = d.modernDesc;
      echoEl.textContent = `千年回响 · ${d.echo}`;
    }
    selectCompare(0);
  }
}

function initEraSwitcher(onScrollUpdate, lenis) {
  const eraBtns = Array.from(document.querySelectorAll("[data-era-target]"));
  const jumpBtns = Array.from(document.querySelectorAll("[data-switch-era]"));
  const volSong = document.getElementById("volume-song");
  const volModern = document.getElementById("volume-modern");
  const navSong = document.getElementById("nav-song");
  const navModern = document.getElementById("nav-modern");
  const brandLink = document.getElementById("brand-link");
  const brandSeal = document.getElementById("brand-seal");
  const brandName = document.getElementById("brand-name");

  let isTransitioning = false;

  function applyEraSwap(era) {
    const isModern = era === "modern";
    document.documentElement.setAttribute("data-era", era);
    volSong.hidden = isModern;
    volModern.hidden = !isModern;
    navSong.hidden = isModern;
    navModern.hidden = !isModern;

    // 标题严格跟随当前朝代/板块切换
    if (brandSeal) brandSeal.textContent = isModern ? "今" : "宋";
    if (brandName) brandName.textContent = isModern ? "东方茶事" : "宋器茶录";
    if (brandLink) brandLink.setAttribute("href", isModern ? "#modern-top" : "#top");
    document.title = isModern
      ? "东方茶事 · 当代中国茶与古今对话"
      : "宋器茶录 · 宋代茶道与名窑器物志";

    eraBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-era-target") === era ? "true" : "false");
    });

    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    window.requestAnimationFrame(() => {
      const activeVol = isModern ? volModern : volSong;
      activeVol.querySelectorAll("video").forEach((v) => v.play().catch(() => {}));
      window.ScrollTrigger?.refresh();
      onScrollUpdate?.();
    });
  }

  function switchEra(era) {
    const current = document.documentElement.getAttribute("data-era") || "song";
    if (era === current || isTransitioning) return;
    isTransitioning = true;
    playEraCurtainTransition(era, () => applyEraSwap(era)).finally(() => {
      isTransitioning = false;
    });
  }

  eraBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchEra(btn.getAttribute("data-era-target")));
  });
  jumpBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchEra(btn.getAttribute("data-switch-era")));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const onScrollUpdate = initHeaderScroll();
  const vesselViewer = initKiln3DGallery();
  const dianchaViewer = initDianchaInteractive();
  initChabaixiStudio();
  initUtensilsList();
  initModernVolume();
  const lenis = initCinematicMotion({ vesselViewer, dianchaViewer });
  initEraSwitcher(onScrollUpdate, lenis);
});
