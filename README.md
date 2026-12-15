# AI 姿勢追蹤 · 我的 AI 教練

三堂課的瀏覽器練習。學生只改一至兩行指定的 Python 賦值語句，不用安裝 VS Code，也不用帳戶。沒有指定效果時由第二堂開始；網址可加 `#1`、`#6` 或 `#8` 直接上課。

| 課堂 | 效果 | 學生任務 |
| --- | --- | --- |
| 1 | 1–5 | 鏡像、關節編號、手肘角度、屈伸提示、推舉計數。 |
| 2 | 6–7 | 彎舉改成 55 / 150。回到推舉，把肩膊容許差距由 0.12 調至 0.06，解釋 Reps 與 Good 的分別。 |
| 3 | 8 | 改教練名稱及目標次數至 3。用同一組深蹲最低角度 65°、75°、85°，比較 DEPTH 80 與 70。儲存結果卡。 |

- 示範模式使用預設關節座標；開鏡頭才用 MediaPipe 做真人姿勢估算。兩種來源共用計數規則，結果卡標明來源。課堂角度用來測試程式，並非運動標準。
- 輸入時即時提示，按「執行及檢查」或 Ctrl + Enter 套用並重新計數。格式錯誤會保留上次設定。語法正確但未達目標亦可試跑。暫停保留已完成次數，切換來源或效果後重新計數。
- exercises.js 只解析指定變數及數值或布林值，並用固定規則提供提示。沒有執行任意程式碼、完整 Python 或外部 AI 批改。進階區是桌面環境參考片段。
- 鏡頭須經使用者允許。若被拒絕、被佔用或未偵測到，保留示範練習。瀏覽器本機處理，沒有上載影像或作答。學生可選擇自行下載作品。

## 放上 GitHub Pages
1. 把這個資料夾內所有檔案（包括 `vendor/`、`models/`、`.nojekyll`）放到 repo 的根目錄。
2. GitHub → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main` / `(root)`，按 Save。
3. 約 1 分鐘後網址會是 `https://<帳號>.github.io/<repo 名稱>/`。

多檔原始碼請用 HTTPS 或 localhost 開啟，不要直接雙擊 index.html。本機開發可執行 `python3 -m http.server 8000`，然後瀏覽 `http://localhost:8000/`。

## 改效果名稱或次序
效果名稱在 `effects.js` 的 `EFFECTS`（title / short / lesson）。練習及測試規則在 `exercises.js`，兩者以效果編號配對。

## 第三方檔案
`vendor/` 是 MediaPipe Tasks Vision 0.10.14（Apache-2.0），`models/pose_landmarker_lite.task` 是 Google MediaPipe Pose Landmarker（Apache-2.0）。全部放在本 repo，學校網絡不需要連接其他網站。
