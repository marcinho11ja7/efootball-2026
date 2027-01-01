(() => {
  const FLAGS = {
    NL: ["荷兰"], IT: ["意大利"], ENG: ["英格兰"], UY: ["乌拉圭"],
    FR: ["法国"], BE: ["比利时"], NIR: ["北爱尔兰"], BR: ["巴西"],
    ES: ["西班牙"], CZ: ["捷克"], SE: ["瑞典"], CD: ["民主刚果"],
    CM: ["喀麦隆"], DE: ["德国"], WAL: ["威尔士"], GH: ["加纳"],
    UA: ["乌克兰"], PL: ["波兰"], PT: ["葡萄牙"], AT: ["奥地利"],
    MA: ["摩洛哥"], TR: ["土耳其"], HR: ["克罗地亚"], CI: ["科特迪瓦"]
  };

  const CLUBS = {
    MUN: { name: "曼联", bg: "#da291c", sec: "#fbe122", txt: "#fbe122", abbr: "MU", style: "shield" },
    LIV: { name: "利物浦", bg: "#c8102e", sec: "#00b2a9", txt: "#ffffff", abbr: "LFC", style: "shield" },
    ACM: { name: "AC米兰", bg: "#dc143c", sec: "#111111", txt: "#ffffff", abbr: "ACM", style: "stripes" },
    FCB: { name: "巴塞罗那", bg: "#a50044", sec: "#004d98", txt: "#edbb00", abbr: "FCB", style: "barca" },
    RMA: { name: "皇家马德里", bg: "#ffffff", sec: "#d4af37", txt: "#1e3a8a", abbr: "RMA", style: "crown" },
    JUV: { name: "尤文图斯", bg: "#111111", sec: "#ffffff", txt: "#facc15", abbr: "JUV", style: "stripes" },
    ARS: { name: "阿森纳", bg: "#ef0107", sec: "#063672", txt: "#ffffff", abbr: "AFC", style: "shield" },
    PSG: { name: "巴黎圣日耳曼", bg: "#004170", sec: "#da291c", txt: "#ffffff", abbr: "PSG", style: "circle" },
    MCI: { name: "曼城", bg: "#6cabdd", sec: "#1c2c5b", txt: "#ffffff", abbr: "MCI", style: "circle" },
    CHE: { name: "切尔西", bg: "#034694", sec: "#dba111", txt: "#ffffff", abbr: "CFC", style: "circle" },
    INT: { name: "国际米兰", bg: "#010e80", sec: "#111111", txt: "#d4af37", abbr: "INT", style: "circle" },
    ROM: { name: "罗马", bg: "#8e1f2f", sec: "#f0bc42", txt: "#f0bc42", abbr: "ASR", style: "shield" },
    BAY: { name: "拜仁慕尼黑", bg: "#dc052d", sec: "#0066b2", txt: "#ffffff", abbr: "FCB", style: "circle" },
    ATM: { name: "马德里竞技", bg: "#cb3524", sec: "#272e61", txt: "#ffffff", abbr: "ATM", style: "stripes" },
    LEN: { name: "朗斯", bg: "#facc15", sec: "#dc2626", txt: "#111111", abbr: "RCL", style: "stripes" },
    WHU: { name: "西汉姆联", bg: "#7a263a", sec: "#1bb1e7", txt: "#f3d459", abbr: "WHU", style: "shield" },
    SAN: { name: "桑托斯", bg: "#ffffff", sec: "#111111", txt: "#111111", abbr: "SFC", style: "stripes" }
  };

  function flagSvg(code) {
    const f = FLAGS[code];
    if (!f) return "";
    return `<span class="pl-badge-icon pl-flag-icon" title="国家：${f[0]}"><img src="images/jerseys/flags/${code}.png" alt="${f[0]}" loading="eager"/></span>`;
  }

  function clubSvg(code) {
    const c = CLUBS[code];
    if (!c) return "";
    const darkCls = code === "JUV" ? " is-dark-crest" : "";
    return `<span class="pl-badge-icon pl-club-icon${darkCls}" title="俱乐部：${c.name}"><img src="images/jerseys/clubs/${code}.png" alt="${c.name}" loading="eager"/></span>`;
  }

  const PLAYER_META = {
    "埃德温·范德萨": { club: "MUN", nat: "NL" },
    "保罗·马尔蒂尼": { club: "ACM", nat: "IT" },
    "里奥·费迪南德": { club: "MUN", nat: "ENG" },
    "罗纳德·阿劳霍": { club: "FCB", nat: "UY" },
    "利利安·图拉姆": { club: "JUV", nat: "FR" },
    "德克兰·赖斯": { club: "ARS", nat: "ENG" },
    "帕特里克·维埃拉": { club: "ARS", nat: "FR" },
    "埃登·阿扎尔": { club: "CHE", nat: "BE" },
    "乔治·贝斯特": { club: "MUN", nat: "NIR" },
    "路易斯·苏亚雷斯": { club: "LIV", nat: "UY" },
    "路德·古利特": { club: "ACM", nat: "NL" },
    "威廉·萨利巴": { club: "ARS", nat: "FR" },
    "弗兰基·德容": { club: "FCB", nat: "NL" },
    "佩德里": { club: "FCB", nat: "ES" },
    "约翰·克鲁伊夫": { club: "FCB", nat: "NL" },
    "东尼·马伦": { club: "ROM", nat: "NL" },
    "米歇尔·普拉蒂尼": { club: "JUV", nat: "FR" },
    "加雷斯·贝尔": { club: "RMA", nat: "WAL" },
    "拉斐尔·莱奥": { club: "ACM", nat: "PT" },
    "帕维尔·内德维德": { club: "JUV", nat: "CZ" },
    "保·库巴尔西": { club: "FCB", nat: "ES" },
    "奥斯曼·登贝莱": { club: "PSG", nat: "FR" },
    "兹拉坦·伊布拉希莫维奇": { club: "ACM", nat: "SE" },
    "亚历山德罗·科斯塔库塔": { club: "ACM", nat: "IT" },
    "拉斐尔·瓦拉内": { club: "RMA", nat: "FR" },
    "阿隆·万-比萨卡": { club: "WHU", nat: "CD" },
    "马塞尔·德塞利": { club: "CHE", nat: "FR" },
    "洛塔尔·马特乌斯": { club: "INT", nat: "DE" },
    "萨穆埃尔·埃托奥": { club: "FCB", nat: "CM" },
    "埃里克·坎通纳": { club: "MUN", nat: "FR" },
    "费德里科·巴尔韦德": { club: "RMA", nat: "UY" },
    "里瓦尔多": { club: "FCB", nat: "BR" },
    "韦斯利·斯内德": { club: "INT", nat: "NL" },
    "亚亚·图雷": { club: "FCB", nat: "CI" },
    "安托万·塞门约": { club: "MCI", nat: "GH" },
    "安德烈·舍甫琴科": { club: "ACM", nat: "UA" },
    "内马尔": { club: "SAN", nat: "BR" },
    "马克-安德烈·特尔施特根": { club: "FCB", nat: "DE" },
    "赫拉德·马丁": { club: "FCB", nat: "ES" },
    "儒勒·孔德": { club: "FCB", nat: "FR" },
    "罗德里": { club: "MCI", nat: "ES" },
    "费尔明·洛佩斯": { club: "FCB", nat: "ES" },
    "费兰·托雷斯": { club: "FCB", nat: "ES" },
    "卡里姆·阿德耶米": { club: "FCB", nat: "DE" },
    "若昂·坎塞洛": { club: "FCB", nat: "PT" },
    "加维": { club: "FCB", nat: "ES" },
    "罗伯特·莱万多夫斯基": { club: "FCB", nat: "PL" },
    "拉明·亚马尔": { club: "FCB", nat: "ES" },
    "拉菲尼亚": { club: "FCB", nat: "BR" },
    "埃德米尔森": { club: "FCB", nat: "BR" },
    "安东尼·戈登": { club: "FCB", nat: "ENG" },
    "马库斯·拉什福德": { club: "FCB", nat: "ENG" },
    "丹尼·奥尔莫": { club: "FCB", nat: "ES" },
    "埃里克·加西亚": { club: "FCB", nat: "ES" },
    "安德烈斯·伊涅斯塔": { club: "FCB", nat: "ES" },
    "蒂博·库尔图瓦": { club: "RMA", nat: "BE" },
    "阿尔瓦罗·卡雷拉斯": { club: "RMA", nat: "ES" },
    "大卫·阿拉巴": { club: "RMA", nat: "AT" },
    "埃德尔·米利唐": { club: "RMA", nat: "BR" },
    "达尼·卡瓦哈尔": { club: "RMA", nat: "ES" },
    "奥雷利安·楚阿梅尼": { club: "RMA", nat: "FR" },
    "裘德·贝林厄姆": { club: "RMA", nat: "ENG" },
    "维尼修斯·儒尼奥尔": { club: "RMA", nat: "BR" },
    "卜拉欣·迪亚斯": { club: "RMA", nat: "MA" },
    "爱德华多·卡马文加": { club: "RMA", nat: "FR" },
    "恩德里克": { club: "RMA", nat: "BR" },
    "基利安·姆巴佩": { club: "RMA", nat: "FR" },
    "阿尔达·居莱尔": { club: "RMA", nat: "TR" },
    "易卜拉希马·科纳特": { club: "RMA", nat: "FR" },
    "鲁德·范尼斯特鲁伊": { club: "RMA", nat: "NL" },
    "卢卡·莫德里奇": { club: "ACM", nat: "HR" },
    "贝尔纳多·席尔瓦": { club: "RMA", nat: "PT" },
    "安东尼奥·吕迪格": { club: "RMA", nat: "DE" },
    "费兰·门迪": { club: "RMA", nat: "FR" },
    "克劳德·马克莱莱": { club: "RMA", nat: "FR" },
    "劳尔·阿森西奥": { club: "RMA", nat: "ES" },
    "卢卡斯·舍瓦利耶": { club: "PSG", nat: "FR" },
    "阿德里安·拉比奥": { club: "ACM", nat: "FR" },
    "拉扬·切尔基": { club: "MCI", nat: "FR" },
    "雨果·埃基蒂克": { club: "LIV", nat: "FR" },
    "本杰明·帕瓦尔": { club: "BAY", nat: "FR" },
    "安东尼·格列兹曼": { club: "ATM", nat: "FR" },
    "兰达尔·科洛·穆阿尼": { club: "JUV", nat: "FR" },
    "迈克尔·奥利塞": { club: "BAY", nat: "FR" },
    "凯夫伦·图拉姆": { club: "JUV", nat: "FR" },
    "德西雷·杜埃": { club: "PSG", nat: "FR" },
    "马格内斯·阿克利乌什": { club: "PSG", nat: "FR" },
    "弗洛里安·托万": { club: "LEN", nat: "FR" },
    "布拉德利·巴尔科拉": { club: "PSG", nat: "FR" },
    "沃伦·扎伊尔-埃梅里": { club: "PSG", nat: "FR" }
  };

  // Per-squad club overrides (e.g. Araujo is Liverpool loan card in dahao-main!)
  const SQUAD_CLUB_OVERRIDE = {
    "dahao-main::罗纳德·阿劳霍": "LIV"
  };

  function getMeta(squadId, playerName) {
    const base = PLAYER_META[playerName] || {};
    const club = SQUAD_CLUB_OVERRIDE[`${squadId}::${playerName}`] || base.club;
    return { club, nat: base.nat };
  }

  function renderBadges(squad, player) {
    const { club, nat } = getMeta(squad.id, player.name);
    if (squad.category === "主力阵容") {
      return `${clubSvg(club)}${flagSvg(nat)}`;
    }
    if (squad.category === "俱乐部队套") {
      return flagSvg(nat);
    }
    if (squad.category === "国家队套") {
      return clubSvg(club);
    }
    return `${clubSvg(club)}${flagSvg(nat)}`;
  }

  window.JERSEY_BADGES = { getMeta, flagSvg, clubSvg, renderBadges, CLUBS, FLAGS };
})();
