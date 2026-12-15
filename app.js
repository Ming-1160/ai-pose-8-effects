// AI 姿勢追蹤 · 八個效果 — browser demo.
// Logic mirrors the Revision28 answer notebooks (L01–L10). The camera frame is
// mirrored first (cv2.flip) and then sent to MediaPipe, same as the Python code.
// Nothing leaves the browser.
import { EFFECTS } from "./effects.js";
import { labs, grade, starterCode } from "./exercises.js";

const W = 1280, H = 720;
const $ = (id) => document.getElementById(id);
const view = $("view");
const ctx = view.getContext("2d");
const work = document.createElement("canvas");
work.width = 640; work.height = 360;
const wctx = work.getContext("2d", { willReadFrequently: false });

const CONNECTIONS = [[0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,8],[9,10],[11,12],[11,13],[13,15],[15,17],[15,19],[15,21],[17,19],[12,14],[14,16],[16,18],[16,20],[16,22],[18,20],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28],[27,29],[28,30],[29,31],[30,32],[27,31],[28,32]];
const VIS = 0.7;

// OpenCV BGR tuples from the notebooks, converted to CSS colours.
const C = {
  white: "rgb(255,255,255)", green: "rgb(0,255,0)", cyanBGR: "rgb(0,255,255)", orangeBGR: "rgb(255,165,0)",
  red: "rgb(255,0,0)", gray: "rgb(160,160,160)",
};

// ---------- state ----------
const state = {
  effect: EFFECTS[0],
  source: null,           // "camera" | "demo" | null
  params: {},             // effectId -> {KEY: value}
  mirror: true, numbers: false,
  sound: false,
};
const drafts = {};
for (const e of EFFECTS) {
  state.params[e.id] = { ...Object.fromEntries(e.params.map((p) => [p.key, p.value])), ...labs[e.id].starter };
  drafts[e.id] = starterCode(e.id);
}
const P = () => state.params[state.effect.id];

let session = newSession();
function newSession() {
  return { start: false, stage: null, count: 0, good: 0, minimum: null, cycleClear: true, results: [],
    lastDepthOk: null, side: null, cue: null, lastWarn: 0, angle: null };
}

// ---------- tabs + info ----------
function buildTabs() {
  const tabs = $("tabs");
  tabs.innerHTML = "";
  for (const e of EFFECTS) {
    const b = document.createElement("button");
    b.className = "tab"; b.type = "button"; b.dataset.id = e.id;
    b.setAttribute("role", "tab");
    b.innerHTML = `<b>效果 ${e.id}</b><small>${e.short}</small><span class="lesson">${e.lesson}</span>`;
    b.addEventListener("click", () => selectEffect(e.id));
    tabs.appendChild(b);
  }
}

function selectEffect(id) {
  const e = EFFECTS.find((x) => x.id === id);
  if (!e) return;
  state.effect = e;
  newSet(false);
  stopRecording();
  for (const b of document.querySelectorAll(".tab")) b.setAttribute("aria-selected", String(+b.dataset.id === id));
  const info = $("info");
  info.innerHTML = `
    <h2><span class="num">效果 ${e.id}</span>${e.title}</h2>
    <p class="tagline"><span class="chip">${e.lesson}</span>${e.tagline}</p>
    <h3>這個效果學甚麼</h3>
    <ul>${e.learn.map((x) => `<li>${x}</li>`).join("")}</ul>
    <div class="try"><h3>你試下</h3><ol>${e.tryit.map((x) => `<li>${x}</li>`).join("")}</ol></div>`;
  showExercise();
  renderCode();
  updateControls();
  try { history.replaceState(null, "", `#${id}`); } catch (_) {}
}

function newSet(start) {
  session = newSession();
  session.start = start && state.effect.id >= 5;
  demoStart = performance.now();
  $("resultNote").hidden = true;
  $("repLog").hidden = true;
  $("repLog").replaceChildren();
}

function showExercise() {
  const { id, lesson } = state.effect, task = labs[id];
  $("step").textContent = lesson + "   /   效果 " + id;
  $("nextBtn").hidden = id === 8;
  $("labTitle").textContent = task.title;
  $("task").textContent = task.prompt;
  $("explanation").textContent = task.why;
  for (const box of ["why", "more", "reference"]) $(box).open = false;
  $("editor").value = drafts[id];
  $("editor").rows = Object.keys(task.starter).length;
  preview();
}

function preview(ran = false) {
  const { id } = state.effect;
  const src = $("editor").value;
  drafts[id] = src;
  const result = grade(state.effect, src);
  const out = $("feedback");
  $("editor").setAttribute("aria-invalid", String(!!result.error));
  if (result.error) {
    out.dataset.kind = "error";
    out.textContent = result.error + " 畫面沿用上次設定。";
  } else if (!ran && src === starterCode(id)) {
    out.dataset.kind = "";
    out.textContent = "可以先執行原本的設定，再改數字或文字作比較。";
  } else {
    out.dataset.kind = result.pass ? "pass" : "retry";
    if (result.pass && (!ran || id === 8)) {
      out.textContent = ran ? "✓ 設定正確。每次站直後，看看哪一下有計入 Good。" : "✓ 寫法和設定正確。先估結果，再按「執行及檢查」。";
    } else {
      out.textContent = (result.pass ? "✓ 設定正確。" : "寫法正確，試調整規則。") + result.message
        + (ran ? "" : " 按執行套用。");
    }
  }
  return result;
}

function applySettings(values) {
  Object.assign(P(), values);
  state.mirror = state.params[1].MIRROR;
  state.numbers = state.params[2].SHOW_IDS;
  renderCode();
  updateControls();
}
function runLab() {
  const result = preview(true);
  if (result.error) { $("editor").focus(); return; }
  newSet(true);
  applySettings(result.values);
}
function resetLab() {
  const { id } = state.effect;
  $("editor").value = starterCode(id);
  newSet(false);
  applySettings(labs[id].starter);
  preview();
}
function activeRule() {
  const p = P();
  switch (state.effect.id) {
    case 1: return state.mirror ? "鏡像開啟" : "鏡像關閉";
    case 2: return state.numbers ? "顯示點號" : "隱藏點號";
    case 3: return "手肘 " + p.ELBOW;
    case 7: return "肩膊 ≤ " + p.SHOULDER_GAP + "　前臂 ≤ " + p.FOREARM_GAP;
    case 8: return "深度 ≤ " + p.DEPTH + "°　目標 " + p.TARGET_REPS + " 次";
    default: return "屈手 ≤ " + p.BENT + "°　伸直 ≥ " + p.STRAIGHT + "°";
  }
}

function fill(code) {
  return code.replace(/\{\{(\w+)\}\}/g, (_, k) => String(P()[k] ?? k));
}
function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function highlight(code) {
  // tiny Python highlighter: comments, strings, keywords, numbers, function names
  const re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(import|from|as|def|return|if|elif|else|while|for|in|not|and|or|is|None|True|False|with|break|try|except|raise|lambda)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()/g;
  let out = "", last = 0, m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const t = esc(m[0]);
    if (m[1]) out += `<span class="com">${t}</span>`;
    else if (m[2]) out += `<span class="str">${t}</span>`;
    else if (m[3]) out += `<span class="kw">${t}</span>`;
    else if (m[4]) out += `<span class="num">${t}</span>`;
    else out += `<span class="fn">${t}</span>`;
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}

function renderCode() {
  const box = $("code");
  box.innerHTML = "";
  for (const s of state.effect.snippets) {
    const code = fill(s.code);
    const d = document.createElement("div");
    d.className = "snip";
    d.innerHTML = `<div class="snip-head"><span>${s.label}</span></div><pre><code></code></pre>`;
    d.querySelector("code").innerHTML = highlight(code);
    box.appendChild(d);
  }
}

function updateControls() {
  const m = state.effect.mode;
  const counting = ["press", "curl", "posture", "squat"].includes(m);
  $("startBtn").hidden = !counting || !state.source;
  $("soundBtn").hidden = !["posture", "squat"].includes(m) || !state.source;
  $("recBtn").hidden = m !== "squat" || !state.source;
  $("cardBtn").hidden = m !== "squat" || !state.source;
  $("nameWrap").hidden = m !== "squat";
  $("liveRule").textContent = activeRule();
  $("sourceLabel").textContent = state.source === "camera" ? "鏡頭模式 · 即時辨認" : "示範模式 · 模擬動作";
  $("startBtn").textContent = session.start ? "暫停計數" : session.done ? "再試一組" : session.paused ? "繼續計數" : "開始計數";
  $("startBtn").className = "btn " + (session.start ? "green" : "orange");
  $("soundBtn").innerHTML = `${state.sound ? "🔊" : "🔈"} 聲音：${state.sound ? "開" : "關"} <kbd>S</kbd>`;
  $("camBtn").classList.toggle("on", state.source === "camera");
  $("demoBtn").classList.toggle("on", state.source === "demo");
}

// ---------- math (same as notebooks) ----------
function calculateAngle(a, b, c) {
  if (!a || !b || !c) return null;
  const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1];
  if (![ux, uy, vx, vy].every(Number.isFinite)) return null;
  if (Math.hypot(ux, uy) === 0 || Math.hypot(vx, vy) === 0) return null;
  let ang = Math.abs((Math.atan2(vy, vx) - Math.atan2(uy, ux)) * 180 / Math.PI);
  if (ang > 180) ang = 360 - ang;
  return ang;
}
const vis = (p) => (p && Number.isFinite(p.visibility) ? p.visibility : 1);
function pointsClear(lm, ids) {
  if (!lm) return false;
  return ids.every((i) => lm[i] && Number.isFinite(lm[i].x) && Number.isFinite(lm[i].y) && vis(lm[i]) >= VIS);
}
function px(p) { return [Math.trunc(p.x * W), Math.trunc(p.y * H)]; }
function getArmPoints(lm) {
  if (!lm || lm.length < 16) return null;
  const ids = P().ELBOW === 14 ? [12, 14, 16] : [11, 13, 15];
  if (!pointsClear(lm, ids)) return null;
  return ids.map((i) => px(lm[i]));
}
function armFeedback(angle) {
  const { BENT, STRAIGHT } = P();
  if (angle == null || !Number.isFinite(angle) || angle < 0 || angle > 180) return ["UNKNOWN", "Show arm", C.gray];
  if (angle <= BENT) return ["BENT", "Bent", C.cyanBGR];
  if (angle >= STRAIGHT) return ["STRAIGHT", "Straight", C.green];
  return ["MIDDLE", "Keep moving", C.orangeBGR];
}
function pressCount(st, stage, count) {
  if (st === "STRAIGHT") return ["UP", count];
  if (st === "BENT" && stage === "UP") return ["DOWN", count + 1];
  if (st === "BENT") return ["DOWN", count];
  return [stage, count];
}
function curlCount(st, stage, count) {
  if (st === "BENT") return ["UP", count];
  if (st === "STRAIGHT" && stage === "UP") return ["DOWN", count + 1];
  if (st === "STRAIGHT") return ["DOWN", count];
  return [stage, count];
}
function shouldersLevel(lm) {
  if (!pointsClear(lm, [11, 12])) return null;
  return Math.abs(lm[11].y - lm[12].y) <= P().SHOULDER_GAP;
}
function forearmsVertical(lm) {
  if (!pointsClear(lm, [13, 14, 15, 16])) return null;
  const g = P().FOREARM_GAP;
  return !(Math.abs(lm[13].x - lm[15].x) > g || Math.abs(lm[14].x - lm[16].x) > g);
}
// squat
const LEGS = { left: [23, 25, 27], right: [24, 26, 28] };
const validAngle = (a) => typeof a === "number" && Number.isFinite(a) && a >= 0 && a <= 180;
function clearLeg(lm, ids) {
  return !!lm && ids.every((i) => { const p = lm[i]; return p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 && vis(p) >= VIS && vis(p) <= 1; });
}
function chooseLeg(lm, prev) {
  const eligible = Object.keys(LEGS).filter((s) => clearLeg(lm, LEGS[s]));
  if (eligible.includes(prev)) return prev;
  if (!eligible.length) return null;
  const score = (s) => LEGS[s].reduce((t, i) => t + vis(lm[i]), 0);
  return eligible.reduce((a, b) => (score(b) > score(a) ? b : a));
}
function squatFeedback(angle) {
  const { BENT, STRAIGHT } = P();
  if (!validAngle(angle)) return ["UNKNOWN", "Not clear", C.gray];
  if (angle < BENT) return ["BENT", "Stand up", C.cyanBGR];
  if (angle > STRAIGHT) return ["STRAIGHT", "Stand tall", C.green];
  return ["MIDDLE", "Keep moving", C.orangeBGR];
}
function squatCount(st, stage, count) {
  if (st === "BENT") return ["DOWN", count];
  if (st === "STRAIGHT" && stage === "DOWN") return ["UP", count + 1];
  if (st === "STRAIGHT") return ["UP", count];
  return [stage, count];
}
const checkDepth = (a) => (validAngle(a) ? a <= P().DEPTH : null);

// ---------- drawing helpers (OpenCV look) ----------
function putText(text, x, y, scale, color, opts = {}) {
  ctx.font = `${opts.bold === false ? "" : "bold "}${Math.round(scale * 30)}px Arial, Helvetica, sans-serif`;
  ctx.textBaseline = "alphabetic";
  if (opts.box) {
    const w = ctx.measureText(text).width, h = scale * 26;
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(x - 6, y - h - 4, w + 12, h + 12);
  } else {
    ctx.lineWidth = Math.max(3, scale * 4); ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineJoin = "round";
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
function line(a, b, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}
function drawSkeleton(lm) {
  if (!lm) { putText("Move into view", 40, 70, 1.4, C.red); return false; }
  for (const [a, b] of CONNECTIONS) {
    if (vis(lm[a]) < 0.5 || vis(lm[b]) < 0.5) continue;
    line(px(lm[a]), px(lm[b]), "rgb(224,224,224)", 3);
  }
  for (let i = 0; i < lm.length; i++) {
    if (vis(lm[i]) < 0.5) continue;
    const [x, y] = px(lm[i]);
    ctx.fillStyle = "rgb(255,0,0)"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (state.numbers && state.effect.mode === "skeleton") {
      const big = [11, 13, 15, 12, 14, 16, 23, 24, 25, 26, 27, 28].includes(i);
      putText(String(i), x + 7, y - 6, big ? 0.8 : 0.55, big ? "rgb(255,220,0)" : "#fff", { bold: true });
    }
  }
  return true;
}
function drawArmAngle(points) {
  if (!points) return null;
  const angle = calculateAngle(...points);
  if (angle == null) return null;
  const [s, e, w] = points;
  line(s, e, C.green, 6); line(e, w, C.green, 6);
  // arc at the elbow so students can "see" the angle
  const a1 = Math.atan2(s[1] - e[1], s[0] - e[0]), a2 = Math.atan2(w[1] - e[1], w[0] - e[0]);
  let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  ctx.strokeStyle = "rgba(249,115,22,0.95)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(e[0], e[1], 34, a1, a1 + d, d < 0); ctx.stroke();
  putText(`Angle: ${angle.toFixed(0)} deg`, 40, 140, 1.4, C.white);
  return angle;
}
function ruleLabel(name, r) {
  if (r == null) return [`${name}: Not clear`, C.gray];
  return r ? [`${name}: OK`, C.green] : [`${name}: Adjust`, C.red];
}

// ---------- per-effect frame logic ----------
function runEffect(lm, now) {
  const m = state.effect.mode;
  const stats = [];
  if (m === "camera") {
    putText(state.mirror ? "My AI Camera  (flip = ON)" : "My AI Camera  (flip = OFF)", 40, 70, 1.0, C.white);
    stats.push(["鏡像", state.mirror ? "開" : "關", "orange"]);
    return stats;
  }
  if (m === "squat") return runSquat(lm, now);

  const seen = drawSkeleton(lm);
  stats.push(["見到人", seen ? "是" : "否", seen ? "green" : "red"]);
  if (m === "skeleton") {
    stats.push(["關節點", lm ? lm.length : 0, ""]);
    return stats;
  }
  const angle = drawArmAngle(getArmPoints(lm));
  stats.push(["手肘角度", angle == null ? "--" : `${angle.toFixed(0)}°`, ""]);
  if (m === "angle") return stats;

  const [st, text, color] = armFeedback(angle);
  putText(text, 40, 210, 1.4, color);
  stats.push(["狀態", st, st === "BENT" ? "" : st === "STRAIGHT" ? "green" : "orange"]);
  if (m === "feedback") return stats;

  let shouldersOk = null, forearmsOk = null, postureOk = null;
  if (m === "posture") {
    shouldersOk = shouldersLevel(lm);
    forearmsOk = forearmsVertical(lm);
    postureOk = shouldersOk == null || forearmsOk == null ? null : shouldersOk && forearmsOk;
    drawShoulderGuide(lm, shouldersOk);
    const [t1, c1] = ruleLabel("Shoulders", shouldersOk);
    const [t2, c2] = ruleLabel("Forearms", forearmsOk);
    putText(t1, 40, H - 125, 0.75, c1); putText(t2, 40, H - 97, 0.75, c2);
    drawMeasurements(lm);
  }

  const prev = session.count;
  if (session.start) {
    const fn = m === "curl" ? curlCount : pressCount;
    [session.stage, session.count] = fn(st, session.stage, session.count);
    if (m === "posture" && session.count > prev) {
      if (postureOk) session.good += 1;
      session.cue = { until: now + 1000, ...completionLabel(shouldersOk, forearmsOk) };
      beep(postureOk ? "good" : "rep");
    }
    if (m !== "posture" && session.count > prev) beep("rep");
    if (m === "posture" && postureOk === false && now - session.lastWarn > 1500) { session.lastWarn = now; beep("warn"); }
  }
  const mode = session.start ? "COUNTING" : "PAUSED";
  if (m === "posture") {
    putText(`Reps: ${session.count} | Good: ${session.good}`, 40, 280, 1.0, C.white);
    putText(`${mode} | Sound: ${state.sound ? "ON" : "OFF"}`, 40, 340, 0.75, C.white);
    putText("C: count / pause | S: sound", 40, 380, 0.7, C.white);
    if (session.cue && now < session.cue.until) {
      ctx.font = "bold 64px Arial"; const w = ctx.measureText(session.cue.text).width;
      putText(session.cue.text, (W - w) / 2, H / 2 + 20, 2.1, session.cue.color, { box: true });
    }
    stats.push(["Reps", session.count, "orange"], ["Good", session.good, "green"]);
    stats.push(["肩膊", shouldersOk == null ? "看不清" : shouldersOk ? "平" : "要調整", shouldersOk === false ? "red" : "green"]);
    stats.push(["前臂", forearmsOk == null ? "看不清" : forearmsOk ? "直" : "要調整", forearmsOk === false ? "red" : "green"]);
  } else {
    putText(`Reps: ${session.count}`, 40, 280, 1.4, C.white);
    putText(mode, 40, 350, 1.0, C.white);
    putText("C: count / pause", 40, 410, 0.8, C.white);
    stats.push(["Reps", session.count, "orange"], ["模式", session.start ? "計數中" : "暫停", session.start ? "green" : ""]);
  }
  stats.push(["stage", session.stage ?? "None", ""]);
  return stats;
}
function completionLabel(s, f) {
  if (s == null || f == null) return { text: "NOT CLEAR", color: C.gray };
  if (s && f) return { text: "GOOD +1", color: C.green };
  const r = []; if (!f) r.push("Forearms"); if (!s) r.push("Shoulders");
  return { text: "NO GOOD: " + r.join(" + "), color: C.red };
}
function drawShoulderGuide(lm, ok) {
  if (ok !== false || !pointsClear(lm, [11, 12])) return;
  const [x1, y1] = px(lm[11]), [x2, y2] = px(lm[12]);
  line([x1, y1], [x2, y2], C.red, 5);
  const low = Math.max(y1, y2);
  ctx.globalAlpha = 0.5; line([x1, low], [x2, low], C.green, 8); ctx.globalAlpha = 1;
}
function drawMeasurements(lm) {
  const rows = [["Shoulders", [11, 12], "y", P().SHOULDER_GAP], ["Left forearm", [13, 15], "x", P().FOREARM_GAP], ["Right forearm", [14, 16], "x", P().FOREARM_GAP]];
  ctx.fillStyle = "rgba(25,25,25,0.82)"; ctx.fillRect(W - 470, H - 120, 460, 110);
  rows.forEach(([name, ids, f, th], i) => {
    let label, color;
    if (pointsClear(lm, ids)) {
      const gap = Math.abs(lm[ids[0]][f] - lm[ids[1]][f]);
      label = `${name} ${gap.toFixed(3)} / ${th.toFixed(2)}`; color = gap <= th ? C.green : C.red;
    } else { label = `${name} -- / ${th.toFixed(2)} (Not clear)`; color = C.gray; }
    putText(label, W - 455, H - 85 + i * 32, 0.7, color, { bold: true });
  });
}

function runSquat(lm, now) {
  const stats = [];
  drawSkeleton(lm);
  let angle = null;
  if (lm) {
    session.side = chooseLeg(lm, session.side);
    for (const [name, ids] of Object.entries(LEGS)) {
      if (!ids.every((i) => lm[i] && lm[i].x >= 0 && lm[i].x <= 1 && lm[i].y >= 0 && lm[i].y <= 1)) continue;
      const p = ids.map((i) => px(lm[i]));
      const col = name === session.side ? C.green : C.gray;
      line(p[0], p[1], col, 7); line(p[1], p[2], col, 7);
    }
    if (session.side) {
      const p = LEGS[session.side].map((i) => [lm[i].x * W, lm[i].y * H]);
      angle = calculateAngle(...p);
      if (angle != null) angle = Math.round(angle * 1000000) / 1000000;
    }
  } else session.side = null;
  session.angle = angle;
  const [st, msg, msgColor] = squatFeedback(angle);
  // advance_session (Squat_Support.py)
  if (session.start && !session.done) {
    const active = session.stage === "DOWN" || st === "BENT";
    if (st === "BENT" && session.stage !== "DOWN") session.lastDepthOk = null;
    if (active) {
      if (validAngle(angle)) session.minimum = session.minimum == null ? angle : Math.min(session.minimum, angle);
      else session.cycleClear = false;
    }
    const prev = session.count;
    [session.stage, session.count] = squatCount(st, session.stage, session.count);
    if (session.count > prev) {
      session.lastDepthOk = session.cycleClear ? checkDepth(session.minimum) : null;
      if (session.lastDepthOk) session.good += 1;
      const why = !session.cycleClear ? "曾經看不清，不加 Good" :
        session.lastDepthOk ? "達到深度，Good +1" : "未達設定深度，Good +0";
      const detail = "第 " + session.count + " 次 · 最低 " + session.minimum.toFixed(1) + "° · " + why;
      session.results.push({ angle: session.minimum, good: session.lastDepthOk });
      const chip = document.createElement("li");
      chip.textContent = session.count + " · " + (session.lastDepthOk === null ? "不清晰" : session.minimum.toFixed(1) + "°") +
        (session.lastDepthOk ? " ✓ Good" : " / +0");
      chip.classList.toggle("good", !!session.lastDepthOk);
      $("repLog").hidden = false;
      $("repLog").append(chip);
      if (session.count >= P().TARGET_REPS) {
        session.done = true;
        session.start = false;
        updateControls();
      }
      $("resultNote").hidden = false;
      $("resultNote").textContent = detail + (session.done ? "。完成！按「結果卡」儲存。" : "。");
      session.minimum = null; session.cycleClear = true;
      beep(session.lastDepthOk ? "good" : "rep");
    }
  }
  // hud_items
  const depth = checkDepth(session.minimum);
  const needsDepth = (session.stage === "DOWN" && depth === false) || (st === "STRAIGHT" && session.lastDepthOk === false);
  let prompt, color;
  if (angle == null) { prompt = "Not clear - show hip, knee and ankle"; color = C.gray; }
  else if (needsDepth) { prompt = "Go lower (class rule)"; color = C.red; }
  else { prompt = msg; color = msgColor; }
  const target = P().TARGET_REPS;
  if (session.done) { prompt = "Done!"; color = C.green; }
  else if (!session.start) { prompt = "PAUSED - C to start"; color = C.white; }
  const name = coachName();
  const rec = recorder ? " | REC" : "";
  putText(name + rec, 30, H * 0.07, 1.1, recorder ? C.red : C.white, { box: true });
  putText(`Reps: ${session.count}   Good: ${session.good}`, 30, H * 0.19, 2.1, C.white, { box: true });
  putText(prompt, 30, H * 0.30, 1.45, color, { box: true });
  putText(`Knee: ${angle == null ? "--" : angle.toFixed(0)} deg | Target: ${target} | Sound: ${state.sound ? "ON" : "OFF"}`, 30, H * 0.385, 0.85, C.white, { box: true });
  putText("GREEN: measuring this leg", 30, H * 0.835, 0.85, C.green, { box: true });
  putText("GRAY: other leg / not clear (not wrong)", 30, H * 0.89, 0.75, C.gray, { box: true });
  putText("C: start / pause | S: sound | R: record | P: save card", 30, H * 0.965, 0.7, C.white, { box: true });
  stats.push(["膝角度", angle == null ? "--" : `${angle.toFixed(0)}°`, ""], ["Reps", session.count, "orange"], ["Good", session.good, "green"],
    ["今次最低", session.minimum == null ? "--" : `${session.minimum.toFixed(0)}°`, depth === false ? "red" : ""],
    ["量度", session.side === "left" ? "左腳" : session.side === "right" ? "右腳" : "--", ""]);
  return stats;
}

function coachName() {
  return $("coachName").value.trim() || "My Squat Coach";
}

// ---------- sound ----------
let audioCtx = null;
function beep(kind) {
  if (!state.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === "warn" ? [[220, 0, 0.18], [196, 0.2, 0.18]] : kind === "good" ? [[660, 0, 0.1], [880, 0.11, 0.16]] : [[600, 0, 0.12]];
    for (const [f, t, d] of notes) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = kind === "warn" ? "square" : "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.18, audioCtx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + d);
      o.connect(g).connect(audioCtx.destination); o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + d + 0.05);
    }
  } catch (_) {}
}

// ---------- recording + result card (effect 8) ----------
let recorder = null;
function toggleRecording() {
  if (recorder) { stopRecording(); return; }
  if (!view.captureStream || !window.MediaRecorder) { notifyUser("這個瀏覽器不支援錄影，可改用結果卡。"); return; }
  const stream = view.captureStream(30);
  const type = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
  recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [], current = recorder;
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: current.mimeType || type || "video/webm" });
    stream.getTracks().forEach(t => t.stop());
    download(blob, `${coachName().replace(/ /g, "_")}_${stamp()}.${(type || "").includes("mp4") ? "mp4" : "webm"}`);
  };
  recorder.start();
  $("recDot").hidden = false;
  $("recBtn").innerHTML = "⏹ 停止錄影 <kbd>R</kbd>";
}
function stopRecording() {
  if (!recorder) return;
  const r = recorder;
  r.stop(); recorder = null;
  $("recDot").hidden = true;
  $("recBtn").innerHTML = "⏺ 錄影 <kbd>R</kbd>";
}
function saveCard() {
  const c = document.createElement("canvas"); c.width = 800; c.height = 480;
  const g = c.getContext("2d");
  g.fillStyle = "rgb(33,38,42)"; g.fillRect(0, 0, 800, 480);
  g.fillStyle = "#F97316"; g.fillRect(0, 0, 800, 10);
  const trail = session.results.slice(-3).map(({angle, good}, i) =>
    "#" + (Math.max(0, session.count - 3) + i + 1) + "  " + (good === null ? "?" : angle.toFixed(1) + "°") + (good ? "  Good" : "  +0"));
  const lines = [["AI POSE   /   " + (state.source === "demo" ? "示範模式 DEMO" : "鏡頭模式 LIVE"), 0.85],
    [coachName(), 1.2], [`Reps: ${session.count}     Good: ${session.good}`, 1.3],
    [`DEPTH = ${P().DEPTH}     TARGET_REPS = ${P().TARGET_REPS}`, 0.92], [trail.join("     "), 0.77]];
  lines.forEach(([t, s], i) => { g.font = `bold ${Math.round(s * 34)}px Arial`; g.fillStyle = "#fff"; g.fillText(t, 40, 65 + i * 83, 720); });
  c.toBlob((b) => download(b, `result_${stamp()}.png`), "image/png");
}
function stamp() { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; }
function download(blob, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- demo figure (no camera needed) ----------
// Builds 33 landmarks in a 1280x720 frame, then normalises them like MediaPipe.
function demoLandmarks(t) {
  const m = state.effect.mode;
  if (m === "squat") return demoSquat(t);
  const pts = new Array(33);
  const set = (i, x, y, v = 0.99) => { pts[i] = { x: x / W, y: y / H, z: 0, visibility: v }; };
  const cx = 640, period = m === "curl" ? 3.2 : 3.0;
  const ph = (t / period) % 1;                     // 0..1 per rep
  const rep = Math.floor(t / period);
  const u = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI); // 0 → 1 → 0
  const tilt = m === "posture" && rep % 3 === 2 ? 70 : 0; // every 3rd rep: uneven shoulders
  const sy = 245;
  const LS = [cx + 85, sy - tilt / 2], RS = [cx - 85, sy + tilt / 2];
  // head
  set(0, cx, 150); set(1, cx + 10, 138); set(2, cx + 18, 137); set(3, cx + 26, 138); set(4, cx - 10, 138); set(5, cx - 18, 137); set(6, cx - 26, 138);
  set(7, cx + 38, 148); set(8, cx - 38, 148); set(9, cx + 12, 172); set(10, cx - 12, 172);
  set(11, ...LS); set(12, ...RS);
  // hips / legs
  set(23, cx + 55, 450); set(24, cx - 55, 450); set(25, cx + 60, 560); set(26, cx - 60, 560);
  set(27, cx + 62, 665); set(28, cx - 62, 665); set(29, cx + 66, 685); set(30, cx - 66, 685); set(31, cx + 85, 690); set(32, cx - 85, 690);
  const upper = 115, fore = 105;
  for (const [sgn, S, E, Wr, ex] of [[1, LS, 13, 15, [17, 19, 21]], [-1, RS, 14, 16, [18, 20, 22]]]) {
    let elbow, wrist;
    if (m === "curl") {
      // upper arm hangs down; forearm swings up (angle 175 → 35)
      const ang = 175 - (rep % 2 === 0 ? 140 : 110) * u;
      elbow = [S[0] + sgn * 12, S[1] + upper];
      const a = (180 - ang) * Math.PI / 180 + Math.atan2(12, upper);                 // 0 when straight
      wrist = [elbow[0] + sgn * Math.sin(a) * fore, elbow[1] + Math.cos(a) * fore];
    } else {
      // shoulder press: bottom = upper arm out, forearm up (elbow ~68°); top = arm straight up (~178°)
      const a1 = (0 + 72 * u) * Math.PI / 180;               // upper arm angle above horizontal
      elbow = [S[0] + sgn * Math.cos(a1) * upper, S[1] - Math.sin(a1) * upper];
      const a2 = (112 - 38 * u) * Math.PI / 180;             // forearm direction
      // On rep 2, shift the other wrist only: keep the measured elbow
      // moving normally so the rep still completes with a failed posture rule.
      const bad = m === "posture" && rep % 3 === 1 && sgn === -1 ? -1.26 : 0;
      wrist = [elbow[0] + sgn * Math.cos(a2 - bad) * fore, elbow[1] - Math.sin(a2 - bad) * fore];
    }
    set(E, ...elbow); set(Wr, ...wrist);
    ex.forEach((k, j) => set(k, wrist[0] + sgn * (j - 1) * 8, wrist[1] - 14));
  }
  return pts;
}
function demoSquat(t) {
  const pts = new Array(33);
  const set = (i, x, y, v = 0.99) => { pts[i] = { x: x / W, y: y / H, z: 0, visibility: v }; };
  const period = 3.4, ph = (t / period) % 1, rep = Math.floor(t / period);
  const u = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI);
  const deepest = [65, 75, 85][rep % 3]; // same inputs when comparing two rules
  const k = 176 - (176 - deepest) * Math.min(1, u * 1.04);                       // knee angle
  const half = ((180 - k) / 2) * Math.PI / 180;
  const ankle = [600, 660], shank = 170, thigh = 170, torso = 200;
  const knee = [ankle[0] + Math.sin(half) * shank, ankle[1] - Math.cos(half) * shank];
  const hip = [knee[0] - Math.sin(half) * thigh, knee[1] - Math.cos(half) * thigh];
  const lean = half * 0.75;
  const sh = [hip[0] + Math.sin(lean) * torso, hip[1] - Math.cos(lean) * torso];
  const head = [sh[0] + Math.sin(lean) * 70 + 15, sh[1] - Math.cos(lean) * 70];
  for (let i = 0; i <= 10; i++) set(i, head[0] + (i === 0 ? 25 : i < 7 ? 15 : i < 9 ? -10 : 18), head[1] + (i < 7 ? -10 : i < 9 ? 0 : 22), i === 8 || (i > 3 && i < 7) ? 0.4 : 0.99);
  const reach = 0.5 + 0.5 * u;
  const elbow = [sh[0] + 60 + 40 * reach, sh[1] + 60 - 40 * reach], wrist = [elbow[0] + 105, elbow[1] - 10 * reach];
  set(11, ...sh); set(12, sh[0] - 8, sh[1] + 4, 0.45);
  set(13, ...elbow); set(14, elbow[0] - 8, elbow[1] + 4, 0.45);
  set(15, ...wrist); set(16, wrist[0] - 8, wrist[1] + 4, 0.45);
  [17, 19, 21].forEach((i) => set(i, wrist[0] + 14, wrist[1])); [18, 20, 22].forEach((i) => set(i, wrist[0] + 6, wrist[1] + 4, 0.4));
  set(23, ...hip); set(25, ...knee); set(27, ...ankle);
  set(24, hip[0] - 10, hip[1] + 4, 0.55); set(26, knee[0] - 10, knee[1] + 4, 0.55); set(28, ankle[0] - 10, ankle[1] + 2, 0.55);
  set(29, ankle[0] - 30, ankle[1] + 20); set(31, ankle[0] + 55, ankle[1] + 22); set(30, ankle[0] - 38, ankle[1] + 20, 0.5); set(32, ankle[0] + 45, ankle[1] + 22, 0.5);
  return pts;
}

// Effect 1 demo: a plain "person" (no AI yet). Mirror on/off flips the picture, like cv2.flip.
function drawDemoPerson(t) {
  const saved = state.effect;
  state.effect = { mode: "press" };
  const lm = demoLandmarks(t);
  state.effect = saved;
  ctx.save();
  if (state.mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); } // demo points are the raw (un-flipped) view here
  const P2 = (i) => px(lm[i]);
  const limb = (a, b, w) => line(P2(a), P2(b), "rgb(203,213,225)", w);
  ctx.fillStyle = "rgb(203,213,225)";
  ctx.beginPath(); ctx.arc(...P2(0), 46, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(...P2(11)); ctx.lineTo(...P2(12)); ctx.lineTo(...P2(24)); ctx.lineTo(...P2(23)); ctx.closePath(); ctx.fill();
  [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]].forEach(([a, b]) => limb(a, b, 30));
  // the right hand wears an orange glove so the flip is easy to see
  ctx.fillStyle = "#F97316"; ctx.beginPath(); ctx.arc(...P2(16), 22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  putText(state.mirror ? "My AI Camera  (flip = ON)" : "My AI Camera  (flip = OFF)", 40, 70, 1.0, C.white);
  putText("Orange = right hand", 40, 120, 0.8, "rgb(253,186,116)");
}

// ---------- camera + MediaPipe ----------
let landmarker = null, video = null, stream = null, lastTs = -1, demoStart = 0;
async function loadModelBytes() {
  const r = await fetch(new URL("./models/pose_landmarker_lite.task", location.href));
  if (!r.ok) throw new Error("找不到 AI 模型檔");
  return new Uint8Array(await r.arrayBuffer());
}
async function loadModel() {
  if (landmarker) return landmarker;
  const { FilesetResolver, PoseLandmarker } = await import("./vendor/vision_bundle.mjs");
  const files = await FilesetResolver.forVisionTasks(new URL("./vendor/wasm", location.href).href);
  const model = await loadModelBytes();
  const opts = (delegate) => ({
    baseOptions: { modelAssetBuffer: model, delegate },
    runningMode: "VIDEO", numPoses: 1,
    minPoseDetectionConfidence: 0.7, minPosePresenceConfidence: 0.7, minTrackingConfidence: 0.7,
  });
  try { landmarker = await PoseLandmarker.createFromOptions(files, opts("GPU")); }
  catch (_) { landmarker = await PoseLandmarker.createFromOptions(files, opts("CPU")); }
  return landmarker;
}

let cameraRequest = 0, modelPromise;
function notifyUser(message = "") {
  $("notice").textContent = message;
  $("notice").hidden = !message;
}
function fallback(message) {
  setSource("demo");
  notifyUser(message + " 現用示範模式，按「執行及檢查」繼續。");
}
async function startCamera() {
  if (state.source === "camera") { setSource("demo"); return; }
  if (!navigator.mediaDevices?.getUserMedia) {
    fallback("此頁無法要求鏡頭權限。可在 Chrome 或 Edge 用獨立視窗開啟課堂 HTTPS 網頁。"); return;
  }
  const request = ++cameraRequest;
  notifyUser();
  $("loading").hidden = false;
  $("loading").textContent = "等候鏡頭權限，可按「示範模式」繼續。";
  $("camBtn").disabled = true;
  let phase = "camera";
  try {
    const next = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if (request !== cameraRequest) { next.getTracks().forEach(t => t.stop()); return; }
    stream = next;
    for (const track of next.getVideoTracks()) track.addEventListener("ended", () => {
      if (request === cameraRequest) fallback("鏡頭已中斷。");
    });
    video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.srcObject = next;
    await video.play();
    if (request !== cameraRequest) return;
    phase = "model";
    $("loading").textContent = "載入姿勢模型中…";
    if (!modelPromise) modelPromise = loadModel().catch(err => { modelPromise = null; throw err; });
    await modelPromise;
    if (request === cameraRequest) setSource("camera");
  } catch (err) {
    if (request !== cameraRequest) return;
    const tips = {
      NotAllowedError: "未獲相機權限。檢查網站與系統的相機設定；如由學校管理，請找老師。",
      SecurityError: "裝置限制使用鏡頭，請找老師。",
      NotFoundError: "找不到鏡頭，請檢查裝置是否已連接。",
      NotReadableError: "鏡頭可能正被使用。關閉視像會議或相機程式後再試。",
      OverconstrainedError: "鏡頭不支援這項設定，請換一部裝置再試。",
    };
    fallback(phase === "model" ? "姿勢模型載入失敗。可改用完整離線版。" :
      tips[err.name] || "無法開啟鏡頭，請檢查系統設定。");
  }
}
function stopCamera() {
  ++cameraRequest;
  if (stream) stream.getTracks().forEach(t => t.stop());
  if (video) video.srcObject = null;
  stream = null; video = null;
}
function setSource(src) {
  notifyUser();
  stopRecording();
  const changed = state.source !== src;
  state.source = src;
  if (src !== "camera") stopCamera();
  if (changed) newSet(false);
  $("loading").hidden = true;
  $("camBtn").disabled = false;
  $("stageMsg").hidden = true;
  $("camBtn").textContent = src === "camera" ? "關鏡頭" : "開鏡頭";
  updateControls();
}
window.addEventListener("pagehide", () => setSource("demo"));

function drawCover(src, sw, sh, mirror, target, tw, th) {
  const r = Math.max(tw / sw, th / sh), dw = sw * r, dh = sh * r;
  target.save();
  if (mirror) { target.translate(tw, 0); target.scale(-1, 1); }
  target.drawImage(src, (tw - dw) / 2, (th - dh) / 2, dw, dh);
  target.restore();
}

function frame() {
  const now = performance.now();
  let lm = null;
  if (state.source === "camera" && video && video.readyState >= 2) {
    const mirror = state.effect.mode === "camera" ? state.mirror : true; // the course always flips before MediaPipe
    drawCover(video, video.videoWidth, video.videoHeight, mirror, ctx, W, H);
    if (state.effect.mode !== "camera" && landmarker) {
      drawCover(video, video.videoWidth, video.videoHeight, true, wctx, work.width, work.height);
      const ts = Math.max(now, lastTs + 1); lastTs = ts;
      try {
        const res = landmarker.detectForVideo(work, ts);
        lm = res && res.landmarks && res.landmarks[0] ? res.landmarks[0] : null;
      } catch (_) { fallback("無法繼續辨認姿勢。"); }
    }
  } else if (state.source === "demo") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1E293B"); g.addColorStop(1, "#0F172A");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(148,163,184,0.12)"; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    if (state.effect.mode === "camera") drawDemoPerson((now - demoStart) / 1000);
    else lm = demoLandmarks((now - demoStart) / 1000);
    putText("DEMO", W - 130, 50, 1.0, "rgb(253,186,116)");
  }
  if (state.source) {
    const stats = state.effect.mode === "camera" && state.source === "demo" ? [["鏡像", state.mirror ? "開" : "關", "orange"], ["來源", "示範", ""]] : runEffect(lm, now);
    $("readout").innerHTML = stats.map(([k, v, c]) => `<div class="stat ${c}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("");
  } else {
    ctx.fillStyle = "#0F172A"; ctx.fillRect(0, 0, W, H);
    $("readout").innerHTML = "";
  }
  requestAnimationFrame(frame);
}

// ---------- 5-minute timer ----------
let timerEnd = 0, timerId = null;
function toggleTimer() {
  const t = $("timerText"), b = $("timerBtn");
  if (timerId) { clearInterval(timerId); timerId = null; t.hidden = true; b.textContent = "⏱ 試玩 5 分鐘"; return; }
  timerEnd = Date.now() + 5 * 60 * 1000; t.hidden = false; t.classList.remove("done"); b.textContent = "⏹ 停止計時";
  const tick = () => {
    const left = Math.max(0, timerEnd - Date.now()), s = Math.ceil(left / 1000);
    t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    if (left <= 0) { t.textContent = "時間到！"; t.classList.add("done"); clearInterval(timerId); timerId = null; b.textContent = "⏱ 試玩 5 分鐘"; beep("good"); }
  };
  tick(); timerId = setInterval(tick, 250);
}

// ---------- wiring ----------
function toggleStart() {
  if (!["press", "curl", "posture", "squat"].includes(state.effect.mode) || !state.source) return;
  if (session.done || (!session.start && !session.paused)) newSet(true);
  else {
    session.start = !session.start;
    session.paused = !session.start;
    // A partial motion must not become a counted rep across a pause.
    session.stage = null;
    session.minimum = null;
    session.cycleClear = true;
  }
  updateControls();
}
function toggleSound() { state.sound = !state.sound; updateControls(); }

$("editor").addEventListener("input", () => preview());
$("editor").addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runLab(); }
});
$("runBtn").addEventListener("click", runLab);
$("resetBtn").addEventListener("click", resetLab);
$("nextBtn").addEventListener("click", () => selectEffect(state.effect.id + 1));
$("camBtn").addEventListener("click", startCamera);
$("demoBtn").addEventListener("click", () => setSource("demo"));
$("startBtn").addEventListener("click", toggleStart);
$("soundBtn").addEventListener("click", toggleSound);
$("recBtn").addEventListener("click", toggleRecording);
$("cardBtn").addEventListener("click", saveCard);
$("timerBtn").addEventListener("click", toggleTimer);
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input[type=text], input[type=number], textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "8") selectEffect(+k);
  else if (k === "c") toggleStart();
  else if (k === "s") toggleSound();
  else if (k === "r" && state.effect.mode === "squat" && state.source) toggleRecording();
  else if (k === "p" && state.effect.mode === "squat" && state.source) saveCard();
});

buildTabs();
const initial = parseInt((location.hash || "").slice(1), 10);
selectEffect(EFFECTS.some((e) => e.id === initial) ? initial : 6);
setSource("demo"); // stick figure moves as soon as the page opens
requestAnimationFrame(frame);
window.__aiPose = { state, get session() { return session; }, selectEffect, setSource };
