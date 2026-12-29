// 사주와 그날 일진으로 메뉴를 고른다. 같은 사람, 같은 날이면 어느 기기에서 열어도 결과가 같다.
window.PICK = (() => {
  const { MENUS, SAJU } = window;
  const FITS = ["딱 맞음", "무난", "양보"];

  // 그날의 기운이 다섯 기운에 주는 영향. 자기는 더하고, 낳아 주는 기운(목생화)은 반만 더하고, 누르는 기운(목극토)은 반만 뺀다.
  // 1.5는 결과가 한 기운에 쏠리지 않도록 test/pick.test.js로 보며 정한 값이다.
  const WEIGHT = 1.5;
  function dayEffect(days) {
    const effect = [0, 0, 0, 0, 0];
    for (const e of SAJU.dayPillar(days).elements) {
      effect[e] += WEIGHT;
      effect[(e + 1) % 5] += WEIGHT / 2;
      effect[(e + 2) % 5] -= WEIGHT / 2;
    }
    return effect;
  }

  // 사람마다 다섯 기운이 얼마나 모자란지. 가장 모자란 기운이 1, 가장 넉넉한 기운이 0
  function needOf(person, days) {
    const { counts } = SAJU.analyze(person.born, person.hour);
    const total = counts.reduce((a, b) => a + b);
    const effect = dayEffect(days);
    const levels = counts.map((n, e) => (n * 8) / total + effect[e]);
    const max = Math.max(...levels), min = Math.min(...levels);
    const need = levels.map((v) => (max - v) / (max - min || 1));
    // 똑같이 모자라면 오늘 더 눌린 기운, 그래도 같으면 앞의 기운
    const lacking = need.map((v, e) => [v, -effect[e], e]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[2] - b[2])[0][2];
    return { need, counts, levels, effect, lacking };
  }

  const scoreOf = (menu, need) => need[menu.main] * 0.7 + need[menu.sub] * 0.3;
  const fitOf = (menu, need) => { const s = scoreOf(menu, need); return s >= 0.75 ? 0 : s >= 0.5 ? 1 : 2; };

  function random(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, seed) {
    const next = random(seed), out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // 여름 메뉴는 11~3월에, 겨울 메뉴는 5~9월에 뺀다.
  function inSeason(menu, days) {
    const month = new Date(days * 864e5).getUTCMonth() + 1;
    return !(menu.season === "여름" && (month >= 11 || month <= 3)) && !(menu.season === "겨울" && month >= 5 && month <= 9);
  }

  // 한 기운의 메뉴 20개를 두 개씩 묶어 열흘 치 짝을 만든다. 짝마다 하나는 사철 메뉴라서 비는 날이 없다.
  const PAIRS = 10;
  function pairsOf(element, seed) {
    const all = shuffle(MENUS.filter((m) => m.main === element), `${seed}#${element}`);
    const always = all.filter((m) => !m.season);
    const rest = shuffle([...always.slice(PAIRS), ...all.filter((m) => m.season)], `${seed}##${element}`);
    return always.slice(0, PAIRS).map((m, i) => [m, rest[i]]);
  }

  // 하루에 한 짝씩 넘어가므로 열흘 안에는 같은 메뉴가 다시 나오지 않는다.
  // people: [{ born, hour }], turn: "다른 메뉴"를 누른 횟수
  function pick(people, days, turn = 0) {
    const states = people.map((p) => needOf(p, days));
    const seed = people.map((p) => `${p.born}/${p.hour ?? ""}`).sort().join(",");
    const solo = people.length === 1;
    const pairs = (solo ? [states[0].lacking] : [0, 1, 2, 3, 4]).map((e) => pairsOf(e, seed));
    // 모두의 평균에, 가장 안 맞는 사람의 점수를 반쯤 더한다. 한 사람만 크게 손해 보는 메뉴를 피하려는 것이다.
    const total = (menu) => {
      const scores = states.map((s) => scoreOf(menu, s.need));
      // 사람을 넣은 순서에 따라 소수점 끝자리가 달라지지 않게 반올림한다.
      return Math.round((scores.reduce((a, b) => a + b) / scores.length + Math.min(...scores) / 2) * 1e6);
    };
    const menusAt = (day) => {
      const list = pairs.flatMap((p) => p[day % PAIRS]).filter((m) => inSeason(m, days)).sort((a, b) => total(b) - total(a));
      // 혼자일 때는 열흘마다 짝의 순서를 바꾼다. 둘 다 모자란 기운을 채우는 메뉴라 어느 쪽이 먼저여도 된다.
      return solo ? (Math.floor(day / PAIRS) % 2 ? list.reverse() : list) : list.slice(0, 3);
    };
    // "다른 메뉴"는 엿새 뒤 짝부터 당겨 온다. 내일 나올 메뉴를 미리 쓰지 않으려는 것이다.
    const queue = [0, 6, 7, 8, 9, 5, 4, 3, 2, 1].flatMap((offset) => menusAt(days + offset));
    const menu = queue[turn % queue.length];
    return { menu, states, fits: states.map((s) => fitOf(menu, s.need)), candidates: solo ? MENUS.filter((m) => m.main === menu.main) : queue.slice(0, 9) };
  }

  return { FITS, pick, inSeason, shuffle, dayEffect };
})();
