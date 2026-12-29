(() => {
  const { SAJU, MENUS, PICK } = window;
  const $ = (id) => document.getElementById(id);
  const NAMES = SAJU.ELEMENTS;
  const TRAITS = ["신맛과 닭, 밀", "쓴맛과 양고기, 불", "단맛과 소고기", "매운맛과 쌀", "짠맛과 돼지고기, 콩"];
  const KEY = "lunch-palja";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- 저장: 이 브라우저 안에만 둔다. 저장이 막힌 브라우저에서도 한 번은 쓸 수 있게 한다.
  function load() {
    const blank = { me: null, meOff: null, people: [], tab: "solo", turns: {}, seen: {} };
    try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank; }
  }
  let data = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} }

  // ---- 날짜와 생일
  function today() {
    const now = new Date();
    return SAJU.solarToDays(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }
  let day = today();

  // 생일 글자를 날짜로 바꾼다. 못 바꾸면 이유를 돌려준다.
  function readBirth(text, cal) {
    const digits = text.replace(/\D/g, "");
    if (digits.length !== 8) return { error: "생년월일을 19900314처럼 숫자 8자리로 넣어 주세요." };
    const y = +digits.slice(0, 4), m = +digits.slice(4, 6), d = +digits.slice(6);
    if (y < SAJU.FIRST_YEAR) return { error: `${SAJU.FIRST_YEAR}년 이후 생일만 계산할 수 있습니다.` };
    const born = cal === "solar" ? SAJU.solarToDays(y, m, d) : SAJU.lunarToDays(y, m, d, cal === "leap");
    const label = { solar: "양력", lunar: "음력", leap: "음력 윤달" }[cal];
    if (born === null) return { error: `${label} ${y}년 ${m}월 ${d}일은 없는 날짜입니다. 숫자와 달력을 확인해 주세요.` };
    if (born > day) return { error: "아직 오지 않은 날짜입니다. 태어난 해를 확인해 주세요." };
    return { person: { digits, cal, born } };
  }

  // ---- 벽: 메뉴판을 걸고, 고른 것만 남기고 뒤집는다
  const strips = $("strips"), chosen = $("chosen");
  let timer = 0;

  function hang(first = []) {
    const width = strips.clientWidth, small = innerWidth <= 600;
    const cols = Math.min(Math.floor(width / (small ? 33 : 44)), 31);
    const season = MENUS.filter((m) => PICK.inSeason(m, day));
    const rest = PICK.shuffle(season.filter((m) => !first.includes(m)), `벽${day}`);
    const shown = PICK.shuffle([...first, ...rest].slice(0, cols * 3), `자리${day}`);
    strips.style.setProperty("--cols", Math.ceil(shown.length / 3));
    strips.replaceChildren(...shown.map((menu) => {
      const strip = document.createElement("div");
      strip.className = `strip e${menu.main}`;
      strip.textContent = menu.name;
      const room = strips.clientHeight / 3 - 34;
      strip.style.setProperty("--strip-font", `${Math.min(small ? 19 : 24, room / menu.name.length)}px`);
      strip.menu = menu;
      return strip;
    }));
    chosen.hidden = true;
  }

  // result가 없으면 전부 걸어 둔 채로 둔다. done은 메뉴가 정해지는 순간 불린다.
  function show(result, animate, done = () => {}) {
    clearTimeout(timer);
    if (!result) { hang(); return done(); }
    const { menu, candidates } = result;
    hang([menu, ...candidates.filter((m) => m !== menu && PICK.inSeason(m, day))]);
    const list = [...strips.children], moving = animate && !calm.matches;
    for (const strip of list) {
      if (candidates.includes(strip.menu) || strip.menu === menu) continue;
      if (moving) { strip.classList.add("turn"); strip.style.setProperty("--d", `${(Math.random() * 0.8).toFixed(2)}s`); }
      else strip.classList.add("off");
    }
    const finish = () => {
      const strip = list.find((s) => s.menu === menu);
      const from = strip.getBoundingClientRect();
      strip.classList.add("gone");
      chosen.className = `chosen e${menu.main}`;
      chosen.firstElementChild.textContent = menu.name;
      chosen.style.setProperty("--len", menu.name.length);
      chosen.hidden = false;
      if (moving) {
        const to = chosen.getBoundingClientRect();
        const x = from.x + from.width / 2 - to.x - to.width / 2, y = from.y + from.height / 2 - to.y - to.height / 2;
        chosen.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transform: "none" }],
          { duration: 520, easing: "cubic-bezier(.2, .9, .25, 1)" });
      }
      done();
    };
    if (moving) timer = setTimeout(finish, 1250); else finish();
  }

  // ---- 말 만들기
  const josa = (word, withFinal, without) => word + ((word.charCodeAt(word.length - 1) - 44032) % 28 ? withFinal : without);
  const ro = (word) => word + ([0, 8].includes((word.charCodeAt(word.length - 1) - 44032) % 28) ? "로" : "으로");
  const unique = (list) => [...new Set(list)];

  function dayWords() {
    const { name, elements } = SAJU.dayPillar(day);
    const strong = unique(elements).map((e) => NAMES[e]);
    return { name, elements, text: strong.length === 1 ? `${strong[0]} 기운이 아주 강한 날` : `${josa(strong[0], "과", "와")} ${strong[1]} 기운이 강한 날` };
  }

  function reasonOf({ counts, effect, lacking }) {
    const { name, elements, text } = dayWords();
    const word = NAMES[lacking], n = counts[lacking];
    const own = n === 0 ? `내 사주에는 ${josa(word, "이", "가")} 없고` : n === 1 ? `내 사주에 ${josa(word, "은", "는")} 한 글자뿐이고` : `내 사주에 ${josa(word, "은", "는")} ${n}글자 있지만`;
    const presser = elements.find((e) => (e + 2) % 5 === lacking);
    const now = effect[lacking] < 0 ? `오늘은 ${josa(NAMES[presser], "이", "가")} ${josa(word, "을", "를")} 누릅니다`
      : elements.includes(lacking) ? "오늘 조금 들어와도 여전히 가장 모자랍니다"
      : `오늘 일진에${n > 1 ? "는" : "도"} 들어 있지 않습니다`;
    return `오늘은 ${name}일, ${text}입니다. ${own} ${now}. 그래서 ${TRAITS[lacking]}의 기운인 ${josa(word, "을", "를")} 채웁니다.`;
  }

  function bowlsOf({ counts, levels, effect, lacking }) {
    return NAMES.map((name, e) => {
      const rice = Math.max(0, Math.min(levels[e], 6)) * 4.6;
      const mark = e === lacking ? "모자람" : effect[e] > 0 ? "오늘 더해짐" : effect[e] < 0 ? "오늘 눌림" : "그대로";
      return `<div class="bowl e${e}${e === lacking ? " low" : ""}">
        <svg viewBox="0 0 64 62" aria-hidden="true">
          ${e === lacking ? '<path d="M12 32C12 8 52 8 52 32" fill="none" stroke="#b92d20" stroke-width="1.6" stroke-dasharray="3 3"/>' : ""}
          ${rice ? `<path d="M10 32C10 ${32 - rice * 1.3} 54 ${32 - rice * 1.3} 54 32Z" fill="var(--c)" stroke="#1b211f" stroke-width="1.2"/>` : ""}
          <path d="M6 32H58C58 47 48 55 42 56H22C16 55 6 47 6 32Z" fill="#dfe5e3" stroke="#1b211f" stroke-width="1.4"/>
          <path d="M13 38C15 45 19 49 23 51" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
        </svg><b>${name}</b>${counts[e]}글자<small>${mark}</small></div>`;
    }).join("");
  }

  // ---- 화면
  // 같은 날 같은 사람으로 다시 열면 뒤집는 장면 없이 바로 보여 준다.
  function firstTime(kind, key) {
    const mark = `${day}|${key}`;
    if (data.seen[kind] === mark) return false;
    data.seen[kind] = mark;
    save();
    return true;
  }
  const turnOf = (kind, key) => (data.turns[kind]?.mark === `${day}|${key}` ? data.turns[kind].n : 0);
  function addTurn(kind, key) { data.turns[kind] = { mark: `${day}|${key}`, n: turnOf(kind, key) + 1 }; save(); }
  const keyOf = (people) => people.map((p) => `${p.born}/${p.hour ?? ""}`).sort().join();
  const setTitle = (menu) => { document.title = menu ? `오늘은 ${menu.name} | 점심 팔자` : "점심 팔자 | 사주로 정하는 오늘 점심 메뉴"; };

  let copyText = "";

  // 메뉴판이 뒤집히는 동안에는 자리만 잡아 두고 글은 비운다
  function busy(box, title) {
    box.classList.add("busy");
    title.textContent = "메뉴를 고르는 중";
  }

  function drawSolo({ editing = false } = {}) {
    const me = data.me, asking = !me || editing;
    $("soloForm").hidden = !asking;
    $("soloAnswer").hidden = true;
    if (asking) { setTitle(null); return show(null); }
    const key = keyOf([me]), result = PICK.pick([me], day, turnOf("solo", key));
    const { menu, states: [state] } = result;
    const animate = firstTime("solo", key);
    $("soloAnswer").hidden = false;
    if (animate) busy($("soloAnswer"), $("soloTitle"));
    show(result, animate, () => {
      $("soloAnswer").classList.remove("busy");
      $("soloTitle").textContent = `오늘 점심은 ${menu.name}`;
      $("soloReason").textContent = reasonOf(state);
      $("soloWhy").textContent = `${menu.name}: ${menu.why}`;
      $("bowls").innerHTML = bowlsOf(state);
      copyText = `오늘 점심은 ${menu.name}\n${josa(NAMES[state.lacking], "이", "가")} 모자란 날이라 ${ro(menu.why)} 채웁니다.`;
      setTitle(menu);
    });
  }

  // off는 빠지기로 한 날짜다. 다음 날이 되면 저절로 다시 들어온다.
  const crew = () => [...(data.me && data.meOff !== day ? [{ ...data.me, name: "나" }] : []), ...data.people.filter((p) => p.off !== day)];
  const COUNT = ["", "", "둘이서", "셋이서", "넷이서", "다섯이서", "여섯이서", "일곱이서", "여덟이서", "아홉이서", "열이서"];

  function drawPeople() {
    const row = (name, on, toggle, drop) => {
      const li = document.createElement("li");
      li.className = on ? "" : "out";
      const pick = document.createElement("button");
      pick.type = "button"; pick.textContent = name; pick.setAttribute("aria-pressed", on);
      pick.title = on ? "누르면 오늘은 빠집니다" : "누르면 오늘 같이 먹습니다";
      pick.onclick = toggle;
      li.append(pick);
      if (drop) {
        const x = document.createElement("button");
        x.type = "button"; x.className = "drop"; x.textContent = "삭제"; x.setAttribute("aria-label", `${name} 삭제`);
        x.onclick = drop;
        li.append(x);
      }
      return li;
    };
    // 목록을 새로 그려도 키보드로 누르던 자리를 잃지 않게 한다
    const refresh = () => {
      const at = [...$("people").querySelectorAll("button")].indexOf(document.activeElement);
      save(); drawTeam();
      const buttons = $("people").querySelectorAll("button");
      if (at >= 0) (buttons[Math.min(at, buttons.length - 1)] || $("teamName")).focus({ preventScroll: true });
    };
    $("crewHint").hidden = !data.people.length;
    $("people").replaceChildren(
      ...(data.me ? [row("나", data.meOff !== day, () => { data.meOff = data.meOff === day ? null : day; refresh(); })] : []),
      ...data.people.map((p, i) => row(p.name, p.off !== day, () => { p.off = p.off === day ? null : day; refresh(); }, () => { data.people.splice(i, 1); refresh(); })));
  }

  function drawTeam() {
    drawPeople();
    const people = crew(), ready = people.length >= 2;
    $("verdict").querySelector(".acts").hidden = !ready;
    if (!ready) {
      $("verdict").classList.remove("busy");
      $("fits").replaceChildren();
      $("yield").textContent = "";
      $("teamTitle").textContent = "다 같이 먹을 메뉴 하나를 골라 드립니다";
      $("teamWhy").textContent = people.length ? "한 명만 더 넣으면 됩니다." : "같이 먹을 사람을 두 명 이상 넣어 주세요.";
      setTitle(null);
      return show(null);
    }
    const key = keyOf(people), result = PICK.pick(people, day, turnOf("team", key));
    const { menu, states, fits } = result;
    const animate = firstTime("team", key);
    if (animate) busy($("verdict"), $("teamTitle"));
    show(result, animate, () => {
      $("verdict").classList.remove("busy");
      $("teamTitle").textContent = `${COUNT[people.length] || `${people.length}명이`} 먹을 점심은 ${menu.name}`;
      $("teamWhy").textContent = `${menu.name}: ${menu.why}`;
      $("fits").replaceChildren(...people.map((p, i) => {
        const li = document.createElement("li"), lack = states[i].lacking;
        li.className = `f${fits[i]}`;
        li.innerHTML = `<span></span><span><i class="e${lack}">${NAMES[lack]}</i> 모자람</span><span>${PICK.FITS[fits[i]]}</span>`;
        li.firstElementChild.textContent = p.name;
        return li;
      }));
      const gave = people.filter((_, i) => fits[i] === 2).map((p) => p.name);
      const line = gave.length && gave.length < people.length ? `오늘 양보한 사람: ${gave.join(", ")}. 커피는 양보한 사람이 고르면 공평합니다.` : "";
      $("yield").textContent = line;
      copyText = [`${COUNT[people.length] || `${people.length}명이`} 먹을 점심은 ${menu.name}`, people.map((p, i) => `${p.name} ${PICK.FITS[fits[i]]}`).join(", "), line].filter(Boolean).join("\n");
      setTitle(menu);
    });
  }

  function draw() {
    const team = data.tab === "team", now = new Date(day * 864e5);
    $("date").textContent = `${now.getUTCMonth() + 1}월 ${now.getUTCDate()}일 ${"일월화수목금토"[now.getUTCDay()]}요일, ${SAJU.dayPillar(day).name}일`;
    $("tabSolo").setAttribute("aria-pressed", !team);
    $("tabTeam").setAttribute("aria-pressed", team);
    $("solo").hidden = team;
    $("team").hidden = !team;
    if (team) drawTeam(); else { drawPeople(); drawSolo(); }
  }

  // ---- 누르는 것들
  for (const [label, value] of SAJU.HOURS) $("soloHour").add(new Option(label, value));

  $("tabSolo").onclick = () => { data.tab = "solo"; save(); draw(); };
  $("tabTeam").onclick = () => { data.tab = "team"; save(); draw(); };

  $("soloForm").onsubmit = (event) => {
    event.preventDefault();
    const { person, error } = readBirth($("soloBirth").value, $("soloCal").value);
    $("soloError").textContent = error || "";
    if (error) return $("soloBirth").focus();
    data.me = { ...person, hour: $("soloHour").value === "" ? null : +$("soloHour").value };
    save();
    document.activeElement?.blur();
    scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    drawSolo();
  };
  $("soloEdit").onclick = () => {
    $("soloBirth").value = data.me.digits;
    $("soloCal").value = data.me.cal;
    $("soloHour").value = data.me.hour ?? "";
    drawSolo({ editing: true });
    $("soloBirth").focus();
  };
  $("soloNext").onclick = () => { addTurn("solo", keyOf([data.me])); drawSolo(); };

  $("teamForm").onsubmit = (event) => {
    event.preventDefault();
    const name = $("teamName").value.trim();
    const { person, error } = readBirth($("teamBirth").value, $("teamCal").value);
    const problem = !name ? "이름을 넣어 주세요. 별명도 괜찮습니다." : error || (data.people.length >= 12 ? "열두 명까지 넣을 수 있습니다." : "");
    $("teamError").textContent = problem;
    if (problem) return $(name ? "teamBirth" : "teamName").focus();
    data.people = [...data.people, { ...person, hour: null, name, off: null }];
    save();
    $("teamForm").reset();
    $("teamName").focus({ preventScroll: true });
    drawTeam();
  };
  $("teamNext").onclick = () => { addTurn("team", keyOf(crew())); drawTeam(); };

  for (const id of ["soloCopy", "teamCopy"]) {
    $(id).onclick = async () => {
      const text = location.protocol === "https:" ? `${copyText}\n${location.origin}${location.pathname}` : copyText;
      try { await navigator.clipboard.writeText(text); $(id).textContent = "복사했습니다"; } catch { $(id).textContent = "복사하지 못했습니다"; }
      setTimeout(() => { $(id).textContent = "결과 복사"; }, 1800);
    };
  }

  // 한 번 더 눌러야 지운다
  let sure = 0;
  $("wipe").onclick = () => {
    if (!sure) {
      $("wipe").textContent = "한 번 더 누르면 지웁니다";
      sure = setTimeout(() => { sure = 0; $("wipe").textContent = "저장된 생일 모두 지우기"; }, 4000);
      return;
    }
    clearTimeout(sure); sure = 0;
    $("wipe").textContent = "저장된 생일 모두 지우기";
    try { localStorage.removeItem(KEY); } catch {}
    data = load();
    $("soloForm").reset(); $("teamForm").reset();
    draw();
    scrollTo(0, 0);
  };

  // 켜 둔 채로 날이 바뀌면 새 메뉴를 건다
  function checkDay() { if (today() !== day) { day = today(); draw(); } }
  setInterval(checkDay, 30000);
  document.addEventListener("visibilitychange", checkDay);

  // 다른 탭에서 바꾼 내용을 받아 온다. 안 그러면 오래 켜 둔 탭이 옛 내용으로 덮어쓴다. 보고 있던 화면은 그대로 둔다.
  addEventListener("storage", (event) => {
    if (event.key !== KEY && event.key !== null) return;
    const editing = data.tab === "solo" && data.me && !$("soloForm").hidden;
    data = { ...load(), tab: data.tab };
    if (!editing || !data.me) draw();
  });

  let lastWidth = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    if (data.tab === "solo" && !$("soloForm").hidden) hang(); else draw(); // 생일을 고치는 중이면 입력칸은 그대로 둔다
  });

  draw();
})();
