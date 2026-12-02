import { test } from "node:test";
import assert from "node:assert/strict";
import { entries, encode, decode, timeline } from "../public/core.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`);

test("идентификаторы уникальны, коды состоят из точек и тире", () => {
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  assert.ok(entries.every(e => /^[.-]+$/.test(e.code)));
  assert.equal(entries.filter(e => e.group === "ru").length, 33);
  assert.equal(entries.filter(e => e.group === "en").length, 26);
});

test("латиница, кириллица и цифры соответствуют проверочным таблицам", () => {
  // Independent order: group by signal length instead of alphabetical order.
  const tree = ["ET", "IANM", "SURWDKGO", "HVF*L*PJBXCYZQ**"];
  for (const [depth, row] of tree.entries()) {
    for (let index = 0; index < row.length; index++) {
      if (row[index] === "*") continue;
      const code = index.toString(2).padStart(depth + 1, "0").replace(/0/g, ".").replace(/1/g, "-");
      assert.equal(encode(row[index]), code);
    }
  }
  const equivalents = "АБЦДЕФГХИЙКЛМНОПЩРСТУЖВЬЫЗ";
  assert.equal(encode(equivalents), encode("ABCDEFGHIJKLMNOPQRSTUVWXYZ"));
  assert.equal(encode("ЧШЭЮЯ"), "---. ---- ..-.. ..-- .-.-");
  assert.equal(encode("0123456789"), "----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.");
});

test("строки, слова и регистр, пример ПРИВЕТ", () => {
  assert.equal(encode("Привет"), ".--. .-. .. .-- . -");
  const text = "СВЯЗЬ 2026?\n\nПРИЁМ.";
  assert.equal(decode(encode(text), "ru"), "СВЯЗЬ 2026?\n\nПРИЕМ.");
  assert.equal(decode(encode("I'll send @ 5.\n\nHi!"), "en"), "I'LL SEND @ 5.\n\nHI�");
  assert.equal(decode(" ·—/ —··· ", "en"), "A B");
  assert.equal(decode(" ·—/ —··· ", "ru"), "А Б");
});

test("пунктуация МСЭ, кириллические исключения и неоднозначные сигналы", () => {
  assert.equal(encode(".,:?'-/()\"=+@×"), ".-.-.- --..-- ---... ..--.. .----. -....- -..-. -.--. -.--.- .-..-. -...- .-.-. .--.-. -..-");
  for (const entry of entries.filter(e => ["ru", "en", "num", "punct"].includes(e.group))) {
    const lang = entry.group === "ru" ? "ru" : "en";
    assert.equal(decode(encode(entry.char), lang), entry.alias ?? (entry.char === "×" ? "X" : entry.char));
  }
  assert.equal(encode("⟨SOS⟩ <SK> SOS"), "...---... / ...-.- / ... --- ...");
  assert.equal(decode("...---... / ...-.- / -.- / .-.-.", "en"), "⟨SOS⟩ ⟨SK⟩ K +");
});

test("неизвестный ввод виден в тексте и пропускается при озвучивании", () => {
  assert.equal(encode("A🛰B"), ".- � -...");
  assert.equal(decode(".- 123 -...", "en"), "A�B");
  assert.deepEqual(timeline("? 🚀", 15), {events: [], duration: 0});
  const {events} = timeline(". � / -", 15);
  assert.deepEqual(events.map(e => e.letter), [0, 2]);
  near(events[1].start - events[0].end, 7 * 0.08);
});

test("ITU 1/3/7, начало и конец без тишины, шкала для подсветки", () => {
  const {events, duration} = timeline(".- / - .", 15);
  const expected = [[0, 1, 0, 0], [2, 5, 0, 1], [12, 15, 1, 0], [18, 19, 2, 0]];
  events.forEach((e, i) => {
    near(e.start, expected[i][0] * 0.08);
    near(e.end, expected[i][1] * 0.08);
    assert.deepEqual([e.letter, e.element], expected[i].slice(2));
  });
  near(duration, 19 * 0.08);
  assert.deepEqual(timeline(".\n\n-", 15), timeline("./-", 15));
});

test("скорость PARIS и Farnsworth по двум соседним словам", () => {
  for (const wpm of [5, 10, 15, 20, 25, 30, 40]) {
    for (const effective of [5, wpm]) {
      const {events} = timeline(encode("PARIS PARIS"), wpm, effective);
      near(events.find(e => e.letter === 5).start, 60 / effective);
      near(events[0].end, 1.2 / wpm);
      near(events[1].start - events[0].end, 1.2 / wpm);
      near(events[1].end - events[1].start, 3 * 1.2 / wpm);
    }
  }
  assert.deepEqual(timeline(". -", 15, 40), timeline(". -", 15));
});
