// node test/pick.test.js : 하루 결과가 고르게 나오는지, 며칠 안에 같은 메뉴가 겹치지 않는지 본다.
const assert = require("node:assert");
global.window = {};
require("../saju.js"); require("../menu.js"); require("../pick.js");
const { SAJU, MENUS, PICK } = window;

assert.equal(MENUS.length, 100);
assert.equal(new Set(MENUS.map((m) => m.name)).size, 100);
assert.equal(SAJU.dayPillar(SAJU.solarToDays(2000, 1, 1)).name, "무오"); // 만세력으로 알려진 날
assert.equal(SAJU.dayPillar(SAJU.solarToDays(1970, 1, 1)).name, "신사");

const start = SAJU.solarToDays(2026, 12, 29);
const next = PICK.shuffle([...Array(18000).keys()], "사람").map((d) => SAJU.solarToDays(1960, 1, 1) + d);
const person = (i) => ({ born: next[i], hour: i % 3 ? null : SAJU.HOURS[i % 13][1] });

const mains = [0, 0, 0, 0, 0], sameMain = [], gaps = [], names = new Set();
for (let i = 0; i < 400; i++) {
  const p = person(i), last = new Map(), days = {};
  for (let d = 0; d < 365; d++) {
    const { menu, states } = PICK.pick([p], start + d);
    assert.equal(menu.main, states[0].lacking);
    assert.ok(PICK.inSeason(menu, start + d));
    mains[menu.main]++; names.add(menu.name); days[menu.main] = (days[menu.main] || 0) + 1;
    if (last.has(menu.name)) gaps.push(d - last.get(menu.name));
    last.set(menu.name, d);
  }
  sameMain.push(Math.max(...Object.values(days)) / 365);
}
console.log("기운별 날수", mains.map((n) => ((n / (400 * 365)) * 100).toFixed(0) + "%").join(" "), "| 나온 메뉴", names.size);
console.log("한 기운에 쏠린 정도 평균", (sameMain.reduce((a, b) => a + b) / 400).toFixed(2), "최대", Math.max(...sameMain).toFixed(2));
gaps.sort((a, b) => a - b);
console.log("같은 메뉴가 다시 나오기까지 최소", gaps[0], "일, 하위 1%", gaps[Math.floor(gaps.length / 100)], "일, 중간", gaps[gaps.length >> 1], "일");
assert.ok(gaps[0] >= 10);

// "다른 메뉴"를 계속 눌러도 한 바퀴 안에서는 겹치지 않는다
for (let i = 0; i < 200; i++) {
  const solo = Array.from({ length: 14 }, (_, t) => PICK.pick([person(i)], start + i, t).menu.name);
  assert.equal(new Set(solo).size, 14, solo.join());
  assert.ok(!solo.slice(0, 4).includes(PICK.pick([person(i)], start + i + 1).menu.name), "내일 메뉴를 미리 씀");
}

// 같이 먹기: 순서를 바꿔 넣어도 결과가 같고, 양보하는 사람이 너무 많지 않다
for (const size of [2, 3, 4, 6]) {
  const fits = [0, 0, 0]; let worst = 0, repeat = 0, before = "";
  for (let i = 0; i < 1500; i++) {
    const team = Array.from({ length: size }, (_, k) => person(i * 7 + k * 131));
    const a = PICK.pick(team, start + i), b = PICK.pick([...team].reverse(), start + i);
    assert.equal(a.menu.name, b.menu.name);
    a.fits.forEach((f) => fits[f]++);
    worst += a.fits.every((f) => f === 2);
    const fixed = PICK.pick(Array.from({ length: size }, (_, k) => person(k)), start + i).menu.name;
    repeat += fixed === before; before = fixed;
  }
  assert.ok(worst <= 2, "모두가 양보하는 날이 많음");
  assert.equal(repeat, 0, "이틀 연속 같은 메뉴");
  console.log(`${size}명:`, PICK.FITS.map((name, f) => `${name} ${((fits[f] / (1500 * size)) * 100).toFixed(0)}%`).join(", "));
}
console.log("통과");
