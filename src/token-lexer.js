/**
 * JS ↔ Scheme 토큰 렉서 & 매칭 유틸리티
 *
 * 사용법:
 *   const result = buildExample("재귀 — Factorial", jsCode, schemeCode);
 *   // result = { title, js: [...tokens], scheme: [...tokens] }
 *
 * 공통 토큰은 같은 id를 공유하고,
 * 언어 고유 토큰은 "js:" / "sch:" 프리픽스가 붙습니다.
 */

// ── Token Types ──

const JS_KEYWORDS = new Set([
  "const", "let", "var", "function", "return", "if", "else",
  "while", "for", "do", "switch", "case", "break", "continue",
  "new", "this", "class", "extends", "super", "import", "export",
  "default", "from", "of", "in", "typeof", "instanceof", "void",
  "null", "undefined", "true", "false", "throw", "try", "catch",
  "finally", "async", "await", "yield", "delete",
]);

// => 는 키워드로 취급 (arrow function)
const JS_KEYWORD_SYMBOLS = new Set(["=>"]);

const SCHEME_KEYWORDS = new Set([
  "define", "lambda", "λ", "if", "cond", "else", "let", "let*",
  "letrec", "letrec*", "begin", "and", "or", "not", "quote",
  "set!", "do", "when", "unless", "case", "define-syntax",
  "syntax-rules", "delay", "force", "call-with-current-continuation",
  "call/cc", "values", "apply", "map", "filter", "fold", "for-each",
  "display", "newline", "cons", "car", "cdr", "list", "append",
  "null?", "pair?", "equal?", "eq?", "eqv?", "zero?", "positive?",
  "negative?", "even?", "odd?", "number?", "string?", "boolean?",
  "symbol?", "procedure?", "char?", "vector?",
]);

const OPERATORS = new Set([
  "+", "-", "*", "/", "%", "**",
  "=", "==", "===", "!=", "!==",
  "<", ">", "<=", ">=",
  "&&", "||", "!",
  "&", "|", "^", "~", "<<", ">>", ">>>",
  "?", ":",
  "+=", "-=", "*=", "/=", "%=",
]);

// ── Lexer Core ──

function isDigit(ch) { return ch >= "0" && ch <= "9"; }
function isAlpha(ch) { return /[a-zA-Z_$]/.test(ch); }
function isSchemeIdChar(ch) { return /[a-zA-Z0-9_!?\-+*/.<>=]/.test(ch); }
function isOperatorChar(ch) { return "+-*/%=<>!&|^~?:".includes(ch); }

/**
 * 공통 렉서 엔진.
 * lang: "js" | "scheme"
 */
function lex(code, lang) {
  const tokens = [];
  let i = 0;

  const isScheme = lang === "scheme";
  const keywords = isScheme ? SCHEME_KEYWORDS : JS_KEYWORDS;

  function peek(offset = 0) { return code[i + offset]; }
  function advance() { return code[i++]; }

  function readWhile(pred) {
    let s = "";
    while (i < code.length && pred(code[i])) s += advance();
    return s;
  }

  function pushToken(text, type) {
    tokens.push({ text, type });
  }

  while (i < code.length) {
    const ch = peek();

    // ── Whitespace / newlines → sp 토큰 ──
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      const ws = readWhile((c) => c === " " || c === "\t" || c === "\n" || c === "\r");
      pushToken(ws, "sp");
      continue;
    }

    // ── Strings ──
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = advance();
      let s = quote;
      while (i < code.length && peek() !== quote) {
        if (peek() === "\\") s += advance(); // escape
        s += advance();
      }
      if (i < code.length) s += advance(); // closing quote
      pushToken(s, "string");
      continue;
    }

    // ── Numbers ──
    if (isDigit(ch) || (ch === "." && i + 1 < code.length && isDigit(peek(1)))) {
      const num = readWhile((c) => isDigit(c) || c === ".");
      pushToken(num, "number");
      continue;
    }

    // ── Scheme identifiers (wider char set) ──
    if (isScheme && (isAlpha(ch) || "!?-+*/<>=".includes(ch))) {
      // Scheme에서 +, -, *, / 등이 단독이면 operator, 이름의 일부면 identifier
      const start = i;
      const word = readWhile(isSchemeIdChar);

      // 단독 연산자 체크
      if (OPERATORS.has(word) && word.length <= 2) {
        pushToken(word, "operator");
      } else if (keywords.has(word)) {
        pushToken(word, "keyword");
      } else {
        pushToken(word, "identifier");
      }
      continue;
    }

    // ── JS identifiers ──
    if (!isScheme && (isAlpha(ch) || ch === "$")) {
      const word = readWhile((c) => isAlpha(c) || isDigit(c) || c === "$");
      if (keywords.has(word)) {
        pushToken(word, "keyword");
      } else {
        pushToken(word, "identifier");
      }
      continue;
    }

    // ── Operators (multi-char) ──
    if (isOperatorChar(ch)) {
      // Greedy: try 3-char, 2-char, 1-char
      const three = code.slice(i, i + 3);
      const two = code.slice(i, i + 2);

      if (!isScheme && JS_KEYWORD_SYMBOLS.has(two)) {
        i += 2;
        pushToken(two, "keyword");
        continue;
      }
      if (OPERATORS.has(three)) {
        i += 3;
        pushToken(three, "operator");
        continue;
      }
      if (OPERATORS.has(two)) {
        i += 2;
        pushToken(two, "operator");
        continue;
      }
      if (OPERATORS.has(ch)) {
        advance();
        pushToken(ch, "operator");
        continue;
      }
    }

    // ── Punctuation: (){}[];,. ──
    if ("(){}[];,.".includes(ch)) {
      advance();
      pushToken(ch, "punctuation");
      continue;
    }

    // ── Scheme: #t, #f, #\char ──
    if (isScheme && ch === "#") {
      if (peek(1) === "t" || peek(1) === "f") {
        advance(); advance();
        pushToken(ch + code[i - 1], "keyword");
        continue;
      }
    }

    // ── Fallback: single char ──
    advance();
    pushToken(ch, "punctuation");
  }

  return tokens;
}

function lexJS(code) { return lex(code, "js"); }
function lexScheme(code) { return lex(code, "scheme"); }


// ── Function Detection Heuristic ──

/**
 * 렉싱 결과에서 함수명 토큰의 type을 "function"으로 보정.
 *
 * JS 패턴:
 *   - `const NAME =` (arrow function 정의)
 *   - `NAME(` (호출)
 *   - `function NAME`
 *
 * Scheme 패턴:
 *   - `(define (NAME` (함수 정의)
 *   - `(NAME ` 또는 `(NAME)` (operator position = 함수 호출)
 */
function markFunctions(tokens, lang) {
  const nonSp = tokens.filter((t) => t.type !== "sp");

  for (let i = 0; i < nonSp.length; i++) {
    const t = nonSp[i];
    if (t.type !== "identifier") continue;

    if (lang === "js") {
      const prev = nonSp[i - 1];
      const next = nonSp[i + 1];

      // const NAME = ... =>
      if (prev && prev.text === "const" || prev && prev.text === "let" || prev && prev.text === "var") {
        if (next && next.text === "=") {
          t.type = "function";
          continue;
        }
      }
      // function NAME
      if (prev && prev.text === "function") {
        t.type = "function";
        continue;
      }
      // NAME( → 함수 호출
      if (next && next.text === "(") {
        t.type = "function";
        continue;
      }
      // .NAME( → 메서드 호출
      if (prev && prev.text === "." && next && next.text === "(") {
        t.type = "function";
        continue;
      }
    }

    if (lang === "scheme") {
      const prev = nonSp[i - 1];
      const prev2 = nonSp[i - 2];

      // (define (NAME ...
      if (prev && prev.text === "(" && prev2 && prev2.text === "define") {
        t.type = "function";
        continue;
      }
      // (NAME → operator position (함수 호출)
      if (prev && prev.text === "(") {
        // define, lambda 등 키워드 바로 뒤가 아닌 경우만
        const prev2Type = prev2 ? prev2.type : null;
        if (prev2Type !== "keyword" || prev2.text === "(" || prev2.text === ")") {
          t.type = "function";
          continue;
        }
      }
    }
  }

  return tokens;
}


// ── Token Matching ──

/**
 * JS 토큰과 Scheme 토큰 간 공통 토큰을 매칭.
 *
 * 매칭 기준:
 *   1. text가 동일
 *   2. type이 동일 (또는 호환 — identifier/function 간 허용)
 *
 * 같은 text가 여러 번 나올 수 있으므로 순서 기반으로 매칭.
 * (JS에서 n이 3번, Scheme에서 n이 3번이면 순서대로 1:1 매칭)
 */
function matchTokens(jsTokens, schTokens) {
  // sp 토큰 제외
  const jsNonSp = jsTokens.filter((t) => t.type !== "sp");
  const schNonSp = schTokens.filter((t) => t.type !== "sp");

  function isCompatType(a, b) {
    if (a === b) return true;
    const compat = new Set(["identifier", "function"]);
    return compat.has(a) && compat.has(b);
  }

  // 각 (text, type) 조합별로 Scheme 쪽 인덱스 큐를 만든다
  const schQueues = new Map(); // key: "text|type" → [indices...]
  for (let i = 0; i < schNonSp.length; i++) {
    const t = schNonSp[i];
    // function/identifier 호환을 위해 normalized type 사용
    const normType = (t.type === "function" || t.type === "identifier") ? "id_or_fn" : t.type;
    const key = `${t.text}|${normType}`;
    if (!schQueues.has(key)) schQueues.set(key, []);
    schQueues.get(key).push(i);
  }

  const jsMatched = new Map();   // jsIdx → sharedId
  const schMatched = new Map();  // schIdx → sharedId
  let idCounter = 0;

  function makeId(text) {
    idCounter++;
    // 읽기 좋은 id 생성
    const clean = text.replace(/[^a-zA-Z0-9]/g, "_").replace(/^_+|_+$/g, "");
    return clean ? `${clean}_${idCounter}` : `tok_${idCounter}`;
  }

  for (let ji = 0; ji < jsNonSp.length; ji++) {
    const jt = jsNonSp[ji];
    const normType = (jt.type === "function" || jt.type === "identifier") ? "id_or_fn" : jt.type;
    const key = `${jt.text}|${normType}`;

    const queue = schQueues.get(key);
    if (queue && queue.length > 0) {
      const si = queue.shift(); // 순서대로 소비
      const sharedId = makeId(jt.text);
      jsMatched.set(ji, sharedId);
      schMatched.set(si, sharedId);
    }
  }

  // ID 부여
  let jsUniqueCounter = 0;
  let schUniqueCounter = 0;

  const jsResult = [];
  let jsNonSpIdx = 0;
  for (const t of jsTokens) {
    if (t.type === "sp") {
      jsUniqueCounter++;
      jsResult.push({ id: `js:sp${jsUniqueCounter}`, text: t.text, type: "sp" });
    } else {
      const matchedId = jsMatched.get(jsNonSpIdx);
      if (matchedId) {
        jsResult.push({ id: matchedId, text: t.text, type: t.type });
      } else {
        jsUniqueCounter++;
        const clean = t.text.replace(/[^a-zA-Z0-9]/g, "_").replace(/^_+|_+$/g, "") || "sym";
        jsResult.push({ id: `js:${clean}_${jsUniqueCounter}`, text: t.text, type: t.type });
      }
      jsNonSpIdx++;
    }
  }

  const schResult = [];
  let schNonSpIdx = 0;
  for (const t of schTokens) {
    if (t.type === "sp") {
      schUniqueCounter++;
      schResult.push({ id: `sch:sp${schUniqueCounter}`, text: t.text, type: "sp" });
    } else {
      const matchedId = schMatched.get(schNonSpIdx);
      if (matchedId) {
        schResult.push({ id: matchedId, text: t.text, type: t.type });
      } else {
        schUniqueCounter++;
        const clean = t.text.replace(/[^a-zA-Z0-9]/g, "_").replace(/^_+|_+$/g, "") || "sym";
        schResult.push({ id: `sch:${clean}_${schUniqueCounter}`, text: t.text, type: t.type });
      }
      schNonSpIdx++;
    }
  }

  return { js: jsResult, scheme: schResult };
}


// ── Public API ──

/**
 * JS 코드와 Scheme 코드를 받아 EXAMPLES 항목 하나를 생성.
 *
 * @param {string} title   - 예제 제목
 * @param {string} jsCode  - JavaScript 소스
 * @param {string} schCode - Scheme 소스
 * @returns {{ title: string, js: Token[], scheme: Token[] }}
 */
function buildExample(title, jsCode, schCode) {
  let jsTokens = lexJS(jsCode);
  let schTokens = lexScheme(schCode);

  jsTokens = markFunctions(jsTokens, "js");
  schTokens = markFunctions(schTokens, "scheme");

  const { js, scheme } = matchTokens(jsTokens, schTokens);
  return { title, js, scheme };
}

/**
 * 디버깅용: 토큰 배열을 읽기 좋게 출력
 */
function prettyPrint(tokens) {
  return tokens
    .filter((t) => t.type !== "sp")
    .map((t) => `${t.id.padEnd(20)} ${t.type.padEnd(12)} ${JSON.stringify(t.text)}`)
    .join("\n");
}

/**
 * EXAMPLES 배열에 바로 넣을 수 있는 JSON 문자열 생성
 */
function toExampleJSON(title, jsCode, schCode) {
  const example = buildExample(title, jsCode, schCode);
  return JSON.stringify(example, null, 2);
}


// ── Demo / Test ──

// 테스트 실행
const jsCode = `const factorial = n =>
  n <= 1 ? 1 : n * factorial(n - 1)`;

const schCode = `(define (factorial n)
  (if (<= n 1)
      1
      (* n (factorial (- n 1)))))`;

const result = buildExample("재귀 — Factorial", jsCode, schCode);

console.log("=== JS Tokens ===");
console.log(prettyPrint(result.js));
console.log("\n=== Scheme Tokens ===");
console.log(prettyPrint(result.scheme));

// 공통 토큰 확인
const jsIds = new Set(result.js.filter(t => t.type !== "sp").map(t => t.id));
const schIds = new Set(result.scheme.filter(t => t.type !== "sp").map(t => t.id));
const common = [...jsIds].filter(id => schIds.has(id));
console.log(`\n=== Common Tokens (${common.length}) ===`);
common.forEach(id => {
  const jt = result.js.find(t => t.id === id);
  const st = result.scheme.find(t => t.id === id);
  console.log(`  ${id.padEnd(20)} JS: ${JSON.stringify(jt.text).padEnd(14)} SCM: ${JSON.stringify(st.text)}`);
});

console.log("\n=== Full JSON ===");
console.log(toExampleJSON("재귀 — Factorial", jsCode, schCode));

// Export for module usage
if (typeof module !== "undefined") {
  module.exports = { lexJS, lexScheme, markFunctions, matchTokens, buildExample, prettyPrint, toExampleJSON };
}
