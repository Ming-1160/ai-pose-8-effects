# AI 姿勢追蹤 · 八個效果（示範網站）

學生逐個效果按下試玩：效果 1–8 對應三堂課（第 1 堂：1–5，第 2 堂：6–7，第 3 堂：8）。

- 打開網站時會自動播放「示範模式」骨架動畫，不需要鏡頭。
- 按「開鏡頭」可以用自己的鏡頭試（Chrome／Edge），畫面只在瀏覽器內處理，不會上載。
- 右邊有每個效果對應的 Python 程式碼（與 Revision28 答案版 Notebook 一致），只供閱讀，不能複製，學生需要自己在 VS Code 打。

## 放上 GitHub Pages
1. 把這個資料夾內所有檔案（包括 `vendor/`、`models/`、`.nojekyll`）放到 repo 的根目錄。
2. GitHub → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main` / `(root)`，按 Save。
3. 約 1 分鐘後網址會是 `https://<帳號>.github.io/<repo 名稱>/`。

鏡頭只可以在 https 網址（GitHub Pages）或 localhost 使用；直接雙擊 index.html 打開不能載入 AI 模型。

## 改效果名稱或次序
只需改 `effects.js` 入面的 `EFFECTS`（title / short / lesson）。

## 第三方檔案
`vendor/` 是 MediaPipe Tasks Vision 0.10.14（Apache-2.0），`models/pose_landmarker_lite.task` 是 Google MediaPipe Pose Landmarker（Apache-2.0）。全部放在本 repo，學校網絡不需要連接其他網站。
