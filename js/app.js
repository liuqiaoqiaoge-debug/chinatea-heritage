/* 华夏茶典 (chinatea.kz.ci) · 交互与子馆渲染脚本 */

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

  /* 1. 顶部滚动乌漆栏与移动端抽屉菜单 */
  function initHeader() {
    const header = document.getElementById("siteHeader");
    const toggle = document.getElementById("navToggle");
    const nav = document.getElementById("siteNav");

    if (header && !header.classList.contains("header-solid")) {
      const syncScroll = () => {
        if (window.scrollY > 36) {
          header.classList.add("is-scrolled");
        } else {
          header.classList.remove("is-scrolled");
        }
      };
      syncScroll();
      window.addEventListener("scroll", syncScroll, { passive: true });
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

  /* 2. 四朝茶道演进互动长卷（首页与千年茶道馆复用） */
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

  /* 3. 宋版朱丝栏古籍原典与白话对读台 */
  function initClassicReader() {
    const indexCol = document.getElementById("scrollIndex");
    const folioPane = document.getElementById("scrollFolio");
    if (!indexCol || !folioPane || !DATA) return;

    function renderFolio(folioId) {
      const item = DATA.folios.find((f) => f.id === folioId) || DATA.folios[0];
      const notesHtml = item.notes
        .map((n) => `<li><strong>【${n.term}】</strong>${n.desc}</li>`)
        .join("");

      folioPane.innerHTML = `
        <div class="folio-columns">
          <div>
            <p class="folio-meta">${item.meta}</p>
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

  /* 4. 首页六雅茶器珍宝录渲染 */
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

  /* 5. 四时二十四节气茶令盘 */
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

  /* 6. 子馆一：历代茶典馆 (/classics/) 检索与朝代筛选 */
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

  /* 7. 子馆三：传世名器馆 (/vessels/) 窑口材质筛选 */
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

  /* 8. 子馆四：华夏茶俗与非遗馆 (/customs/) 地域筛选 */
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
    initHeader();
    initDynastyStage();
    initClassicReader();
    initHomeVessels();
    initSolarSeasons();
    initClassicsPage();
    initVesselsPage();
    initCustomsPage();
  });
})();
