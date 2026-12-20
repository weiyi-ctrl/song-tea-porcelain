/* ==========================================================================
   宋器茶录 × 东方茶事 · Cinematic Scroll Storytelling 电影级滚动叙事引擎
   - Lenis 丝滑惯性长卷滚动 (lerp: 0.08) + GSAP ScrollTrigger 同步
   - 动态分词遮罩模糊渐显 (Kinetic Typography Split Reveal)
   - 章节渐进式景深揭示 (Progressive Blur-In Story Reveals)
   - 现代茶鉴粘性层叠卡片栈 (Sticky Card Stack Progression)
   - 多层视差背景 + 滚轮驱动茶山画幅 + 卷尾视差收束
   - 滚轮实时联动 3D 名窑瓷器与 3D 建盏机位
   ========================================================================== */

export function playEraCurtainTransition(targetEra, onSwap) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const curtain = document.getElementById("era-curtain");
  const panel = document.getElementById("era-curtain-panel");
  const video = document.getElementById("era-transition-video");
  const caption = document.getElementById("era-curtain-caption");
  const mainText = document.getElementById("curtain-main-text");
  const subText = document.getElementById("curtain-sub-text");

  if (!gsap || !curtain || !panel || !caption || reduced) {
    onSwap?.();
    return Promise.resolve();
  }

  const isModern = targetEra === "modern";
  panel.classList.toggle("to-modern", isModern);
  panel.classList.toggle("to-song", !isModern);
  if (mainText) {
    mainText.textContent = isModern ? "千年一盏 · 步入当代" : "循香回望 · 梦回宋韵";
    mainText.style.fontFamily = isModern ? "var(--font-modern)" : "var(--font-song)";
  }
  if (subText) {
    subText.textContent = isModern
      ? "FROM SONG DYNASTY TO CONTEMPORARY TEA"
      : "RETURN TO SONG DYNASTY CERAMICS & TEA";
  }

  if (video) {
    const desiredSrc = isModern
      ? "assets/videos/flow-transition.mp4?v=22"
      : "assets/videos/flow-return-song.mp4?v=22";
    const sourceEl = video.querySelector("source");
    if (sourceEl && sourceEl.getAttribute("src") !== desiredSrc) {
      sourceEl.setAttribute("src", desiredSrc);
      video.load();
    } else if (!sourceEl && video.getAttribute("src") !== desiredSrc) {
      video.setAttribute("src", desiredSrc);
      video.load();
    }
    video.pause();
    video.currentTime = 0;
    video.playbackRate = 1.65;
    video.play().catch(() => {});
  }

  curtain.classList.add("is-active");

  return new Promise((resolve) => {
    let swapped = false;
    const doSwap = () => {
      if (swapped) return;
      swapped = true;
      onSwap?.();
      if (window.ScrollTrigger) {
        requestAnimationFrame(() => window.ScrollTrigger.refresh());
      }
    };

    const cleanup = () => {
      curtain.removeEventListener("click", skipNow);
      curtain.classList.remove("is-active");
      if (video) video.pause();
      if (window.ScrollTrigger) {
        setTimeout(() => window.ScrollTrigger.refresh(), 80);
      }
      resolve();
    };

    const tl = gsap.timeline({ onComplete: cleanup });

    const skipNow = () => {
      doSwap();
      tl.kill();
      gsap.to(curtain, {
        opacity: 0,
        duration: 0.25,
        onComplete: cleanup,
      });
    };
    curtain.addEventListener("click", skipNow, { once: true });

    tl.set(curtain, { opacity: 0 })
      .set(caption, { opacity: 0, y: 14 })
      .to(curtain, { opacity: 1, duration: 0.45, ease: "power2.out" })
      .to(caption, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, "-=0.15")
      .call(doSwap, [], "+=0.65")
      .to(caption, { opacity: 0, y: -10, duration: 0.35, delay: 0.55, ease: "power2.in" })
      .to(curtain, { opacity: 0, duration: 0.55, ease: "power2.inOut" }, "-=0.18");
  });
}

export function animatePlacardSwap() {
  if (!window.gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const targets = document.querySelectorAll(
    ".vessel-title-row, .vessel-quote, .vessel-desc, .vessel-specs"
  );
  window.gsap.fromTo(
    targets,
    { opacity: 0, y: 14, filter: "blur(4px)" },
    {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      duration: 0.5,
      stagger: 0.05,
      ease: "power3.out",
      overwrite: "auto",
    }
  );
}

/* 中英双语智能分词遮罩：中文按词/字块切分，英文按单词切分，保留可访问性 */
function splitKineticText(element) {
  if (!element || element.dataset.splitReady === "true") return;
  if (element.querySelector("a, button, span.rk-hero-en")) return;

  const text = (element.textContent || "").trim();
  if (!text) return;

  const isShortTitle = text.length <= 16;
  const tokens = isShortTitle
    ? Array.from(text)
    : text.match(/[\u4e00-\u9fff]{1,2}|[A-Za-z0-9·×—]+|\s+|[^\s]/g) || Array.from(text);

  element.textContent = "";
  element.setAttribute("aria-label", text);

  tokens.forEach((part) => {
    if (!part.trim()) {
      element.appendChild(document.createTextNode(part));
      return;
    }
    const mask = document.createElement("span");
    const word = document.createElement("span");
    mask.className = "split-word-mask";
    word.className = "split-word";
    word.textContent = part;
    mask.setAttribute("aria-hidden", "true");
    mask.appendChild(word);
    element.appendChild(mask);
  });

  element.dataset.splitReady = "true";
}

export function initCinematicMotion({ vesselViewer, dianchaViewer }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const Lenis = window.Lenis;

  if (!gsap || !ScrollTrigger || reduced) return null;

  gsap.registerPlugin(ScrollTrigger);

  // 1. Lenis 电影级丝滑惯性滚轮
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.3,
    });

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -24, duration: 1.25 });
      });
    });
  }

  // 2. 卷首直接柔和入场（无预加载遮挡，开屏即展卷）
  const heroTitle = document.querySelector("#top .hero-title");
  if (heroTitle) splitKineticText(heroTitle);

  const heroWords = heroTitle ? heroTitle.querySelectorAll(".split-word") : [];
  const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } });
  if (heroWords.length) {
    heroTl.fromTo(
      heroWords,
      { yPercent: 110, autoAlpha: 0, filter: "blur(8px)" },
      { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.95, stagger: 0.055 }
    );
  }
  heroTl
    .fromTo(
      "#top .hero-vertical-note, #top .hero-lead, #top .hero-actions, #top .hero-scroll-cue",
      { y: 24, autoAlpha: 0, filter: "blur(6px)" },
      { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.9, stagger: 0.08 },
      "-=0.65"
    )
    .fromTo(
      "#top .hero-visual",
      { y: 22, scale: 0.96, autoAlpha: 0 },
      { y: 0, scale: 1, autoAlpha: 1, duration: 1.0, ease: "power3.out" },
      "-=0.75"
    );

  // 3. 动态分词揭示（所有带 [data-split-reveal] 的非卷首标题与结语）
  gsap.utils.toArray("[data-split-reveal]").forEach((el) => {
    if (el === heroTitle) return;
    splitKineticText(el);
    const words = el.querySelectorAll(".split-word");
    if (!words.length) return;

    gsap.fromTo(
      words,
      { yPercent: 110, autoAlpha: 0, filter: "blur(8px)" },
      {
        yPercent: 0,
        autoAlpha: 1,
        filter: "blur(0px)",
        duration: 0.95,
        ease: "power4.out",
        stagger: 0.04,
        scrollTrigger: {
          trigger: el,
          start: "top 84%",
          once: true,
        },
      }
    );
  });

  // 4. 章节分隔线展开 + 渐进式景深模糊揭示
  gsap.utils.toArray(".scroll-section").forEach((section) => {
    gsap.fromTo(
      section,
      { "--divider-scale": 0 },
      {
        "--divider-scale": 1,
        duration: 1.05,
        ease: "power3.out",
        scrollTrigger: {
          trigger: section,
          start: "top 88%",
          once: true,
        },
      }
    );

    const revealItems = section.querySelectorAll("[data-reveal-item]");
    if (revealItems.length) {
      gsap.fromTo(
        revealItems,
        { y: 34, autoAlpha: 0, filter: "blur(7px)" },
        {
          y: 0,
          autoAlpha: 1,
          filter: "blur(0px)",
          duration: 1.0,
          ease: "power4.out",
          stagger: 0.08,
          scrollTrigger: {
            trigger: section,
            start: "top 80%",
            once: true,
          },
        }
      );
    }
  });

  // 5. 多层视差系统 ([data-parallax-layer]) + 卷首滚动提示渐隐
  gsap.utils.toArray("[data-parallax-layer]").forEach((layer) => {
    const speed = Number(layer.dataset.speed || -0.14);
    const section = layer.closest("[data-parallax-section]") || layer.parentElement;

    gsap.to(layer, {
      y: () => window.innerHeight * speed,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: 1,
        invalidateOnRefresh: true,
      },
    });
  });

  const scrollCue = document.querySelector(".hero-scroll-cue");
  if (scrollCue) {
    gsap.to(scrollCue, {
      autoAlpha: 0,
      y: -14,
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "25% top",
        scrub: true,
      },
    });
  }

  // 6. 现代茶卷 · 粘性层叠卡片栈 ([data-sticky-stack])（仅桌面端 >= 900px 启用）
  if (window.innerWidth >= 900) {
    gsap.utils.toArray("[data-sticky-stack]").forEach((stack) => {
      const cards = gsap.utils.toArray(stack.querySelectorAll("[data-stack-card]"));
      cards.forEach((card, index) => {
        const nextCard = cards[index + 1];
        if (!nextCard) return;

        gsap.to(card, {
          scale: 0.92 + index * 0.016,
          autoAlpha: 0.72,
          y: -24,
          ease: "none",
          scrollTrigger: {
            trigger: nextCard,
            start: "top 80%",
            end: "top 24%",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });
    });
  }

  // 7. 滚轮驱动茶山横幅 ([data-progress-scene])
  gsap.utils.toArray("[data-progress-scene]").forEach((scene) => {
    const media = scene.querySelector("[data-progress-media]");
    const copy = scene.querySelectorAll("[data-progress-copy]");
    if (media) {
      gsap.fromTo(
        media,
        { scale: 1.15 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: scene,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.1,
          },
        }
      );
    }
    if (copy.length) {
      gsap.fromTo(
        copy,
        { y: 32, autoAlpha: 0.25 },
        {
          y: 0,
          autoAlpha: 1,
          stagger: 0.14,
          ease: "none",
          scrollTrigger: {
            trigger: scene,
            start: "top 85%",
            end: "center center",
            scrub: 1,
          },
        }
      );
    }
  });

  // 8. 滚轮实时联动 3D 名窑瓷器与 3D 建盏机位
  if (vesselViewer) {
    ScrollTrigger.create({
      trigger: "#kilns",
      start: "top bottom",
      end: "bottom top",
      scrub: 1.2,
      onUpdate: (self) => vesselViewer.setScrollProgress(self.progress),
    });
  }

  if (dianchaViewer) {
    ScrollTrigger.create({
      trigger: "#diancha",
      start: "top bottom",
      end: "bottom top",
      scrub: 1.2,
      onUpdate: (self) => dianchaViewer.setScrollProgress(self.progress),
    });
  }

  // 9. 茶文化 2K 页边贴图柔和视差
  document.querySelectorAll(".tea-ornament").forEach((orn) => {
    gsap.fromTo(
      orn,
      { y: -24 },
      {
        y: 24,
        ease: "none",
        scrollTrigger: {
          trigger: orn.parentElement,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.3,
        },
      }
    );
  });

  // 10. 卷尾视差收束 ([data-footer-parallax]) + 朱砂印落印感
  // 注意：仅对 .colophon-inner 施加位移与透明度，避免 footer 建立隔离层叠上下文破坏 .tea-ornament 的 mix-blend-mode: multiply
  gsap.utils.toArray("[data-footer-parallax]").forEach((footer) => {
    const inner = footer.querySelector(".colophon-inner");
    if (inner) {
      gsap.fromTo(
        inner,
        { yPercent: -10, autoAlpha: 0.72 },
        {
          yPercent: 0,
          autoAlpha: 1,
          ease: "none",
          scrollTrigger: {
            trigger: footer,
            start: "top bottom",
            end: "top 48%",
            scrub: 1,
          },
        }
      );
    }

    const seal = footer.querySelector(".colophon-seal");
    if (seal) {
      gsap.from(seal, {
        scale: 1.25,
        autoAlpha: 0,
        duration: 0.6,
        ease: "power3.out",
        scrollTrigger: {
          trigger: footer,
          start: "top 78%",
          once: true,
        },
      });
    }
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());
  return lenis;
}
