(() => {
  const DATA = window.EFOOTBALL_DATA;
  const state = {
    activePage: "draws",
    query: "",
    account: "all",
    category: "all",
    outcome: "all",
    stepFilter: null,
    expandedDrawIds: new Set(),
    month: "all",
    sort: "date-desc",
    view: "cards",
    chartMode: "balance",
    tenPullMode: "compare",
    selectedTenPullBucket: null,
    playerOwner: "all",
    squadAccount: "all",
    squadSort: "date-desc",
    selectedChartMonth: null,
    selectedSpendBar: null,
    coinFocusAcc: null,
    squadFocusAcc: null,
    squadChartInited: false,
    lbImages: [],
    lbIndex: 0
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const fmtNum = (n) => (n === null || n === undefined ? "—" : Number(n).toLocaleString("zh-CN"));
  const escHtml = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function highlightText(text) {
    const safe = escHtml(text);
    const terms = state.query.trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return safe;
    const pattern = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    return safe.replace(new RegExp(`(${pattern})`, "gi"), "<mark>$1</mark>");
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  const EF_HISTORY = {
    isRestoring: false,
    _scrollT: null,
    capture(anchorId = null) {
      const jSt = window.JERSEY_MODULE && window.JERSEY_MODULE.getState ? window.JERSEY_MODULE.getState() : null;
      const pSt = window.PEAK_MODULE && window.PEAK_MODULE.getState ? window.PEAK_MODULE.getState() : null;
      return {
        efNav: true,
        ts: Date.now(),
        page: state.activePage,
        scrollY: Math.round(window.scrollY),
        query: state.query,
        account: state.account,
        category: state.category,
        outcome: state.outcome,
        stepFilter: state.stepFilter,
        month: state.month,
        sort: state.sort,
        view: state.view,
        chartMode: state.chartMode,
        squadAccount: state.squadAccount,
        squadSort: state.squadSort,
        jerseyTeamId: jSt ? jSt.teamId : "dahao-main",
        jerseySelectedKey: jSt ? jSt.selectedKey : null,
        peakState: pSt,
        anchorId
      };
    },
    _persistSession(snap) {
      try { sessionStorage.setItem("ef26_nav_snap", JSON.stringify(snap)); } catch (_) {}
    },
    saveCurrent() {
      if (this.isRestoring) return;
      const prevAnchor = history.state && history.state.efNav ? history.state.anchorId : null;
      const snap = this.capture(prevAnchor);
      if (history.replaceState) {
        history.replaceState(snap, "", location.hash || ("#tab-" + state.activePage));
      }
      this._persistSession(snap);
    },
    beforeJump() {
      this.saveCurrent();
    },
    commitJump(hash, anchorId = null, targetY = null) {
      if (this.isRestoring || !history.pushState) return;
      const snap = this.capture(anchorId);
      if (typeof targetY === "number") {
        snap.scrollY = targetY;
      } else if (anchorId) {
        const el = document.getElementById(anchorId);
        if (el) snap.scrollY = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - 84));
      }
      history.pushState(snap, "", hash || ("#tab-" + state.activePage));
      this._persistSession(snap);
      clearTimeout(this._settleT);
      this._settleT = setTimeout(() => {
        if (!this.isRestoring) {
          const settled = this.capture(anchorId);
          if (history.replaceState) {
            history.replaceState(settled, "", location.hash || ("#tab-" + state.activePage));
          }
          this._persistSession(settled);
        }
      }, 650);
    },
    restore(snap, opts = {}) {
      if (!snap || !snap.efNav) return;
      clearTimeout(this._settleT);
      clearTimeout(this._scrollT);
      this.isRestoring = true;
      if (!$("#lightbox").classList.contains("hidden")) closeLightbox();
      state.query = snap.query || "";
      state.account = snap.account || "all";
      state.category = snap.category || "all";
      state.outcome = snap.outcome || "all";
      state.stepFilter = snap.stepFilter || null;
      state.expandedDrawIds.clear();
      state.month = snap.month || "all";
      state.sort = snap.sort || "date-desc";
      state.view = snap.view || "cards";
      state.chartMode = snap.chartMode || "balance";
      state.squadAccount = snap.squadAccount || "all";
      state.squadSort = snap.squadSort || "date-desc";

      $("#globalSearch").value = state.query;
      $("#clearSearchBtn").classList.toggle("hidden", !state.query);
      $("#sortSelect").value = state.sort;
      $$("#viewModeGroup .seg-btn").forEach((x) => x.classList.toggle("active", x.dataset.view === state.view));
      $$("#coinChartMode .seg-btn").forEach((x) => x.classList.toggle("active", x.dataset.mode === state.chartMode));
      $$("#squadAccountFilter .seg-btn").forEach((x) => x.classList.toggle("active", x.dataset.acc === state.squadAccount));
      $("#squadSortSelect").value = state.squadSort;

      switchPage(snap.page || "draws", false, { skipHistory: true });
      renderAllFiltersAndDraws();
      renderCoinChart();
      renderSquads();
      if (window.JERSEY_MODULE && window.JERSEY_MODULE.restoreState && snap.jerseyTeamId) {
        window.JERSEY_MODULE.restoreState(snap.jerseyTeamId, snap.jerseySelectedKey || null);
      }
      if (window.PEAK_MODULE && window.PEAK_MODULE.restoreState && snap.peakState) {
        window.PEAK_MODULE.restoreState(snap.peakState);
      }

      const applyScroll = () => {
        if (typeof snap.scrollY === "number" && (snap.scrollY > 0 || !snap.anchorId)) {
          window.scrollTo({ top: snap.scrollY, behavior: "instant" });
        } else if (snap.anchorId) {
          const el = document.getElementById(snap.anchorId);
          if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
        }
      };
      requestAnimationFrame(() => {
        applyScroll();
        setTimeout(() => {
          applyScroll();
          this.isRestoring = false;
        }, 110);
      });

      if (opts.onReload && typeof snap.scrollY === "number" && snap.scrollY > 0) {
        let userMoved = false;
        const cancel = () => { userMoved = true; };
        window.addEventListener("wheel", cancel, { passive: true, once: true });
        window.addEventListener("touchstart", cancel, { passive: true, once: true });
        window.addEventListener("keydown", cancel, { passive: true, once: true });
        const reapply = () => {
          if (userMoved) return;
          this.isRestoring = true;
          applyScroll();
          setTimeout(() => { this.isRestoring = false; }, 60);
        };
        setTimeout(reapply, 320);
        if (document.readyState !== "complete") {
          window.addEventListener("load", reapply, { once: true });
        }
      }
    }
  };
  window.EF_HISTORY = EF_HISTORY;

  window.switchPage = function (page, scrollTop = true, opts = {}) {
    if (!["draws", "coins", "squads", "jerseys", "peak"].includes(page)) page = "draws";
    const changed = page !== state.activePage;
    const shouldPush = !opts.skipHistory && !EF_HISTORY.isRestoring && (changed || (scrollTop && window.scrollY > 40));
    if (shouldPush) EF_HISTORY.beforeJump();
    state.activePage = page;
    ["draws", "coins", "squads", "jerseys", "peak"].forEach((p) => {
      $("#page-" + p).classList.toggle("hidden", p !== page);
    });
    $("#sideDraws").classList.toggle("hidden", page !== "draws");
    $("#sideCoins").classList.toggle("hidden", page !== "coins");
    $("#sideSquads").classList.toggle("hidden", page !== "squads");
    $("#sideJerseys").classList.toggle("hidden", page !== "jerseys");
    $("#sidePeak").classList.toggle("hidden", page !== "peak");
    $$("#primaryTabs .ptab").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
    $$("#mobileTabbar .tab-item").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
    if (page === "jerseys" && window.JERSEY_MODULE && !EF_HISTORY.isRestoring) {
      window.JERSEY_MODULE.onTabEnter();
    }
    if (page === "squads" && !state.squadChartInited) {
      requestAnimationFrame(() => scrollSquadChartToEdge("right", false));
    }
    if (scrollTop) window.scrollTo({ top: 0, behavior: "smooth" });
    if (shouldPush) EF_HISTORY.commitJump("#tab-" + page, null, scrollTop ? 0 : null);
  };

  window.scrollToSection = function (id) {
    const target = document.getElementById(id);
    if (!target) return;
    const dist = Math.abs(target.getBoundingClientRect().top);
    target.scrollIntoView({ behavior: dist > 5000 ? "auto" : "smooth", block: "start" });
    setTimeout(() => {
      const rect = target.getBoundingClientRect();
      if (Math.abs(rect.top - 80) > 120) {
        target.scrollIntoView({ behavior: "auto", block: "start" });
      }
    }, 350);
  };

  function buildSearchHaystack(d) {
    const accLabel = d.account === "dahao" ? "大号" : "小号";
    const outLabel = d.outcome === "epic" ? "欧皇 高光 名场面" : d.outcome === "blank" ? "白光 沉船" : "出货";
    return [
      d.id, accLabel, d.displayDate, d.date, d.month, d.pool, d.category,
      d.costText, d.summary, d.notes, outLabel,
      ...(d.tags || []), ...(d.players || []),
      ...(d.steps || []).map((s) => s.label)
    ].join(" ").toLowerCase();
  }

  const DRAW_HAYSTACK = new Map(DATA.draws.map((d) => [d.id, buildSearchHaystack(d)]));

  function renderOverview() {
    const dCoins = DATA.coins.dahao;
    const xCoins = DATA.coins.xiaohao;
    const dEnd = dCoins[dCoins.length - 1].balance;
    const xEnd = xCoins[xCoins.length - 1].balance;
    const dSpendKnown = dCoins.reduce((s, r) => s + (r.spend || 0), 0);
    const xSpendKnown = xCoins.reduce((s, r) => s + (r.spend || 0), 0);

    const isHall = (d) => d.pool.includes("殿堂");
    const dDraws = DATA.draws.filter((d) => d.account === "dahao");
    const xDraws = DATA.draws.filter((d) => d.account === "xiaohao");

    const sumHT = (arr) => ({
      count: arr.filter((d) => d.usesHighlightTicket).length,
      tickets: arr.reduce((s, d) => s + (d.highlightTickets || 0), 0),
      hits: arr.reduce((s, d) => s + (d.highlightHits || 0), 0)
    });
    const dNorm = sumHT(dDraws.filter((d) => !isHall(d)));
    const xNorm = sumHT(xDraws.filter((d) => !isHall(d)));
    const dHall = sumHT(dDraws.filter((d) => isHall(d)));
    const xHall = sumHT(xDraws.filter((d) => isHall(d)));

    const normT = dNorm.tickets + xNorm.tickets;
    const normH = dNorm.hits + xNorm.hits;
    const hallT = dHall.tickets + xHall.tickets;
    const hallH = dHall.hits + xHall.hits;
    const dNormRate = ((dNorm.hits / dNorm.tickets) * 100).toFixed(2);
    const xNormRate = ((xNorm.hits / xNorm.tickets) * 100).toFixed(2);
    const normRate = ((normH / normT) * 100).toFixed(2);
    const hallRate = ((hallH / hallT) * 100).toFixed(2);

    $("#overviewSummaryBadge").innerHTML = `
      <span class="badge b-dahao">大号 ${dDraws.length} 条记录</span>
      <span class="badge b-xiaohao">小号 ${xDraws.length} 条记录</span>
    `;

    const coinKpis = [
      {
        label: "2026 年末结余金币",
        dVal: fmtNum(dEnd), xVal: fmtNum(xEnd),
        foot: `合计结余 <b>${fmtNum(dEnd + xEnd)}</b> 金币 · 大号领先 <b>${fmtNum(dEnd - xEnd)}</b>`
      },
      {
        label: "15 个月已记金币花销",
        dVal: fmtNum(dSpendKnown), xVal: fmtNum(xSpendKnown),
        foot: "大号另含 <b>2026.3 充值648后归零</b> + <b>5月12000点卡礼包</b>"
      }
    ];

    const renderCoinKpiCard = (k) => `
      <div class="kpi-card coin-kpi-card">
        <div class="kpi-label-row">
          <span class="kpi-label">${k.label}</span>
        </div>
        <div class="kpi-duo-grid">
          <div class="kpi-subbox dahao">
            <span class="kpi-tag dahao">大号</span>
            <span class="kpi-val">${k.dVal}</span>
          </div>
          <div class="kpi-subbox xiaohao">
            <span class="kpi-tag xiaohao">小号</span>
            <span class="kpi-val">${k.xVal}</span>
          </div>
        </div>
        <div class="kpi-foot">${k.foot}</div>
      </div>
    `;

    const drawHeroHtml = `
      <div class="kpi-card kpi-highlight ht-hero-card" onclick="jumpToHighlightTickets()" title="点击查看全部 35 条高光券记录">
        <div class="kpi-label-row">
          <span class="kpi-label ht-hero-title">🔥 高光券累计出货</span>
          <span class="kpi-hero-badge">普通 ${normH} + 殿堂 ${hallH}</span>
        </div>
        <div class="ht-acc-grid">
          <div class="ht-acc-box dahao">
            <div class="ht-acc-head">
              <span class="kpi-tag dahao">大号</span>
              <span class="ht-rate-pill dahao">普通 ${dNormRate}%</span>
            </div>
            <div class="ht-main-num">
              <strong>${dNorm.hits}</strong><small>个</small>
              <span class="ht-hall-plus">+ 殿堂 ${dHall.hits} 个</span>
            </div>
            <div class="ht-meta-rows">
              <span>普通池 <b>${dNorm.tickets}</b> 张</span>
              <span class="ht-dot">·</span>
              <span>殿堂 <b>${dHall.tickets}</b> 张</span>
            </div>
          </div>
          <div class="ht-acc-box xiaohao">
            <div class="ht-acc-head">
              <span class="kpi-tag xiaohao">小号</span>
              <span class="ht-rate-pill xiaohao">普通 ${xNormRate}%</span>
            </div>
            <div class="ht-main-num">
              <strong>${xNorm.hits}</strong><small>个</small>
              <span class="ht-hall-plus">+ 殿堂 ${xHall.hits} 个</span>
            </div>
            <div class="ht-meta-rows">
              <span>普通池 <b>${xNorm.tickets}</b> 张</span>
              <span class="ht-dot">·</span>
              <span>殿堂 <b>${xHall.tickets}</b> 张</span>
            </div>
          </div>
        </div>
        <div class="ht-foot-pills">
          <span class="ht-foot-pill norm">🎟️ 普通池 <b>${normT}</b> 张出 <b>${normH}</b> 个 <em>${normRate}%</em></span>
          <span class="ht-foot-pill hall">🏛️ 殿堂单计 <b>${hallT}</b> 张出 <b>${hallH}</b> 个 <em>${hallRate}%</em></span>
        </div>
      </div>
    `;

    $("#kpiGrid").innerHTML = drawHeroHtml;
    const coinKpiEl = $("#coinKpiGrid");
    if (coinKpiEl) coinKpiEl.innerHTML = coinKpis.map(renderCoinKpiCard).join("");

    const hofIds = ["D24", "D13"];
    const hofLabels = {
      D24: "🏆 年度第一欧 · 十连四黄",
      D13: "⚡ 三黄+双黄 · 40抽5高光"
    };
    $("#hofGrid").innerHTML = hofIds.map((id) => {
      const d = DATA.draws.find((x) => x.id === id);
      return `
        <div class="hof-card" onclick="jumpToRecord('${d.id}')">
          <div class="hof-top">
            <span class="badge ${d.account === "dahao" ? "b-dahao" : "b-xiaohao"}">${d.account === "dahao" ? "大号" : "小号"} · ${d.displayDate}</span>
            <span class="hof-title">${hofLabels[id]}</span>
          </div>
          <div class="hof-sub">${escHtml(d.players.slice(0, 4).join(" / "))}</div>
        </div>
      `;
    }).join("");
  }
  function renderTenPullChart() {
    const labels = ["白光（0个）", "出 1 个", "出 2 个（双黄）", "出 3 个（三黄）", "出 4 个（四黄）"];
    const shortLabels = ["白光 (0)", "出 1 个", "双黄 (2)", "三黄 (3)", "四黄 (4)"];
    const barColors = ["#64748b", "#10b981", "#f59e0b", "#a855f7", "#f43f5e"];

    const dahaoCnt = [0, 0, 0, 0, 0];
    const xiaohaoCnt = [0, 0, 0, 0, 0];
    const bucketRecords = [[], [], [], [], []];

    DATA.draws.forEach((d) => {
      if (d.pool.includes("殿堂")) return;
      const countsInRec = {};
      (d.tenPullResults || []).forEach((h) => {
        if (d.account === "dahao") dahaoCnt[h]++;
        else xiaohaoCnt[h]++;
        countsInRec[h] = (countsInRec[h] || 0) + 1;
      });
      Object.entries(countsInRec).forEach(([h, times]) => {
        bucketRecords[Number(h)].push({ draw: d, times });
      });
    });

    const totalCnt = dahaoCnt.map((v, i) => v + xiaohaoCnt[i]);
    const totalPulls = totalCnt.reduce((a, b) => a + b, 0);
    const dTotal = dahaoCnt.reduce((a, b) => a + b, 0);
    const xTotal = xiaohaoCnt.reduce((a, b) => a + b, 0);
    const dHits10 = dahaoCnt.reduce((s, v, i) => s + v * i, 0);
    const xHits10 = xiaohaoCnt.reduce((s, v, i) => s + v * i, 0);
    const totalHits10 = dHits10 + xHits10;

    $("#tenPullPills").innerHTML = labels.map((lb, i) => {
      const pct = ((totalCnt[i] / totalPulls) * 100).toFixed(1);
      const isSel = state.selectedTenPullBucket === i;
      return `
        <button class="dist-pill ${isSel ? "active" : ""}" data-bucket="${i}">
          <span class="dist-pill-dot" style="background:${barColors[i]}"></span>
          <span class="dist-pill-name">${shortLabels[i]}</span>
          <strong class="dist-pill-num">${totalCnt[i]} 次</strong>
          <span class="dist-pill-pct">${pct}%</span>
        </button>
      `;
    }).join("");
    $$("#tenPullPills .dist-pill").forEach((btn) => {
      btn.onclick = () => selectTenPullBucket(Number(btn.dataset.bucket), bucketRecords, labels);
    });

    const isCompare = state.tenPullMode === "compare";
    const W = 760, H = 260, padL = 48, padR = 24, padT = 34, padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = isCompare ? 15 : 24;
    const yOf = (v) => padT + plotH - (v / maxVal) * plotH;
    const colW = plotW / 5;

    let gridSvg = "";
    const yTicks = isCompare ? [0, 5, 10, 15] : [0, 6, 12, 18, 24];
    yTicks.forEach((t) => {
      const y = yOf(t);
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="4 4"/>`;
      gridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity="0.55">${t}次</text>`;
    });

    let barsSvg = "";
    let hitSvg = "";
    for (let i = 0; i < 5; i++) {
      const cx = padL + colW * (i + 0.5);
      const isSel = state.selectedTenPullBucket === i;

      if (isCompare) {
        const bw = 34;
        const dh = (dahaoCnt[i] / maxVal) * plotH;
        const xh = (xiaohaoCnt[i] / maxVal) * plotH;
        if (dahaoCnt[i] > 0) {
          barsSvg += `<rect x="${cx - bw - 4}" y="${padT + plotH - dh}" width="${bw}" height="${dh}" rx="6" fill="#f59e0b"/>`;
          barsSvg += `<text x="${cx - bw / 2 - 4}" y="${padT + plotH - dh - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#f59e0b">${dahaoCnt[i]}</text>`;
        } else {
          barsSvg += `<text x="${cx - bw / 2 - 4}" y="${padT + plotH - 6}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.35">0</text>`;
        }
        if (xiaohaoCnt[i] > 0) {
          barsSvg += `<rect x="${cx + 4}" y="${padT + plotH - xh}" width="${bw}" height="${xh}" rx="6" fill="#38bdf8"/>`;
          barsSvg += `<text x="${cx + bw / 2 + 4}" y="${padT + plotH - xh - 6}" text-anchor="middle" font-size="12" font-weight="800" fill="#38bdf8">${xiaohaoCnt[i]}</text>`;
        } else {
          barsSvg += `<text x="${cx + bw / 2 + 4}" y="${padT + plotH - 6}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.35">0</text>`;
        }
      } else {
        const bw = 54;
        const th = (totalCnt[i] / maxVal) * plotH;
        const pct = ((totalCnt[i] / totalPulls) * 100).toFixed(1);
        barsSvg += `<rect x="${cx - bw / 2}" y="${padT + plotH - th}" width="${bw}" height="${th}" rx="7" fill="${barColors[i]}"/>`;
        barsSvg += `<text x="${cx}" y="${padT + plotH - th - 8}" text-anchor="middle" font-size="12.5" font-weight="800" fill="${barColors[i]}">${totalCnt[i]}次 (${pct}%)</text>`;
      }

      hitSvg += `
        <g class="chart-hit" data-bucket="${i}">
          <rect class="hit-col" x="${padL + colW * i + 6}" y="${padT - 12}" width="${colW - 12}" height="${plotH + 16}" rx="10" fill="${isSel ? "rgba(16,185,129,0.13)" : "transparent"}"/>
          <text x="${cx}" y="${H - 16}" text-anchor="middle" font-size="12.5" font-weight="${isSel ? "800" : "600"}" fill="${isSel ? "#10b981" : "currentColor"}" fill-opacity="${isSel ? "1" : "0.8"}">${labels[i]}</text>
        </g>
      `;
    }

    const legendHtml = isCompare
      ? `<div class="chart-legend" style="margin-bottom:6px">
           <span class="leg-item txt-dahao"><i class="dot dot-dahao"></i>大号（${dTotal}发 · 共出 ${dHits10} 个 · 出货率 ${(((dTotal - dahaoCnt[0]) / dTotal) * 100).toFixed(1)}%）</span>
           <span class="leg-item txt-xiaohao"><i class="dot dot-xiaohao"></i>小号（${xTotal}发 · 共出 ${xHits10} 个 · 出货率 ${(((xTotal - xiaohaoCnt[0]) / xTotal) * 100).toFixed(1)}%）</span>
           <span class="leg-tip">点击柱子或上方标签直达原记录</span>
         </div>`
      : `<div class="chart-legend" style="margin-bottom:6px">
           <span class="leg-item">双号合计 ${totalPulls} 发 10 连 · 共出 ${totalHits10} 个 · 综合出货率 ${(((totalPulls - totalCnt[0]) / totalPulls) * 100).toFixed(1)}% · 双黄及以上 ${totalCnt[2] + totalCnt[3] + totalCnt[4]} 次（${(((totalCnt[2] + totalCnt[3] + totalCnt[4]) / totalPulls) * 100).toFixed(1)}%）</span>
         </div>`;

    $("#tenPullChartWrap").innerHTML = `${legendHtml}<svg viewBox="0 0 ${W} ${H}" aria-label="10连高光券出货分布柱状图">${gridSvg}<g style="pointer-events:none">${barsSvg}</g>${hitSvg}</svg>`;
    $$("#tenPullChartWrap .chart-hit").forEach((g) => {
      g.onclick = () => selectTenPullBucket(Number(g.dataset.bucket), bucketRecords, labels);
    });

    if (state.selectedTenPullBucket !== null) {
      renderTenPullDetail(state.selectedTenPullBucket, bucketRecords, labels);
    }
  }

  function selectTenPullBucket(bucket, bucketRecords, labels) {
    state.selectedTenPullBucket = state.selectedTenPullBucket === bucket ? null : bucket;
    renderTenPullChart();
    if (state.selectedTenPullBucket === null) {
      $("#tenPullDetail").classList.add("hidden");
    } else {
      renderTenPullDetail(bucket, bucketRecords, labels);
    }
  }

  function renderTenPullDetail(bucket, bucketRecords, labels) {
    const items = bucketRecords[bucket];
    const el = $("#tenPullDetail");
    el.classList.remove("hidden");
    const totalTimes = items.reduce((s, x) => s + x.times, 0);
    el.innerHTML = `
      <div class="dist-detail-head">
        <strong>${labels[bucket]} · 共 ${totalTimes} 次（涉及 ${items.length} 条记录）</strong>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="ghost-btn" style="height:26px;font-size:12px;border-color:var(--emerald);color:var(--emerald)" onclick="filterTenPullBucket(${bucket})">在图鉴仅看这 ${totalTimes} 发 →</button>
          <button class="ghost-btn" style="height:26px;font-size:12px" onclick="closeTenPullDetail()">收起</button>
        </div>
      </div>
      <div class="dist-detail-list">
        ${items.map(({ draw, times }) => `
          <button class="dist-rec-chip" onclick="jumpToRecordWithStep('${draw.id}', 'tp${bucket}')">
            <span class="badge ${draw.account === "dahao" ? "b-dahao" : "b-xiaohao"}">${draw.account === "dahao" ? "大号" : "小号"}</span>
            <span>${draw.displayDate} · ${escHtml(draw.pool.replace(/ 高光| 特级经纪人/g, ""))}</span>
            ${times > 1 ? `<b style="color:var(--gold)">×${times}发</b>` : ""}
          </button>
        `).join("")}
      </div>
    `;
  }

  window.filterTenPullBucket = function (bucket) {
    const names = ["白光 (0个)", "出 1 个", "双黄 (2个)", "三黄 (3个)", "四黄 (4个)"];
    applyPreset({ stepFilter: `tp${bucket}` }, `已筛选 10 连高光券「${names[bucket]}」（仅展示符合发次）`);
  };

  window.jumpToRecordWithStep = function (id, sf) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    state.stepFilter = sf;
    state.view = "cards";
    $$("#viewModeGroup .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === "cards"));
    renderAllFiltersAndDraws();
    setTimeout(() => {
      const el = document.getElementById("rec-" + id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.remove("flash-hit");
        void el.offsetWidth;
        el.classList.add("flash-hit");
      }
      EF_HISTORY.commitJump("#tab-draws", "rec-" + id);
    }, 40);
  };

  window.closeTenPullDetail = function () {
    state.selectedTenPullBucket = null;
    $("#tenPullDetail").classList.add("hidden");
    renderTenPullChart();
  };

  function renderCoinChart() {
    const months = DATA.coins.dahao.map((r) => r.month);
    const W = 860, H = 290, padL = 62, padR = 24, padT = 26, padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const stepX = plotW / (months.length - 1);

    const isBalance = state.chartMode === "balance";
    const maxVal = isBalance ? 140000 : 80000;
    const yOf = (v) => padT + plotH - (v / maxVal) * plotH;
    const xOf = (i) => padL + i * stepX;

    let gridSvg = "";
    const ticks = isBalance ? [0, 35000, 70000, 105000, 140000] : [0, 20000, 40000, 60000, 80000];
    ticks.forEach((t) => {
      const y = yOf(t);
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="4 4"/>`;
      gridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity="0.55">${t === 0 ? "0" : (t / 10000) + "万"}</text>`;
    });

    if (isBalance) {
      const focus = state.coinFocusAcc;
      const activeAccs = focus ? [focus] : ["dahao", "xiaohao"];
      let seriesSvg = "";
      let lineHitSvg = "";
      activeAccs.forEach((acc) => {
        const color = acc === "dahao" ? "#f59e0b" : "#38bdf8";
        const rows = DATA.coins[acc];
        let solid = "";
        let dashed = "";
        let prevValid = null;
        rows.forEach((r, i) => {
          if (r.balance !== null) {
            const x = xOf(i), y = yOf(r.balance);
            if (prevValid !== null) {
              if (i - prevValid.i === 1) {
                solid += `M ${prevValid.x} ${prevValid.y} L ${x} ${y} `;
              } else {
                dashed += `M ${prevValid.x} ${prevValid.y} L ${x} ${y} `;
              }
            }
            prevValid = { i, x, y };
          }
        });
        seriesSvg += `<path d="${solid}" fill="none" stroke="${color}" stroke-width="${focus ? 3.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (dashed) {
          seriesSvg += `<path d="${dashed}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="5 5" stroke-opacity="0.7"/>`;
        }
        lineHitSvg += `<path class="line-hit-path" data-acc="${acc}" d="${solid} ${dashed}" fill="none" stroke="transparent" stroke-width="18" stroke-linecap="round" style="cursor:pointer"><title>点击仅显示${acc === "dahao" ? "大号" : "小号"}折线</title></path>`;
        rows.forEach((r, i) => {
          if (r.balance !== null) {
            const cx = xOf(i), cy = yOf(r.balance);
            const activeR = state.selectedChartMonth === r.month ? 6 : 4.2;
            seriesSvg += `<circle cx="${cx}" cy="${cy}" r="${activeR}" fill="${color}" stroke="#0a0f1d" stroke-width="1.5"/>`;
            if (focus) {
              const ly = Math.max(14, cy - 10);
              seriesSvg += `<text x="${cx}" y="${ly}" text-anchor="middle" font-size="10" font-weight="800" fill="${color}" stroke="var(--bg-card)" stroke-width="3" paint-order="stroke">${fmtNum(r.balance)}</text>`;
            }
          }
        });
      });

      let hitSvg = "";
      const colMeta = new Map();
      months.forEach((m, i) => {
        const cx = xOf(i);
        const colW = stepX;
        const label = m.slice(2).replace("-", ".");
        const isSel = state.selectedChartMonth === m;
        const dRow = DATA.coins.dahao[i];
        const xRow = DATA.coins.xiaohao[i];
        colMeta.set(m, { cx, m, dBal: dRow.balance, xBal: xRow.balance });
        hitSvg += `
          <g class="chart-hit" data-month="${m}">
            <rect class="hit-col" x="${cx - colW / 2}" y="${padT}" width="${colW}" height="${plotH}" fill="${isSel ? "rgba(16,185,129,0.14)" : "transparent"}" rx="4"/>
            <text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="${isSel ? "800" : "500"}" fill="${isSel ? "#10b981" : "currentColor"}" fill-opacity="${isSel ? "1" : "0.65"}">${label}</text>
          </g>
        `;
      });

      const buildBalanceTip = (info) => {
        if (!info) return "";
        const { cx, dBal, xBal } = info;
        let out = `<line x1="${cx}" y1="${padT}" x2="${cx}" y2="${padT + plotH}" stroke="#10b981" stroke-opacity="0.55" stroke-dasharray="3 3" stroke-width="1.2"/>`;

        if (dBal === null && xBal === null) {
          const w = 72, tx = Math.max(padL, Math.min(W - padR - w, cx - w / 2)), ty = padT + 10;
          out += `<rect x="${tx}" y="${ty}" width="${w}" height="21" rx="5.5" fill="#0f172a" stroke="#94a3b8" stroke-width="1.2"/><text x="${tx + w / 2}" y="${ty + 14.5}" text-anchor="middle" font-size="11" font-weight="700" fill="#cbd5e1">月末漏记</text>`;
          return out;
        }

        const items = [];
        if (dBal !== null && (!focus || focus === "dahao")) items.push({ acc: "dahao", label: "大", val: dBal, y: yOf(dBal), color: "#f59e0b" });
        if (xBal !== null && (!focus || focus === "xiaohao")) items.push({ acc: "xiaohao", label: "小", val: xBal, y: yOf(xBal), color: "#38bdf8" });

        items.forEach((it) => {
          out += `<circle cx="${cx}" cy="${it.y}" r="6.5" fill="${it.color}" stroke="#ffffff" stroke-width="2"/>`;
        });

        items.sort((a, b) => a.y - b.y);
        const badgeH = 20;
        const boxes = items.map((it) => {
          const txt = `${it.label} ${fmtNum(it.val)}`;
          const bw = Math.max(66, txt.length * 6.8 + 14);
          const bx = Math.max(padL, Math.min(W - padR - bw, cx - bw / 2));
          const by = Math.max(2, it.y - badgeH - 9);
          return { ...it, txt, bw, bx, by };
        });

        if (boxes.length === 2 && boxes[1].by - boxes[0].by < badgeH + 4) {
          boxes[0].by = Math.max(2, boxes[0].y - badgeH - 10);
          const belowY = boxes[1].y + 11;
          if (belowY + badgeH <= padT + plotH) {
            boxes[1].by = belowY;
          } else {
            boxes[1].by = boxes[0].by + badgeH + 4;
          }
        }

        boxes.forEach((b) => {
          out += `<rect x="${b.bx}" y="${b.by}" width="${b.bw}" height="${badgeH}" rx="5" fill="#0f172a" stroke="${b.color}" stroke-width="1.3"/><text x="${b.bx + b.bw / 2}" y="${b.by + 13.8}" text-anchor="middle" font-size="11" font-weight="800" fill="${b.color}">${b.txt}</text>`;
        });
        return out;
      };

      const focusPill = focus
        ? `<g style="pointer-events:none"><rect x="${W - padR - 178}" y="4" width="178" height="20" rx="10" fill="#0f172a" stroke="${focus === "dahao" ? "#f59e0b" : "#38bdf8"}" stroke-width="1.2"/><text x="${W - padR - 89}" y="17.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="${focus === "dahao" ? "#fbbf24" : "#38bdf8"}">仅显示${focus === "dahao" ? "大号" : "小号"} · 点空白恢复</text></g>`
        : "";

      const initBalTip = state.selectedChartMonth ? buildBalanceTip(colMeta.get(state.selectedChartMonth)) : "";
      $("#coinChartWrap").innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-label="金币余额走势图"><rect class="chart-blank-reset" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>${gridSvg}${hitSvg}<g style="pointer-events:none">${seriesSvg}</g>${lineHitSvg}${focusPill}<g id="balanceTipLayer" style="pointer-events:none">${initBalTip}</g></svg>`;
      const balTipLayer = $("#balanceTipLayer");
      $$("#coinChartWrap .line-hit-path").forEach((p) => {
        p.addEventListener("click", (e) => {
          e.stopPropagation();
          state.coinFocusAcc = state.coinFocusAcc === p.dataset.acc ? null : p.dataset.acc;
          renderCoinChart();
        });
      });
      $("#coinChartWrap .chart-blank-reset").addEventListener("click", () => {
        if (state.coinFocusAcc) { state.coinFocusAcc = null; renderCoinChart(); }
      });
      const coinSvg = $("#coinChartWrap svg");
      if (coinSvg) {
        coinSvg.addEventListener("mouseleave", () => {
          balTipLayer.innerHTML = state.selectedChartMonth ? buildBalanceTip(colMeta.get(state.selectedChartMonth)) : "";
        });
      }
      $$("#coinChartWrap .chart-hit").forEach((g) => {
        g.addEventListener("mouseenter", () => {
          balTipLayer.innerHTML = buildBalanceTip(colMeta.get(g.dataset.month));
        });
        g.addEventListener("click", () => {
          if (state.coinFocusAcc) { state.coinFocusAcc = null; renderCoinChart(); return; }
          selectChartMonth(g.dataset.month);
        });
      });
      return;
    }

    // Spend bar chart: independent per-bar hover tooltip (top SVG layer) + single-bar selection
    const barW = Math.min(18, stepX * 0.36);
    let barsSvg = "";
    let labelsSvg = "";
    const barMeta = new Map();

    months.forEach((m, i) => {
      const cx = xOf(i);
      const label = m.slice(2).replace("-", ".");
      const isMonthActive = state.selectedSpendBar && state.selectedSpendBar.month === m;
      labelsSvg += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="${isMonthActive ? "800" : "500"}" fill="${isMonthActive ? "#10b981" : "currentColor"}" fill-opacity="${isMonthActive ? "1" : "0.65"}">${label}</text>`;

      ["dahao", "xiaohao"].forEach((acc) => {
        const row = DATA.coins[acc][i];
        const isEst = row.spend === null && !!row.spendEstimated;
        const val = isEst ? row.spendEstimated : (row.spend || 0);
        const h = val > 0 ? Math.max(4, (val / maxVal) * plotH) : 2;
        const bx = acc === "dahao" ? cx - barW - 2 : cx + 2;
        const by = padT + plotH - h;
        const fill = isEst ? "#f43f5e" : (acc === "dahao" ? "#f59e0b" : "#38bdf8");
        const isSel = state.selectedSpendBar && state.selectedSpendBar.month === m && state.selectedSpendBar.acc === acc;
        const tipText = isEst ? `≈${fmtNum(val)} (648)` : fmtNum(val);
        const key = `${m}|${acc}`;
        barMeta.set(key, { bx, by, barW, fill, tipText, isEst });

        barsSvg += `
          <g class="bar-hit ${isSel ? "is-selected" : ""}" data-key="${key}" data-month="${m}" data-acc="${acc}">
            <rect class="bar-bg" x="${bx - 3}" y="${padT}" width="${barW + 6}" height="${plotH}" rx="4"/>
            <rect class="bar-rect" x="${bx}" y="${by}" width="${barW}" height="${h}" rx="3.5" fill="${fill}" ${val === 0 ? 'fill-opacity="0.28"' : ""}/>
            ${isEst ? `<text class="bar-static-tag" x="${bx + barW / 2}" y="${by - 6}" text-anchor="middle" font-size="10" font-weight="800" fill="#f43f5e">648</text>` : ""}
          </g>
        `;
      });
    });

    const buildTipSvg = (info) => {
      if (!info) return "";
      const tipW = Math.max(52, info.tipText.length * 7.4 + 16);
      const tipX = Math.max(padL, Math.min(W - padR - tipW, info.bx + info.barW / 2 - tipW / 2));
      const tipY = Math.max(3, info.by - 26);
      return `<rect x="${tipX}" y="${tipY}" width="${tipW}" height="21" rx="5.5" fill="#0f172a" stroke="${info.fill}" stroke-width="1.4"/><text x="${tipX + tipW / 2}" y="${tipY + 14.5}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${info.fill}">${info.tipText}</text>`;
    };

    const selKey = state.selectedSpendBar ? `${state.selectedSpendBar.month}|${state.selectedSpendBar.acc}` : null;
    const initTip = selKey ? buildTipSvg(barMeta.get(selKey)) : "";

    $("#coinChartWrap").innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-label="月度金币花销柱状图">${gridSvg}${labelsSvg}${barsSvg}<g id="spendTipLayer" style="pointer-events:none">${initTip}</g></svg>`;
    const tipLayer = $("#spendTipLayer");
    $$("#coinChartWrap .bar-hit").forEach((g) => {
      g.addEventListener("mouseenter", () => {
        tipLayer.innerHTML = buildTipSvg(barMeta.get(g.dataset.key));
      });
      g.addEventListener("mouseleave", () => {
        tipLayer.innerHTML = selKey ? buildTipSvg(barMeta.get(selKey)) : "";
      });
      g.addEventListener("click", () => selectSpendBar(g.dataset.month, g.dataset.acc));
    });
  }

  function selectSpendBar(month, acc) {
    state.selectedSpendBar = { month, acc };
    state.selectedChartMonth = month;
    renderCoinChart();
    const row = DATA.coins[acc].find((r) => r.month === month);
    const accLabel = acc === "dahao" ? "大号" : "小号";
    const accColor = acc === "dahao" ? "var(--gold)" : "var(--cyan)";
    const accDraws = DATA.draws.filter((r) => r.month === month && r.account === acc).length;
    const allMonthDraws = DATA.draws.filter((r) => r.month === month).length;
    const spendDisp = row.spendLabel
      ? `<span style="color:var(--rose);font-weight:800">${row.spendLabel}（推算约 -${fmtNum(row.spendEstimated)}）</span>`
      : `<b>-${fmtNum(row.spend)}</b>`;
    const el = $("#monthInspector");
    el.classList.remove("hidden");
    el.innerHTML = `
      <div class="inspector-info">
        <strong>📅 ${month}</strong>
        <span><b style="color:${accColor}">${accLabel}</b> 当月花销 ${spendDisp} · 月末结余 ${row.balance === null ? "漏记" : fmtNum(row.balance)}</span>
        ${row.note ? `<span style="font-size:12px;color:var(--text-dim)">${escHtml(row.note)}</span>` : ""}
      </div>
      ${accDraws > 0
        ? `<button class="ghost-btn" onclick="jumpToMonthAccount('${month}', '${acc}')">定位${accLabel}当月 ${accDraws} 条抽球 →</button>`
        : allMonthDraws > 0
          ? `<button class="ghost-btn" onclick="jumpToMonth('${month}')">${accLabel}无抽球 · 看当月全部 ${allMonthDraws} 条 →</button>`
          : `<span style="font-size:12px;color:var(--text-muted)">当月无抽球记录</span>`}
    `;
  }

  window.jumpToMonthAccount = function (month, acc) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    state.month = month;
    state.account = acc;
    renderAllFiltersAndDraws();
    setTimeout(() => { scrollToSection("draws"); EF_HISTORY.commitJump("#tab-draws", "draws"); }, 30);
    showToast(`已切换至抽球记录 · ${acc === "dahao" ? "大号" : "小号"} ${month}`);
  };

  function selectChartMonth(month) {
    state.selectedChartMonth = month;
    renderCoinChart();
    const d = DATA.coins.dahao.find((r) => r.month === month);
    const x = DATA.coins.xiaohao.find((r) => r.month === month);
    const drawCount = DATA.draws.filter((r) => r.month === month).length;
    const msTags = [
      ...d.milestones.map((t) => `<span class="ms-tag ms-dahao">大:${escHtml(t)}</span>`),
      ...x.milestones.map((t) => `<span class="ms-tag ms-xiaohao">小:${escHtml(t)}</span>`)
    ].join(" ");
    const el = $("#monthInspector");
    el.classList.remove("hidden");
    el.innerHTML = `
      <div class="inspector-info">
        <strong>📅 ${month}</strong>
        <span><b style="color:var(--gold)">大号</b> 结余 ${d.balance === null ? "漏记" : fmtNum(d.balance)} / 花销 ${d.spendLabel || "-" + fmtNum(d.spend)}</span>
        <span><b style="color:var(--cyan)">小号</b> 结余 ${x.balance === null ? "漏记" : fmtNum(x.balance)} / 花销 -${fmtNum(x.spend)}</span>
        ${msTags ? `<span class="ms-row">${msTags}</span>` : ""}
      </div>
      ${drawCount > 0
        ? `<button class="ghost-btn" onclick="jumpToMonth('${month}')">定位当月 ${drawCount} 条抽球 →</button>`
        : `<span style="font-size:12px;color:var(--text-muted)">当月无抽球记录</span>`}
    `;
  }

  function renderCoinTable() {
    const rows = DATA.coins.dahao.map((d, i) => {
      const x = DATA.coins.xiaohao[i];
      const dCnt = DATA.draws.filter((r) => r.month === d.month && r.account === "dahao").length;
      const xCnt = DATA.draws.filter((r) => r.month === d.month && r.account === "xiaohao").length;
      const cnt = dCnt + xCnt;
      const dMs = d.milestones.length
        ? `<div class="ms-row">${d.milestones.map((t) => `<span class="ms-tag ms-dahao">大:${escHtml(t)}</span>`).join("")}</div>`
        : "";
      const xMs = x.milestones.length
        ? `<div class="ms-row">${x.milestones.map((t) => `<span class="ms-tag ms-xiaohao">小:${escHtml(t)}</span>`).join("")}</div>`
        : "";
      const msHtml = (dMs || xMs) ? `<div class="ms-stack">${dMs}${xMs}</div>` : "";
      const drawColHtml = cnt
        ? `<div class="ms-stack">
            ${dCnt ? `<button class="draw-cnt-btn ms-dahao" onclick="event.stopPropagation();jumpToMonthAccount('${d.month}','dahao')" title="查看大号 ${d.month} 抽球">大 ${dCnt} 条 →</button>` : ""}
            ${xCnt ? `<button class="draw-cnt-btn ms-xiaohao" onclick="event.stopPropagation();jumpToMonthAccount('${d.month}','xiaohao')" title="查看小号 ${d.month} 抽球">小 ${xCnt} 条 →</button>` : ""}
          </div>`
        : '<span style="color:var(--text-muted)">—</span>';
      return `
        <tr class="${cnt ? "row-clickable" : ""}" ${cnt ? `onclick="jumpToMonth('${d.month}')"` : ""}>
          <td><strong>${d.month}</strong></td>
          <td class="col-dahao">${d.balance === null ? '<span style="color:var(--text-muted)">漏记</span>' : fmtNum(d.balance)}</td>
          <td class="col-dahao">${d.spendLabel ? `<span class="badge b-ticket">${d.spendLabel}</span>` : `-${fmtNum(d.spend)}`}</td>
          <td class="col-xiaohao">${x.balance === null ? '<span style="color:var(--text-muted)">漏记</span>' : fmtNum(x.balance)}</td>
          <td class="col-xiaohao">-${fmtNum(x.spend)}</td>
          <td>${msHtml || '<span style="color:var(--text-muted)">—</span>'}</td>
          <td>${drawColHtml}</td>
        </tr>
      `;
    }).join("");
    $("#coinLedgerTable").innerHTML = `
      <thead>
        <tr>
          <th class="th-neutral">月份</th>
          <th class="th-dahao">● 大号结余</th>
          <th class="th-dahao">● 大号花销</th>
          <th class="th-xiaohao">● 小号结余</th>
          <th class="th-xiaohao">● 小号花销</th>
          <th class="th-neutral">整万里程碑</th>
          <th class="th-neutral">当月抽球</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    `;
  }

  function renderBoxes() {
    const boxes = DATA.boxComparison.boxes;
    const totalCap = DATA.boxComparison.totalCapacity;
    const dTickets = boxes.reduce((s, b) => s + b.dahaoTickets, 0);
    const xTickets = boxes.reduce((s, b) => s + b.xiaohaoTickets, 0);
    const dDrawn = boxes.reduce((s, b) => s + b.dahaoDrawn, 0);
    const xDrawn = boxes.reduce((s, b) => s + b.xiaohaoDrawn, 0);

    $("#boxSummaryBar").innerHTML = `
      <div class="box-sum-item">
        <span class="badge b-dahao">大号三箱合计</span>
        <strong class="box-sum-val" style="color:var(--gold)">${dTickets} 张精选券</strong>
        <span class="box-sum-sub">共抽 ${dDrawn}/${totalCap} 人（${((dDrawn / totalCap) * 100).toFixed(1)}%）</span>
      </div>
      <div class="box-sum-item">
        <span class="badge b-xiaohao">小号三箱合计</span>
        <strong class="box-sum-val" style="color:var(--cyan)">${xTickets} 张精选券</strong>
        <span class="box-sum-sub">共抽 ${xDrawn}/${totalCap} 人（${((xDrawn / totalCap) * 100).toFixed(1)}%）</span>
      </div>
      <div class="box-sum-item box-sum-total">
        <span class="badge b-featured">双号总计花费</span>
        <strong class="box-sum-val" style="color:var(--violet)">${dTickets + xTickets} 张精选券</strong>
        <span class="box-sum-sub">大号比小号省 ${xTickets - dTickets} 张（大号箱3出塞门约即停）</span>
      </div>
    `;

    $("#boxGrid").innerHTML = boxes.map((b) => {
      const dPct = ((b.dahaoDrawn / b.total) * 100).toFixed(1);
      const xPct = ((b.xiaohaoDrawn / b.total) * 100).toFixed(1);
      return `
        <div class="box-card">
          <div class="box-title">
            <span>${b.name}（共 ${b.total} 人）</span>
            <span class="badge b-featured">差值 ${b.xiaohaoTickets - b.dahaoTickets >= 0 ? "+" : ""}${b.xiaohaoTickets - b.dahaoTickets} 张</span>
          </div>
          <div class="box-targets">关键目标：${b.targets.join(" · ")}</div>
          <div class="bar-row">
            <div class="bar-meta"><span style="color:var(--gold);font-weight:700">大号：${b.dahaoTickets} 张精选券</span><span>抽 ${b.dahaoDrawn}/${b.total}（剩 ${b.dahaoRemain} · ${dPct}%）</span></div>
            <div class="bar-track"><div class="bar-fill dahao" style="width:${dPct}%"></div></div>
          </div>
          <div class="bar-row">
            <div class="bar-meta"><span style="color:var(--cyan);font-weight:700">小号：${b.xiaohaoTickets} 张精选券</span><span>抽 ${b.xiaohaoDrawn}/${b.total}（剩 ${b.xiaohaoRemain} · ${xPct}%）</span></div>
            <div class="bar-track"><div class="bar-fill xiaohao" style="width:${xPct}%"></div></div>
          </div>
        </div>
      `;
    }).join("");
  }
  function getUniqueMonths() {
    const map = new Map();
    DATA.draws.forEach((d) => map.set(d.month, (map.get(d.month) || 0) + 1));
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }

  const isHallDraw = (d) => d.pool.includes("殿堂");
  const isBlankStep = (st) => /：白光/.test(st.label || "");
  const isGalaxyStep = (st) => /双黄|三黄|四黄|银河/.test(st.label || "");
  const isNormalHitStep = (st) => !isBlankStep(st) && !isGalaxyStep(st) && !/殿堂值/.test(st.label || "");
  const isTenPullStep = (st) => /^第\d+发：|^\d+张高光券：/.test(st.label || "");
  const isPullCountFilter = (f) => f === "blank" || f === "galaxy" || /^tp[0-4]$/.test(f || "");
  const STEP_FILTER_LABELS = {
    epic: "欧皇高光",
    hit: "正常出货",
    blank: "白光",
    galaxy: "银河 / 多黄",
    tp0: "10连白光 (0个)",
    tp1: "10连出 1 个",
    tp2: "10连双黄 (2个)",
    tp3: "10连三黄 (3个)",
    tp4: "10连四黄 (4个)"
  };

  function matchStepFilter(d, st, f) {
    if (!f) return true;
    if (f === "epic") return d.outcome === "epic" && !isBlankStep(st);
    if (f === "hit") return !isHallDraw(d) && isNormalHitStep(st);
    if (f === "blank") return !isHallDraw(d) && isBlankStep(st);
    if (f === "galaxy") return !isHallDraw(d) && isGalaxyStep(st);
    if (/^tp[0-4]$/.test(f)) {
      if (isHallDraw(d) || !(d.tenPullResults || []).length || !isTenPullStep(st)) return false;
      const b = Number(f[2]);
      if (b === 0) return isBlankStep(st);
      if (b === 1) return !isBlankStep(st) && !isGalaxyStep(st);
      if (b === 2) return /双黄/.test(st.label || "");
      if (b === 3) return /三黄/.test(st.label || "");
      if (b === 4) return /四黄/.test(st.label || "");
    }
    return true;
  }

  function filterDrawsBy(opts = {}) {
    const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return DATA.draws.filter((d) => {
      if (!opts.ignoreAccount && state.account !== "all" && d.account !== state.account) return false;
      if (!opts.ignoreCategory && state.category !== "all") {
        if (state.category === "any-highlight") {
          if (!d.usesHighlightTicket) return false;
        } else if (d.category !== state.category) return false;
      }
      if (state.stepFilter) {
        if (!(d.steps || []).some((st) => matchStepFilter(d, st, state.stepFilter))) return false;
      } else if (state.outcome !== "all" && d.outcome !== state.outcome) {
        return false;
      }
      if (!opts.ignoreMonth && state.month !== "all" && d.month !== state.month) return false;
      if (terms.length) {
        const hay = DRAW_HAYSTACK.get(d.id);
        for (const t of terms) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });
  }

  function countForFilter(draws) {
    if (!isPullCountFilter(state.stepFilter)) return draws.length;
    return draws.reduce((n, d) => n + (d.steps || []).filter((st) => matchStepFilter(d, st, state.stepFilter)).length, 0);
  }

  function getFilteredDraws() {
    const list = filterDrawsBy();

    list.sort((a, b) => {
      if (state.sort === "date-desc") return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
      if (state.sort === "date-asc") return a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
      if (state.sort === "coins-desc") return b.coinsSpent - a.coinsSpent || b.date.localeCompare(a.date);
      if (state.sort === "tickets-desc") return b.highlightTickets - a.highlightTickets || b.date.localeCompare(a.date);
      return 0;
    });
    return list;
  }

  function renderSidebarTools() {
    const normDraws = DATA.draws.filter((d) => !isHallDraw(d));
    const blankStepCount = normDraws.reduce((n, d) => n + (d.steps || []).filter(isBlankStep).length, 0);
    const galaxyStepCount = normDraws.reduce((n, d) => n + (d.steps || []).filter(isGalaxyStep).length, 0);
    const hallCount = DATA.draws.filter(isHallDraw).length;
    const presets = [
      { label: "🔥 欧皇高光时刻", count: DATA.draws.filter((d) => d.outcome === "epic").length, fn: () => applyPreset({ stepFilter: "epic" }, "已定位：欧皇高光时刻（已隐藏白光发次）") },
      { label: "🎟️ 全部涉及高光券", count: DATA.draws.filter((d) => d.usesHighlightTicket).length, fn: () => applyPreset({ category: "any-highlight" }, "已筛选：全部涉及高光券（35条）") },
      { label: "📦 精选券箱式", count: DATA.draws.filter((d) => d.category === "精选券").length, fn: () => applyPreset({ category: "精选券" }, "已筛选：精选券箱式活动") },
      { label: "🪙 纯金币大抽", count: DATA.draws.filter((d) => d.category === "金币").length, fn: () => applyPreset({ category: "金币", sort: "coins-desc" }, "已按金币花费从高到低排序") },
      { label: "💀 白光单发合集", count: `${blankStepCount} 发`, fn: () => applyPreset({ stepFilter: "blank" }, `已筛选：普通池 ${blankStepCount} 发白光单发（殿堂之路已单计）`) },
      { label: "🌌 银河 / 多黄名场面", count: `${galaxyStepCount} 发`, fn: () => applyPreset({ stepFilter: "galaxy" }, `已筛选：普通池 ${galaxyStepCount} 发银河 / 多黄单发（殿堂之路已单计）`) },
      { label: "🏛️ 殿堂之路单计", count: `${hallCount} 条`, fn: () => jumpToPool("殿堂之路") }
    ];

    const wrap = $("#quickPresets");
    wrap.innerHTML = "";
    presets.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "preset-btn";
      btn.innerHTML = `<span>${p.label}</span><span style="color:var(--text-muted)">${p.count}</span>`;
      btn.onclick = () => p.fn();
      wrap.appendChild(btn);
    });

    const months = getUniqueMonths();
    const byYear = {};
    months.forEach(([m, c]) => {
      const y = m.slice(0, 4);
      (byYear[y] = byYear[y] || []).push([m, c]);
    });
    $("#sidebarMonths").innerHTML = Object.keys(byYear).sort((a, b) => b.localeCompare(a)).map((y) => `
      <div class="side-year-group">
        <div class="side-year-head"><span>${y} 年</span><small>${byYear[y].length} 个月</small></div>
        <div class="side-year-grid">
          ${byYear[y].map(([m, c]) => `
            <button class="peak-season-chip draw-month-chip ${state.month === m ? "active" : ""}" onclick="jumpToMonth('${m}')">
              <span>${m.replace("-", ".")}</span><small>${c}</small>
            </button>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  function applyPreset(patch, msg) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    Object.assign(state, patch);
    $("#sortSelect").value = state.sort;
    renderAllFiltersAndDraws();
    scrollToSection("draws");
    EF_HISTORY.commitJump("#tab-draws", "draws");
    showToast(msg);
  }

  function renderFilterChips() {
    const accBase = filterDrawsBy({ ignoreAccount: true });
    const allAccCnt = countForFilter(accBase);
    const dAccCnt = countForFilter(accBase.filter((d) => d.account === "dahao"));
    const xAccCnt = countForFilter(accBase.filter((d) => d.account === "xiaohao"));
    const accOpts = [
      { v: "all", l: `全部 (${allAccCnt})`, base: "" },
      { v: "dahao", l: `大号 (${dAccCnt})`, base: "chip-dahao", cls: "active-gold" },
      { v: "xiaohao", l: `小号 (${xAccCnt})`, base: "chip-xiaohao", cls: "active-cyan" }
    ];
    $("#filterAccount").innerHTML = accOpts.map((o) =>
      `<button class="chip ${o.base} ${state.account === o.v ? (o.cls || "active") : ""}" data-v="${o.v}">${o.l}</button>`
    ).join("");
    $$("#filterAccount .chip").forEach((b) => (b.onclick = () => { state.account = b.dataset.v; renderAllFiltersAndDraws(); }));

    const catBase = filterDrawsBy({ ignoreCategory: true });
    const htCnt = countForFilter(catBase.filter((d) => d.usesHighlightTicket));
    const catOpts = [
      { v: "all", l: "全部" },
      { v: "any-highlight", l: `含高光券 (${htCnt})` },
      { v: "高光券", l: "纯高光券" },
      { v: "高光券+金币", l: "高光券+金币" },
      { v: "精选券", l: "精选券" },
      { v: "金币", l: "纯金币" },
      { v: "定向券", l: "定向券" },
      { v: "礼包/充值", l: "礼包/充值" }
    ];
    $("#filterCategory").innerHTML = catOpts.map((o) =>
      `<button class="chip ${state.category === o.v ? "active" : ""}" data-v="${o.v}">${o.l}</button>`
    ).join("");
    $$("#filterCategory .chip").forEach((b) => (b.onclick = () => { state.category = b.dataset.v; renderAllFiltersAndDraws(); }));

    const outOpts = [
      { v: "all", l: "全部" },
      { v: "step-epic", l: "🔥 欧皇高光" },
      { v: "step-hit", l: "✨ 正常出货" },
      { v: "step-blank", l: "💀 白光单发" },
      { v: "step-galaxy", l: "🌌 银河 / 多黄" }
    ];
    const activeOutVal = state.stepFilter === "epic" ? "step-epic"
      : state.stepFilter === "hit" ? "step-hit"
      : state.stepFilter === "blank" ? "step-blank"
      : state.stepFilter === "galaxy" ? "step-galaxy"
      : state.stepFilter ? "" : state.outcome;
    $("#filterOutcome").innerHTML = outOpts.map((o) =>
      `<button class="chip ${activeOutVal === o.v ? "active" : ""}" data-v="${o.v}">${o.l}</button>`
    ).join("");
    $$("#filterOutcome .chip").forEach((b) => (b.onclick = () => {
      const v = b.dataset.v;
      state.expandedDrawIds.clear();
      if (v.startsWith("step-")) { state.stepFilter = v.slice(5); state.outcome = "all"; }
      else { state.stepFilter = null; state.outcome = v; }
      renderAllFiltersAndDraws();
    }));

    const monthBase = filterDrawsBy({ ignoreMonth: true });
    const monthTotal = countForFilter(monthBase);
    const months = getUniqueMonths()
      .map(([m]) => [m, countForFilter(monthBase.filter((d) => d.month === m))])
      .filter(([m, c]) => c > 0 || state.month === m);
    $("#filterMonth").innerHTML = [
      `<button class="chip ${state.month === "all" ? "active" : ""}" data-v="all">全部月份 (${monthTotal})</button>`,
      ...months.map(([m, c]) => `<button class="chip ${state.month === m ? "active" : ""}" data-v="${m}">${m.slice(2).replace("-", ".")} (${c})</button>`)
    ].join("");
    $$("#filterMonth .chip").forEach((b) => (b.onclick = () => { state.month = b.dataset.v; renderAllFiltersAndDraws(); }));

    const hasActive = state.query || state.account !== "all" || state.category !== "all" || state.outcome !== "all" || state.stepFilter || state.month !== "all";
    const bar = $("#activeFilterBar");
    if (hasActive) {
      const parts = [];
      if (state.query) parts.push(`关键词「${escHtml(state.query)}」`);
      if (state.account !== "all") parts.push(state.account === "dahao" ? "大号" : "小号");
      if (state.category !== "all") parts.push(state.category === "any-highlight" ? "含高光券" : state.category);
      if (state.stepFilter) parts.push(`单发筛选：${STEP_FILTER_LABELS[state.stepFilter] || state.stepFilter}`);
      else if (state.outcome !== "all") parts.push(state.outcome === "epic" ? "欧皇高光" : state.outcome === "blank" ? "纯白光" : "正常出货");
      if (state.month !== "all") parts.push(state.month);
      bar.classList.remove("hidden");
      bar.innerHTML = `<span>当前筛选：${parts.join(" + ")}</span><button class="ghost-btn" style="height:28px;font-size:12px" onclick="resetFilters(true)">重置全部筛选</button>`;
    } else {
      bar.classList.add("hidden");
    }
  }
  function catBadgeClass(cat) {
    if (cat.includes("高光券")) return "b-ticket";
    if (cat === "精选券") return "b-featured";
    if (cat === "金币") return "b-coin";
    return "b-other";
  }

  function outBadgeHtml(out) {
    if (out === "epic") return '<span class="badge b-epic">🔥 欧皇高光</span>';
    if (out === "blank") return '<span class="badge b-blank">💀 白光</span>';
    return '<span class="badge b-hit">✨ 出货</span>';
  }

  function filterVisiblePlayers(d, visibleSteps, sf, isPartial) {
    if (sf === "blank" || sf === "tp0") return [];
    if (!sf || (!isPartial && sf !== "galaxy" && !/^tp[1-4]$/.test(sf))) return d.players;
    const hit = d.players.filter((p) => {
      const short = p.includes("·") ? p.split("·").pop() : p;
      return visibleSteps.some((st) => st.label.includes(p) || st.label.includes(short));
    });
    return hit.length ? hit : d.players;
  }

  function stepFilterBadge(sf, count, fallbackOut) {
    if (sf === "blank" || sf === "tp0") return `<span class="badge b-blank">💀 白光 ×${count}发</span>`;
    if (sf === "galaxy") return `<span class="badge b-epic">🌌 银河 / 多黄 ×${count}发</span>`;
    if (sf === "tp1") return `<span class="badge b-hit">✨ 单黄 ×${count}发</span>`;
    if (sf === "tp2") return `<span class="badge b-epic">🌌 双黄 ×${count}发</span>`;
    if (sf === "tp3") return `<span class="badge b-epic">⚡ 三黄 ×${count}发</span>`;
    if (sf === "tp4") return `<span class="badge b-epic">🏆 四黄 ×${count}发</span>`;
    if (sf === "epic") return `<span class="badge b-epic">🔥 欧皇高光</span>`;
    if (sf === "hit") return `<span class="badge b-hit">✨ 正常出货</span>`;
    return outBadgeHtml(fallbackOut);
  }

  function renderDraws() {
    const list = getFilteredDraws();
    const sf = state.stepFilter;
    const dCnt = list.filter((x) => x.account === "dahao").length;
    const xCnt = list.filter((x) => x.account === "xiaohao").length;
    if (sf && isPullCountFilter(sf)) {
      const countMatched = (arr) => arr.reduce((n, d) => n + (d.steps || []).filter((st) => matchStepFilter(d, st, sf)).length, 0);
      const dPulls = countMatched(list.filter((x) => x.account === "dahao"));
      const xPulls = countMatched(list.filter((x) => x.account === "xiaohao"));
      const sfName = STEP_FILTER_LABELS[sf] || sf;
      $("#drawResultSummary").innerHTML = `当前命中 <strong>${dPulls + xPulls} 发</strong>${sfName}（<span class="txt-dahao">大号 ${dPulls} 发</span> · <span class="txt-xiaohao">小号 ${xPulls} 发</span>，分布于 ${list.length} 条记录，已仅展示符合特征的抽球）`;
    } else if (sf) {
      const sfName = STEP_FILTER_LABELS[sf] || sf;
      $("#drawResultSummary").innerHTML = `当前命中 ${list.length} 条「${sfName}」记录（<span class="txt-dahao">大号 ${dCnt} 条</span> · <span class="txt-xiaohao">小号 ${xCnt} 条</span>，多发记录已仅展示符合特征的抽球）`;
    } else {
      $("#drawResultSummary").innerHTML = `当前命中 ${list.length} 条记录（<span class="txt-dahao">大号 ${dCnt} 条</span> · <span class="txt-xiaohao">小号 ${xCnt} 条</span>） / 总计 ${DATA.draws.length} 条`;
    }

    const container = $("#drawContainer");
    if (!list.length) {
      container.innerHTML = `
        <div class="empty-state">
          <p>没有匹配当前条件的抽球记录</p>
          <button class="ghost-btn" onclick="resetFilters(true)">重置筛选条件</button>
        </div>
      `;
      return;
    }

    if (state.view === "table") {
      const rows = list.map((d) => {
        const allSteps = d.steps || [];
        const matchedSteps = sf ? allSteps.filter((st) => matchStepFilter(d, st, sf)) : allSteps;
        const isPartial = Boolean(sf && matchedSteps.length < allSteps.length);
        const shownPlayers = filterVisiblePlayers(d, matchedSteps, sf, isPartial);
        const badgeOut = stepFilterBadge(sf, matchedSteps.length, d.outcome);
        return `
        <tr class="row-clickable" onclick="openRecordGallery('${d.id}')">
          <td><span class="badge ${d.account === "dahao" ? "b-dahao" : "b-xiaohao"}">${d.account === "dahao" ? "大号" : "小号"}</span></td>
          <td><strong>${escHtml(d.displayDate)}</strong></td>
          <td>${highlightText(d.pool)}</td>
          <td><span class="badge ${catBadgeClass(d.category)}">${escHtml(d.category)}</span><div style="font-size:11.5px;color:var(--text-muted);margin-top:3px">${highlightText(d.costText)}</div></td>
          <td>${badgeOut}</td>
          <td>${shownPlayers.length ? shownPlayers.map((p) => `<span class="player-pill" style="margin:2px 3px 2px 0;display:inline-block" onclick="event.stopPropagation();searchPlayer('${escHtml(p)}')">${highlightText(p)}</span>`).join("") : '<span style="color:var(--text-muted)">—</span>'}</td>
          <td><button class="ghost-btn" style="height:28px;font-size:12px" onclick="event.stopPropagation();openRecordGallery('${d.id}')">原图 (${d.images.length})</button></td>
        </tr>
      `;
      }).join("");
      container.innerHTML = `
        <div class="chart-card" style="padding:10px">
          <div class="table-scroll" style="margin-top:0">
            <table class="data-table">
              <thead><tr><th>账号</th><th>日期</th><th>卡池 / 活动</th><th>消耗方式</th><th>结果</th><th>出货球星（点击检索）</th><th>截图</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = list.map((d) => {
      const findImgIdx = (src) => {
        const idx = (d.images || []).findIndex((im) => im.src === src);
        return idx >= 0 ? idx : 0;
      };
      const allSteps = d.steps || [];
      const matchedSteps = sf ? allSteps.filter((st) => matchStepFilter(d, st, sf)) : allSteps;
      const canSplit = Boolean(sf && matchedSteps.length < allSteps.length);
      const isExpanded = canSplit && state.expandedDrawIds.has(d.id);
      const visibleSteps = canSplit && !isExpanded ? matchedSteps : allSteps;
      const isPartial = canSplit && !isExpanded;
      const visiblePlayers = filterVisiblePlayers(d, visibleSteps, isExpanded ? null : sf, isPartial);

      const previewHtml = (d.previewImages || []).length
        ? `<div class="pool-preview-wrap">
            ${d.previewImages.map((pm) => {
              const curIdx = findImgIdx(pm.src);
              return `
                <figure class="interleaved-fig preview-fig" onclick="openLightbox('${d.id}', ${curIdx})">
                  <img src="${pm.src}" width="${pm.w || 1280}" height="${pm.h || 589}" alt="${escHtml(pm.caption)}" loading="lazy" />
                  <figcaption>${escHtml(pm.caption)}（点击查看大图）</figcaption>
                </figure>
              `;
            }).join("")}
          </div>`
        : "";

      const partialHintHtml = canSplit
        ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:8px 0 6px;padding:6px 10px;border-radius:8px;background:var(--bg-soft);border:1px dashed ${isExpanded ? "var(--emerald)" : "var(--border-strong)"};font-size:12px;color:var(--text-dim)">
            <span>${isExpanded
              ? `已展开本条全部 <strong>${allSteps.length}</strong> 发记录（其中 <strong>${matchedSteps.length}</strong> 发符合当前「${STEP_FILTER_LABELS[sf] || ""}」筛选）`
              : `已按单发拆分：仅展示本条中 <strong>${matchedSteps.length} / ${allSteps.length}</strong> 发${STEP_FILTER_LABELS[sf] || ""}抽球`}</span>
            <button class="ghost-btn" style="height:26px;font-size:11.5px;padding:0 10px;${isExpanded ? "border-color:var(--emerald);color:var(--emerald)" : ""}" onclick="toggleExpandDraw('${d.id}')">${isExpanded ? "收起回单发" : "展开完整记录"}</button>
          </div>`
        : "";

      const stepsHtml = visibleSteps.length
        ? `<div class="pull-flow">
            ${visibleSteps.map((st) => {
              const isBlank = /：白光/.test(st.label);
              const isMulti = /双黄|三黄|四黄|银河|2BS/.test(st.label);
              const dotCls = isBlank ? "step-blank" : isMulti ? "step-epic" : "step-hit";
              const stepImgs = st.imgs ? st.imgs : (st.img ? [{ src: st.img, w: st.w, h: st.h }] : []);
              const figHtml = stepImgs.length
                ? stepImgs.map((im) => `
                  <figure class="interleaved-fig step-fig" onclick="openLightbox('${d.id}', ${findImgIdx(im.src)})">
                    <img src="${im.src}" width="${im.w || 1280}" height="${im.h || 589}" alt="${escHtml(im.caption || st.label)}" loading="lazy" />
                  </figure>`).join("")
                : "";
              return `
                <div class="pull-step ${dotCls}">
                  <div class="step-head">
                    <span class="step-dot" aria-hidden="true"></span>
                    <span class="step-label">${highlightText(st.label)}</span>
                  </div>
                  ${figHtml}
                </div>
              `;
            }).join("")}
          </div>`
        : "";

      const cardOutBadge = stepFilterBadge(sf, matchedSteps.length, d.outcome);

      return `
        <article class="draw-card acc-${d.account}" id="rec-${d.id}">
          <div class="draw-top">
            <div class="draw-meta-left">
              <span class="badge ${d.account === "dahao" ? "b-dahao" : "b-xiaohao"}">${d.account === "dahao" ? "大号" : "小号"}</span>
              <span class="draw-date">${highlightText(d.displayDate)}</span>
              <span class="badge ${catBadgeClass(d.category)}">${escHtml(d.category)}</span>
              ${cardOutBadge}
              <span class="draw-id">${d.id}</span>
            </div>
            <div class="draw-cost cost-${catBadgeClass(d.category).slice(2)}">${highlightText(d.costText)}</div>
          </div>
          <h3 class="draw-pool">${highlightText(d.pool)}</h3>
          ${previewHtml}
          ${visiblePlayers.length ? `
            <div class="player-pills">
              ${visiblePlayers.map((p) => `<button class="player-pill" onclick="searchPlayer('${escHtml(p)}')" title="点击检索「${escHtml(p)}」的全部出货记录">⭐ ${highlightText(p)}</button>`).join("")}
            </div>
          ` : ""}
          ${partialHintHtml}
          ${stepsHtml}
        </article>
      `;
    }).join("");
  }

  function renderAllFiltersAndDraws() {
    renderFilterChips();
    renderDraws();
    renderSidebarTools();
  }

  const PINYIN_COLLATOR = new Intl.Collator("zh-Hans-CN-u-co-pinyin");
  const PINYIN_BOUNDARIES = [
    ["A", "阿"], ["B", "八"], ["C", "嚓"], ["D", "哒"], ["E", "妸"], ["F", "发"], ["G", "旮"],
    ["H", "哈"], ["J", "讥"], ["K", "咔"], ["L", "垃"], ["M", "妈"], ["N", "拿"], ["O", "哦"],
    ["P", "啪"], ["Q", "期"], ["R", "然"], ["S", "撒"], ["T", "塌"], ["W", "挖"], ["X", "昔"],
    ["Y", "压"], ["Z", "匝"]
  ];

  function getPlayerSurname(name) {
    const idx = name.lastIndexOf("·");
    return idx >= 0 ? name.slice(idx + 1) : name;
  }

  function getPinyinInitial(surname) {
    const ch = surname[0] || "";
    if (/[A-Za-z]/.test(ch)) return ch.toUpperCase();
    for (let i = PINYIN_BOUNDARIES.length - 1; i >= 0; i--) {
      if (PINYIN_COLLATOR.compare(ch, PINYIN_BOUNDARIES[i][1]) >= 0) return PINYIN_BOUNDARIES[i][0];
    }
    return "#";
  }

  function buildPlayerIndex() {
    const map = new Map();
    DATA.draws.forEach((d) => {
      d.players.forEach((p) => {
        if (!map.has(p)) {
          const surname = getPlayerSurname(p);
          map.set(p, { name: p, surname, initial: getPinyinInitial(surname), dahao: [], xiaohao: [] });
        }
        map.get(p)[d.account].push(d);
      });
    });
    return Array.from(map.values()).sort((a, b) =>
      PINYIN_COLLATOR.compare(a.surname, b.surname) || PINYIN_COLLATOR.compare(a.name, b.name)
    );
  }

  const PLAYER_INDEX = buildPlayerIndex();
  const PLAYER_HOT = [...PLAYER_INDEX].sort((a, b) => (b.dahao.length + b.xiaohao.length) - (a.dahao.length + a.xiaohao.length));

  function formatPlayerWithSurname(name) {
    const idx = name.lastIndexOf("·");
    if (idx < 0) return `<strong>${escHtml(name)}</strong>`;
    return `<span class="player-given">${escHtml(name.slice(0, idx + 1))}</span><strong>${escHtml(name.slice(idx + 1))}</strong>`;
  }

  function renderPlayerIndex() {
    const filtered = PLAYER_INDEX.filter((p) => {
      if (state.playerOwner === "both") return p.dahao.length && p.xiaohao.length;
      if (state.playerOwner === "dahao") return p.dahao.length > 0;
      if (state.playerOwner === "xiaohao") return p.xiaohao.length > 0;
      return true;
    });

    const groups = new Map();
    filtered.forEach((p) => {
      if (!groups.has(p.initial)) groups.set(p.initial, []);
      groups.get(p.initial).push(p);
    });
    const letters = Array.from(groups.keys());

    $("#playerAlphaBar").innerHTML = letters.map((lt) =>
      `<button class="alpha-btn" onclick="jumpToSection('pl-grp-${lt}')">${lt}<span>${groups.get(lt).length}</span></button>`
    ).join("");

    $("#playerIndexGrid").innerHTML = letters.map((lt) => {
      const cards = groups.get(lt).map((p) => {
        const badges = [
          p.dahao.length ? `<span class="badge b-dahao">大×${p.dahao.length}</span>` : "",
          p.xiaohao.length ? `<span class="badge b-xiaohao">小×${p.xiaohao.length}</span>` : ""
        ].join(" ");
        const dates = [...p.dahao, ...p.xiaohao].map((d) => d.displayDate).slice(0, 3).join(" · ");
        return `
          <div class="player-card" onclick="searchPlayer('${escHtml(p.name)}')">
            <div class="player-card-head">
              <span class="player-name">${formatPlayerWithSurname(p.name)}</span>
              <span>${badges}</span>
            </div>
            <div class="player-dates">${escHtml(dates)}</div>
          </div>
        `;
      }).join("");
      return `
        <div class="alpha-group" id="pl-grp-${lt}">
          <div class="alpha-group-head"><span class="alpha-letter">${lt}</span><span class="alpha-count">${groups.get(lt).length} 人</span></div>
          <div class="player-index-grid">${cards}</div>
        </div>
      `;
    }).join("");
  }
  window.toggleExpandDraw = function (id) {
    if (state.expandedDrawIds.has(id)) state.expandedDrawIds.delete(id);
    else state.expandedDrawIds.add(id);
    renderDraws();
  };

  window.resetFilters = function (rerender = true) {
    state.query = "";
    state.account = "all";
    state.category = "all";
    state.outcome = "all";
    state.stepFilter = null;
    state.expandedDrawIds.clear();
    state.month = "all";
    $("#globalSearch").value = "";
    $("#clearSearchBtn").classList.add("hidden");
    if (rerender) renderAllFiltersAndDraws();
  };

  window.jumpToSection = function (id) {
    EF_HISTORY.beforeJump();
    scrollToSection(id);
    EF_HISTORY.commitJump("#tab-" + state.activePage, id);
  };

  window.jumpToMonth = function (month) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    state.month = month;
    renderAllFiltersAndDraws();
    setTimeout(() => { scrollToSection("draws"); EF_HISTORY.commitJump("#tab-draws", "draws"); }, 30);
    showToast(`已切换至抽球记录 · ${month}`);
  };

  window.jumpToHighlightTickets = function () {
    applyPreset({ category: "any-highlight" }, "已定位：全部 35 条高光券记录（共出货 62 个）");
  };

  window.jumpToPool = function (kw) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    state.query = kw;
    $("#globalSearch").value = kw;
    $("#clearSearchBtn").classList.remove("hidden");
    renderAllFiltersAndDraws();
    setTimeout(() => { scrollToSection("draws"); EF_HISTORY.commitJump("#tab-draws", "draws"); }, 30);
  };

  window.searchPlayer = function (name) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    state.query = name;
    $("#globalSearch").value = name;
    $("#clearSearchBtn").classList.remove("hidden");
    $("#searchSuggest").classList.add("hidden");
    renderAllFiltersAndDraws();
    setTimeout(() => { scrollToSection("draws"); EF_HISTORY.commitJump("#tab-draws", "draws"); }, 30);
    showToast(`已定位球星：${name}`);
  };

  window.jumpToRecord = function (id) {
    EF_HISTORY.beforeJump();
    switchPage("draws", false, { skipHistory: true });
    resetFilters(false);
    state.view = "cards";
    $$("#viewModeGroup .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === "cards"));
    renderAllFiltersAndDraws();
    $("#searchSuggest").classList.add("hidden");
    setTimeout(() => {
      const el = document.getElementById("rec-" + id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.remove("flash-hit");
        void el.offsetWidth;
        el.classList.add("flash-hit");
      }
      EF_HISTORY.commitJump("#tab-draws", "rec-" + id);
    }, 60);
  };

  function scrollSquadChartToEdge(edge, smooth = true) {
    const vp = $("#squadRatingChartWrap .squad-scroll-viewport");
    if (!vp || vp.scrollWidth <= vp.clientWidth) return;
    const target = edge === "left" ? 0 : vp.scrollWidth - vp.clientWidth;
    if (smooth) vp.scrollTo({ left: target, behavior: "smooth" });
    else vp.scrollLeft = target;
    state.squadChartInited = true;
    syncSquadChartNav(vp);
  }

  function syncSquadChartNav(vp) {
    const bL = $("#squadChart2025Btn");
    const bR = $("#squadChart2026Btn");
    if (!vp || !bL || !bR) return;
    const maxS = Math.max(1, vp.scrollWidth - vp.clientWidth);
    const atRight = vp.scrollLeft >= maxS * 0.45;
    bL.classList.toggle("active", !atRight);
    bR.classList.toggle("active", atRight);
  }

  function renderSquadRatingChart() {
    const wrap = $("#squadRatingChartWrap");
    const prevVp = wrap ? wrap.querySelector(".squad-scroll-viewport") : null;
    const prevScroll = prevVp ? prevVp.scrollLeft : null;
    const wasAtRight = prevVp ? (prevVp.scrollWidth - prevVp.clientWidth - prevVp.scrollLeft) < 24 : true;

    const squads = DATA.squads || [];
    const rated = squads.filter((s) => s.rating !== null);
    const months = Array.from(new Set(squads.map((s) => s.month))).sort();
    const firstYear = (months[0] || "2025").slice(0, 4);
    const latestYear = (months[months.length - 1] || "2026").slice(0, 4);
    const bLInit = $("#squadChart2025Btn");
    const bRInit = $("#squadChart2026Btn");
    if (bLInit) bLInit.textContent = `← 滑看 ${firstYear}年`;
    if (bRInit) bRInit.textContent = `最新 (${latestYear}年) →`;

    const H = 245, padT = 36, padB = 38;
    const isMobile = window.innerWidth <= 720;
    const padL = isMobile ? 28 : 44, padR = isMobile ? 30 : 48;
    const colGap = isMobile ? 64 : 150;
    const W = padL + padR + Math.max(1, months.length - 1) * colGap;
    const plotH = H - padT - padB;
    const maxRating = rated.reduce((m, s) => Math.max(m, s.rating), 3282);
    const minVal = 3160;
    const maxVal = Math.max(3300, Math.ceil((maxRating + 20) / 20) * 20);
    const xOf = (i) => padL + i * colGap;
    const yOf = (v) => padT + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;

    let yAxisSvg = "";
    let gridSvg = "";
    const step = maxVal - minVal > 160 ? 50 : 40;
    for (let t = minVal; t <= maxVal - 10; t += step) {
      const y = yOf(t);
      yAxisSvg += `<text x="42" y="${y + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity="0.58">${t}</text>`;
      gridSvg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="4 4"/>`;
    }

    // Automatic year dividers at every year transition (2025->2026, 2026->2027, ...)
    for (let i = 1; i < months.length; i++) {
      const py = months[i - 1].slice(0, 4);
      const cy = months[i].slice(0, 4);
      if (py !== cy) {
        const divX = (xOf(i - 1) + xOf(i)) / 2;
        gridSvg += `<line x1="${divX}" y1="14" x2="${divX}" y2="${H - 28}" stroke="rgba(16,185,129,0.4)" stroke-dasharray="4 4" stroke-width="1.3"/>`;
        gridSvg += `<text x="${divX - 10}" y="20" text-anchor="end" font-size="11" font-weight="800" fill="currentColor" fill-opacity="0.52">← ${py} 年</text>`;
        gridSvg += `<text x="${divX + 10}" y="20" text-anchor="start" font-size="11" font-weight="800" fill="#10b981">${cy} 年 →</text>`;
      }
    }

    months.forEach((m, i) => {
      const hasRated = rated.some((x) => x.month === m);
      const anySquad = squads.find((x) => x.month === m);
      gridSvg += `<text x="${xOf(i)}" y="${H - 12}" text-anchor="middle" font-size="12" font-weight="${hasRated ? "700" : "500"}" fill="currentColor" fill-opacity="${hasRated ? "0.86" : "0.45"}" ${anySquad ? `style="cursor:pointer" data-month-squad="${anySquad.id}"` : ""}>${m.slice(2).replace("-", ".")}</text>`;
    });

    const focus = state.squadFocusAcc;
    const activeAccs = focus ? [focus] : ["dahao", "xiaohao"];
    let lineSvg = "";
    let lineHitSvg = "";
    let hitSvg = "";
    activeAccs.forEach((acc) => {
      const color = acc === "dahao" ? "#f59e0b" : "#38bdf8";
      const pts = [];
      months.forEach((m, i) => {
        const s = rated.find((x) => x.account === acc && x.month === m);
        if (s) pts.push({ i, x: xOf(i), y: yOf(s.rating), s });
      });
      if (pts.length > 1) {
        let solid = "", dashed = "";
        for (let k = 1; k < pts.length; k++) {
          const seg = `M ${pts[k - 1].x} ${pts[k - 1].y} L ${pts[k].x} ${pts[k].y} `;
          if (pts[k].i - pts[k - 1].i === 1) solid += seg;
          else dashed += seg;
        }
        if (dashed) {
          lineSvg += `<path d="${dashed}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="6 5" stroke-opacity="0.72"/>`;
        }
        if (solid) {
          lineSvg += `<path d="${solid}" fill="none" stroke="${color}" stroke-width="${focus ? 3.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
        }
        lineHitSvg += `<path class="line-hit-path" data-acc="${acc}" d="${solid} ${dashed}" fill="none" stroke="transparent" stroke-width="18" stroke-linecap="round" style="cursor:pointer"><title>点击仅显示${acc === "dahao" ? "大号" : "小号"}折线</title></path>`;
      }
      pts.forEach((pt) => {
        const dy = focus ? -12 : (acc === "dahao" ? -12 : 20);
        lineSvg += `<circle cx="${pt.x}" cy="${pt.y}" r="5.4" fill="${color}" stroke="#0a0f1d" stroke-width="1.8"/>`;
        lineSvg += `<text x="${pt.x}" y="${pt.y + dy}" text-anchor="middle" font-size="12" font-weight="800" fill="${color}" stroke="var(--bg-card)" stroke-width="3" paint-order="stroke">${pt.s.rating}</text>`;
        hitSvg += `<circle cx="${pt.x}" cy="${pt.y}" r="16" fill="transparent" style="cursor:pointer" data-squad="${pt.s.id}"><title>${acc === "dahao" ? "大号" : "小号"} ${pt.s.displayDate} · 整体实力 ${pt.s.rating}（点击跳转）</title></circle>`;
      });
    });

    const focusPillHtml = focus
      ? `<div class="squad-focus-pill ${focus}">仅显示${focus === "dahao" ? "大号" : "小号"} · 点空白恢复</div>`
      : "";

    wrap.innerHTML = `
      <div class="squad-scroll-shell">
        <svg class="squad-yaxis" viewBox="0 0 48 ${H}" aria-hidden="true">${yAxisSvg}</svg>
        <div class="squad-scroll-viewport">
          <svg class="squad-scroll-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="width:${W}px;height:${H}px" aria-label="整体实力演进折线图">
            <rect class="chart-blank-reset" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
            ${gridSvg}
            <g style="pointer-events:none">${lineSvg}</g>
            ${lineHitSvg}
            ${hitSvg}
          </svg>
        </div>
        ${focusPillHtml}
      </div>`;

    const vp = wrap.querySelector(".squad-scroll-viewport");
    let dragged = false, downX = 0, startL = 0, isDown = false;
    vp.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      isDown = true; dragged = false;
      downX = e.clientX; startL = vp.scrollLeft;
      vp.classList.add("is-dragging");
    });
    const onMove = (e) => {
      if (!isDown) return;
      const dx = e.clientX - downX;
      if (Math.abs(dx) > 5) dragged = true;
      if (dragged) vp.scrollLeft = startL - dx;
    };
    const onUp = () => {
      if (!isDown) return;
      isDown = false;
      vp.classList.remove("is-dragging");
    };
    vp.addEventListener("mousemove", onMove);
    vp.addEventListener("mouseup", onUp);
    vp.addEventListener("mouseleave", onUp);
    vp.addEventListener("scroll", () => syncSquadChartNav(vp), { passive: true });

    const b25 = $("#squadChart2025Btn");
    const b26 = $("#squadChart2026Btn");
    if (b25) b25.onclick = () => scrollSquadChartToEdge("left", true);
    if (b26) b26.onclick = () => scrollSquadChartToEdge("right", true);

    $$("#squadRatingChartWrap .line-hit-path").forEach((p) => {
      p.onclick = (e) => {
        if (dragged) { dragged = false; return; }
        e.stopPropagation();
        state.squadFocusAcc = state.squadFocusAcc === p.dataset.acc ? null : p.dataset.acc;
        renderSquadRatingChart();
      };
    });
    $("#squadRatingChartWrap .chart-blank-reset").onclick = () => {
      if (dragged) { dragged = false; return; }
      if (state.squadFocusAcc) { state.squadFocusAcc = null; renderSquadRatingChart(); }
    };
    $$("#squadRatingChartWrap circle[data-squad]").forEach((c) => {
      c.onclick = (e) => {
        if (dragged) { dragged = false; return; }
        e.stopPropagation();
        jumpToSquad(c.dataset.squad);
      };
    });
    $$("#squadRatingChartWrap text[data-month-squad]").forEach((t) => {
      t.onclick = (e) => {
        if (dragged) { dragged = false; return; }
        e.stopPropagation();
        jumpToSquad(t.dataset.monthSquad);
      };
    });

    if (prevScroll !== null && state.squadChartInited && !wasAtRight) {
      vp.scrollLeft = prevScroll;
      syncSquadChartNav(vp);
    } else if (vp.scrollWidth > vp.clientWidth) {
      vp.scrollLeft = vp.scrollWidth - vp.clientWidth;
      state.squadChartInited = true;
      syncSquadChartNav(vp);
    }
  }

  function renderSquads() {
    const squads = (DATA.squads || []).filter((s) => {
      if (state.squadAccount !== "all" && s.account !== state.squadAccount) return false;
      return true;
    });
    squads.sort((a, b) => (state.squadSort === "date-desc" ? b.date.localeCompare(a.date) || b.id.localeCompare(a.id) : a.date.localeCompare(b.date) || a.id.localeCompare(b.id)));

    const dCnt = squads.filter((s) => s.account === "dahao").length;
    const xCnt = squads.filter((s) => s.account === "xiaohao").length;
    $("#squadResultSummary").innerHTML = `当前展示 ${squads.length} 个阵容节点（<span class="txt-dahao">大号 ${dCnt} 期</span> · <span class="txt-xiaohao">小号 ${xCnt} 期</span>）`;

    $("#squadContainer").innerHTML = squads.map((s) => {
      const isCrop = s.mainImage.src.includes("_s1.webp") || s.mainImage.src.includes("_s2.webp");
      const extraBtn = s.extraImages.length
        ? `<button class="ghost-btn" style="height:30px;font-size:12px" onclick="openSquadLightbox('${s.id}', 1)">📋 查看战术板原图 (${s.extraImages.length})</button>`
        : "";
      return `
        <article class="squad-card acc-${s.account}" id="squad-${s.id}">
          <div class="squad-top">
            <div class="draw-meta-left">
              <span class="badge ${s.account === "dahao" ? "b-dahao" : "b-xiaohao"}">${s.account === "dahao" ? "大号" : "小号"}</span>
              <span class="draw-date">${escHtml(s.displayDate)}</span>
              <span class="badge b-other">${escHtml(s.formation)} · ${escHtml(s.style)}</span>
            </div>
            ${s.rating ? `<div class="squad-rating ${s.account}">整体实力 ${s.rating}</div>` : ""}
          </div>
          <h3 class="squad-title">${escHtml(s.title)}</h3>
          <p class="squad-highlights">${escHtml(s.highlights)}</p>
          <figure class="squad-main-fig ${isCrop ? "crop-fig" : ""}" onclick="openSquadLightbox('${s.id}', 0)">
            <img src="${s.mainImage.src}" width="${s.mainImage.w || 1440}" height="${s.mainImage.h || 663}" alt="${escHtml(s.mainImage.caption)}" loading="lazy" />
          </figure>
          <div class="squad-footer">
            <div class="player-pills">
              ${s.keyPlayers.slice(0, 8).map((p) => `<button class="player-pill" onclick="searchPlayer('${escHtml(p)}')" title="前往抽球记录检索「${escHtml(p)}」">⭐ ${escHtml(p)}</button>`).join("")}
            </div>
            <div class="squad-extra-actions">
              ${extraBtn}
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderSquadSidebar() {
    const squads = [...(DATA.squads || [])].sort((a, b) => b.date.localeCompare(a.date));
    const byYear = {};
    squads.forEach((s) => {
      const y = (s.date || s.month || "").slice(0, 4);
      (byYear[y] = byYear[y] || []).push(s);
    });
    $("#sidebarSquadDates").innerHTML = Object.keys(byYear).sort((a, b) => b.localeCompare(a)).map((y) => `
      <div class="side-year-group">
        <div class="side-year-head"><span>${y} 年</span><small>${byYear[y].length} 期</small></div>
        <div class="side-year-grid">
          ${byYear[y].map((s) => `
            <button class="month-toc-btn ${s.account === "dahao" ? "toc-dahao" : "toc-xiaohao"}" onclick="jumpToSquad('${s.id}')">
              <span>${s.account === "dahao" ? "大" : "小"}·${s.displayDate.slice(2)}</span>
              <span class="toc-val">${s.rating || "阵容"}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  window.jumpToSquad = function (id) {
    EF_HISTORY.beforeJump();
    switchPage("squads", false, { skipHistory: true });
    state.squadAccount = "all";
    $$("#squadAccountFilter .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.acc === "all"));
    renderSquads();
    setTimeout(() => {
      const el = document.getElementById("squad-" + id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.remove("flash-hit");
        void el.offsetWidth;
        el.classList.add("flash-hit");
      }
      EF_HISTORY.commitJump("#tab-squads", "squad-" + id);
    }, 50);
  };

  window.openSquadLightbox = function (squadId, idx) {
    const s = (DATA.squads || []).find((x) => x.id === squadId);
    if (!s) return;
    const allImgs = [s.mainImage, ...(s.extraImages || [])];
    state.lbImages = allImgs.map((im) => ({
      src: im.src,
      caption: `${s.account === "dahao" ? "大号" : "小号"} · ${s.displayDate} · ${im.caption}`
    }));
    state.lbIndex = Math.max(0, Math.min(idx, state.lbImages.length - 1));
    $("#lightbox").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    updateLightbox();
  };

  window.openRecordGallery = function (id) {
    openLightbox(id, 0);
  };

  window.openLightbox = function (recId, idx) {
    const rec = DATA.draws.find((d) => d.id === recId);
    if (!rec || !rec.images.length) return;
    state.lbImages = rec.images.map((im) => ({
      src: im.src,
      caption: `${rec.account === "dahao" ? "大号" : "小号"} · ${rec.displayDate} · ${rec.pool} — ${im.caption}`
    }));
    state.lbIndex = Math.max(0, Math.min(idx, state.lbImages.length - 1));
    $("#lightbox").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    updateLightbox();
  };

  window.openCustomLightbox = function (images, idx = 0) {
    if (!images || !images.length) return;
    state.lbImages = images.map((im) => ({ src: im.src, caption: im.caption || "" }));
    state.lbIndex = Math.max(0, Math.min(idx, state.lbImages.length - 1));
    $("#lightbox").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    updateLightbox();
  };

  const lbZoom = { scale: 1, tx: 0, ty: 0, dragging: false, sx: 0, sy: 0, stx: 0, sty: 0, pinchDist: 0, pinchScale: 1 };

  function applyLbTransform() {
    const img = $("#lbImg");
    const wrap = img.parentElement;
    const fitBtn = $("#lbZoomFitW");
    const pctBtn = $("#lbZoomReset");
    if (lbZoom.scale <= 1.01) {
      lbZoom.tx = 0;
      lbZoom.ty = 0;
    }
    img.style.transform = `translate(${lbZoom.tx}px, ${lbZoom.ty}px) scale(${lbZoom.scale})`;
    wrap.classList.toggle("is-zoomed", lbZoom.scale > 1.01);
    if (fitBtn) fitBtn.classList.toggle("active", lbZoom.scale > 1.05);
    if (pctBtn) pctBtn.textContent = `${Math.round(lbZoom.scale * 100)}%`;
  }

  function resetLbZoom() {
    lbZoom.scale = 1;
    lbZoom.tx = 0;
    lbZoom.ty = 0;
    applyLbTransform();
  }

  function stepLbZoom(delta) {
    const prev = lbZoom.scale;
    const next = Math.max(0.5, Math.min(5, +(prev + delta).toFixed(2)));
    if (next <= 1.01) {
      lbZoom.scale = next;
      lbZoom.tx = 0;
      lbZoom.ty = 0;
    } else {
      const ratio = next / prev;
      lbZoom.scale = next;
      lbZoom.tx = Math.round(lbZoom.tx * ratio);
      lbZoom.ty = Math.round(lbZoom.ty * ratio);
    }
    applyLbTransform();
  }

  function fitLbWidth(forceOn) {
    if (!forceOn && lbZoom.scale > 1.05) {
      resetLbZoom();
      return;
    }
    const img = $("#lbImg");
    const wrap = img.parentElement;
    const baseW = img.clientWidth || 440;
    const baseH = img.clientHeight || 660;
    const targetW = Math.min(860, wrap.clientWidth * 0.88);
    const s = Math.max(1.6, Math.min(3.2, +(targetW / Math.max(1, baseW)).toFixed(2)));
    lbZoom.scale = s;
    lbZoom.tx = 0;
    // Align top of zoomed tall image nicely near the top of the viewport so user can drag freely downward
    const overflowY = Math.max(0, (baseH * s - wrap.clientHeight) / 2);
    lbZoom.ty = Math.round(overflowY);
    applyLbTransform();
  }

  function closeLightbox() {
    $("#lightbox").classList.add("hidden");
    document.body.style.overflow = "";
    resetLbZoom();
  }

  function updateLightbox() {
    const item = state.lbImages[state.lbIndex];
    resetLbZoom();
    const img = $("#lbImg");
    const autoFitIfTall = () => {
      if (img.naturalHeight > img.naturalWidth * 1.25) {
        requestAnimationFrame(() => fitLbWidth(true));
      }
    };
    img.onload = autoFitIfTall;
    img.src = item.src;
    img.alt = item.caption;
    if (img.complete && img.naturalWidth) autoFitIfTall();
    $("#lbCaption").textContent = item.caption;
    $("#lbCounter").textContent = `${state.lbIndex + 1} / ${state.lbImages.length}`;
    $("#lbPrev").style.visibility = state.lbImages.length > 1 ? "visible" : "hidden";
    $("#lbNext").style.visibility = state.lbImages.length > 1 ? "visible" : "hidden";
    $("#lbThumbs").innerHTML = state.lbImages.map((im, i) => `
      <div class="lb-thumb ${i === state.lbIndex ? "active" : ""}" data-i="${i}"><img src="${im.src}" alt=""/></div>
    `).join("");
    $$("#lbThumbs .lb-thumb").forEach((t) => (t.onclick = () => { state.lbIndex = Number(t.dataset.i); updateLightbox(); }));
  }

  function stepLightbox(delta) {
    if (!state.lbImages.length) return;
    state.lbIndex = (state.lbIndex + delta + state.lbImages.length) % state.lbImages.length;
    updateLightbox();
  }

  function renderSearchSuggest() {
    const box = $("#searchSuggest");
    const q = $("#globalSearch").value.trim().toLowerCase();
    if (!q) {
      const hotTags = ["四黄", "银河", "双黄", "2BS", "高光券", "精选券", "白光", "648", "荣耀礼盒", "殿堂之路"];
      const hotPlayers = PLAYER_HOT.slice(0, 10).map((p) => p.name);
      box.innerHTML = `
        <div class="suggest-group">
          <div class="suggest-title">快捷场景检索</div>
          <div class="suggest-chips">${hotTags.map((t) => `<button class="suggest-chip" onclick="jumpToPool('${t}')">${t}</button>`).join("")}</div>
        </div>
        <div class="suggest-group">
          <div class="suggest-title">高频出货球星直达</div>
          <div class="suggest-chips">${hotPlayers.map((p) => `<button class="suggest-chip" onclick="searchPlayer('${escHtml(p)}')">⭐ ${escHtml(p)}</button>`).join("")}</div>
        </div>
      `;
      return;
    }

    const matchPlayers = PLAYER_INDEX.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6);
    const matchDraws = DATA.draws.filter((d) => DRAW_HAYSTACK.get(d.id).includes(q)).slice(0, 6);
    const matchJerseys = window.JERSEY_MODULE ? window.JERSEY_MODULE.search(q).slice(0, 6) : [];
    let html = "";
    if (matchJerseys.length) {
      html += `<div class="suggest-group"><div class="suggest-title">直达号码记录（点击定位球衣）</div>${matchJerseys.map((m) => `
        <button class="suggest-item" onclick="document.querySelector('#searchSuggest').classList.add('hidden');window.jumpToJerseyPlayer('${m.sq.id}','${m.role}',${m.p.no})">
          <span><b style="color:${m.sq.account === "dahao" ? "var(--gold)" : "var(--cyan)"}">${escHtml(m.sq.name)}</b> · #${m.p.no} ${escHtml(m.p.name)}</span>
          <span style="font-size:11.5px;color:var(--text-muted)">${m.role === "S" ? "首发" : "替补"} ${m.p.pos}</span>
        </button>
      `).join("")}</div>`;
    }
    if (matchPlayers.length) {
      html += `<div class="suggest-group"><div class="suggest-title">匹配球星</div><div class="suggest-chips">${matchPlayers.map((p) => `<button class="suggest-chip" onclick="searchPlayer('${escHtml(p.name)}')">⭐ ${escHtml(p.name)} (${p.dahao.length + p.xiaohao.length})</button>`).join("")}</div></div>`;
    }
    if (matchDraws.length) {
      html += `<div class="suggest-group"><div class="suggest-title">直达抽球记录（点击精准定位）</div>${matchDraws.map((d) => `
        <button class="suggest-item" onclick="jumpToRecord('${d.id}')">
          <span><b style="color:${d.account === "dahao" ? "var(--gold)" : "var(--cyan)"}">${d.account === "dahao" ? "大号" : "小号"}</b> ${d.displayDate} · ${escHtml(d.pool)}</span>
          <span style="font-size:11.5px;color:var(--text-muted)">${escHtml(d.category)}</span>
        </button>
      `).join("")}</div>`;
    }
    if (!html) {
      html = `<div style="font-size:12.5px;color:var(--text-muted);padding:6px">未找到包含「${escHtml(q)}」的球星或记录，可试试空格组合多关键词</div>`;
    }
    box.innerHTML = html;
  }

  function exportCsv() {
    const header = ["编号", "账号", "日期", "月份", "卡池/活动", "消耗类型", "高光券数", "高光券出货数", "精选券数", "金币花费", "消耗详情", "结果", "出货球星", "摘要"];
    const rows = DATA.draws.map((d) => [
      d.id, d.account === "dahao" ? "大号" : "小号", d.displayDate, d.month, d.pool,
      d.category, d.highlightTickets, d.highlightHits || 0, d.featuredTickets, d.coinsSpent, d.costText,
      d.outcome === "epic" ? "欧皇高光" : d.outcome === "blank" ? "白光" : "出货",
      d.players.join(" / "), d.summary
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "实况足球2026_大小号抽球台账.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出完整 52 条抽球 CSV 台账");
  }

  function initEvents() {
    const input = $("#globalSearch");
    const clearBtn = $("#clearSearchBtn");
    const suggest = $("#searchSuggest");

    input.addEventListener("input", () => {
      state.query = input.value;
      clearBtn.classList.toggle("hidden", !input.value);
      renderSearchSuggest();
      renderAllFiltersAndDraws();
    });
    input.addEventListener("focus", () => {
      renderSearchSuggest();
      suggest.classList.remove("hidden");
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        suggest.classList.add("hidden");
        switchPage("draws", false);
        setTimeout(() => scrollToSection("draws"), 30);
      }
    });
    clearBtn.onclick = () => {
      state.query = "";
      input.value = "";
      clearBtn.classList.add("hidden");
      renderAllFiltersAndDraws();
      input.focus();
    };
    document.addEventListener("click", (e) => {
      if (!$("#searchWrap").contains(e.target)) suggest.classList.add("hidden");
    });

    $("#sortSelect").onchange = (e) => { state.sort = e.target.value; renderDraws(); };
    $$("#viewModeGroup .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.view = b.dataset.view;
        $$("#viewModeGroup .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderDraws();
      };
    });
    $$("#coinChartMode .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.chartMode = b.dataset.mode;
        $$("#coinChartMode .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderCoinChart();
      };
    });
    $$("#tenPullMode .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.tenPullMode = b.dataset.mode;
        $$("#tenPullMode .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderTenPullChart();
      };
    });
    $$("#playerOwnerFilter .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.playerOwner = b.dataset.owner;
        $$("#playerOwnerFilter .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderPlayerIndex();
      };
    });

    $("#lbClose").onclick = closeLightbox;
    $("#lbBackdrop").onclick = closeLightbox;
    $("#lbPrev").onclick = () => stepLightbox(-1);
    $("#lbNext").onclick = () => stepLightbox(1);
    $("#lbZoomIn").onclick = () => stepLbZoom(0.3);
    $("#lbZoomOut").onclick = () => stepLbZoom(-0.3);
    $("#lbZoomReset").onclick = resetLbZoom;
    $("#lbZoomFitW").onclick = () => fitLbWidth(false);

    const lbWrap = $("#lbImg").parentElement;
    lbWrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      stepLbZoom(e.deltaY < 0 ? 0.25 : -0.25);
    }, { passive: false });

    $("#lbImg").addEventListener("dblclick", () => {
      if (lbZoom.scale > 1.05) resetLbZoom();
      else { lbZoom.scale = 2.2; applyLbTransform(); }
    });

    lbWrap.addEventListener("mousedown", (e) => {
      if (lbZoom.scale <= 1.01 || e.button !== 0) return;
      e.preventDefault();
      lbZoom.dragging = true;
      lbZoom.sx = e.clientX; lbZoom.sy = e.clientY;
      lbZoom.stx = lbZoom.tx; lbZoom.sty = lbZoom.ty;
      lbWrap.classList.add("is-dragging");
    });
    window.addEventListener("mousemove", (e) => {
      if (!lbZoom.dragging) return;
      lbZoom.tx = lbZoom.stx + (e.clientX - lbZoom.sx);
      lbZoom.ty = lbZoom.sty + (e.clientY - lbZoom.sy);
      applyLbTransform();
    });
    window.addEventListener("mouseup", () => {
      if (!lbZoom.dragging) return;
      lbZoom.dragging = false;
      lbWrap.classList.remove("is-dragging");
    });

    let touchX = 0, touchY = 0;
    lbWrap.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        lbZoom.pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        lbZoom.pinchScale = lbZoom.scale;
        return;
      }
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
      if (lbZoom.scale > 1.01) {
        lbZoom.dragging = true;
        lbZoom.stx = lbZoom.tx; lbZoom.sty = lbZoom.ty;
      }
    }, { passive: true });
    lbWrap.addEventListener("touchmove", (e) => {
      if (e.touches.length === 2 && lbZoom.pinchDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const ratio = dist / lbZoom.pinchDist;
        lbZoom.scale = Math.max(0.5, Math.min(5, +(lbZoom.pinchScale * ratio).toFixed(2)));
        applyLbTransform();
        return;
      }
      if (lbZoom.dragging && e.touches.length === 1) {
        e.preventDefault();
        lbZoom.tx = lbZoom.stx + (e.touches[0].clientX - touchX);
        lbZoom.ty = lbZoom.sty + (e.touches[0].clientY - touchY);
        applyLbTransform();
      }
    }, { passive: false });
    lbWrap.addEventListener("touchend", (e) => {
      if (lbZoom.dragging) { lbZoom.dragging = false; return; }
      if (lbZoom.pinchDist) { lbZoom.pinchDist = 0; return; }
      if (lbZoom.scale <= 1.01 && e.changedTouches.length === 1) {
        const dx = e.changedTouches[0].clientX - touchX;
        const dy = Math.abs(e.changedTouches[0].clientY - touchY);
        if (Math.abs(dx) > 48 && dy < 60) stepLightbox(dx > 0 ? -1 : 1);
      }
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
      if (!$("#lightbox").classList.contains("hidden")) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
        if (e.key === "+" || e.key === "=") stepLbZoom(0.25);
        if (e.key === "-") stepLbZoom(-0.25);
        if (e.key === "0") resetLbZoom();
        return;
      }
      if (e.key === "/" && document.activeElement !== input) {
        e.preventDefault();
        input.focus();
      } else if (e.key === "Escape") {
        suggest.classList.add("hidden");
      }
    });

    $("#exportCsvBtn").onclick = exportCsv;

    const savedTheme = localStorage.getItem("ef26_theme") || "dark";
    applyTheme(savedTheme);
    $("#themeToggleBtn").onclick = () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("ef26_theme", next);
    };

    $$(".side-link").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const sec = a.dataset.sec;
        EF_HISTORY.beforeJump();
        $$(".side-link").forEach((x) => x.classList.toggle("active", x === a));
        scrollToSection(sec);
        EF_HISTORY.commitJump("#tab-" + state.activePage, sec);
      });
    });

    $$("#primaryTabs .ptab").forEach((btn) => {
      btn.onclick = () => switchPage(btn.dataset.page, true);
    });

    $$("#mobileTabbar .tab-item").forEach((btn) => {
      btn.onclick = () => switchPage(btn.dataset.page, true);
    });

    $$("#squadAccountFilter .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.squadAccount = b.dataset.acc;
        $$("#squadAccountFilter .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        renderSquads();
      };
    });
    $("#squadSortSelect").onchange = (e) => {
      state.squadSort = e.target.value;
      renderSquads();
    };

    const backBtn = $("#backToTopBtn");
    const toggleBackBtn = () => {
      backBtn.classList.toggle("hidden", window.scrollY < 220);
    };
    window.addEventListener("scroll", () => {
      toggleBackBtn();
      if (EF_HISTORY.isRestoring) return;
      clearTimeout(EF_HISTORY._scrollT);
      EF_HISTORY._scrollT = setTimeout(() => EF_HISTORY.saveCurrent(), 120);
    }, { passive: true });
    window.addEventListener("pagehide", () => EF_HISTORY.saveCurrent());
    window.addEventListener("beforeunload", () => EF_HISTORY.saveCurrent());
    window.addEventListener("popstate", (e) => {
      if (e.state && e.state.efNav) {
        EF_HISTORY.restore(e.state);
      } else {
        const h = (location.hash || "").replace("#tab-", "");
        if (["draws", "coins", "squads", "jerseys", "peak"].includes(h)) {
          switchPage(h, false, { skipHistory: true });
        }
      }
    });
    toggleBackBtn();
    backBtn.onclick = () => {
      EF_HISTORY.beforeJump();
      window.scrollTo({ top: 0, behavior: "smooth" });
      EF_HISTORY.commitJump("#tab-" + state.activePage, null, 0);
    };

    const secIds = ["overview", "tenPullDist", "draws", "players", "coinOverview", "coins", "coinLedgerBox", "boxes", "squadTrend", "squadTimeline", "jerseyStageSec", "jerseyTableSec", "peakOverview", "peakCharts", "peakTableSec", "peakCardsSec"];
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          const id = en.target.id;
          $$(".side-link").forEach((a) => a.classList.toggle("active", a.dataset.sec === id));
        }
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    secIds.forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el); });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("#themeToggleBtn").textContent = theme === "dark" ? "☀ 浅色" : "🌙 深色";
  }

  renderOverview();
  renderTenPullChart();
  renderCoinChart();
  renderCoinTable();
  renderBoxes();
  renderAllFiltersAndDraws();
  renderPlayerIndex();
  renderSquadRatingChart();
  renderSquads();
  renderSquadSidebar();
  if (window.JERSEY_MODULE) window.JERSEY_MODULE.init();
  if (window.PEAK_MODULE) window.PEAK_MODULE.init();
  initEvents();

  const navEntry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  const navType = navEntry ? navEntry.type : (performance.navigation && performance.navigation.type === 1 ? "reload" : "navigate");
  const isReload = navType === "reload" || navType === "back_forward";
  const histSnap = history.state && history.state.efNav ? history.state : null;
  let sessSnap = null;
  try {
    const raw = sessionStorage.getItem("ef26_nav_snap");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.efNav) sessSnap = parsed;
    }
  } catch (_) {}

  let restoreSnap = null;
  if (isReload) {
    if (histSnap && sessSnap) {
      restoreSnap = (sessSnap.ts || 0) >= (histSnap.ts || 0) ? sessSnap : histSnap;
    } else {
      restoreSnap = sessSnap || histSnap;
    }
  } else if (histSnap) {
    restoreSnap = histSnap;
  }

  if (restoreSnap) {
    EF_HISTORY.restore(restoreSnap, { onReload: true });
    if (history.replaceState) {
      history.replaceState(restoreSnap, "", "#tab-" + (restoreSnap.page || state.activePage));
    }
  } else {
    const initHash = (location.hash || "").replace("#tab-", "");
    if (["draws", "coins", "squads", "jerseys", "peak"].includes(initHash)) {
      switchPage(initHash, false, { skipHistory: true });
    }
    EF_HISTORY.saveCurrent();
  }
})();
