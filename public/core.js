// International letters (ITU-R M.1677-1) and the Russian radiotelegraph table.
// The project bibliography describes ambiguous codes and transcription choices.
const english = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.",
  H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.",
  O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-",
  V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--.."
};
const russian = {
  А: ".-", Б: "-...", В: ".--", Г: "--.", Д: "-..", Е: ".", Ё: ".",
  Ж: "...-", З: "--..", И: "..", Й: ".---", К: "-.-", Л: ".-..",
  М: "--", Н: "-.", О: "---", П: ".--.", Р: ".-.", С: "...", Т: "-",
  У: "..-", Ф: "..-.", Х: "....", Ц: "-.-.", Ч: "---.", Ш: "----",
  Щ: "--.-", Ъ: "-..-", Ы: "-.--", Ь: "-..-", Э: "..-..", Ю: "..--", Я: ".-.-"
};
const digits = {
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----."
};
const punctuation = {
  ".": ".-.-.-", ",": "--..--", ":": "---...", "?": "..--..",
  "'": ".----.", "-": "-....-", "/": "-..-.", "(": "-.--.", ")": "-.--.-",
  '"': ".-..-.", "=": "-...-", "+": ".-.-.", "@": ".--.-.", "×": "-..-"
};
const punctuationNames = {
  ".": "Точка", ",": "Запятая", ":": "Двоеточие", "?": "Вопросительный знак",
  "'": "Апостроф", "-": "Дефис", "/": "Дробная черта", "(": "Открывающая скобка",
  ")": "Закрывающая скобка", '"': "Кавычки", "=": "Знак раздела", "+": "Плюс",
  "@": "Коммерческое at", "×": "Умножение"
};
const signals = {
  SN: "...-.", HH: "........", K: "-.-", AS: ".-...", SK: "...-.-",
  KA: "-.-.-", AR: ".-.-.", SOS: "...---..."
};
const signalNames = {
  SN: "Понято", HH: "Ошибка", K: "Приглашение к передаче", AS: "Подождите",
  SK: "Конец работы", KA: "Начало передачи", AR: "Конец передачи", SOS: "Сигнал бедствия"
};
function makeEntries(group, table) {
  return Object.entries(table).map(([char, code]) => {
    const id = group + "-" + [...char].map(c => c.codePointAt(0).toString(16)).join("-");
    const entry = { id, char, code, group };
    if (group === "signal") {
      entry.name = signalNames[char];
      entry.note = "Элементы передаются слитно. В тексте введите ⟨" + char + "⟩.";
      if (char === "K") entry.note += " Совпадает с буквой K / К.";
      if (char === "AR") entry.note += " Совпадает со знаком плюс.";
    }
    if (group === "punct") {
      entry.name = punctuationNames[char];
      entry.note = "Международная пунктуация МСЭ.";
      if (char === "×") entry.note += " При декодировании читается как X или Ь.";
      if (char === "+") entry.note += " Тот же сигнал используется для ⟨AR⟩.";
    }
    if (char === "Ё" || char === "Ъ") {
      entry.alias = char === "Ё" ? "Е" : "Ь";
      entry.note = "Отдельного знака в учебной таблице СПбГУ ГА нет. Здесь передаётся и расшифровывается как " + entry.alias + ".";
    }
    return entry;
  });
}
export const entries = [
  ...makeEntries("ru", russian), ...makeEntries("en", english),
  ...makeEntries("num", digits), ...makeEntries("punct", punctuation),
  ...makeEntries("signal", signals)
];

const encodeMap = new Map(entries.filter(e => e.group !== "signal").map(e => [e.char, e.code]));
const decodeMaps = {};
for (const language of ["en", "ru"]) {
  const map = new Map(Object.entries(signals).map(([name, code]) => [code, "⟨" + name + "⟩"]));
  for (const entry of entries) {
    if (["punct", "num", language].includes(entry.group) && !entry.alias && entry.char !== "×") {
      map.set(entry.code, entry.char);
    }
  }
  decodeMaps[language] = map;
}

function normalizeText(text) {
  return String(text ?? "").normalize("NFC").toUpperCase()
    .replace(/\r\n?/g, "\n").replace(/[‘’]/g, "'").replace(/[«»“”]/g, '"')
    .replace(/[–—−]/g, "-");
}

export function encode(text) {
  return normalizeText(text).split("\n").map(line => {
    const words = line.trim().split(/\s+/).filter(Boolean);
    return words.map(word => {
      const characters = word.match(/⟨[A-Z]+⟩|<[A-Z]+>|./gu) || [];
      return characters.map(char => {
        if (char.length > 1 && (char.startsWith("⟨") || char.startsWith("<"))) {
          return signals[char.slice(1, -1)] ?? "�";
        }
        return encodeMap.get(char) ?? "�";
      }).join(" ");
    }).join(" / ");
  }).join("\n");
}

export function normalizeCode(input) {
  return String(input ?? "").replace(/\r\n?/g, "\n")
    .replace(/[·•∙]/g, ".").replace(/[‐‑–—−]/g, "-");
}

export function decode(input, language = "ru") {
  const map = language === "en" ? decodeMaps.en : decodeMaps.ru;
  return normalizeCode(input).split("\n").map(line =>
    line.split("/").map(word => word.trim()).filter(Boolean).map(word =>
      word.split(/\s+/).map(code => map.get(code) ?? "�").join("")
    ).join(" ")
  ).join("\n");
}

function speed(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(40, Math.max(5, n)) : fallback;
}

// All offsets are seconds from playback start. No trailing interword silence.
export function timeline(input, wpm = 15, effective = wpm) {
  const characterSpeed = speed(wpm, 15);
  const effectiveSpeed = Math.min(characterSpeed, speed(effective, characterSpeed));
  const dot = 1.2 / characterSpeed;
  // PARIS plus a word gap totals 31 fixed units and 19 adjustable units.
  const spacing = (60 / effectiveSpeed - 31 * dot) / 19;
  const events = [];
  let time = 0;
  let letter = 0;
  let wordGap = false;
  const tokens = normalizeCode(input).match(/[^\s/]+|[\/\n]/g) || [];
  for (const token of tokens) {
    if (token === "/" || token === "\n") {
      wordGap = true;
      continue;
    }
    if (/^[.-]+$/.test(token)) {
      if (events.length) time += (wordGap ? 7 : 3) * spacing;
      for (let element = 0; element < token.length; element++) {
        if (element) time += dot;
        const start = time;
        time += (token[element] === "." ? 1 : 3) * dot;
        events.push({ start, end: time, letter, element });
      }
      wordGap = false;
    }
    letter++;
  }
  return { events, duration: time };
}
