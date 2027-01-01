(() => {
  const pState = {
    chartMode: "points",
    account: "all",
    sort: "desc",
    hoverIdx: null,
    focusAcc: null
  };

  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function getPeak() {
    return (window.EFOOTBALL_DATA && window.EFOOTBALL_DATA.peak) || { accounts: {}, seasons: [] };
  }

  function rankClass(r) {
    if (r <= 50) return "top50";
    if (r <= 100) return "top100";
    return "";
  }

  function rankTag(r) {
    const cls = rankClass(r);
    const icon = r <= 50 ? "👑" : r <= 100 ? "🏆" : "#";
    return `<span class="peak-rank-pill ${cls}">${icon} 第 ${r} 名</span>`;
  }

  function renderOverview() {
    const { accounts, seasons } = getPeak();
    const dId = accounts.dahao.gameId;
    const xId = accounts.xiaohao.gameId;

    const dBestRank = seasons.reduce((a, b) => (b.dahao.rank < a.dahao.rank ? b : a));
    const xBestRank = seasons.reduce((a, b) => (b.xiaohao.rank < a.xiaohao.rank ? b : a));
    const dBestPts = seasons.reduce((a, b) => (b.dahao.points > a.dahao.points ? b : a));
    const xBestPts = seasons.reduce((a, b) => (b.xiaohao.points > a.xiaohao.points ? b : a));

    const dTopList = seasons.filter((s) => s.dahao.rank <= 100);
    const xTopList = seasons.filter((s) => s.xiaohao.rank <= 100);
    const dTop100 = dTopList.length;
    const xTop100 = xTopList.length;
    const fullSeason = (s) => s.id.replace("-", " ");

    const dRates = seasons.filter((s) => s.dahao.winRate !== null);
    const xRates = seasons.filter((s) => s.xiaohao.winRate !== null);
    const dBestWR = dRates.reduce((a, b) => (b.dahao.winRate > a.dahao.winRate ? b : a));
    const xBestWR = xRates.reduce((a, b) => (b.xiaohao.winRate > a.xiaohao.winRate ? b : a));

    const dStreaks = seasons.filter((s) => s.dahao.maxStreak !== null);
    const xStreaks = seasons.filter((s) => s.xiaohao.maxStreak !== null);
    const dBestStr = dStreaks.reduce((a, b) => (b.dahao.maxStreak > a.dahao.maxStreak ? b : a));
    const xBestStr = xStreaks.reduce((a, b) => (b.xiaohao.maxStreak > a.xiaohao.maxStreak ? b : a));

    const sumRec = (acc) => {
      const list = seasons.filter((s) => s[acc].games !== null);
      const g = list.reduce((n, s) => n + s[acc].games, 0);
      const w = list.reduce((n, s) => n + s[acc].wins, 0);
      const d = list.reduce((n, s) => n + s[acc].draws, 0);
      const l = list.reduce((n, s) => n + s[acc].losses, 0);
      return { seasons: list.length, g, w, d, l, wr: g ? ((w / g) * 100).toFixed(1) : "—" };
    };
    const dSum = sumRec("dahao");
    const xSum = sumRec("xiaohao");

    $("#peakSummaryBadges").innerHTML = `
      <span class="badge b-dahao">大号 · ${esc(dId)}（${dTop100} 次百强）</span>
      <span class="badge b-xiaohao">小号 · ${esc(xId)}（${xTop100} 次百强）</span>
    `;

    const buildTopChips = (list, acc) =>
      `<div class="peak-top100-list">${list.map((s) => `<button class="peak-top100-chip ${acc}" onclick="window.jumpToPeakSeason('${s.id}')">${fullSeason(s)} · 第${s[acc].rank}名</button>`).join("")}</div>`;

    const buildWdl = (sum, acc) =>
      `<div class="peak-wdl-line"><span class="wdl-w">${sum.w}胜</span> <span class="wdl-d">${sum.d}平</span> <span class="wdl-l">${sum.l}负</span> <span class="wdl-wr ${acc}">(${sum.wr}%)</span></div>`;

    const cards = [
      {
        hero: true,
        title: "🏆 最佳赛季结算排名",
        badge: `共 ${dTop100 + xTop100} 次国服百强`,
        dBody: `<span class="peak-kpi-val">第 ${dBestRank.dahao.rank} 名<small class="peak-kpi-inline-tag">（${fullSeason(dBestRank)}）</small></span>${buildTopChips(dTopList, "dahao")}`,
        xBody: `<span class="peak-kpi-val">第 ${xBestRank.xiaohao.rank} 名<small class="peak-kpi-inline-tag">（${fullSeason(xBestRank)}）</small></span>${buildTopChips(xTopList, "xiaohao")}`,
        foot: `2026 S5 双号齐进国服前 30（小号第 ${xBestRank.xiaohao.rank} · 大号第 ${dBestRank.dahao.rank}）`
      },
      {
        title: "⚡ 最高赛季结算积分",
        dBody: `<span class="peak-kpi-val">${dBestPts.dahao.points} 分</span><span class="peak-kpi-season dahao">${fullSeason(dBestPts)} 赛季</span>`,
        xBody: `<span class="peak-kpi-val">${xBestPts.xiaohao.points} 分</span><span class="peak-kpi-season xiaohao">${fullSeason(xBestPts)} 赛季</span>`,
        foot: `双号均突破 2400 分大关，稳居国服第一梯队`
      },
      {
        title: "🔥 单季最高胜率 / 连胜",
        dBody: `<span class="peak-kpi-val">${dBestWR.dahao.winRate}%<small class="peak-kpi-inline-tag">（${fullSeason(dBestWR)}）</small></span><span class="peak-kpi-val">${dBestStr.dahao.maxStreak} 连胜<small class="peak-kpi-inline-tag">（${fullSeason(dBestStr)}）</small></span>`,
        xBody: `<span class="peak-kpi-val">${xBestWR.xiaohao.winRate}%<small class="peak-kpi-inline-tag">（${fullSeason(xBestWR)}）</small></span><span class="peak-kpi-val">${xBestStr.xiaohao.maxStreak} 连胜<small class="peak-kpi-inline-tag">（${fullSeason(xBestStr)}）</small></span>`,
        foot: `大号 2026 S4 豪取 27 连胜 · 2026 S6 胜率破七成（70.53%）`
      },
      {
        title: "⚽ 已记明细总战绩",
        dBody: `<span class="peak-kpi-val">${dSum.g} 场</span>${buildWdl(dSum, "dahao")}`,
        xBody: `<span class="peak-kpi-val">${xSum.g} 场</span>${buildWdl(xSum, "xiaohao")}`,
        foot: `大号 ${dSum.seasons} 季 / 小号 ${xSum.seasons} 季有完整场次明细`
      }
    ];

    $("#peakKpiGrid").innerHTML = cards.map((c) => `
      <div class="peak-kpi-card ${c.hero ? "is-hero" : ""}">
        <div class="peak-kpi-head">
          <span class="peak-kpi-title">${c.title}</span>
          ${c.badge ? `<span class="kpi-hero-badge">${c.badge}</span>` : ""}
        </div>
        <div class="peak-kpi-duo">
          <div class="peak-kpi-col dahao">
            <span class="peak-kpi-id">大号 · ${esc(dId)}</span>
            ${c.dBody}
          </div>
          <div class="peak-kpi-col xiaohao">
            <span class="peak-kpi-id">小号 · ${esc(xId)}</span>
            ${c.xBody}
          </div>
        </div>
        <div class="peak-kpi-foot">${c.foot}</div>
      </div>
    `).join("");

    const sideEl = $("#sidebarPeakSeasons");
    if (sideEl) {
      const byYear = {};
      [...seasons].reverse().forEach((s) => {
        const y = s.id.split("-")[0];
        (byYear[y] = byYear[y] || []).push(s);
      });
      sideEl.innerHTML = Object.keys(byYear).sort((a, b) => b.localeCompare(a)).map((y) => `
        <div class="side-year-group">
          <div class="side-year-head"><span>${y} 年</span><small>${byYear[y].length} 赛季</small></div>
          <div class="side-year-grid">
            ${byYear[y].map((s) => `<button class="peak-season-chip" onclick="window.jumpToPeakSeason('${s.id}')">${s.id.replace("-", " ")}</button>`).join("")}
          </div>
        </div>
      `).join("");
    }
  }

  function renderChart() {
    const { seasons } = getPeak();
    const wrap = $("#peakChartWrap");
    if (!wrap || !seasons.length) return;

    const mode = pState.chartMode;
    const W = 860, H = 310, padL = 62, padR = 32, padT = 36, padB = 40;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xAt = (i) => padL + (seasons.length > 1 ? (i * plotW) / (seasons.length - 1) : plotW / 2);

    let minV, maxV, yTicks, invert = false, fmtVal, tipText;
    if (mode === "points") {
      minV = 2000; maxV = 2460;
      yTicks = [2000, 2100, 2200, 2300, 2400];
      fmtVal = (v) => `${v}分`;
      tipText = "提示：悬停/点按节点显示结算积分，点击直达对应赛季卡片";
    } else if (mode === "rank") {
      minV = 1; maxV = 820; invert = true;
      yTicks = [1, 100, 250, 500, 750];
      fmtVal = (v) => `第${v}名`;
      tipText = "提示：纵轴越靠上排名越高，虚线为国服 TOP 100 百强线";
    } else {
      minV = 45; maxV = 76;
      yTicks = [50, 55, 60, 65, 70, 75];
      fmtVal = (v) => `${v}%`;
      tipText = "提示：2026 S1 与 2026 S2 无胜率截图，以虚线连接前后赛季";
    }
    $("#peakChartTip").textContent = tipText;

    const yAt = (v) => {
      const ratio = (v - minV) / (maxV - minV);
      return invert ? padT + ratio * plotH : padT + (1 - ratio) * plotH;
    };

    const gridHtml = yTicks.map((t) => {
      const y = yAt(t).toFixed(1);
      const isTop100 = mode === "rank" && t === 100;
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"
              stroke="${isTop100 ? "rgba(245,158,11,0.55)" : "rgba(148,163,184,0.16)"}"
              ${isTop100 ? 'stroke-dasharray="6 4" stroke-width="1.6"' : 'stroke-width="1"'}/>
        <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="11"
              fill="${isTop100 ? "#f59e0b" : "var(--text-muted)"}" font-weight="${isTop100 ? "800" : "500"}">
          ${mode === "rank" ? (t === 100 ? "TOP100" : `#${t}`) : mode === "winRate" ? `${t}%` : t}
        </text>`;
    }).join("");

    const focus = pState.focusAcc;
    const showD = !focus || focus === "dahao";
    const showX = !focus || focus === "xiaohao";

    let lineHitSvg = "";
    const buildSeries = (acc, color) => {
      const pts = seasons.map((s, i) => ({ i, val: s[acc][mode], id: s.id }));
      let solidPaths = "", dashedPaths = "";
      let prev = null;
      pts.forEach((p) => {
        if (p.val === null || p.val === undefined) return;
        if (prev) {
          const seg = `M ${xAt(prev.i).toFixed(1)} ${yAt(prev.val).toFixed(1)} L ${xAt(p.i).toFixed(1)} ${yAt(p.val).toFixed(1)}`;
          if (p.i - prev.i === 1) solidPaths += seg + " ";
          else dashedPaths += seg + " ";
        }
        prev = p;
      });
      lineHitSvg += `<path class="line-hit-path" data-acc="${acc}" d="${solidPaths} ${dashedPaths}" fill="none" stroke="transparent" stroke-width="18" stroke-linecap="round" style="cursor:pointer"><title>点击仅显示${acc === "dahao" ? "大号" : "小号"}折线</title></path>`;
      return `
        ${dashedPaths ? `<path d="${dashedPaths}" fill="none" stroke="${color}" stroke-width="2.2" stroke-dasharray="6 5" opacity="0.7"/>` : ""}
        ${solidPaths ? `<path d="${solidPaths}" fill="none" stroke="${color}" stroke-width="${focus ? 3.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
      `;
    };

    const labelsLayer = [];
    const dotsHtml = seasons.map((s, i) => {
      const x = xAt(i);
      const dv = showD ? s.dahao[mode] : null;
      const xv = showX ? s.xiaohao[mode] : null;
      const dy = dv !== null ? yAt(dv) : null;
      const xy = xv !== null ? yAt(xv) : null;
      const active = pState.hoverIdx === i;

      if (focus) {
        const fVal = focus === "dahao" ? dv : xv;
        const fY = focus === "dahao" ? dy : xy;
        const fCol = focus === "dahao" ? "#fbbf24" : "#38bdf8";
        if (fVal !== null && fY !== null) {
          const ly = Math.max(15, fY - 12);
          labelsLayer.push(`
            <text x="${x.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${fCol}" stroke="var(--bg-card)" stroke-width="3.5" paint-order="stroke">${fmtVal(fVal)}</text>`);
        }
      } else if (active) {
        let dOff = -14, xOff = -14;
        if (dy !== null && xy !== null && Math.abs(dy - xy) < 22) {
          if (dy <= xy) { dOff = -16; xOff = 22; }
          else { xOff = -16; dOff = 22; }
        }
        if (dy !== null) {
          labelsLayer.push(`
            <g class="pk-tip">
              <rect x="${(x - 32).toFixed(1)}" y="${(dy + dOff - 12).toFixed(1)}" width="64" height="19" rx="5" fill="#1e293b" stroke="#f59e0b" stroke-width="1.2"/>
              <text x="${x.toFixed(1)}" y="${(dy + dOff + 1).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#fbbf24">${fmtVal(dv)}</text>
            </g>`);
        }
        if (xy !== null) {
          labelsLayer.push(`
            <g class="pk-tip">
              <rect x="${(x - 32).toFixed(1)}" y="${(xy + xOff - 12).toFixed(1)}" width="64" height="19" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2"/>
              <text x="${x.toFixed(1)}" y="${(xy + xOff + 1).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#38bdf8">${fmtVal(xv)}</text>
            </g>`);
        }
      }

      return `
        <g class="peak-col-hit" data-idx="${i}" data-sid="${s.id}" style="cursor:pointer">
          <rect x="${(x - 36).toFixed(1)}" y="${padT - 10}" width="72" height="${plotH + 20}" fill="transparent"/>
          ${active ? `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.32)" stroke-dasharray="3 3"/>` : ""}
          ${dy !== null ? `<circle cx="${x.toFixed(1)}" cy="${dy.toFixed(1)}" r="${active ? 6.5 : 4.6}" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>` : ""}
          ${xy !== null ? `<circle cx="${x.toFixed(1)}" cy="${xy.toFixed(1)}" r="${active ? 6.5 : 4.6}" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>` : ""}
          <text x="${x.toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="11.5" font-weight="${active ? "800" : "600"}" fill="${active ? "var(--text)" : "var(--text-dim)"}">${s.short}</text>
        </g>`;
    }).join("");

    const seriesD = showD ? buildSeries("dahao", "#f59e0b") : "";
    const seriesX = showX ? buildSeries("xiaohao", "#38bdf8") : "";
    const focusPill = focus
      ? `<g style="pointer-events:none"><rect x="${W - padR - 178}" y="4" width="178" height="20" rx="10" fill="#0f172a" stroke="${focus === "dahao" ? "#f59e0b" : "#38bdf8"}" stroke-width="1.2"/><text x="${W - padR - 89}" y="17.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="${focus === "dahao" ? "#fbbf24" : "#38bdf8"}">仅显示${focus === "dahao" ? "大号" : "小号"} · 点空白恢复</text></g>`
      : "";

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="巅峰赛7赛季走势图">
        <rect class="chart-blank-reset" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
        ${gridHtml}
        ${dotsHtml}
        <g style="pointer-events:none">${seriesD}${seriesX}</g>
        ${lineHitSvg}
        ${focusPill}
        ${labelsLayer.join("")}
      </svg>`;

    wrap.querySelectorAll(".line-hit-path").forEach((p) => {
      p.addEventListener("click", (e) => {
        e.stopPropagation();
        pState.focusAcc = pState.focusAcc === p.dataset.acc ? null : p.dataset.acc;
        renderChart();
      });
    });
    const resetRect = wrap.querySelector(".chart-blank-reset");
    if (resetRect) {
      resetRect.addEventListener("click", () => {
        if (pState.focusAcc) { pState.focusAcc = null; renderChart(); }
      });
    }
    wrap.querySelectorAll(".peak-col-hit").forEach((g) => {
      const idx = Number(g.dataset.idx);
      const sid = g.dataset.sid;
      g.addEventListener("mouseenter", () => { if (pState.hoverIdx !== idx) { pState.hoverIdx = idx; renderChart(); } });
      g.addEventListener("click", () => {
        if (pState.focusAcc) { pState.focusAcc = null; renderChart(); return; }
        if (pState.hoverIdx !== idx) { pState.hoverIdx = idx; renderChart(); }
        window.jumpToPeakSeason(sid);
      });
    });
    const svg = wrap.querySelector("svg");
    if (svg) svg.addEventListener("mouseleave", () => { if (pState.hoverIdx !== null) { pState.hoverIdx = null; renderChart(); } });
  }

  function renderTable() {
    const { accounts, seasons } = getPeak();
    const tbl = $("#peakLedgerTable");
    if (!tbl) return;
    const rows = [...seasons].reverse();
    const fmtCell = (r) => {
      const wr = r.winRate !== null ? `${r.winRate}%` : "—";
      const rec = r.games !== null ? `${r.games}场(${r.wins}胜/${r.draws}平/${r.losses}负)` : "仅主榜截图";
      const str = r.maxStreak !== null ? ` · ${r.maxStreak}连胜` : "";
      const ptsCls = r.points >= 2400 ? "peak-tbl-pts is-2400" : r.points >= 2300 ? "peak-tbl-pts is-2300" : "peak-tbl-pts is-base";
      return `
        <div class="peak-tbl-main"><span class="${ptsCls}">${r.points}分</span> ${rankTag(r.rank)}</div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px">胜率 ${wr} · ${rec}${str}</div>
      `;
    };
    tbl.innerHTML = `
      <thead>
        <tr>
          <th style="width:130px">赛季</th>
          <th class="col-d">大号 · ${esc(accounts.dahao.gameId)}</th>
          <th class="col-x">小号 · ${esc(accounts.xiaohao.gameId)}</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((s) => `
          <tr class="peak-row" onclick="window.jumpToPeakSeason('${s.id}')">
            <td><strong>${s.name}</strong><div style="font-size:11px;color:var(--text-muted)">${s.period}</div></td>
            <td>${fmtCell(s.dahao)}</td>
            <td>${fmtCell(s.xiaohao)}</td>
          </tr>
        `).join("")}
      </tbody>`;
  }

  function renderCards() {
    const { accounts, seasons } = getPeak();
    const listEl = $("#peakCardsList");
    if (!listEl) return;

    const ordered = pState.sort === "desc" ? [...seasons].reverse() : [...seasons];
    const accList = pState.account === "all" ? ["dahao", "xiaohao"] : [pState.account];
    $("#peakCardsSub").textContent = `共 ${ordered.length} 个赛季 · ${ordered.length * accList.length} 份结算档案`;

    const buildAccCard = (s, acc) => {
      const r = s[acc];
      const meta = accounts[acc];
      const pills = [];
      if (r.winRate !== null) pills.push(`<span class="peak-stat-chip ${r.winRate >= 65 ? "is-hot" : ""}">胜率 <b>${r.winRate}%</b></span>`);
      if (r.games !== null) pills.push(`<span class="peak-stat-chip"><b>${r.games}</b> 场（${r.wins}胜 ${r.draws}平 ${r.losses}负）</span>`);
      if (r.avgFor !== null) pills.push(`<span class="peak-stat-chip">场均 <b>${r.avgFor}</b> 进 / <b>${r.avgAgainst}</b> 失</span>`);
      if (r.maxStreak !== null) pills.push(`<span class="peak-stat-chip ${r.maxStreak >= 15 ? "is-hot" : ""}">最长 <b>${r.maxStreak}</b> 连胜</span>`);
      if (!pills.length) pills.push(`<span class="peak-stat-chip">当期仅留存巅峰主界面截图</span>`);

      return `
        <div class="peak-acc-card ${acc}">
          <div class="peak-acc-top">
            <div class="peak-acc-ident">
              <span class="badge ${acc === "dahao" ? "b-dahao" : "b-xiaohao"}">${meta.label}</span>
              <span class="peak-game-id">${esc(meta.gameId)}</span>
            </div>
            ${rankTag(r.rank)}
          </div>
          <div class="peak-hero-metrics">
            <span class="peak-pts">${r.points}<small>分</small></span>
            <span class="peak-rank-big" style="color:var(--text-dim)">结算第 ${r.rank} 名</span>
          </div>
          <div class="peak-stat-pills">${pills.join("")}</div>
          <div class="peak-img-box" onclick="window.openPeakLightbox('${s.id}','${acc}')">
            <img src="${r.img}" alt="${esc(r.caption)}" loading="lazy"/>
            <div class="peak-img-overlay">
              <span>${s.short} · ${meta.label}（${esc(meta.gameId)}）</span>
              <span>点击查看高清原图 ⤢</span>
            </div>
          </div>
        </div>`;
    };

    listEl.innerHTML = ordered.map((s) => `
      <article class="peak-season-block" id="peak-season-${s.id}">
        <div class="peak-season-head">
          <div class="peak-season-title">
            <h3>🏆 ${s.name}</h3>
            <span class="peak-season-period">${s.period}</span>
          </div>
          <div class="head-badges">
            <span class="badge b-dahao">大号 ${s.dahao.points}分 · #${s.dahao.rank}</span>
            <span class="badge b-xiaohao">小号 ${s.xiaohao.points}分 · #${s.xiaohao.rank}</span>
          </div>
        </div>
        <div class="peak-duo-grid ${accList.length === 1 ? "single-col" : ""}">
          ${accList.map((acc) => buildAccCard(s, acc)).join("")}
        </div>
      </article>
    `).join("");
  }

  window.jumpToPeakSeason = function (seasonId) {
    if (window.EF_HISTORY) window.EF_HISTORY.beforeJump();
    if (window.switchPage) window.switchPage("peak", false, { skipHistory: true });
    setTimeout(() => {
      const el = document.getElementById("peak-season-" + seasonId);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.EF_HISTORY) window.EF_HISTORY.commitJump("#tab-peak", "peak-season-" + seasonId);
    }, 40);
  };

  window.openPeakLightbox = function (seasonId, acc) {
    const { seasons } = getPeak();
    const s = seasons.find((x) => x.id === seasonId);
    if (!s || !window.openCustomLightbox) return;
    const imgs = [
      { src: s.dahao.img, caption: s.dahao.caption },
      { src: s.xiaohao.img, caption: s.xiaohao.caption }
    ];
    window.openCustomLightbox(imgs, acc === "dahao" ? 0 : 1);
  };

  window.PEAK_MODULE = {
    getState() {
      return { chartMode: pState.chartMode, account: pState.account, sort: pState.sort };
    },
    restoreState(st) {
      if (!st) return;
      pState.chartMode = st.chartMode || "points";
      pState.account = st.account || "all";
      pState.sort = st.sort || "desc";
      pState.hoverIdx = null;
      document.querySelectorAll("#peakChartMode .seg-btn").forEach((x) => x.classList.toggle("active", x.dataset.mode === pState.chartMode));
      document.querySelectorAll("#peakAccountFilter .seg-btn").forEach((x) => x.classList.toggle("active", x.dataset.acc === pState.account));
      const sortEl = $("#peakSortSelect");
      if (sortEl) sortEl.value = pState.sort;
      renderChart();
      renderCards();
    },
    init() {
      renderOverview();
      renderChart();
      renderTable();
      renderCards();
      document.querySelectorAll("#peakChartMode .seg-btn").forEach((b) => {
        b.onclick = () => {
          pState.chartMode = b.dataset.mode;
          pState.hoverIdx = null;
          document.querySelectorAll("#peakChartMode .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
          renderChart();
        };
      });
      document.querySelectorAll("#peakAccountFilter .seg-btn").forEach((b) => {
        b.onclick = () => {
          pState.account = b.dataset.acc;
          document.querySelectorAll("#peakAccountFilter .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
          renderCards();
        };
      });
      const sortEl = $("#peakSortSelect");
      if (sortEl) {
        sortEl.onchange = (e) => { pState.sort = e.target.value; renderCards(); };
      }
    }
  };
})();
