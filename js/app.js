/* 华夏茶典 (main.dtu4c54vrg50g.amplifyapp.com) · 沉浸雅读、古琴伴读茶乐、语音听卷与子馆渲染引擎 */

(function () {
  "use strict";

  const DATA = window.HERITAGE_DATA;
  const rootPrefix = document.documentElement.getAttribute("data-root") || "./";

  const IMAGE_PATHS = {
    hero: rootPrefix + "assets/hero-lacquer-celadon.webp",
    song: rootPrefix + "assets/ritual-song-whisking.webp",
    tang: rootPrefix + "assets/ritual-tang-simmering.webp",
    vessels: rootPrefix + "assets/vessels-zisha-celadon.webp",
    classics: rootPrefix + "assets/classics-scholar-study.webp",
    customs: rootPrefix + "assets/customs-courtyard-pavilion.webp"
  };

  /* 0. 恢复本地记忆的雅读偏好（夜读模式与大字模式） */
  try {
    const savedTheme = localStorage.getItem("chinatea_reading_theme");
    const savedSize = localStorage.getItem("chinatea_reading_size");
    if (savedTheme === "night") {
      document.documentElement.setAttribute("data-reading-theme", "night");
    }
    if (savedSize === "large") {
      document.documentElement.setAttribute("data-reading-size", "large");
    }
  } catch (_) {}

  /* 1. Web Audio 古典五声古琴与松风煮水伴读合成器（零外部大文件阻塞，默认静音按需开启） */
  const GuqinEngine = (function () {
    let ctx = null;
    let isPlaying = false;
    let timerId = null;
    let waterGain = null;

    // 传统正调五声音阶频率（宫商角徵羽 C3 D3 E3 G3 A3 C4 D4 E4 G4）
    const PENTATONIC_HZ = [130.81, 146.83, 164.81, 196.00, 220.00, 261.63, 293.66, 329.63, 392.00];
    const PHRASE_PATTERNS = [
      [4, 3, 1, 0],
      [2, 4, 5, 4],
      [6, 5, 3, 4],
      [1, 3, 4, 2],
      [7, 5, 4, 3]
    ];
    let phraseIdx = 0;
    let stepIdx = 0;

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      return ctx;
    }

    function startKettleAmbience() {
      if (!ctx || waterGain) return;
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2) * 0.14;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.7;

      waterGain = ctx.createGain();
      waterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      waterGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.8);

      noise.connect(filter);
      filter.connect(waterGain);
      waterGain.connect(ctx.destination);
      noise.start();
    }

    function pluckGuqinNote(freq) {
      if (!ctx || !isPlaying) return;
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.11, now + 0.045);
      master.gain.exponentialRampToValueAtTime(0.028, now + 1.35);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(1450, now);
      lowpass.frequency.exponentialRampToValueAtTime(340, now + 3.4);

      // 基音（丝弦醇厚木腔音）
      const osc1 = ctx.createOscillator();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq * 0.996, now);
      osc1.frequency.linearRampToValueAtTime(freq, now + 0.14);

      // 泛音（古琴清越按泛余韵）
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, now);
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.28, now);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

      osc1.connect(lowpass);
      osc2.connect(overtoneGain);
      overtoneGain.connect(lowpass);
      lowpass.connect(master);
      master.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 4.3);
      osc2.stop(now + 4.3);
    }

    function scheduleNext() {
      if (!isPlaying) return;
      const phrase = PHRASE_PATTERNS[phraseIdx % PHRASE_PATTERNS.length];
      const noteIdx = phrase[stepIdx % phrase.length];
      pluckGuqinNote(PENTATONIC_HZ[noteIdx]);

      stepIdx++;
      let delay = 2300 + Math.random() * 900;
      if (stepIdx >= phrase.length) {
        stepIdx = 0;
        phraseIdx++;
        delay = 3600 + Math.random() * 1100; // 乐句留白气口
      }
      timerId = window.setTimeout(scheduleNext, delay);
    }

    return {
      toggle() {
        const audio = ensureContext();
        if (!audio) return false;
        isPlaying = !isPlaying;
        if (isPlaying) {
          startKettleAmbience();
          if (waterGain) {
            waterGain.gain.cancelScheduledValues(ctx.currentTime);
            waterGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.0);
          }
          scheduleNext();
        } else {
          if (timerId) window.clearTimeout(timerId);
          if (waterGain && ctx) {
            waterGain.gain.cancelScheduledValues(ctx.currentTime);
            waterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
          }
        }
        return isPlaying;
      }
    };
  })();

  /* 2. 语音听卷朗读控制器（Web Speech API 中文雅读） */
  const SpeechReader = (function () {
    let activeBtn = null;

    function stopAll() {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (activeBtn) {
        activeBtn.setAttribute("aria-pressed", "false");
        activeBtn.textContent = "听卷朗读";
        activeBtn = null;
      }
    }

    function speakText(text, btn) {
      if (!("speechSynthesis" in window)) {
        btn.textContent = "当前浏览器暂不支持朗读";
        return;
      }
      if (activeBtn === btn && btn.getAttribute("aria-pressed") === "true") {
        stopAll();
        return;
      }
      stopAll();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "zh-CN";
      utter.rate = 0.94;
      utter.pitch = 0.98;
      activeBtn = btn;
      btn.setAttribute("aria-pressed", "true");
      btn.textContent = "停止朗读";

      utter.onend = () => stopAll();
      utter.onerror = () => stopAll();
      window.speechSynthesis.speak(utter);
    }

    window.addEventListener("beforeunload", stopAll);
    return { speakText, stopAll };
  })();

  /* 3. 顶部滚动乌漆栏、朱砂阅读进度条与雅读伴侣控件注入 */
  function initHeaderAndReaderBar() {
    const header = document.getElementById("siteHeader");
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("siteNav");
    const headerInner = document.querySelector(".header-inner");

    // 注入顶部 3px 朱砂阅读进度细线
    const progressWrap = document.createElement("div");
    progressWrap.className = "reading-progress";
    progressWrap.setAttribute("aria-hidden", "true");
    progressWrap.innerHTML = `<div class="reading-progress-bar" id="readingProgressBar"></div>`;
    document.body.prepend(progressWrap);
    const progressBar = document.getElementById("readingProgressBar");

    const updateProgress = () => {
      const docEl = document.documentElement;
      const maxScroll = docEl.scrollHeight - docEl.clientHeight;
      const pct = maxScroll > 20 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
      if (progressBar) {
        progressBar.style.width = pct.toFixed(1) + "%";
      }
      if (header && !header.classList.contains("header-solid")) {
        header.classList.toggle("is-scrolled", window.scrollY > 36);
      }
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });

    // 注入右上角一体化雅读伴侣栏（琴音 · 大字 · 夜读）
    if (headerInner) {
      const isNight = document.documentElement.getAttribute("data-reading-theme") === "night";
      const isLarge = document.documentElement.getAttribute("data-reading-size") === "large";

      const tools = document.createElement("div");
      tools.className = "header-tools";
      tools.setAttribute("role", "group");
      tools.setAttribute("aria-label", "沉浸雅读设置");
      tools.innerHTML = `
        <button type="button" class="reader-tool-btn" id="btnGuqin" aria-pressed="false" title="开启古琴与松风煮水伴读茶乐">琴音</button>
        <button type="button" class="reader-tool-btn" id="btnLargeFont" aria-pressed="${isLarge}" title="切换舒朗大字阅读">大字</button>
        <button type="button" class="reader-tool-btn" id="btnNightTheme" aria-pressed="${isNight}" title="切换松烟夜读护眼底色">夜读</button>
      `;
      headerInner.appendChild(tools);

      const btnGuqin = document.getElementById("btnGuqin");
      const btnLarge = document.getElementById("btnLargeFont");
      const btnNight = document.getElementById("btnNightTheme");

      if (btnGuqin) {
        btnGuqin.addEventListener("click", () => {
          const playing = GuqinEngine.toggle();
          btnGuqin.setAttribute("aria-pressed", String(playing));
          btnGuqin.textContent = playing ? "止琴" : "琴音";
        });
      }

      if (btnLarge) {
        btnLarge.addEventListener("click", () => {
          const next = document.documentElement.getAttribute("data-reading-size") !== "large";
          if (next) {
            document.documentElement.setAttribute("data-reading-size", "large");
          } else {
            document.documentElement.removeAttribute("data-reading-size");
          }
          btnLarge.setAttribute("aria-pressed", String(next));
          try {
            localStorage.setItem("chinatea_reading_size", next ? "large" : "normal");
          } catch (_) {}
        });
      }

      if (btnNight) {
        btnNight.addEventListener("click", () => {
          const next = document.documentElement.getAttribute("data-reading-theme") !== "night";
          if (next) {
            document.documentElement.setAttribute("data-reading-theme", "night");
          } else {
            document.documentElement.removeAttribute("data-reading-theme");
          }
          btnNight.setAttribute("aria-pressed", String(next));
          try {
            localStorage.setItem("chinatea_reading_theme", next ? "night" : "day");
          } catch (_) {}
        });
      }
    }

    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        nav.classList.toggle("is-open", !expanded);
      });

      nav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          toggle.setAttribute("aria-expanded", "false");
          nav.classList.remove("is-open");
        });
      });
    }
  }

  /* 4. 千年茶史五大奇闻沉浸讲史席（激发阅读欲望的主打故事卷） */
  function initStorySalon() {
    const tocEl = document.getElementById("storyToc");
    const stageEl = document.getElementById("storyStage");
    if (!tocEl || !stageEl || !DATA || !DATA.stories) return;

    function selectStory(storyId, shouldScroll) {
      SpeechReader.stopAll();
      const idx = DATA.stories.findIndex((s) => s.id === storyId);
      const currentIdx = idx >= 0 ? idx : 0;
      const item = DATA.stories[currentIdx];
      const nextItem = DATA.stories[(currentIdx + 1) % DATA.stories.length];

      tocEl.querySelectorAll("[role='tab']").forEach((btn, i) => {
        btn.setAttribute("aria-selected", String(i === currentIdx));
      });

      const paragraphsHtml = item.paragraphs.map((p) => `<p>${p}</p>`).join("");

      stageEl.innerHTML = `
        <div>
          <div class="story-header-bar">
            <p class="story-meta">${item.meta}</p>
            <button type="button" class="listen-toggle" id="storyListenBtn" aria-pressed="false">听卷朗读</button>
          </div>
          <h3 class="story-headline">${item.headline}</h3>
          <blockquote class="story-pullquote">${item.pullquote}</blockquote>
          <div class="story-prose">
            ${paragraphsHtml}
          </div>
        </div>
        <div class="story-next-bar">
          <p class="story-takeaway">${item.takeaway}</p>
          <button type="button" class="story-next-link" id="storyNextBtn">顺卷续读：${nextItem.shortTitle.split("：")[0]} →</button>
        </div>
      `;

      const listenBtn = document.getElementById("storyListenBtn");
      if (listenBtn) {
        const readAloudPayload = item.headline + "。" + item.paragraphs.join(" ");
        listenBtn.addEventListener("click", () => {
          SpeechReader.speakText(readAloudPayload, listenBtn);
        });
      }

      const nextBtn = document.getElementById("storyNextBtn");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          selectStory(nextItem.id, true);
        });
      }

      if (shouldScroll) {
        stageEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    tocEl.innerHTML = DATA.stories
      .map(
        (s, i) => `
        <button type="button" class="story-toc-btn" role="tab" aria-selected="${i === 0 ? "true" : "false"}" data-story="${s.id}">
          <span class="story-toc-hook">${s.hook}</span>
          <span class="story-toc-title">${s.shortTitle}</span>
        </button>`
      )
      .join("");

    tocEl.querySelectorAll("[role='tab']").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectStory(btn.getAttribute("data-story"), false);
      });
    });

    selectStory(DATA.stories[0].id, false);
  }

  /* 5. 四朝茶道演进互动长卷 */
  function initDynastyStage() {
    const rail = document.getElementById("dynastyRail");
    const stage = document.getElementById("dynastyStage");
    if (!rail || !stage || !DATA) return;

    function renderDynasty(key) {
      const d = DATA.dynasties[key] || DATA.dynasties.tang;
      const stepsHtml = d.steps
        .map(
          (st, idx) => `
          <li class="ritual-step-item">
            <span class="ritual-step-num">第${["一", "二", "三", "四", "五"][idx] || idx + 1}式</span>
            <div class="ritual-step-body">
              <strong>${st.name}</strong>
              <p>${st.desc}</p>
            </div>
          </li>`
        )
        .join("");

      stage.innerHTML = `
        <div class="dynasty-visual-col">
          <figure class="dynasty-photo-frame">
            <img src="${IMAGE_PATHS[d.imageKey]}" alt="${d.imageAlt}" width="1280" height="720" loading="lazy" />
          </figure>
          <div class="dynasty-vessel-diagram">
            <div class="dynasty-svg-box">${d.svg}</div>
            <div>
              <p class="dynasty-meta-line">代表礼器与形制</p>
              <p style="font-family: var(--font-serif); font-weight: 700;">${d.vesselName}</p>
              <p style="font-size: var(--text-sm); color: var(--ink-muted); margin-top: 0.2rem;">${d.vesselNote}</p>
            </div>
          </div>
        </div>
        <div class="dynasty-text-col">
          <p class="dynasty-meta-line">${d.era}</p>
          <h3 class="dynasty-title">${d.title}</h3>
          <blockquote class="dynasty-quote">“${d.quote}”</blockquote>
          <p class="dynasty-summary">${d.summary}</p>
          <ol class="ritual-steps">
            ${stepsHtml}
          </ol>
        </div>
      `;
    }

    rail.querySelectorAll("[role='tab']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-dynasty");
        rail.querySelectorAll("[role='tab']").forEach((b) => {
          b.setAttribute("aria-selected", String(b === btn));
        });
        renderDynasty(key);
      });
    });

    renderDynasty("song");
  }

  /* 6. 宋版朱丝栏古籍原典与白话对读台（支持听卷朗读） */
  function initClassicReader() {
    const indexCol = document.getElementById("scrollIndex");
    const folioPane = document.getElementById("scrollFolio");
    if (!indexCol || !folioPane || !DATA) return;

    function renderFolio(folioId) {
      SpeechReader.stopAll();
      const item = DATA.folios.find((f) => f.id === folioId) || DATA.folios[0];
      const notesHtml = item.notes
        .map((n) => `<li><strong>【${n.term}】</strong>${n.desc}</li>`)
        .join("");

      folioPane.innerHTML = `
        <div class="folio-columns">
          <div>
            <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;">
              <p class="folio-meta">${item.meta}</p>
              <button type="button" class="listen-toggle" id="folioListenBtn" aria-pressed="false">听卷朗读</button>
            </div>
            <h3 class="folio-heading">${item.work}</h3>
            <p class="folio-original">${item.original}</p>
          </div>
          <div>
            <p class="folio-subhead">白话精译与古籍笺注</p>
            <p class="folio-translation">${item.translation}</p>
            <ul class="folio-notes">
              ${notesHtml}
            </ul>
          </div>
        </div>
      `;

      const listenBtn = document.getElementById("folioListenBtn");
      if (listenBtn) {
        const textToRead = item.work + "。原文：" + item.original + "。白话精译：" + item.translation;
        listenBtn.addEventListener("click", () => {
          SpeechReader.speakText(textToRead, listenBtn);
        });
      }
    }

    indexCol.innerHTML = DATA.folios
      .map(
        (f, i) => `
        <button type="button" class="scroll-index-btn" role="tab" aria-selected="${i === 0 ? "true" : "false"}" data-folio="${f.id}">
          <span class="scroll-index-title">${f.work}</span>
          <span class="scroll-index-author">${f.meta.split(" · ").slice(0, 2).join(" · ")}</span>
        </button>`
      )
      .join("");

    indexCol.querySelectorAll("[role='tab']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-folio");
        indexCol.querySelectorAll("[role='tab']").forEach((b) => {
          b.setAttribute("aria-selected", String(b === btn));
        });
        renderFolio(id);
      });
    });

    renderFolio(DATA.folios[0].id);
  }

  /* 7. 首页六雅茶器珍宝录 */
  function initHomeVessels() {
    const container = document.getElementById("homeVesselsLedger");
    if (!container || !DATA) return;

    container.innerHTML = DATA.vessels
      .map(
        (v) => `
        <article class="vessel-entry">
          <p class="vessel-era">${v.era}</p>
          <h3 class="vessel-name">${v.name}</h3>
          <p class="vessel-desc">${v.desc}</p>
          <p class="vessel-match">${v.match}</p>
        </article>`
      )
      .join("");
  }

  /* 8. 四时二十四节气茶令盘 */
  function initSolarSeasons() {
    const rail = document.getElementById("solarRail");
    const panel = document.getElementById("solarPanel");
    if (!rail || !panel || !DATA) return;

    function getDefaultSeason() {
      const m = new Date().getMonth() + 1;
      if (m >= 2 && m <= 4) return "spring";
      if (m >= 5 && m <= 7) return "summer";
      if (m >= 8 && m <= 10) return "autumn";
      return "winter";
    }

    function renderSeason(key) {
      const s = DATA.seasons[key] || DATA.seasons.winter;
      const rows = s.terms
        .map(
          (t) => `
          <tr>
            <td style="font-family: var(--font-serif); font-weight: 700; white-space: nowrap;">${t.term}</td>
            <td style="font-weight: 600; color: var(--cinnabar);">${t.tea}</td>
            <td style="color: var(--ink-muted);">${t.note}</td>
          </tr>`
        )
        .join("");

      panel.innerHTML = `
        <p class="solar-season-meta">${s.meta}</p>
        <h3 class="solar-season-title">${s.title}</h3>
        <p class="solar-verse">${s.verse}</p>
        <table class="solar-terms-table">
          <thead>
            <tr>
              <th scope="col">节气候序</th>
              <th scope="col">当令传统茶品</th>
              <th scope="col">顺时养生与冲瀹之道</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      `;
    }

    const initial = getDefaultSeason();
    rail.querySelectorAll("[role='tab']").forEach((btn) => {
      const k = btn.getAttribute("data-season");
      btn.setAttribute("aria-selected", String(k === initial));
      btn.addEventListener("click", () => {
        rail.querySelectorAll("[role='tab']").forEach((b) => {
          b.setAttribute("aria-selected", String(b === btn));
        });
        renderSeason(k);
      });
    });

    renderSeason(initial);
  }

  /* 9. 历代茶典馆检索 */
  function initClassicsPage() {
    const listEl = document.getElementById("classicsArchiveList");
    const poemsEl = document.getElementById("poemsArchiveGrid");
    const rail = document.getElementById("classicsFilterRail");
    const search = document.getElementById("classicsSearchInput");
    if (!listEl || !DATA) return;

    let activeDynasty = "all";
    let query = "";

    function render() {
      const q = query.trim().toLowerCase();
      const filteredBooks = DATA.classicsLibrary.filter((item) => {
        const matchD = activeDynasty === "all" || item.dynasty === activeDynasty;
        const matchQ =
          !q ||
          (item.title + item.author + item.era + item.excerpt + item.explain)
            .toLowerCase()
            .includes(q);
        return matchD && matchQ;
      });

      if (!filteredBooks.length) {
        listEl.innerHTML = `<div class="archive-item"><p class="archive-meta">检索提示</p><div class="archive-content"><p class="archive-explain">未检索到匹配的古籍条目，请切换全部朝代或输入“茶经”“大观”“苏轼”“紫砂”等字词重试。</p></div></div>`;
      } else {
        listEl.innerHTML = filteredBooks
          .map(
            (b) => `
            <article class="archive-item">
              <div>
                <p class="archive-meta">${b.era}</p>
                <p class="archive-submeta">${b.author}</p>
              </div>
              <div class="archive-content">
                <h3>${b.title}</h3>
                <blockquote class="archive-excerpt">“${b.excerpt}”</blockquote>
                <p class="archive-explain">${b.explain}</p>
              </div>
            </article>`
          )
          .join("");
      }

      if (poemsEl) {
        const filteredPoems = DATA.poems.filter((p) => {
          const matchD = activeDynasty === "all" || p.dynasty === activeDynasty;
          const matchQ =
            !q || (p.author + p.title + p.lines + p.note).toLowerCase().includes(q);
          return matchD && matchQ;
        });

        poemsEl.innerHTML = filteredPoems
          .map(
            (p) => `
            <article class="poem-sheet">
              <p class="poem-author">${p.author}</p>
              <h3 class="poem-title">${p.title}</h3>
              <p class="poem-lines">${p.lines.replace(/\n/g, "<br />")}</p>
              <p class="poem-note">${p.note}</p>
            </article>`
          )
          .join("");
      }
    }

    if (rail) {
      rail.querySelectorAll("[role='tab']").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeDynasty = btn.getAttribute("data-cdyn") || "all";
          rail.querySelectorAll("[role='tab']").forEach((b) => {
            b.setAttribute("aria-selected", String(b === btn));
          });
          render();
        });
      });
    }

    if (search) {
      search.addEventListener("input", () => {
        query = search.value;
        render();
      });
    }

    render();
  }

  /* 10. 传世名器馆检索 */
  function initVesselsPage() {
    const listEl = document.getElementById("vesselsArchiveList");
    const rail = document.getElementById("vesselsFilterRail");
    if (!listEl || !DATA) return;

    function render(cat) {
      const items = DATA.vesselsArchive.filter((v) => cat === "all" || v.category === cat);
      listEl.innerHTML = items
        .map(
          (v) => `
          <article class="archive-item">
            <div>
              <p class="archive-meta">${v.era}</p>
              <p class="archive-submeta">烧造工艺：${v.craft}</p>
            </div>
            <div class="archive-content">
              <h3>${v.name}</h3>
              <p class="archive-excerpt">器茶相宜：${v.teaFit}</p>
              <p class="archive-explain">${v.detail}</p>
            </div>
          </article>`
        )
        .join("");
    }

    if (rail) {
      rail.querySelectorAll("[role='tab']").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cat = btn.getAttribute("data-vcat") || "all";
          rail.querySelectorAll("[role='tab']").forEach((b) => {
            b.setAttribute("aria-selected", String(b === btn));
          });
          render(cat);
        });
      });
    }

    render("all");
  }

  /* 11. 华夏茶俗与非遗馆检索 */
  function initCustomsPage() {
    const listEl = document.getElementById("customsArchiveList");
    const rail = document.getElementById("customsFilterRail");
    if (!listEl || !DATA) return;

    function render(region) {
      const items = DATA.customsArchive.filter(
        (c) => region === "all" || c.region === region
      );
      listEl.innerHTML = items
        .map(
          (c) => `
          <article class="archive-item">
            <div>
              <p class="archive-meta">${c.locale}</p>
            </div>
            <div class="archive-content">
              <h3>${c.title}</h3>
              <p class="archive-excerpt">传统仪俗：${c.practice}</p>
              <p class="archive-explain">${c.meaning}</p>
            </div>
          </article>`
        )
        .join("");
    }

    if (rail) {
      rail.querySelectorAll("[role='tab']").forEach((btn) => {
        btn.addEventListener("click", () => {
          const reg = btn.getAttribute("data-creg") || "all";
          rail.querySelectorAll("[role='tab']").forEach((b) => {
            b.setAttribute("aria-selected", String(b === btn));
          });
          render(reg);
        });
      });
    }

    render("all");
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHeaderAndReaderBar();
    initStorySalon();
    initDynastyStage();
    initClassicReader();
    initHomeVessels();
    initSolarSeasons();
    initClassicsPage();
    initVesselsPage();
    initCustomsPage();
  });
})();
