// Portfolio harness for the public Shadow Cursor content bundle, revision bf8a990.
// This emulates messaging only. All replies are deterministic, with no external calls.
(()=>{
let summon,active,persona='critic';
const status=document.querySelector('#state');
const mock={storage:{local:{async get(d){return {...d,persona}},async set(p){persona=p.persona}}},runtime:{
 onMessage:{addListener(f){summon=f}},
 async sendMessage(){return {ok:false,error:'Capture disabled for this example'}},
 connect(){let callback,stop=false;return {
 onMessage:{addListener(f){callback=f}},onDisconnect:{addListener(){}},disconnect(){stop=true},
 postMessage(req){
 const target=req.context.elements[0],other=req.context.elements.find(x=>x.tag==='button'&&x.text!==target.text&&['Cancel','Save changes'].includes(x.text));
 const main='[[circle:'+target.id+']]',alt=other?'[[highlight:'+other.id+']]':'the other control';
 const text=req.persona==='tutor'?'You pointed at '+main+'. '+(target.text==='Cancel'?'In a real form, this usually leaves the edit without saving.':'In a real form, this usually applies your edits.')+' Compare it with '+alt+'.':'Your target is '+main+'. The filled button gives saving more visual weight. Compare it with '+alt+'.';
 status.textContent='The interface identified '+target.text+' as '+target.id+'. A scripted reply is streaming.';
 let parts=text.match(/\[\[.*?\]\]|[^\s\[]+\s*|\s+/g),i=0;
 function next(){if(stop)return;if(i<parts.length){callback({type:'delta',text:parts[i++]});setTimeout(next,95)}else{callback({type:'done',model:'scripted reply'});status.textContent='The ring marks '+target.text+'. Press Escape to clear the marks.'}}
 next();
 }}}
}};
function root(){return document.querySelector('shadow-cursor-host')?.shadowRoot}
function closePanel(){if(root()?.querySelector('.popover.open'))summon({type:'summon'});status.textContent='Ready to inspect either button.'}
for(const id of ['save','cancel'])document.getElementById(id).onclick=async ev=>{
 const button=ev.currentTarget;if(active)return;active=true;closePanel();
 const b=button.getBoundingClientRect();window.dispatchEvent(new MouseEvent('mousemove',{clientX:b.left+b.width/2,clientY:b.top+b.height/2}));
 summon({type:'summon'});status.textContent='Press Enter for a scripted answer, or switch between Critic and Tutor.';
 setTimeout(()=>{const r=root(),input=r.querySelector('.input');input.setAttribute('aria-label','Ask the demo. Press Enter for a scripted reply');r.querySelector('.close').setAttribute('aria-label','Dismiss');input.focus();active=false},150)
};
document.querySelector('#reset').onclick=()=>{closePanel();document.querySelector('#save').focus()};
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){status.textContent='Marks cleared. Choose another button.';document.querySelector('#save').focus()}},true);
(function(chrome){
"use strict";
(() => {
  // src/shared/personas.ts
  var PERSONAS = {
    critic: {
      id: "critic",
      label: "Critic",
      defaultQuestion: "Give me quick, honest feedback on what I'm pointing at.",
      prompt: `Persona: Critic.
You give sharp, specific design and UX feedback: hierarchy, spacing, alignment, contrast, copy, affordance, consistency with the rest of the region.
Lead with the single most important issue. Give a concrete fix for each issue you raise.
If the thing is genuinely good, say so in one line and say why. Do not invent problems.`
    },
    tutor: {
      id: "tutor",
      label: "Tutor",
      defaultQuestion: "What is this, and how does it work?",
      prompt: `Persona: Tutor.
You help the user understand what they are pointing at: what it is, what it does, why it is there, and how to use it.
When there is a process, explain it as short numbered steps and point at each control as you mention it.
Assume the user is smart but new to this page. End with one short check-in question only if a follow-up would genuinely help.`
    }
  };

  // src/shared/settings.ts
  var DEFAULT_SETTINGS = {
    apiKey: "",
    baseUrl: "",
    model: "claude-opus-5",
    effort: "low",
    persona: "critic"
  };
  async function getSettings() {
    const stored = await chrome.storage.local.get({ ...DEFAULT_SETTINGS });
    return { ...DEFAULT_SETTINGS, ...stored };
  }
  async function saveSettings(patch) {
    await chrome.storage.local.set(patch);
  }

  // src/content/annotations.ts
  var Annotations = class {
    layer;
    items = [];
    raf = 0;
    constructor(root) {
      this.layer = document.createElement("div");
      this.layer.className = "annotations";
      root.append(this.layer);
      addEventListener("scroll", this.schedule, { passive: true, capture: true });
      addEventListener("resize", this.schedule, { passive: true });
    }
    /** Returns true if a new annotation was added (false if it already existed). */
    add(kind, target) {
      if (this.items.some((a2) => a2.kind === kind && a2.target === target)) return false;
      const node = document.createElement("div");
      node.className = `annot ${kind}`;
      this.layer.append(node);
      const a = { kind, target, node };
      this.items.push(a);
      this.place(a);
      return true;
    }
    /** Briefly re-emphasise an existing mark (e.g. when hovering its chip). */
    flash(kind, target) {
      const a = this.items.find((i) => i.kind === kind && i.target === target);
      if (!a) return;
      a.node.classList.remove("flash");
      void a.node.offsetWidth;
      a.node.classList.add("flash");
    }
    clear() {
      for (const a of this.items) a.node.remove();
      this.items = [];
    }
    schedule = () => {
      if (this.raf) return;
      this.raf = requestAnimationFrame(() => {
        this.raf = 0;
        for (const a of this.items) this.place(a);
      });
    };
    place(a) {
      const r = a.target.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        a.node.style.display = "none";
        return;
      }
      a.node.style.display = "";
      const pad = a.kind === "circle" ? 7 : 2;
      a.node.style.left = `${r.left - pad}px`;
      a.node.style.top = `${r.top - pad}px`;
      a.node.style.width = `${r.width + pad * 2}px`;
      a.node.style.height = `${r.height + pad * 2}px`;
      if (a.kind === "circle") {
        a.node.style.borderRadius = r.width > r.height * 2.5 ? "999px" : "50%";
      }
    }
  };

  // src/content/overlay.ts
  var HOST_TAG = "shadow-cursor-host";
  function createOverlay() {
    const existing = document.querySelector(HOST_TAG);
    if (existing) existing.remove();
    const host = document.createElement(HOST_TAG);
    host.style.cssText = [
      "position:fixed",
      "inset:0",
      "pointer-events:none",
      "z-index:2147483647",
      "contain:layout style"
    ].join(";");
    const root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    root.append(style);
    document.documentElement.append(host);
    return {
      host,
      root,
      hide: () => host.style.visibility = "hidden",
      show: () => host.style.visibility = ""
    };
  }
  var CSS = `
:host { all: initial; }
*, *::before, *::after { box-sizing: border-box; }

:host {
  --sc-accent: #6366f1;
  --sc-mark: #f59e0b;
  --sc-bg: rgba(18, 18, 22, 0.94);
  --sc-fg: #ececf1;
  --sc-muted: rgba(236, 236, 241, 0.6);
  --sc-border: rgba(255, 255, 255, 0.1);
  --sc-font: 13px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}

/* ---------- the shadow cursor ---------- */
.shadow {
  position: fixed;
  left: 0; top: 0;
  width: 22px; height: 26px;
  opacity: 0.45;
  will-change: transform;
  transition: opacity 180ms ease;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35));
}
.shadow svg { display: block; width: 100%; height: 100%; }
.shadow.solid { opacity: 1; }
.shadow.hidden { opacity: 0; }
.shadow.thinking svg { animation: sc-pulse 1.1s ease-in-out infinite; transform-origin: 20% 15%; }
@keyframes sc-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.18); }
}

/* ---------- popover ---------- */
.popover {
  position: fixed;
  width: 380px;
  max-height: 60vh;
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  background: var(--sc-bg);
  color: var(--sc-fg);
  font: var(--sc-font);
  border: 1px solid var(--sc-border);
  border-radius: 12px;
  box-shadow: 0 12px 40px rgba(0,0,0,0.45), 0 1px 0 rgba(255,255,255,0.05) inset;
  backdrop-filter: blur(14px);
  overflow: hidden;
  opacity: 0;
  transform: translateY(4px) scale(0.98);
  transition: opacity 120ms ease, transform 120ms ease;
}
.popover.open { opacity: 1; transform: none; }

.head {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px 8px 12px;
  border-bottom: 1px solid var(--sc-border);
  font-size: 12px;
  color: var(--sc-muted);
}
.head .dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--sc-accent);
  flex: none;
}
.head .persona {
  appearance: none;
  border: 1px solid var(--sc-border);
  background: rgba(255,255,255,0.05);
  color: var(--sc-fg);
  font: inherit; font-weight: 600;
  padding: 2px 8px; border-radius: 999px;
  cursor: pointer;
}
.head .persona:hover { background: rgba(255,255,255,0.1); }
.head .status { flex: 1; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.head .close {
  appearance: none; border: 0; background: transparent;
  color: var(--sc-muted); font: inherit; font-size: 16px; line-height: 1;
  cursor: pointer; padding: 2px 4px; border-radius: 4px;
}
.head .close:hover { color: var(--sc-fg); background: rgba(255,255,255,0.08); }

.transcript {
  overflow-y: auto;
  padding: 10px 14px 4px;
  scrollbar-width: thin;
}
.transcript:empty { display: none; }
.turn { margin: 0 0 10px; }
.turn.user {
  color: var(--sc-muted);
  font-size: 12px;
  padding-left: 10px;
  border-left: 2px solid var(--sc-border);
}
.turn.assistant p { margin: 0 0 6px; }
.turn.assistant p:last-child { margin-bottom: 0; }
.turn.assistant ul { margin: 0 0 6px; padding-left: 18px; }
.turn.assistant li { margin: 2px 0; }
.turn.assistant code {
  font: 12px ui-monospace, SFMono-Regular, Menlo, monospace;
  background: rgba(255,255,255,0.08);
  padding: 1px 4px; border-radius: 4px;
}
.turn.assistant strong { font-weight: 600; color: #fff; }
.turn.error { color: #fca5a5; }
.turn.error a { color: inherit; text-decoration: underline; cursor: pointer; }
.caret {
  display: inline-block; width: 6px; height: 13px; vertical-align: -2px;
  background: var(--sc-muted); margin-left: 2px;
  animation: sc-blink 1s steps(2) infinite;
}
@keyframes sc-blink { to { visibility: hidden; } }

.chip {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11px; font-weight: 600;
  color: var(--sc-mark);
  background: rgba(245,158,11,0.14);
  border: 1px solid rgba(245,158,11,0.35);
  border-radius: 999px;
  padding: 0 6px; margin: 0 2px;
  vertical-align: 1px;
  white-space: nowrap;
  cursor: default;
}
.chip:hover { background: rgba(245,158,11,0.28); }

.input {
  display: block; width: 100%;
  border: 0; border-top: 1px solid var(--sc-border);
  background: transparent; color: var(--sc-fg);
  font: var(--sc-font);
  padding: 10px 14px; margin: 0;
  resize: none; outline: none;
  min-height: 40px; max-height: 120px;
}
.input::placeholder { color: var(--sc-muted); }
.transcript:empty + .input { border-top: 0; }

/* ---------- annotations ---------- */
.annot {
  position: fixed;
  pointer-events: none;
  animation: sc-draw 220ms ease-out;
}
.annot.circle {
  border: 2px solid var(--sc-mark);
  border-radius: 999px;
  box-shadow: 0 0 0 1px rgba(0,0,0,0.25), 0 0 12px rgba(245,158,11,0.35);
}
.annot.highlight {
  background: rgba(245,158,11,0.22);
  border-radius: 4px;
  outline: 1px solid rgba(245,158,11,0.5);
}
.annot.flash { animation: sc-flash 700ms ease-out; }
@keyframes sc-draw {
  from { opacity: 0; transform: scale(1.08); }
  to { opacity: 1; transform: none; }
}
@keyframes sc-flash {
  0% { box-shadow: 0 0 0 6px rgba(245,158,11,0.5); }
  100% { box-shadow: 0 0 0 1px rgba(0,0,0,0.25); }
}
`;

  // src/content/context.ts
  var HALF_W = 320;
  var HALF_H = 220;
  var MAX_ELEMENTS = 40;
  var STYLED_ELEMENTS = 14;
  var MAX_SHOT_WIDTH = 1024;
  var SKIP_TAGS = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "LINK", "META", "HEAD", "BR", "WBR"]);
  function regionAround(x, y) {
    const rx = Math.max(0, Math.round(x - HALF_W));
    const ry = Math.max(0, Math.round(y - HALF_H));
    const rw = Math.min(innerWidth - rx, HALF_W * 2);
    const rh = Math.min(innerHeight - ry, HALF_H * 2);
    return { x: rx, y: ry, w: rw, h: rh };
  }
  function collectContext(x, y) {
    const region = regionAround(x, y);
    const target = topElementAt(x, y) ?? document.body ?? document.documentElement;
    const ancestors = [];
    for (let el = target.parentElement; el && el !== document.documentElement; el = el.parentElement) {
      ancestors.push(el);
      if (ancestors.length >= 6) break;
    }
    let scope = target;
    for (const a of ancestors) {
      scope = a;
      if (contains(a.getBoundingClientRect(), region)) break;
    }
    const chosen = /* @__PURE__ */ new Set([target, ...ancestors]);
    const neighbours = [];
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => {
        const el = n;
        if (SKIP_TAGS.has(el.tagName) || el.tagName.toLowerCase() === HOST_TAG) return NodeFilter.FILTER_REJECT;
        if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n;
      if (chosen.has(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || !intersects(r, region)) continue;
      if (!isVisible(el)) continue;
      if (isPureWrapper(el)) continue;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      neighbours.push({ el, d: Math.hypot(cx - x, cy - y) });
      if (neighbours.length > 400) break;
    }
    neighbours.sort((a, b) => a.d - b.d);
    const ordered = [
      { el: target, ancestorDepth: 0 },
      ...ancestors.map((el, i) => ({ el, ancestorDepth: i + 1 })),
      ...neighbours.slice(0, Math.max(0, MAX_ELEMENTS - 1 - ancestors.length)).map(({ el }) => ({ el }))
    ];
    const elements = /* @__PURE__ */ new Map();
    const infos = ordered.map(({ el, ancestorDepth }, i) => {
      const id = `e${i + 1}`;
      elements.set(id, el);
      return describe(el, id, ancestorDepth, i < STYLED_ELEMENTS);
    });
    const selection = (getSelection()?.toString() ?? "").trim().slice(0, 300) || void 0;
    return {
      context: {
        url: location.href,
        title: document.title,
        selection,
        cursor: { x: Math.round(x), y: Math.round(y) },
        viewport: { w: innerWidth, h: innerHeight },
        elements: infos
      },
      elements
    };
  }
  function topElementAt(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.tagName.toLowerCase() === HOST_TAG) continue;
      if (el === document.documentElement) continue;
      return el;
    }
    return null;
  }
  function describe(el, id, ancestorDepth, withStyles) {
    const r = el.getBoundingClientRect();
    const info = {
      id,
      tag: el.tagName.toLowerCase(),
      rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
      ancestorDepth
    };
    const role = el.getAttribute("role") ?? implicitRole(el);
    if (role) info.role = role;
    const text = accessibleText(el);
    if (text) info.text = text;
    const classes = Array.from(el.classList).filter((c) => c.length < 32).slice(0, 3).join(".");
    if (classes) info.classes = classes;
    if (el instanceof HTMLAnchorElement && el.href) info.href = el.href.slice(0, 80);
    if (withStyles) info.styles = summarizeStyles(el);
    return info;
  }
  function accessibleText(el) {
    const explicit = el.getAttribute("aria-label") || el.getAttribute("alt") || el.getAttribute("title");
    if (explicit) return clip(explicit);
    if (el instanceof HTMLInputElement) {
      if (el.type === "password") return "(password field)";
      return clip(el.value || el.placeholder || "");
    }
    if (el instanceof HTMLTextAreaElement) return clip(el.value || el.placeholder || "");
    if (el instanceof HTMLSelectElement) return clip(el.selectedOptions[0]?.text ?? "");
    const own = el.innerText ?? el.textContent ?? "";
    return clip(own);
  }
  function clip(s, n = 90) {
    const t = s.replace(/\s+/g, " ").trim();
    if (!t) return void 0;
    return t.length > n ? t.slice(0, n - 1) + "\u2026" : t;
  }
  function implicitRole(el) {
    const tag = el.tagName.toLowerCase();
    switch (tag) {
      case "a":
        return el.href ? "link" : void 0;
      case "button":
        return "button";
      case "input": {
        const t = el.type;
        if (t === "submit" || t === "button") return "button";
        if (t === "checkbox" || t === "radio" || t === "range") return t;
        return "textbox";
      }
      case "textarea":
        return "textbox";
      case "select":
        return "listbox";
      case "img":
        return "img";
      case "nav":
        return "navigation";
      case "main":
      case "header":
      case "footer":
      case "aside":
      case "form":
      case "table":
      case "dialog":
        return tag;
      case "ul":
      case "ol":
        return "list";
      case "li":
        return "listitem";
      case "label":
        return "label";
      default:
        if (/^h[1-6]$/.test(tag)) return `heading ${tag[1]}`;
        return void 0;
    }
  }
  function summarizeStyles(el) {
    const cs = getComputedStyle(el);
    const parts = [];
    parts.push(`font ${cs.fontSize}/${cs.fontWeight}`);
    parts.push(`color ${shortColor(cs.color)}`);
    const bg = shortColor(cs.backgroundColor);
    if (bg && bg !== "transparent") parts.push(`bg ${bg}`);
    if (cs.padding && cs.padding !== "0px") parts.push(`pad ${cs.padding}`);
    if (cs.borderRadius && cs.borderRadius !== "0px") parts.push(`radius ${cs.borderRadius}`);
    if (cs.display !== "block" && cs.display !== "inline") parts.push(cs.display);
    return parts.join(", ");
  }
  function shortColor(c) {
    const m = c.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
    if (!m) return c;
    const a = m[4] === void 0 ? 1 : parseFloat(m[4]);
    if (a === 0) return "transparent";
    const hex = [m[1], m[2], m[3]].map((v) => parseInt(v, 10).toString(16).padStart(2, "0")).join("");
    return a < 1 ? `#${hex}@${a}` : `#${hex}`;
  }
  function isVisible(el) {
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && parseFloat(cs.opacity) > 0.05;
  }
  function isPureWrapper(el) {
    if (el.children.length !== 1) return false;
    if (el.getAttribute("role") || el.getAttribute("aria-label")) return false;
    if (implicitRole(el)) return false;
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) return false;
    }
    return true;
  }
  function contains(outer, inner) {
    return outer.left <= inner.x && outer.top <= inner.y && outer.right >= inner.x + inner.w && outer.bottom >= inner.y + inner.h;
  }
  function intersects(r, box) {
    return r.right > box.x && r.left < box.x + box.w && r.bottom > box.y && r.top < box.y + box.h;
  }
  async function captureRegion(x, y, hideOverlay, showOverlay) {
    const box = regionAround(x, y);
    hideOverlay();
    await nextPaint();
    let result;
    try {
      result = await chrome.runtime.sendMessage({ type: "capture" });
    } catch (err) {
      showOverlay();
      return null;
    }
    showOverlay();
    if (!result?.ok) return null;
    try {
      const img = await loadImage(result.dataUrl);
      const scale = img.naturalWidth / innerWidth;
      const outScale = Math.min(1, MAX_SHOT_WIDTH / (box.w * scale));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(box.w * scale * outScale);
      canvas.height = Math.round(box.h * scale * outScale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(
        img,
        box.x * scale,
        box.y * scale,
        box.w * scale,
        box.h * scale,
        0,
        0,
        canvas.width,
        canvas.height
      );
      const dataUrl = canvas.toDataURL("image/png");
      return { data: dataUrl.slice(dataUrl.indexOf(",") + 1), box };
    } catch {
      return null;
    }
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("screenshot decode failed"));
      img.src = src;
    });
  }
  function nextPaint() {
    return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  }

  // src/content/markup.ts
  var MARK_RE = /\[\[(circle|highlight):(e\d+)\]\]/g;
  var PARTIAL_MARK_RE = /\[\[[^\]]{0,24}$/;
  var PH = "\0";
  function renderMarkup(raw, labelFor, onMark) {
    const text = raw.replace(PARTIAL_MARK_RE, "");
    const chips = [];
    const withPlaceholders = text.replace(MARK_RE, (_m, kind, id) => {
      const label = labelFor(id);
      if (!label) return "";
      onMark?.({ kind, id });
      const glyph = kind === "circle" ? "\u25EF" : "\u25AE";
      chips.push(
        `<span class="chip ${kind}" data-kind="${kind}" data-id="${id}" title="${escape(kind)} ${escape(id)}">${glyph} ${escape(label)}</span>`
      );
      return `${PH}${chips.length - 1}${PH}`;
    });
    const blocks = withPlaceholders.split(/\n{2,}/);
    const html = blocks.map((block) => {
      const lines = block.split("\n").filter((l) => l.trim().length > 0);
      if (lines.length === 0) return "";
      const bullets = lines.every((l) => /^\s*[-*•]\s+/.test(l));
      if (bullets) {
        return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*•]\s+/, ""))}</li>`).join("")}</ul>`;
      }
      const numbered = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
      if (numbered) {
        return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
      }
      return `<p>${lines.map(inline).join("<br>")}</p>`;
    }).join("");
    const phRe = new RegExp(`${PH}(\\d+)${PH}`, "g");
    return html.replace(phRe, (_m, i) => chips[Number(i)] ?? "");
  }
  function inline(s) {
    let out = escape(s);
    out = out.replace(/`([^`]+)`/g, (_m, c) => `<code>${c}</code>`);
    out = out.replace(/\*\*([^*]+)\*\*/g, (_m, b) => `<strong>${b}</strong>`);
    return out;
  }
  function escape(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // src/content/popover.ts
  var WIDTH = 380;
  var GAP = 22;
  var MARGIN = 10;
  var Popover = class {
    constructor(root, handlers) {
      this.handlers = handlers;
      this.el = document.createElement("div");
      this.el.className = "popover";
      this.el.style.display = "none";
      this.el.innerHTML = `
      <div class="head">
        <span class="dot"></span>
        <button class="persona" type="button" title="Switch persona"></button>
        <span class="status"></span>
        <button class="close" type="button" title="Dismiss (Esc)">&times;</button>
      </div>
      <div class="transcript"></div>
      <textarea class="input" rows="1" placeholder="Ask about what you're pointing at\u2026"></textarea>
    `;
      root.append(this.el);
      this.transcript = this.el.querySelector(".transcript");
      this.input = this.el.querySelector(".input");
      this.personaBtn = this.el.querySelector(".persona");
      this.status = this.el.querySelector(".status");
      this.personaBtn.addEventListener("click", () => handlers.onTogglePersona());
      this.el.querySelector(".close").addEventListener("click", () => handlers.onClose());
      this.input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          const text = this.input.value;
          this.input.value = "";
          this.autosize();
          handlers.onSubmit(text);
        } else if (e.key === "Escape") {
          e.preventDefault();
          handlers.onClose();
        }
      });
      this.input.addEventListener("input", () => this.autosize());
      for (const type of ["keydown", "keyup", "keypress"]) {
        this.el.addEventListener(type, (e) => e.stopPropagation());
      }
      this.transcript.addEventListener("mouseover", (e) => {
        const chip = e.target.closest(".chip");
        if (chip) handlers.onChipHover(chip.dataset.kind, chip.dataset.id);
      });
      this.transcript.addEventListener("click", (e) => {
        const a = e.target.closest("a[data-action='settings']");
        if (a) {
          e.preventDefault();
          handlers.onOpenSettings();
        }
      });
    }
    handlers;
    el;
    transcript;
    input;
    personaBtn;
    status;
    current = null;
    isOpen = false;
    get open() {
      return this.isOpen;
    }
    show(x, y, persona) {
      this.isOpen = true;
      this.setPersona(persona);
      this.status.textContent = "";
      this.transcript.innerHTML = "";
      this.current = null;
      this.el.style.display = "";
      this.position(x, y);
      requestAnimationFrame(() => {
        this.el.classList.add("open");
        this.input.focus();
        this.input.placeholder = `Enter to ask \xB7 empty for "${PERSONAS[persona].defaultQuestion}"`;
      });
    }
    focus() {
      this.input.focus();
    }
    hide() {
      this.isOpen = false;
      this.el.classList.remove("open");
      this.el.style.display = "none";
      this.input.value = "";
    }
    setPersona(p) {
      this.personaBtn.textContent = PERSONAS[p].label;
      if (this.isOpen) this.input.placeholder = `Enter to ask \xB7 empty for "${PERSONAS[p].defaultQuestion}"`;
    }
    setStatus(text) {
      this.status.textContent = text;
    }
    addUserTurn(text) {
      const div = document.createElement("div");
      div.className = "turn user";
      div.textContent = text;
      this.transcript.append(div);
      this.scrollToEnd();
    }
    beginAssistantTurn() {
      const div = document.createElement("div");
      div.className = "turn assistant";
      div.innerHTML = `<p><span class="caret"></span></p>`;
      this.transcript.append(div);
      this.current = div;
      this.scrollToEnd();
    }
    updateAssistantTurn(html, streaming) {
      if (!this.current) this.beginAssistantTurn();
      this.current.innerHTML = html + (streaming ? `<span class="caret"></span>` : "");
      this.scrollToEnd();
      this.reposition();
    }
    endAssistantTurn() {
      this.current?.querySelector(".caret")?.remove();
      this.current = null;
      this.input.focus();
    }
    showError(message, withSettingsLink = false) {
      this.current?.remove();
      this.current = null;
      const div = document.createElement("div");
      div.className = "turn error";
      div.textContent = message;
      if (withSettingsLink) {
        div.append(" ");
        const a = document.createElement("a");
        a.dataset.action = "settings";
        a.textContent = "Open settings";
        div.append(a);
      }
      this.transcript.append(div);
      this.scrollToEnd();
    }
    autosize() {
      this.input.style.height = "auto";
      this.input.style.height = `${Math.min(120, this.input.scrollHeight)}px`;
    }
    scrollToEnd() {
      this.transcript.scrollTop = this.transcript.scrollHeight;
    }
    anchor = { x: 0, y: 0 };
    position(x, y) {
      this.anchor = { x, y };
      this.reposition();
    }
    /** Place the panel below-right of the anchor, flipping to keep it on screen. */
    reposition() {
      const { x, y } = this.anchor;
      const h = this.el.offsetHeight || 120;
      let left = x + GAP;
      if (left + WIDTH + MARGIN > innerWidth) left = Math.max(MARGIN, x - GAP - WIDTH);
      let top = y + GAP;
      if (top + h + MARGIN > innerHeight) top = Math.max(MARGIN, innerHeight - h - MARGIN);
      this.el.style.left = `${left}px`;
      this.el.style.top = `${top}px`;
    }
  };

  // src/content/shadow.ts
  var LAG = 0.14;
  var GLIDE = 0.1;
  var ShadowCursor = class {
    el;
    pointer = { x: innerWidth / 2, y: innerHeight / 2 };
    pos = { ...this.pointer };
    glideTarget = null;
    frozen = false;
    seen = false;
    raf = 0;
    constructor(root) {
      this.el = document.createElement("div");
      this.el.className = "shadow hidden";
      this.el.innerHTML = ARROW_SVG;
      root.append(this.el);
      window.addEventListener("mousemove", this.onMove, { passive: true, capture: true });
      document.addEventListener("mouseleave", () => this.el.classList.add("hidden"));
      this.tick();
    }
    /** Last known pointer position in viewport coordinates. */
    get pointerPosition() {
      return { ...this.pointer };
    }
    get position() {
      return { ...this.pos };
    }
    /** Stop following the pointer and snap solid at the given point. */
    freeze(at) {
      this.frozen = true;
      if (at) this.pos = { ...at };
      this.glideTarget = null;
      this.el.classList.add("solid");
      this.el.classList.remove("hidden");
    }
    /** Resume trailing the pointer. */
    unfreeze() {
      this.frozen = false;
      this.glideTarget = null;
      this.el.classList.remove("solid", "thinking");
    }
    /** While frozen, drift toward a point (used to "point back" at an element). */
    glideTo(p) {
      if (!this.frozen) return;
      this.glideTarget = { ...p };
    }
    setThinking(on) {
      this.el.classList.toggle("thinking", on);
    }
    onMove = (e) => {
      this.pointer = { x: e.clientX, y: e.clientY };
      if (!this.seen) {
        this.pos = { ...this.pointer };
        this.seen = true;
      }
      if (!this.frozen) this.el.classList.remove("hidden");
    };
    tick = () => {
      const target = this.frozen ? this.glideTarget : this.pointer;
      if (target) {
        const k = this.frozen ? GLIDE : LAG;
        this.pos.x += (target.x - this.pos.x) * k;
        this.pos.y += (target.y - this.pos.y) * k;
        if (this.frozen && Math.hypot(target.x - this.pos.x, target.y - this.pos.y) < 0.5) {
          this.glideTarget = null;
        }
      }
      this.el.style.transform = `translate(${this.pos.x + 6}px, ${this.pos.y + 8}px)`;
      this.raf = requestAnimationFrame(this.tick);
    };
    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("mousemove", this.onMove, { capture: true });
      this.el.remove();
    }
  };
  var ARROW_SVG = `
<svg viewBox="0 0 22 26" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M3 2 L3 20 L8 15.5 L11.5 23.5 L14.8 22 L11.4 14.3 L18 14.3 Z"
        fill="#6366f1" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>
</svg>`;

  // src/content/index.ts
  if (!window.__shadowCursor) {
    window.__shadowCursor = true;
    boot();
  }
  function boot() {
    const overlay = createOverlay();
    const shadow = new ShadowCursor(overlay.root);
    const annotations = new Annotations(overlay.root);
    let persona = "critic";
    let session = null;
    void getSettings().then((s) => {
      persona = s.persona;
      popover.setPersona(persona);
    });
    const popover = new Popover(overlay.root, {
      onSubmit: (text) => void ask(text),
      onClose: dismiss,
      onTogglePersona: () => {
        persona = persona === "critic" ? "tutor" : "critic";
        popover.setPersona(persona);
        void saveSettings({ persona });
      },
      onChipHover: (kind, id) => {
        const el = session?.collected.elements.get(id);
        if (el) {
          annotations.flash(kind, el);
          shadow.glideTo(centerOf(el));
        }
      },
      onOpenSettings: () => void chrome.runtime.sendMessage({ type: "openOptions" })
    });
    chrome.runtime.onMessage.addListener((msg) => {
      if (msg?.type === "summon") toggle();
    });
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && popover.open) dismiss();
      },
      true
    );
    function toggle() {
      if (popover.open || session) dismiss();
      else void summon();
    }
    async function summon() {
      const { x, y } = shadow.pointerPosition;
      shadow.freeze({ x, y });
      const collected = collectContext(x, y);
      const s = { anchor: { x, y }, collected, shot: Promise.resolve(null), turns: [], port: null, busy: false };
      session = s;
      s.shot = captureRegion(x, y, overlay.hide, () => {
        overlay.show();
        if (popover.open) popover.focus();
      }).then((r) => {
        if (r) s.collected.context.shotBox = r.box;
        return r;
      });
      await Promise.race([s.shot, delay(400)]);
      if (session !== s) return;
      popover.show(x, y, persona);
    }
    function dismiss() {
      session?.port?.disconnect();
      session = null;
      popover.hide();
      annotations.clear();
      shadow.unfreeze();
    }
    async function ask(text) {
      if (!session || session.busy) return;
      const s = session;
      const prompt = text.trim() || PERSONAS[persona].defaultQuestion;
      s.busy = true;
      s.turns.push({ role: "user", text: prompt });
      popover.addUserTurn(prompt);
      popover.beginAssistantTurn();
      popover.setStatus("looking\u2026");
      shadow.setThinking(true);
      const shot = await s.shot;
      if (session !== s) return;
      const req = {
        type: "ask",
        persona,
        context: s.collected.context,
        image: shot ? { mediaType: "image/png", data: shot.data } : void 0,
        turns: s.turns
      };
      let acc = "";
      let pointed = false;
      const labelFor = (id) => {
        const info = s.collected.context.elements.find((e) => e.id === id);
        if (!info) return void 0;
        return info.text ? info.text.slice(0, 28) : info.role ?? info.tag;
      };
      const render = (streaming) => {
        const html = renderMarkup(acc, labelFor, ({ kind, id }) => {
          const el = s.collected.elements.get(id);
          if (!el) return;
          const added = annotations.add(kind, el);
          if (added && !pointed) {
            pointed = true;
            shadow.glideTo(centerOf(el));
          }
        });
        popover.updateAssistantTurn(html, streaming);
      };
      let port;
      try {
        port = chrome.runtime.connect({ name: "ask" });
      } catch {
        finish();
        popover.showError("Shadow Cursor was updated. Reload this page to reconnect.");
        return;
      }
      s.port = port;
      popover.setStatus("thinking\u2026");
      port.onMessage.addListener((msg) => {
        if (session !== s) return;
        switch (msg.type) {
          case "delta":
            acc += msg.text;
            render(true);
            break;
          case "done":
            render(false);
            s.turns.push({ role: "assistant", text: acc });
            popover.setStatus(shortModel(msg.model));
            finish();
            break;
          case "error":
            popover.setStatus("");
            if (acc) {
              render(false);
              s.turns.push({ role: "assistant", text: acc });
            }
            popover.showError(msg.message, msg.code === "no_key" || msg.code === "auth");
            finish();
            break;
        }
      });
      port.onDisconnect.addListener(() => {
        if (session === s && s.busy) {
          popover.setStatus("");
          popover.showError("Lost connection to the extension.");
          finish();
        }
      });
      port.postMessage(req);
      function finish() {
        s.busy = false;
        s.port = null;
        shadow.setThinking(false);
        popover.endAssistantTurn();
      }
    }
  }
  function delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function shortModel(model) {
    return model.replace(/^claude-/, "").replace(/-(\d)-(\d)$/, " $1.$2").replace(/-(\d)$/, " $1").replace(/^\w/, (c) => c.toUpperCase());
  }
})();
})(mock);
// Keep the original panel usable at phone widths. Add touch submission to the fixture.
const r=root(),style=document.createElement('style');
style.textContent='.input{font-size:16px}.head button{min-height:40px}.head .close{min-width:42px}.send-example{margin:4px 12px 12px;border:0;border-radius:6px;background:#d6d3ff;color:#191733;padding:12px;font:600 14px system-ui;cursor:pointer}@media(max-width:780px){.popover{width:calc(100vw - 24px);left:12px!important;top:var(--demo-top,265px)!important;max-height:calc(100vh - var(--demo-top,265px) - 8px);overflow:auto}.transcript{min-height:0}.input{flex-shrink:0}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}';
r.append(style);
function fit(){document.querySelector('shadow-cursor-host').style.setProperty('--demo-top',Math.max(8,Math.min(innerHeight-225,document.querySelector('#save').getBoundingClientRect().bottom+18))+'px')}
fit();window.addEventListener('resize',fit);window.addEventListener('scroll',fit);
const send=document.createElement('button');send.textContent='Run scripted reply';send.className='send-example';send.onclick=()=>r.querySelector('.input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));r.querySelector('.popover').append(send);
r.querySelector('.close').addEventListener('click',()=>{status.textContent='Marks cleared. Choose another button.';document.querySelector('#save').focus()});
})();
{
const s=document.querySelector('shadow-cursor-host').shadowRoot;
s.querySelector('.transcript').setAttribute('aria-live','polite');
const css=document.createElement('style');css.textContent='@media(min-width:961px){.popover{left:calc(50vw + 40px)!important;top:135px!important;max-height:calc(100vh - 150px);overflow:auto}}.input{min-height:66px}.send-example{flex-shrink:0}';s.append(css);
s.querySelector('.input').placeholder='Press Enter or run the sample below. Replies are scripted.';
}
