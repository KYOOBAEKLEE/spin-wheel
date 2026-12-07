// 돌림판 — 확인일 2026-12-07. 결과를 먼저 공정하게 뽑고, 그 칸에 멈추도록 돌린다.
// 각도: 12시 방향 0도, 시계 방향으로 증가. 포인터는 12시에 고정, 돌림판을 시계 방향으로 R도 돌린다.
function randInt(n, rnd) { // 0..n-1 균등. rnd: 0~2^32-1 정수(브라우저는 crypto). 나머지 치우침은 거절 표본으로 제거
  var lim = Math.floor(4294967296 / n) * n, x;
  do { x = rnd(); } while (x >= lim);
  return x % n;
}
function pickWeighted(w, rnd) { // 항목 i 확률 = w[i]/합계 (w는 양의 정수)
  var sum = w.reduce(function (a, b) { return a + b; }, 0), r = randInt(sum, rnd);
  for (var i = 0; i < w.length; i++) { if (r < w[i]) return i; r -= w[i]; }
}
function slices(w) { // 칸마다 [시작각, 끝각]
  var sum = w.reduce(function (a, b) { return a + b; }, 0), a = 0;
  return w.map(function (x) { var s = a; a += 360 * x / sum; return [s, a]; });
}
function stopAt(i, w, rnd, from, turns) { // i번 칸 안(가장자리 10% 제외) 무작위 지점이 포인터 아래 오도록 from보다 turns바퀴 이상 더 돈 회전각
  var s = slices(w)[i], m = (s[1] - s[0]) * 0.1, pos = s[0] + m + (s[1] - s[0] - 2 * m) * (rnd() / 4294967296);
  var target = (360 - pos) % 360, base = from + turns * 360;
  return base + ((target - base) % 360 + 360) % 360;
}
function under(R, w) { // 회전각 R일 때 포인터 아래 칸
  var a = ((-R) % 360 + 360) % 360, sl = slices(w);
  for (var i = 0; i < sl.length; i++) if (a >= sl[i][0] && a < sl[i][1]) return i;
  return sl.length - 1;
}
function randomNumbers(min, max, count, unique, rnd) { // min~max 정수 count개. unique면 부분 피셔–예이츠
  var span = max - min + 1, out = [];
  if (!(span >= 1) || count < 1) throw new Error('범위나 개수가 잘못됐습니다');
  if (unique && count > span) throw new Error('중복 없이 뽑으려면 개수가 범위(' + span + '개) 이하여야 합니다');
  if (!unique) { for (var k = 0; k < count; k++) out.push(min + randInt(span, rnd)); return out; }
  var swap = {}; // 큰 범위도 메모리 없이: 바꾼 자리만 기록
  for (var j = 0; j < count; j++) {
    var t = j + randInt(span - j, rnd), vt = t in swap ? swap[t] : t, vj = j in swap ? swap[j] : j;
    swap[t] = vj; out.push(min + vt);
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { randInt: randInt, pickWeighted: pickWeighted, slices: slices, stopAt: stopAt, under: under, randomNumbers: randomNumbers };

// 검증: node wheel.js
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert');
  var seed = 2026, rnd = function () { var z = (seed = (seed + 0x6D2B79F5) | 0); z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return (z ^ (z >>> 14)) >>> 0; }; // 시험용 mulberry32
  var R = 0;
  for (var t = 0; t < 10000; t++) { // 멈춘 자리 = 뽑은 칸, 회전은 항상 앞으로 5바퀴 이상
    var n = 2 + randInt(29, rnd), w = []; for (var k = 0; k < n; k++) w.push(1 + randInt(10, rnd));
    var i = pickWeighted(w, rnd), R2 = stopAt(i, w, rnd, R, 5);
    a.strictEqual(under(R2, w), i); a.ok(R2 - R >= 1800 && R2 - R < 2160); R = R2 % 360;
  }
  var c = [0, 0, 0]; for (t = 0; t < 60000; t++) c[pickWeighted([1, 2, 3], rnd)]++;
  [10000, 20000, 30000].forEach(function (e, j) { a.ok(Math.abs(c[j] - e) < e * 0.03, c.join()); });
  var c8 = [0, 0, 0, 0, 0, 0, 0, 0]; for (t = 0; t < 80000; t++) c8[under(stopAt(pickWeighted([1, 1, 1, 1, 1, 1, 1, 1], rnd), [1, 1, 1, 1, 1, 1, 1, 1], rnd, 0, 5), [1, 1, 1, 1, 1, 1, 1, 1])]++;
  c8.forEach(function (x) { a.ok(Math.abs(x - 10000) < 400, c8.join()); });
  a.deepStrictEqual(slices([1, 3]), [[0, 90], [90, 360]]);
  a.strictEqual(under(0, [1, 3]), 0); a.strictEqual(under(-45, [1, 3]), 0); a.strictEqual(under(45, [1, 3]), 1); // 시계 방향 45도 돌리면 포인터 아래는 315도 = 2번 칸
  for (t = 0; t < 2000; t++) { var l = randomNumbers(1, 45, 6, true, rnd); a.strictEqual(new Set(l).size, 6); l.forEach(function (x) { a.ok(x >= 1 && x <= 45 && x === Math.floor(x)); }); }
  a.deepStrictEqual(randomNumbers(1, 5, 5, true, rnd).sort(), [1, 2, 3, 4, 5]);
  a.throws(function () { randomNumbers(1, 5, 6, true, rnd); });
  var big = randomNumbers(1, 1e9, 1000, true, rnd); a.strictEqual(new Set(big).size, 1000);
  var f = [0, 0, 0, 0]; for (t = 0; t < 40000; t++) f[randomNumbers(1, 4, 1, true, rnd)[0] - 1]++; f.forEach(function (x) { a.ok(Math.abs(x - 10000) < 400, f.join()); });
  console.log('ok', c.join(), c8.join());
}
