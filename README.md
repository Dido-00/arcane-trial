# Arcane Trial — 手勢魔法試煉

固定視角的 3D 座標投影訓練場。以 MediaPipe Hand Landmarker 預訓練模型擷取 21 個手部關鍵點，再使用角度、距離、時間及移動軌跡的規則式狀態機辨識施法；未自行訓練模型。遊戲使用 Canvas 2D 進行 3D 透視投影及碎片動畫，不依賴 3D 引擎或伺服器。

## 使用方式

1. 將 ZIP 解壓縮，將 **資料夾內** 所有檔案上傳到 GitHub repository 的根目錄（index.html 必須在根目錄）。
2. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save。
3. 開啟 GitHub Pages HTTPS 網址，使用 Chrome 或 Edge，按「啟用攝影機」並允許權限。第一次需要下載模型及 WebAssembly（jsDelivr、Google Cloud Storage）。
4. 若本機測試：在解壓縮資料夾開啟終端機，輸入 `python -m http.server 8000`，瀏覽 `http://localhost:8000/`。不要直接雙擊 index.html。
5. 鍵鼠測試：按「鍵鼠測試」，滑鼠移動準星，按住 1 握拳、2 比七、3 比一、4 捏合、5 張掌。風刃需保持 4 並快速橫移滑鼠。鍵鼠僅模擬手勢輸入，不測試 AI 模型。

## 魔法

* 握拳維持 300ms 解鎖火球術；解鎖後持續握拳滿 2 秒再張掌為 60 傷害，未滿 30。
* 比七（食指及拇指伸直、其餘收起）維持 300ms 解鎖雷電術；張掌啟動，握拳停止；命中每秒 20 傷害。
* 比一（只有食指伸直）維持 300ms 解鎖風刃；食指及拇指捏合後保持並快速橫揮；命中 40 傷害。
* 失去追蹤 350ms 取消施法，恢復後先張掌或放鬆；等待保險手勢持續 300ms，技能互斥，防止雷電停止後立即觸發火球。待施法狀態 12 秒逾時取消（雷電啟動後不受此限）。
* 石柱 100 HP，受傷後出現裂紋，歸零分裂成 30 個有重力及簡化地面碰撞的碎塊，可重生。
* 準星由手掌位置控制；風刃的橫向路徑經過石柱也能命中。

## 檔案

- index.html：介面
- style.css：版面
- game.mjs：攝影機、模型載入、場景與攻擊
- gestures.mjs：手勢特徵與狀態機，CONFIG 可調整時間/速度；classify 可調整角度、拇指與捏合比例
- test.mjs：狀態機模擬測試（Node.js 執行 `node test.mjs`）

## 驗證限制

攝影機、GPU/CPU 推論與外部 CDN 尚需在實際電腦驗證；離線測試環境無法連線下載模型。手勢閾值可能需要依照手掌朝向、光線及鏡頭位置調整。建議手掌正面或手背朝鏡頭，手指完整入鏡、光線充足，先觀察右上方辨識標籤。所有攝影機畫面在本機處理，程式不會上傳畫面；模型與函式庫由第三方 CDN 下載。

課堂參考：mediapipe04_hand_motion.py 的捏合比例與動作速度概念、mediapipe05_hand_angle_gesture.py 的手指角度與數字手勢定義。此版將概念重寫為 JavaScript，並非直接執行 Python。
