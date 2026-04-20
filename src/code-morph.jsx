import { useState, useRef, useEffect, useCallback } from "react";

const DURATION = 1000;
const EASE = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";

const TYPE_COLORS = {
  keyword: "#c678dd",
  function: "#61afef",
  identifier: "#e5c07b",
  operator: "#56b6c2",
  number: "#d19a66",
  punctuation: "#7f848e",
  string: "#98c379",
};

const LEGEND_LABELS = {
  keyword: "키워드",
  function: "함수",
  identifier: "식별자",
  operator: "연산자",
  number: "숫자",
  punctuation: "괄호/구두점",
};

// ── Example Definitions ──
// Same `id` across JS & Scheme → common token → position morph
// Unique id (js: / sch: prefix) → language-specific → fade in/out

const EXAMPLES = [
  {
    title: "재귀 — Factorial",
    js: [
      { id: "js:const", text: "const", type: "keyword" },
      { id: "js:s1", text: " ", type: "sp" },
      { id: "def_name", text: "factorial", type: "function" },
      { id: "js:s2", text: " ", type: "sp" },
      { id: "js:eq", text: "=", type: "operator" },
      { id: "js:s3", text: " ", type: "sp" },
      { id: "param", text: "n", type: "identifier" },
      { id: "js:s4", text: " ", type: "sp" },
      { id: "js:arrow", text: "=>", type: "keyword" },
      { id: "js:nl1", text: "\n  ", type: "sp" },
      { id: "cond_n", text: "n", type: "identifier" },
      { id: "js:s5", text: " ", type: "sp" },
      { id: "lte", text: "<=", type: "operator" },
      { id: "js:s6", text: " ", type: "sp" },
      { id: "base", text: "1", type: "number" },
      { id: "js:s7", text: " ", type: "sp" },
      { id: "js:q", text: "?", type: "operator" },
      { id: "js:s8", text: " ", type: "sp" },
      { id: "ret", text: "1", type: "number" },
      { id: "js:s9", text: " ", type: "sp" },
      { id: "js:colon", text: ":", type: "operator" },
      { id: "js:s10", text: " ", type: "sp" },
      { id: "mult_n", text: "n", type: "identifier" },
      { id: "js:s11", text: " ", type: "sp" },
      { id: "mult", text: "*", type: "operator" },
      { id: "js:s12", text: " ", type: "sp" },
      { id: "rec_call", text: "factorial", type: "function" },
      { id: "js:p1", text: "(", type: "punctuation" },
      { id: "rec_n", text: "n", type: "identifier" },
      { id: "js:s13", text: " ", type: "sp" },
      { id: "sub", text: "-", type: "operator" },
      { id: "js:s14", text: " ", type: "sp" },
      { id: "dec", text: "1", type: "number" },
      { id: "js:p2", text: ")", type: "punctuation" },
    ],
    scheme: [
      { id: "sch:p1", text: "(", type: "punctuation" },
      { id: "sch:define", text: "define", type: "keyword" },
      { id: "sch:s1", text: " ", type: "sp" },
      { id: "sch:p2", text: "(", type: "punctuation" },
      { id: "def_name", text: "factorial", type: "function" },
      { id: "sch:s2", text: " ", type: "sp" },
      { id: "param", text: "n", type: "identifier" },
      { id: "sch:p3", text: ")", type: "punctuation" },
      { id: "sch:nl1", text: "\n  ", type: "sp" },
      { id: "sch:p4", text: "(", type: "punctuation" },
      { id: "sch:if", text: "if", type: "keyword" },
      { id: "sch:s3", text: " ", type: "sp" },
      { id: "sch:p5", text: "(", type: "punctuation" },
      { id: "lte", text: "<=", type: "operator" },
      { id: "sch:s4", text: " ", type: "sp" },
      { id: "cond_n", text: "n", type: "identifier" },
      { id: "sch:s5", text: " ", type: "sp" },
      { id: "base", text: "1", type: "number" },
      { id: "sch:p6", text: ")", type: "punctuation" },
      { id: "sch:nl2", text: "\n      ", type: "sp" },
      { id: "ret", text: "1", type: "number" },
      { id: "sch:nl3", text: "\n      ", type: "sp" },
      { id: "sch:p7", text: "(", type: "punctuation" },
      { id: "mult", text: "*", type: "operator" },
      { id: "sch:s6", text: " ", type: "sp" },
      { id: "mult_n", text: "n", type: "identifier" },
      { id: "sch:s7", text: " ", type: "sp" },
      { id: "sch:p8", text: "(", type: "punctuation" },
      { id: "rec_call", text: "factorial", type: "function" },
      { id: "sch:s8", text: " ", type: "sp" },
      { id: "sch:p9", text: "(", type: "punctuation" },
      { id: "sub", text: "-", type: "operator" },
      { id: "sch:s9", text: " ", type: "sp" },
      { id: "rec_n", text: "n", type: "identifier" },
      { id: "sch:s10", text: " ", type: "sp" },
      { id: "dec", text: "1", type: "number" },
      { id: "sch:p10", text: ")", type: "punctuation" },
      { id: "sch:p11", text: ")", type: "punctuation" },
      { id: "sch:p12", text: ")", type: "punctuation" },
      { id: "sch:p13", text: ")", type: "punctuation" },
      { id: "sch:p14", text: ")", type: "punctuation" },
    ],
  },
  {
    title: "고차함수 — Map",
    js: [
      { id: "js2:const", text: "const", type: "keyword" },
      { id: "js2:s1", text: " ", type: "sp" },
      { id: "fn_name", text: "double", type: "function" },
      { id: "js2:s2", text: " ", type: "sp" },
      { id: "js2:eq", text: "=", type: "operator" },
      { id: "js2:s3", text: " ", type: "sp" },
      { id: "param_xs", text: "xs", type: "identifier" },
      { id: "js2:s4", text: " ", type: "sp" },
      { id: "js2:arrow1", text: "=>", type: "keyword" },
      { id: "js2:nl1", text: "\n  ", type: "sp" },
      { id: "js2:xs_dot", text: "xs", type: "identifier" },
      { id: "js2:dot", text: ".", type: "punctuation" },
      { id: "map_fn", text: "map", type: "function" },
      { id: "js2:p1", text: "(", type: "punctuation" },
      { id: "param_x", text: "x", type: "identifier" },
      { id: "js2:s5", text: " ", type: "sp" },
      { id: "js2:arrow2", text: "=>", type: "keyword" },
      { id: "js2:s6", text: " ", type: "sp" },
      { id: "body_x", text: "x", type: "identifier" },
      { id: "js2:s7", text: " ", type: "sp" },
      { id: "star", text: "*", type: "operator" },
      { id: "js2:s8", text: " ", type: "sp" },
      { id: "two", text: "2", type: "number" },
      { id: "js2:p2", text: ")", type: "punctuation" },
    ],
    scheme: [
      { id: "sch2:p1", text: "(", type: "punctuation" },
      { id: "sch2:define", text: "define", type: "keyword" },
      { id: "sch2:s1", text: " ", type: "sp" },
      { id: "sch2:p2", text: "(", type: "punctuation" },
      { id: "fn_name", text: "double", type: "function" },
      { id: "sch2:s2", text: " ", type: "sp" },
      { id: "param_xs", text: "xs", type: "identifier" },
      { id: "sch2:p3", text: ")", type: "punctuation" },
      { id: "sch2:nl1", text: "\n  ", type: "sp" },
      { id: "sch2:p4", text: "(", type: "punctuation" },
      { id: "map_fn", text: "map", type: "function" },
      { id: "sch2:s3", text: " ", type: "sp" },
      { id: "sch2:p5", text: "(", type: "punctuation" },
      { id: "sch2:lambda", text: "lambda", type: "keyword" },
      { id: "sch2:s4", text: " ", type: "sp" },
      { id: "sch2:p6", text: "(", type: "punctuation" },
      { id: "param_x", text: "x", type: "identifier" },
      { id: "sch2:p7", text: ")", type: "punctuation" },
      { id: "sch2:s5", text: " ", type: "sp" },
      { id: "sch2:p8", text: "(", type: "punctuation" },
      { id: "star", text: "*", type: "operator" },
      { id: "sch2:s6", text: " ", type: "sp" },
      { id: "body_x", text: "x", type: "identifier" },
      { id: "sch2:s7", text: " ", type: "sp" },
      { id: "two", text: "2", type: "number" },
      { id: "sch2:p9", text: ")", type: "punctuation" },
      { id: "sch2:p10", text: ")", type: "punctuation" },
      { id: "sch2:s8", text: " ", type: "sp" },
      { id: "sch2:xs_tail", text: "xs", type: "identifier" },
      { id: "sch2:p11", text: ")", type: "punctuation" },
      { id: "sch2:p12", text: ")", type: "punctuation" },
    ],
  },
  {
    title: "클로저 — Adder",
    js: [
      { id: "js3:const", text: "const", type: "keyword" },
      { id: "js3:s1", text: " ", type: "sp" },
      { id: "make_fn", text: "makeAdder", type: "function" },
      { id: "js3:s2", text: " ", type: "sp" },
      { id: "js3:eq", text: "=", type: "operator" },
      { id: "js3:s3", text: " ", type: "sp" },
      { id: "param_x", text: "x", type: "identifier" },
      { id: "js3:s4", text: " ", type: "sp" },
      { id: "js3:arrow1", text: "=>", type: "keyword" },
      { id: "js3:nl1", text: "\n  ", type: "sp" },
      { id: "param_y", text: "y", type: "identifier" },
      { id: "js3:s5", text: " ", type: "sp" },
      { id: "js3:arrow2", text: "=>", type: "keyword" },
      { id: "js3:s6", text: " ", type: "sp" },
      { id: "body_x", text: "x", type: "identifier" },
      { id: "js3:s7", text: " ", type: "sp" },
      { id: "plus", text: "+", type: "operator" },
      { id: "js3:s8", text: " ", type: "sp" },
      { id: "body_y", text: "y", type: "identifier" },
    ],
    scheme: [
      { id: "sch3:p1", text: "(", type: "punctuation" },
      { id: "sch3:define", text: "define", type: "keyword" },
      { id: "sch3:s1", text: " ", type: "sp" },
      { id: "sch3:p2", text: "(", type: "punctuation" },
      { id: "make_fn", text: "make-adder", type: "function" },
      { id: "sch3:s2", text: " ", type: "sp" },
      { id: "param_x", text: "x", type: "identifier" },
      { id: "sch3:p3", text: ")", type: "punctuation" },
      { id: "sch3:nl1", text: "\n  ", type: "sp" },
      { id: "sch3:p4", text: "(", type: "punctuation" },
      { id: "sch3:lambda", text: "lambda", type: "keyword" },
      { id: "sch3:s3", text: " ", type: "sp" },
      { id: "sch3:p5", text: "(", type: "punctuation" },
      { id: "param_y", text: "y", type: "identifier" },
      { id: "sch3:p6", text: ")", type: "punctuation" },
      { id: "sch3:s4", text: " ", type: "sp" },
      { id: "sch3:p7", text: "(", type: "punctuation" },
      { id: "plus", text: "+", type: "operator" },
      { id: "sch3:s5", text: " ", type: "sp" },
      { id: "body_x", text: "x", type: "identifier" },
      { id: "sch3:s6", text: " ", type: "sp" },
      { id: "body_y", text: "y", type: "identifier" },
      { id: "sch3:p8", text: ")", type: "punctuation" },
      { id: "sch3:p9", text: ")", type: "punctuation" },
      { id: "sch3:p10", text: ")", type: "punctuation" },
    ],
  },
];

// ── Helpers ──

function computeTokenSets(example) {
  const jsIds = new Set(
    example.js.filter((t) => t.type !== "sp").map((t) => t.id)
  );
  const schIds = new Set(
    example.scheme.filter((t) => t.type !== "sp").map((t) => t.id)
  );
  const common = new Set([...jsIds].filter((id) => schIds.has(id)));
  const jsOnly = [...jsIds].filter((id) => !common.has(id));
  const schOnly = [...schIds].filter((id) => !common.has(id));
  return { common: [...common], jsOnly, schOnly };
}

function getTokenById(tokens, id) {
  return tokens.find((t) => t.id === id);
}

// ── Main Component ──

export default function CodeMorph() {
  const [lang, setLang] = useState("js");
  const [exIdx, setExIdx] = useState(0);
  const [positions, setPositions] = useState(null);
  const [containerDims, setContainerDims] = useState(null);
  const [animating, setAnimating] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const jsMeasureRef = useRef(null);
  const schMeasureRef = useRef(null);

  const example = EXAMPLES[exIdx];
  const { common, jsOnly, schOnly } = computeTokenSets(example);

  const FONT_STYLE = {
    fontFamily:
      "'JetBrains Mono', 'Fira Code', 'SF Mono', 'Cascadia Code', monospace",
    fontSize: 18,
    lineHeight: "1.7",
  };

  const measure = useCallback(() => {
    const measureDiv = (ref) => {
      if (!ref.current) return { positions: {}, width: 400, height: 80 };
      const container = ref.current;
      const containerRect = container.getBoundingClientRect();
      const result = {};
      container.querySelectorAll("span[data-id]").forEach((el) => {
        if (el.dataset.skip === "true") return;
        const rect = el.getBoundingClientRect();
        result[el.dataset.id] = {
          x: rect.left - containerRect.left,
          y: rect.top - containerRect.top,
          w: rect.width,
          h: rect.height,
        };
      });
      return {
        positions: result,
        width: container.scrollWidth,
        height: container.scrollHeight,
      };
    };

    const jsData = measureDiv(jsMeasureRef);
    const schData = measureDiv(schMeasureRef);
    setPositions({ js: jsData.positions, scheme: schData.positions });
    setContainerDims({
      js: { width: jsData.width, height: jsData.height },
      scheme: { width: schData.width, height: schData.height },
    });
  }, [exIdx]);

  useEffect(() => {
    const timer = setTimeout(measure, 80);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  useEffect(() => {
    if (!autoPlay) return;
    const interval = setInterval(() => {
      setLang((p) => (p === "js" ? "scheme" : "js"));
    }, 2800);
    return () => clearInterval(interval);
  }, [autoPlay]);

  const toggle = () => {
    if (animating) return;
    setAnimating(true);
    setLang((p) => (p === "js" ? "scheme" : "js"));
    setTimeout(() => setAnimating(false), DURATION + 100);
  };

  const switchExample = (idx) => {
    if (idx === exIdx) return;
    setExIdx(idx);
    setLang("js");
    setAutoPlay(false);
    setPositions(null);
  };

  // ── Hidden measurement divs ──
  const renderMeasureDiv = (tokens, ref) => (
    <div
      ref={ref}
      style={{
        position: "absolute",
        visibility: "hidden",
        pointerEvents: "none",
        whiteSpace: "pre",
        ...FONT_STYLE,
        padding: "32px 36px",
      }}
    >
      {tokens.map((t, i) => (
        <span
          key={i}
          data-id={t.id}
          data-skip={t.type === "sp" ? "true" : "false"}
        >
          {t.text}
        </span>
      ))}
    </div>
  );

  // ── Animated tokens ──
  const renderAnimatedTokens = () => {
    if (!positions || !containerDims) return null;

    const targetLang = lang === "js" ? "js" : "scheme";
    const dims = containerDims[targetLang];
    const allTokens = [];

    // Common tokens → morph
    for (const id of common) {
      const token =
        getTokenById(example.js, id) || getTokenById(example.scheme, id);
      const pos = positions[targetLang]?.[id];
      if (!pos) continue;

      allTokens.push(
        <span
          key={id}
          style={{
            position: "absolute",
            left: pos.x,
            top: pos.y,
            color: TYPE_COLORS[token.type] || "#abb2bf",
            transition: `left ${DURATION}ms ${EASE}, top ${DURATION}ms ${EASE}`,
            opacity: 1,
            fontWeight: token.type === "function" ? 600 : 400,
            willChange: "left, top",
            zIndex: 2,
          }}
        >
          {token.text}
        </span>
      );
    }

    // JS-only → fade
    for (const id of jsOnly) {
      const token = getTokenById(example.js, id);
      const pos = positions.js?.[id];
      if (!pos || !token) continue;

      const isActive = lang === "js";
      allTokens.push(
        <span
          key={id}
          style={{
            position: "absolute",
            left: pos.x,
            top: pos.y,
            color: TYPE_COLORS[token.type] || "#abb2bf",
            transition: `opacity ${DURATION * 0.45}ms ease ${isActive ? DURATION * 0.45 + "ms" : "0ms"}, transform ${DURATION * 0.45}ms ease`,
            opacity: isActive ? 0.92 : 0,
            transform: isActive ? "scale(1)" : "scale(0.85)",
            fontWeight: token.type === "function" ? 600 : 400,
            zIndex: 1,
          }}
        >
          {token.text}
        </span>
      );
    }

    // Scheme-only → fade
    for (const id of schOnly) {
      const token = getTokenById(example.scheme, id);
      const pos = positions.scheme?.[id];
      if (!pos || !token) continue;

      const isActive = lang === "scheme";
      allTokens.push(
        <span
          key={id}
          style={{
            position: "absolute",
            left: pos.x,
            top: pos.y,
            color: TYPE_COLORS[token.type] || "#abb2bf",
            transition: `opacity ${DURATION * 0.45}ms ease ${isActive ? DURATION * 0.45 + "ms" : "0ms"}, transform ${DURATION * 0.45}ms ease`,
            opacity: isActive ? 0.92 : 0,
            transform: isActive ? "scale(1)" : "scale(0.85)",
            fontWeight: token.type === "function" ? 600 : 400,
            zIndex: 1,
          }}
        >
          {token.text}
        </span>
      );
    }

    return (
      <div
        style={{
          position: "relative",
          width: dims?.width || 400,
          height: dims?.height || 100,
          transition: `width ${DURATION}ms ${EASE}, height ${DURATION}ms ${EASE}`,
          ...FONT_STYLE,
          padding: "32px 36px",
          minWidth: 360,
        }}
      >
        {allTokens}
      </div>
    );
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0e14",
        color: "#c9d1d9",
        fontFamily: "'IBM Plex Sans', -apple-system, sans-serif",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "48px 20px",
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap"
        rel="stylesheet"
      />

      {/* Subtle grid background */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(97,175,239,0.03) 1px, transparent 0)",
          backgroundSize: "32px 32px",
          pointerEvents: "none",
        }}
      />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 40, position: "relative" }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#56b6c2",
            marginBottom: 10,
          }}
        >
          Syntax Comparison
        </div>
        <h1
          style={{
            fontSize: 32,
            fontWeight: 600,
            margin: 0,
            letterSpacing: "-0.03em",
            color: "#e6edf3",
          }}
        >
          JavaScript{" "}
          <span style={{ color: "#30363d", margin: "0 4px" }}>⇄</span>{" "}
          Scheme
        </h1>
        <p
          style={{
            margin: "10px 0 0",
            fontSize: 14,
            color: "#484f58",
            fontWeight: 400,
          }}
        >
          공통 토큰은 위치 이동 · 고유 문법은 페이드 인/아웃
        </p>
      </div>

      {/* Example Tabs */}
      <div
        style={{
          display: "flex",
          gap: 6,
          marginBottom: 28,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {EXAMPLES.map((ex, i) => (
          <button
            key={i}
            onClick={() => switchExample(i)}
            style={{
              padding: "7px 16px",
              borderRadius: 6,
              border: "1px solid",
              borderColor: i === exIdx ? "#30363d" : "transparent",
              background: i === exIdx ? "#161b22" : "transparent",
              color: i === exIdx ? "#e6edf3" : "#484f58",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 180ms ease",
              fontFamily: "inherit",
            }}
          >
            {ex.title}
          </button>
        ))}
      </div>

      {/* Code Stage */}
      <div
        style={{
          background: "#12161e",
          borderRadius: 14,
          border: "1px solid #1c2333",
          overflow: "hidden",
          minWidth: 420,
          maxWidth: "92vw",
          boxShadow:
            "0 24px 80px rgba(0,0,0,0.5), 0 0 1px rgba(255,255,255,0.05) inset",
          position: "relative",
        }}
      >
        {/* Title bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "13px 20px",
            borderBottom: "1px solid #1c2333",
            background: "rgba(255,255,255,0.01)",
          }}
        >
          <div style={{ display: "flex", gap: 8 }}>
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: "#ff5f57",
                boxShadow: "0 0 6px rgba(255,95,87,0.3)",
              }}
            />
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: "#febc2e",
                boxShadow: "0 0 6px rgba(254,188,46,0.3)",
              }}
            />
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: "#28c840",
                boxShadow: "0 0 6px rgba(40,200,64,0.3)",
              }}
            />
          </div>

          {/* Language indicator */}
          <div
            style={{
              display: "flex",
              gap: 4,
              alignItems: "center",
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.08em",
            }}
          >
            <span
              style={{
                color: lang === "js" ? "#e5c07b" : "#484f58",
                transition: `color ${DURATION * 0.5}ms ease`,
              }}
            >
              JS
            </span>
            <span style={{ color: "#30363d", margin: "0 2px" }}>→</span>
            <span
              style={{
                color: lang === "scheme" ? "#c678dd" : "#484f58",
                transition: `color ${DURATION * 0.5}ms ease`,
              }}
            >
              SCM
            </span>
          </div>

          <div style={{ width: 56 }} />
        </div>

        {/* Code area */}
        <div style={{ position: "relative", overflow: "hidden" }}>
          {renderMeasureDiv(example.js, jsMeasureRef)}
          {renderMeasureDiv(example.scheme, schMeasureRef)}
          {renderAnimatedTokens()}
        </div>
      </div>

      {/* Controls */}
      <div
        style={{
          display: "flex",
          gap: 10,
          marginTop: 32,
          alignItems: "center",
        }}
      >
        <button
          onClick={toggle}
          disabled={animating}
          style={{
            padding: "11px 28px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: animating ? "#1c2333" : "#30363d",
            background: animating ? "#12161e" : "#161b22",
            color: animating ? "#484f58" : "#e6edf3",
            fontSize: 14,
            fontWeight: 600,
            cursor: animating ? "not-allowed" : "pointer",
            transition: "all 180ms ease",
            fontFamily: "inherit",
            letterSpacing: "0.01em",
          }}
        >
          {lang === "js" ? "→ Scheme 변환" : "→ JavaScript 변환"}
        </button>
        <button
          onClick={() => setAutoPlay(!autoPlay)}
          style={{
            padding: "11px 18px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: autoPlay ? "#c678dd40" : "#1c2333",
            background: autoPlay ? "rgba(198,120,221,0.08)" : "transparent",
            color: autoPlay ? "#c678dd" : "#484f58",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
            transition: "all 180ms ease",
            fontFamily: "inherit",
          }}
        >
          {autoPlay ? "⏸" : "▶"} 자동
        </button>
      </div>

      {/* Legend */}
      <div
        style={{
          display: "flex",
          gap: 20,
          marginTop: 36,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {Object.entries(LEGEND_LABELS).map(([type, label]) => (
          <div
            key={type}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              fontSize: 11,
              color: "#484f58",
              fontWeight: 500,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                background: TYPE_COLORS[type],
                opacity: 0.75,
              }}
            />
            {label}
          </div>
        ))}
      </div>

      {/* Morph / Fade info */}
      <div
        style={{
          display: "flex",
          gap: 24,
          marginTop: 20,
          fontSize: 12,
          color: "#30363d",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: "#56b6c2", fontSize: 14 }}>⤳</span>
          이동 = 공통 토큰
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: "#c678dd", fontSize: 14, opacity: 0.6 }}>◌</span>
          페이드 = 언어 고유 문법
        </div>
      </div>
    </div>
  );
}
