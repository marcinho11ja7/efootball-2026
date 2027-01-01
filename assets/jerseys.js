(() => {
  const jState = {
    teamId: "dahao-main",
    displayMode: "photo",
    selectedKey: null,
    tableSort: "role",
    revealing: false
  };

  function portraitSrc(teamId, roleCode, no) {
    return `images/jerseys/portraits/${teamId}_${roleCode}_${no}.webp?v=2`;
  }

  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function getSquads() {
    return (window.EFOOTBALL_DATA && window.EFOOTBALL_DATA.jerseys) || [];
  }

  function getActiveSquad() {
    const squads = getSquads();
    return squads.find((s) => s.id === jState.teamId) || squads[0];
  }

  function buildKitSvg(kit, no, isGk, uid) {
    const body = isGk ? kit.gk : kit.primary;
    const textCol = isGk ? kit.gkText : kit.text;
    const trim = isGk ? "#ffffff" : kit.accent;
    const sec = isGk ? kit.gk : kit.secondary;
    const digits = String(no).length;
    const fontSize = digits >= 3 ? 16 : digits === 2 ? 20.5 : 23;

    let patternOverlay = "";
    if (!isGk && kit.stripe === "vertical") {
      patternOverlay = `
        <clipPath id="clip_${uid}"><path d="M22 10 L32 6 L48 6 L58 10 L74 22 L66 36 L58 31 L58 68 L22 68 L22 31 L14 36 L6 22 Z"/></clipPath>
        <g clip-path="url(#clip_${uid})">
          <rect x="27" y="6" width="9" height="64" fill="${sec}" opacity="0.92"/>
          <rect x="44" y="6" width="9" height="64" fill="${sec}" opacity="0.92"/>
        </g>`;
    } else if (!isGk && kit.stripe === "tricolor") {
      patternOverlay = `
        <path d="M12 24 L20 29" stroke="#ffffff" stroke-width="2.5" opacity="0.9"/>
        <path d="M10 27 L18 32" stroke="${trim}" stroke-width="2.5" opacity="0.95"/>
        <path d="M68 24 L60 29" stroke="#ffffff" stroke-width="2.5" opacity="0.9"/>
        <path d="M70 27 L62 32" stroke="${trim}" stroke-width="2.5" opacity="0.95"/>`;
    } else if (!isGk && kit.stripe === "trim") {
      patternOverlay = `
        <path d="M23 12 L23 67 M57 12 L57 67" stroke="${trim}" stroke-width="2.4" opacity="0.9"/>
        <path d="M29 6 Q40 15 51 6" fill="none" stroke="${sec}" stroke-width="2.6"/>`;
    }

    const strokeCol = !isGk && kit.primary === "#f8fafc" ? "rgba(30,58,138,0.45)" : "rgba(255,255,255,0.3)";
    return `
      <svg class="pl-kit-svg" viewBox="0 0 80 74" aria-hidden="true">
        <path d="M22 10 L31 6 Q40 13 49 6 L58 10 L74 22 L66 36 L58 31 L58 68 Q40 71 22 68 L22 31 L14 36 L6 22 Z"
              fill="${body}" stroke="${strokeCol}" stroke-width="2"/>
        ${patternOverlay}
        <path d="M31 6 Q40 15 49 6" fill="none" stroke="${trim}" stroke-width="3" stroke-linecap="round"/>
        <text x="40" y="48" text-anchor="middle" fill="${textCol}" font-size="${fontSize}" font-weight="900"
              font-family="'Arial Black','Segoe UI',system-ui,sans-serif" letter-spacing="-0.5"
              stroke="${isGk ? "none" : "rgba(0,0,0,0.22)"}" stroke-width="${!isGk && kit.stripe === "vertical" ? "1.6" : "0"}"
              paint-order="stroke">${no}</text>
      </svg>`;
  }

  function buildPitchLinesSvg() {
    return `
      <svg class="pl-pitch-svg" viewBox="0 0 680 720" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="2">
          <rect x="24" y="20" width="632" height="680" rx="4"/>
          <line x1="24" y1="360" x2="656" y2="360"/>
          <circle cx="340" cy="360" r="76"/>
          <circle cx="340" cy="360" r="4" fill="rgba(255,255,255,0.35)"/>
          <rect x="170" y="20" width="340" height="118"/>
          <rect x="255" y="20" width="170" height="46"/>
          <path d="M276 138 A 74 62 0 0 0 404 138"/>
          <rect x="170" y="582" width="340" height="118"/>
          <rect x="255" y="654" width="170" height="46"/>
          <path d="M276 582 A 74 62 0 0 1 404 582"/>
          <circle cx="340" cy="616" r="3" fill="rgba(255,255,255,0.35)"/>
          <circle cx="340" cy="104" r="3" fill="rgba(255,255,255,0.35)"/>
        </g>
      </svg>`;
  }

  function renderTeamSelectors() {
    const squads = getSquads();
    const tabsEl = $("#jerseyTeamTabs");
    const sideEl = $("#sidebarJerseyTeams");
    if (tabsEl) {
      tabsEl.innerHTML = squads.map((s) => `
        <button class="jt-tab ${s.id === jState.teamId ? "active" : ""}" style="--jt-color:${s.kit.primary === "#f8fafc" ? "#d4af37" : s.kit.primary}"
                onclick="window.selectJerseySquad('${s.id}', true)">
          <div class="jt-top">
            <span class="jt-acc ${s.account}">${s.accountLabel} · ${s.category}</span>
            <span class="jt-rating">${s.rating}</span>
          </div>
          <div class="jt-name">${esc(s.name)}</div>
          <div class="jt-sub">${s.formation} · 23人${s.full11 ? " · 1–11全齐" : ""}</div>
        </button>
      `).join("");
    }
    if (sideEl) {
      sideEl.innerHTML = squads.map((s) => `
        <button class="side-jersey-btn acc-${s.account} ${s.id === jState.teamId ? "active" : ""}"
                onclick="window.selectJerseySquad('${s.id}', true)">
          <span>${esc(s.name)}</span>
          <span class="sj-meta" style="color:${s.account === "dahao" ? "var(--gold)" : "var(--cyan)"}">${s.formation}</span>
        </button>
      `).join("");
    }
  }

  const POS_ZH = {
    GK: "门将", LB: "左后卫", CB: "中后卫", RB: "右后卫",
    DMF: "后腰", CMF: "中前卫", AMF: "前腰",
    LMF: "左前卫", RMF: "右前卫", LWF: "左边锋", RWF: "右边锋",
    SS: "影锋", CF: "中锋"
  };

  function posLabel(pos) {
    return POS_ZH[pos] ? `${POS_ZH[pos]}/${pos}` : pos;
  }

  function pitchName(p) {
    return p.name.length <= 8 ? p.name : p.short;
  }

  function badgesFor(squad, player) {
    return window.JERSEY_BADGES ? window.JERSEY_BADGES.renderBadges(squad, player) : "";
  }

  function buildSubDrawerHtml(s, p) {
    const alsoIn = [];
    getSquads().forEach((sq) => {
      if (sq.id === s.id) return;
      const hitS = sq.starters.find((x) => x.name === p.name);
      const hitB = sq.subs.find((x) => x.name === p.name);
      const hit = hitS || hitB;
      if (hit) alsoIn.push({ sq, hit, role: hitS ? "S" : "B" });
    });
    return `
      <div class="pl-sub-drawer">
        <div class="pl-sub-photo-frame">
          <img src="${portraitSrc(s.id, "B", p.no)}" alt="${esc(p.name)}"/>
        </div>
        <div class="pl-sub-drawer-info">
          <div class="pl-sub-drawer-title">${esc(p.name)}</div>
          <div class="pl-sub-drawer-meta">
            <span>替补 · ${posLabel(p.pos)}</span>
            <span class="pl-badges-inline">${badgesFor(s, p)}</span>
          </div>
          ${alsoIn.length ? `<div class="pl-spot-cross">${alsoIn.map((x) => `<button class="pl-cross-chip" onclick="event.stopPropagation();window.jumpToJerseyPlayer('${x.sq.id}','${x.role}',${x.hit.no})">${esc(x.sq.name)} #${x.hit.no} →</button>`).join("")}</div>` : ""}
        </div>
      </div>`;
  }

  function renderBroadcastStage(animate) {
    const s = getActiveSquad();
    const stage = $("#jerseyBroadcastStage");
    if (!s || !stage) return;

    const accentVis = s.kit.primary === "#f8fafc" ? "#d4af37" : s.kit.accent;
    stage.style.setProperty("--team-primary", s.kit.primary);
    stage.style.setProperty("--team-secondary", s.kit.secondary);
    stage.style.setProperty("--team-accent", accentVis);
    stage.style.setProperty("--team-text", s.kit.text);
    stage.style.setProperty("--team-gk", s.kit.gk);
    stage.style.setProperty("--team-gk-text", s.kit.gkText);

    const lineBuckets = {};
    s.starters.forEach((p) => {
      lineBuckets[p.line] = (lineBuckets[p.line] || 0) + 1;
    });
    const lineSeen = {};
    const lineBaseDelay = { 0: 90, 1: 380, 2: 760, 3: 1060, 4: 1340 };

    const startersHtml = s.starters.map((p, idx) => {
      const ord = lineSeen[p.line] || 0;
      lineSeen[p.line] = ord + 1;
      const delay = (lineBaseDelay[p.line] || 400) + ord * 85;
      const pKey = `${s.id}::S::${p.no}`;
      const selected = jState.selectedKey === pKey ? "is-selected" : "";
      const isGk = p.pos === "GK";
      const capHtml = p.captain ? '<span class="pl-cap-badge" title="队长">C</span>' : "";
      const bHtml = badgesFor(s, p);
      const noCornerHtml = `<span class="pl-card-no ${isGk ? "is-gk" : ""}">${p.no}</span>`;
      const visualHtml = jState.displayMode === "photo"
        ? `<div class="pl-photo-wrap ${isGk ? "is-gk" : ""}">
            <div class="pl-photo-inner"><img class="pl-photo-img" src="${portraitSrc(s.id, "S", p.no)}" alt="${esc(p.name)}" loading="eager"/></div>
            ${noCornerHtml}${capHtml}
          </div>
          <div class="pl-plate pl-plate-card">
            <span class="pl-plate-name">${esc(pitchName(p))}</span>
            <span class="pl-plate-pos-line">${posLabel(p.pos)}</span>
            ${bHtml ? `<span class="pl-plate-badge-line">${bHtml}</span>` : ""}
          </div>`
        : `<div class="pl-kit-wrap">
            ${buildKitSvg(s.kit, p.no, isGk, `${s.id}_s${idx}`)}
            ${capHtml}
          </div>
          <div class="pl-plate pl-plate-card">
            <span class="pl-plate-name">${esc(pitchName(p))}</span>
            <span class="pl-plate-pos-line">${posLabel(p.pos)}</span>
            ${bHtml ? `<span class="pl-plate-badge-line">${bHtml}</span>` : ""}
          </div>`;
      return `
        <button class="pl-node ${selected}" style="left:${p.x}%;top:${p.y}%;--delay:${delay}ms"
                data-pkey="${pKey}" onclick="window.selectJerseyPlayer('${pKey}')"
                title="${esc(p.name)} #${p.no} (${p.pos})">
          ${visualHtml}
        </button>`;
    }).join("");

    const subsHtml = s.subs.map((p, idx) => {
      const delay = 1620 + idx * 45;
      const pKey = `${s.id}::B::${p.no}`;
      const selected = jState.selectedKey === pKey;
      const bHtml = badgesFor(s, p);
      return `
        <div class="pl-sub-item" data-subitem="${pKey}">
          <button class="pl-sub-row ${selected ? "is-selected" : ""}" style="--delay:${delay}ms"
                  data-pkey="${pKey}" onclick="window.selectJerseyPlayer('${pKey}')">
            <span class="pl-sub-no">${p.no}</span>
            <span class="pl-sub-info">
              <span class="pl-sub-name">${esc(p.name)}</span>
              <span class="pl-sub-origin">${esc(p.origin)}</span>
            </span>
            <span class="pl-sub-right">
              ${bHtml ? `<span class="pl-badges-inline">${bHtml}</span>` : ""}
              <span class="pl-pos-tag">${p.pos}</span>
              <span class="pl-sub-chevron">▾</span>
            </span>
          </button>
          <div class="pl-sub-slot" data-subslot="${pKey}">${selected ? buildSubDrawerHtml(s, p) : ""}</div>
        </div>`;
    }).join("");

    const cap = s.starters.find((p) => p.captain);
    const crestText = s.id === "dahao-main" ? "大主" : s.id === "xiaohao-main" ? "小主" : s.id === "dahao-barca" ? "FCB" : s.id === "dahao-madrid" ? "RMA" : "FRA";

    stage.classList.remove("is-revealing");
    stage.innerHTML = `
      <div class="pl-scanline"></div>
      <div class="pl-header">
        <div class="pl-head-left">
          <div class="pl-crest-chip">${crestText}</div>
          <div>
            <div class="pl-kicker"><i class="pl-live-dot"></i> MATCHDAY LINE-UP · ${esc(s.enTitle)}</div>
            <div class="pl-title-row">
              <h3 class="pl-title">${esc(s.name)}</h3>
              <span class="badge ${s.account === "dahao" ? "b-dahao" : "b-xiaohao"}">${s.accountLabel} · ${s.category}</span>
            </div>
            <div class="pl-subtitle">${esc(s.note)}</div>
          </div>
        </div>
        <div class="pl-head-stats">
          <div class="pl-stat-box"><span>FORMATION</span><strong>${s.formation}</strong></div>
          <div class="pl-stat-box"><span>RATING</span><strong>${s.rating}</strong></div>
          <div class="pl-stat-box"><span>STYLE</span><strong>${s.playstyle}</strong></div>
        </div>
      </div>
      <div class="pl-arena">
        <div class="pl-pitch-col">
          <div class="pl-pitch">
            ${buildPitchLinesSvg()}
            ${startersHtml}
          </div>
        </div>
        <div class="pl-subs-col">
          <div class="pl-subs-head">
            <h3>SUBSTITUTES · 替补席</h3>
            <span>12 PLAYERS</span>
          </div>
          <div class="pl-subs-list">${subsHtml}</div>
          <div class="pl-subs-foot">
            <span>${cap ? `© 队长：${esc(cap.short)} (#${cap.no})` : "23人全编"}</span>
            <span>${s.full11 ? "✓ 1–11 主力全齐 · 零重复" : "✓ 23人号码零重复"}</span>
          </div>
        </div>
      </div>
    `;
    if (animate) {
      void stage.offsetWidth;
      stage.classList.add("is-revealing");
    }
  }

  function renderSpotlight() {
    const box = $("#jerseySpotlight");
    const s = getActiveSquad();
    if (!box || !s) return;
    if (!jState.selectedKey || !jState.selectedKey.startsWith(s.id + "::")) {
      box.classList.add("hidden");
      return;
    }
    const [, roleCode, noStr] = jState.selectedKey.split("::");
    if (roleCode !== "S") {
      box.classList.add("hidden");
      return;
    }
    const p = s.starters.find((x) => String(x.no) === noStr);
    if (!p) { box.classList.add("hidden"); return; }

    const alsoIn = [];
    getSquads().forEach((sq) => {
      if (sq.id === s.id) return;
      const hitS = sq.starters.find((x) => x.name === p.name);
      const hitB = sq.subs.find((x) => x.name === p.name);
      const hit = hitS || hitB;
      if (hit) alsoIn.push({ sq, hit, role: hitS ? "S" : "B" });
    });

    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="pl-spot-main">
        <div class="pl-spot-photo">
          <img src="${portraitSrc(s.id, "S", p.no)}" alt="${esc(p.name)}"/>
        </div>
        <div class="pl-spot-text">
          <h4>
            <span class="pl-spot-num">#${p.no}</span>
            <span>${esc(p.name)}</span>
            <span class="pl-badges-inline">${badgesFor(s, p)}</span>
            <span class="jersey-role-tag starter">首发 · ${p.pos}</span>
            ${p.captain ? '<span class="badge b-epic">© 队长</span>' : ""}
          </h4>
          <p class="pl-spot-reason">卡面归属：${esc(p.origin)} · 号码依据：${esc(p.reason)}</p>
          ${alsoIn.length ? `<div class="pl-spot-cross"><span style="font-size:11.5px;color:var(--text-muted)">同时效力于：</span>${alsoIn.map((x) => `<button class="pl-cross-chip" onclick="window.jumpToJerseyPlayer('${x.sq.id}','${x.role}',${x.hit.no})">${esc(x.sq.name)} · #${x.hit.no} →</button>`).join("")}</div>` : ""}
        </div>
      </div>
      <button class="ghost-btn" onclick="window.selectJerseyPlayer(null)">收起</button>
    `;
  }

  function renderDetailTable() {
    const s = getActiveSquad();
    const tbl = $("#jerseyDetailTable");
    if (!s || !tbl) return;
    $("#jerseyTableTitle").textContent = `${s.name} · 23 人完整球衣号码明细`;
    $("#jerseyTableSub").textContent = `${s.accountLabel} · ${s.formation} · 整体实力 ${s.rating} · 全部 23 个号码均在 1–999 且零重复`;

    const allRows = [
      ...s.starters.map((p) => ({ ...p, role: "S", roleLabel: "首发" })),
      ...s.subs.map((p) => ({ ...p, role: "B", roleLabel: "替补" }))
    ];
    if (jState.tableSort === "number") {
      allRows.sort((a, b) => a.no - b.no);
    }

    const badgeColTitle = s.category === "主力阵容" ? "队徽 / 国旗" : s.category === "俱乐部队套" ? "国家" : "俱乐部";
    const numStyle = `--team-primary:${s.kit.primary};--team-text:${s.kit.text}`;
    tbl.innerHTML = `
      <thead>
        <tr>
          <th style="width:76px">号码</th>
          <th style="width:94px">定位</th>
          <th>球员</th>
          <th style="width:88px">${badgeColTitle}</th>
          <th style="width:128px">卡面归属</th>
          <th>号码依据</th>
        </tr>
      </thead>
      <tbody>
        ${allRows.map((p) => {
          const pKey = `${s.id}::${p.role}::${p.no}`;
          const activeRow = jState.selectedKey === pKey ? "is-spot-row" : "";
          return `
            <tr class="${activeRow}" style="cursor:pointer" onclick="window.selectJerseyPlayer('${pKey}', true)">
              <td><span class="jersey-no-pill" style="${numStyle}">${p.no}</span></td>
              <td><span class="jersey-role-tag ${p.role === "S" ? "starter" : "sub"}">${p.roleLabel} ${p.pos}</span></td>
              <td><span class="jt-avatar"><img src="${portraitSrc(s.id, p.role, p.no)}" alt="${esc(p.name)}" loading="lazy"/></span><strong>${esc(p.name)}</strong>${p.captain ? ' <span class="badge b-epic" style="font-size:10px;padding:1px 6px">C</span>' : ""}</td>
              <td><span class="pl-badges-inline">${badgesFor(s, p)}</span></td>
              <td>${esc(p.origin)}</td>
              <td style="color:var(--text-dim)">${esc(p.reason)}</td>
            </tr>`;
        }).join("")}
      </tbody>`;
  }

  window.selectJerseySquad = function (id, animate = true) {
    const changed = id !== jState.teamId;
    if (changed && window.EF_HISTORY) window.EF_HISTORY.beforeJump();
    jState.teamId = id;
    jState.selectedKey = null;
    renderTeamSelectors();
    renderBroadcastStage(animate);
    renderSpotlight();
    renderDetailTable();
    if (changed && window.EF_HISTORY) window.EF_HISTORY.commitJump("#tab-jerseys", "jerseyStageSec");
  };

  window.selectJerseyPlayer = function (pKey, scrollUp = false) {
    const willJump = scrollUp && jState.selectedKey !== pKey;
    if (willJump && window.EF_HISTORY) window.EF_HISTORY.beforeJump();
    jState.selectedKey = jState.selectedKey === pKey ? null : pKey;
    const s = getActiveSquad();
    document.querySelectorAll(".pl-node, .pl-sub-row").forEach((el) => {
      el.classList.toggle("is-selected", el.dataset.pkey === jState.selectedKey);
    });
    document.querySelectorAll(".pl-sub-slot").forEach((slot) => {
      const k = slot.dataset.subslot;
      if (k === jState.selectedKey && s) {
        const noStr = k.split("::")[2];
        const p = s.subs.find((x) => String(x.no) === noStr);
        slot.innerHTML = p ? buildSubDrawerHtml(s, p) : "";
      } else {
        slot.innerHTML = "";
      }
    });
    renderSpotlight();
    renderDetailTable();
    if (scrollUp && jState.selectedKey && window.scrollToSection) {
      window.scrollToSection("jerseyStageSec");
      if (willJump && window.EF_HISTORY) window.EF_HISTORY.commitJump("#tab-jerseys", "jerseyStageSec");
    }
  };

  window.jumpToJerseyPlayer = function (teamId, roleCode, no) {
    if (window.EF_HISTORY) window.EF_HISTORY.beforeJump();
    if (window.switchPage) window.switchPage("jerseys", false, { skipHistory: true });
    jState.teamId = teamId;
    jState.selectedKey = `${teamId}::${roleCode}::${no}`;
    renderTeamSelectors();
    renderBroadcastStage(false);
    renderSpotlight();
    renderDetailTable();
    setTimeout(() => {
      if (window.scrollToSection) window.scrollToSection("jerseyStageSec");
      if (window.EF_HISTORY) window.EF_HISTORY.commitJump("#tab-jerseys", "jerseyStageSec");
    }, 30);
  };

  window.JERSEY_MODULE = {
    getState() {
      return { teamId: jState.teamId, selectedKey: jState.selectedKey };
    },
    restoreState(teamId, selectedKey) {
      jState.teamId = teamId || "dahao-main";
      jState.selectedKey = selectedKey || null;
      renderTeamSelectors();
      renderBroadcastStage(false);
      renderSpotlight();
      renderDetailTable();
    },
    init() {
      renderTeamSelectors();
      renderBroadcastStage(false);
      renderDetailTable();
      const replayBtn = $("#plReplayBtn");
      if (replayBtn) {
        replayBtn.onclick = () => renderBroadcastStage(true);
      }
      const shotBtn = $("#plScreenshotBtn");
      if (shotBtn) {
        shotBtn.onclick = () => {
          const s = getActiveSquad();
          if (s && s.screenshots && window.openCustomLightbox) {
            window.openCustomLightbox(s.screenshots, 0);
          }
        };
      }
      document.querySelectorAll("#plDisplayMode .seg-btn").forEach((b) => {
        b.onclick = () => {
          jState.displayMode = b.dataset.mode;
          document.querySelectorAll("#plDisplayMode .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
          renderBroadcastStage(false);
        };
      });
      document.querySelectorAll("#jerseyTableSort .seg-btn").forEach((b) => {
        b.onclick = () => {
          jState.tableSort = b.dataset.sort;
          document.querySelectorAll("#jerseyTableSort .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
          renderDetailTable();
        };
      });
    },
    onTabEnter() {
      renderTeamSelectors();
      renderBroadcastStage(true);
      renderSpotlight();
      renderDetailTable();
    },
    search(q) {
      const res = [];
      getSquads().forEach((sq) => {
        const pushMatch = (p, role) => {
          const hay = `${sq.name} ${sq.accountLabel} ${sq.category} ${p.name} ${p.short} #${p.no} ${p.no} ${p.origin} ${p.pos}`.toLowerCase();
          if (hay.includes(q)) res.push({ sq, p, role });
        };
        sq.starters.forEach((p) => pushMatch(p, "S"));
        sq.subs.forEach((p) => pushMatch(p, "B"));
      });
      return res;
    }
  };
})();
