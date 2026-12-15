// Small, deliberately limited Python assignment exercises. No code evaluation.
export const labs = {
  1: {
    title: "橙色手套移到哪一邊？", starter: { MIRROR: true }, goal: { MIRROR: false },
    prompt: "把鏡像關掉。留意橙色手套有沒有轉邊。",
    why: "True 表示開啟，False 表示關閉。鏡像會左右反轉畫面，舉起的仍然是同一隻手。",
    test: v => v.MIRROR ? "鏡像仍然開着。試試另一個布林值。" : "鏡像已關閉。橙色手套換了邊。",
  },
  2: {
    title: "找出手肘的編號", starter: { SHOW_IDS: false }, goal: { SHOW_IDS: true },
    prompt: "開啟編號，在骨架上找出 11、13、15。",
    why: "AI 把姿勢表示成一組座標。11 是肩膊、13 是手肘、15 是手腕。隱藏號碼不會刪除座標。",
    test: v => v.SHOW_IDS ? "已顯示編號。用手指沿着 11 → 13 → 15 走一次。" : "號碼仍然隱藏。開啟要用 True。",
  },
  3: {
    title: "選擇量度哪隻手", starter: { ELBOW: 14 }, goal: { ELBOW: 13 },
    prompt: "把量度中心改為左手肘（13），觀察綠線的位置。",
    why: "計角度要用三個點。13 對應 11、13、15，14 對應 12、14、16。中間那一點就是角的頂點。",
    test: v => v.ELBOW === 13 ? "已量度 11 → 13 → 15。屈手時角度會變小。" : "目前量度 12 → 14 → 16，換到另一邊試試。",
  },
  4: {
    title: "何時算屈手？", starter: { BENT: 75 }, goal: { BENT: 90 },
    prompt: "把屈手界線改為 90°，讓 90° 算 Bent，91° 不算。",
    why: "角度 ≤ BENT 就是屈手。數字越大，越容易達到屈手條件。這裏的伸直界線固定為 160°。",
    test: v => v.BENT < 90 ? "90° 仍不算屈手，界線太低。" : v.BENT > 90 ? "91° 也算屈手，界線太高。" : "90° 算屈手；91° 是中間狀態。",
  },
  5: {
    title: "推舉何時加一？", starter: { STRAIGHT: 170 }, goal: { STRAIGHT: 160 },
    prompt: "把伸直界線設為 160°，觀察由伸直回到屈手的一刻。",
    why: "推舉先伸直，再屈回 75° 或以下才計一次。一直停在原位，次數不會增加。",
    test: v => v.STRAIGHT > 160 ? "160° 還不算伸直，160° → 70° 會漏計。" : v.STRAIGHT < 160 ? "159° 也會算伸直，太早觸發了。" : "160° → 70° → 70° 只計一次。",
  },
  6: {
    title: "把推舉改成彎舉", starter: { BENT: 75, STRAIGHT: 160 }, goal: { BENT: 55, STRAIGHT: 150 },
    prompt: "改兩個數字：屈手 55° 或以下，伸直 150° 或以上。先猜哪一刻會加一。",
    why: "彎舉先屈手，教練記住 UP；再伸直才加一，變回 DOWN。推舉的次序剛好相反。停在伸直的位置不會重複計數。",
    test: v => v.BENT > 55 ? "56° 也算屈手，太早了。調低 BENT。" : v.BENT < 55 ? "55° 還不算屈手。調高 BENT。" : v.STRAIGHT > 150 ? "屈手正確，但 150° 還不算伸直。調低 STRAIGHT。" : v.STRAIGHT < 150 ? "149° 也算伸直。調高 STRAIGHT。" : "55° → 150° → 150°：只在第一次伸直時加一。",
  },
  7: {
    title: "做完一次，就算 Good？", starter: { SHOULDER_GAP: 0.12, FOREARM_GAP: 0.08 }, goal: { SHOULDER_GAP: 0.06, FOREARM_GAP: 0.08 },
    prompt: "回到推舉。只改肩膊容許差距至 0.06，前臂保持 0.08。比較 Reps 和 Good。",
    why: "完成推舉先加 Reps。肩膊高度差 ≤ 0.06，而且兩邊前臂水平偏差都 ≤ 0.08，才加 Good。and 代表兩條規則要同時成立。",
    test: v => v.SHOULDER_GAP > 0.06 ? "肩差 0.07 也過關，規則太寬。調低 SHOULDER_GAP。" : v.SHOULDER_GAP < 0.06 ? "肩差 0.06 也不過關，規則太嚴。" : v.FOREARM_GAP !== 0.08 ? "肩膊正確。前臂界線應保持 0.08。" : "肩差 0.07、前臂差 0.04：完成一次，Reps +1、Good +0。",
  },
  8: {
    title: "製作你的深蹲教練", starter: { DEPTH: 80, TARGET_REPS: 5 }, goal: { DEPTH: 70, TARGET_REPS: 3 },
    prompt: "改兩個數字：最低膝角 ≤ 70° 才算 Good，做滿 3 次就完成。替教練改名，下載結果卡。",
    why: "膝角 < 100° 後再 > 150°，Reps 加一。這次動作要全程看得清，而且最低角度 ≤ DEPTH，Good 才加一。目標看 Reps。這是課堂程式規則，毋須模仿示範角度。",
    test: v => v.DEPTH > 70 ? "最低 71° 也會算 Good，太寬了。調低 DEPTH。" : v.DEPTH < 70 ? "最低 70° 也不算 Good。調高 DEPTH。" : v.TARGET_REPS !== 3 ? "深度界線正確。目標要在第 3 次停止，檢查 TARGET_REPS。" : "觀察這組動作，哪一次的最低角度符合設定？",
  },
};

export function starterCode(id) {
  return Object.entries(labs[id].starter).map(([k, v]) => k + " = " +
    (typeof v === "boolean" ? (v ? "True" : "False") : v)).join("\n");
}

// Accept only the keys of this task. Invalid input never changes the running coach.
export function grade(effect, source) {
  const task = labs[effect.id], keys = Object.keys(task.starter);
  const values = {};
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].split("#", 1)[0].trim();
    if (!line) continue;
    const fail = msg => ({ error: "第 " + (i + 1) + " 行：" + msg });
    if (/[＝０-９。．，]/.test(line)) return fail("請用英文輸入法，打半形數字、等號和小數點。");
    if (line.includes("==")) return fail("設定數值只用一個 =，兩個等號是比較。");
    const pair = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.*)$/);
    if (!pair) return fail("保留變數名稱和等號，例如 " + starterCode(effect.id).split("\n")[0] + "。");
    const [, key, raw] = pair;
    if (!keys.includes(key)) return fail("請用 " + keys.join(" 或 ") + "，留意英文大小寫。");
    if (Object.hasOwn(values, key)) return fail(key + " 寫了兩次，每個名稱只寫一次。");
    if (typeof task.starter[key] === "boolean") {
      if (!["True", "False"].includes(raw)) return fail("只填 True 或 False，第一個字母用大寫。");
      values[key] = raw === "True";
      continue;
    }
    const gap = key.endsWith("_GAP");
    if (gap ? !/^(?:0?\.)\d{1,2}$/.test(raw) : !/^(0|[1-9]\d*)$/.test(raw))
      return fail(gap ? "請填最多兩位小數，例如 0.08。" : "等號右邊只填整數，毋須加引號、單位或算式。");
    const value = Number(raw);
    const param = effect.params.find(p => p.key === key);
    if (key === "ELBOW" && ![13,14].includes(value)) return fail("手肘編號只有 13 或 14。");
    if (param && (value < param.min || value > param.max)) return fail(key + " 要在 " + param.min + " 至 " + param.max + " 之間。");
    values[key] = value;
  }
  const missing = keys.find(k => !Object.hasOwn(values, k));
  if (missing) return { error: "欠了 " + missing + "。按「還原題目」可取回原本的程式。" };
  const config = { ...Object.fromEntries(effect.params.map(p => [p.key, p.value])), ...values };
  if (config.BENT >= config.STRAIGHT) return { error: "BENT 要小過 STRAIGHT，否則屈手與伸直的範圍會重疊。" };
  if (config.DEPTH >= config.BENT) return { error: "DEPTH 要小過 100，否則每次蹲低都自動達到深度要求。" };
  return { values, pass: keys.every(k => values[k] === task.goal[k]), message: task.test(values) };
}
