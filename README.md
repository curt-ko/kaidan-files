# 怪談檔案調查

雙人連線紙牌遊戲，瀏覽器直接玩，手機、電腦都可以。兩名調查員追查五個怪談地點，比誰的檔案追得更深。

遊戲名稱、主題、插畫與文案皆為原創。

| 地點 | 顏色 | 圖示 |
| --- | --- | --- |
| 地下鐵 | 黃 | Train |
| 廢棄醫院 | 白 | Hospital |
| 深夜廣播 | 藍 | RadioReceiver |
| 山林禁區 | 綠 | TreePine |
| 舊戲院 | 紅 | FilmReel |

- **異常指數**：數字牌 2–10，數字越大，牌上的眼睛張得越開。
- **懸賞協議**：加倍牌，每個地點 3 張，要在數字牌之前先放。

**開始玩：<https://curt-ko.github.io/kaidan-files/>**

## 在自己的電腦上試玩

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

開兩個分頁，一邊用 `http://localhost:8765`，另一邊用 `http://127.0.0.1:8765`，再輸入房號加入。兩個網址要不同，否則會被當成同一位玩家。

網站由 GitHub Pages 提供，推送到 `main` 後會自動更新。若要換地方放，必須是 https，瀏覽器才允許加密功能。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `index.html` / `style.css` | 頁面、規則說明與樣式 |
| `engine.js` | 規則、計分、給各玩家看的內容 |
| `net.js` | 房號配對、加密、中繼站連線 |
| `art.js` | 地點插畫、眼睛、首頁玻璃門、牌面 |
| `icons.js` | 遊戲用到的圖示，由 `tools/build-icons.mjs` 產生 |
| `app.js` | 畫面與對局流程 |
| `test/engine.test.js` | 規則測試 |

遊戲本身不需要安裝或建置。只有測試或更換圖示才需要 Node.js 22 以上：

```bash
npm install
npm test
npm run icons
```

## 連線方式

- 開房的裝置保有完整牌局，另一方只會收到自己看得到的牌。
- 訊息以房號推導的金鑰做 AES-GCM 加密，經公開 MQTT 中繼站（EMQX、HiveMQ、Mosquitto）轉送，任一站可用就能玩。
- 進度存在各自的瀏覽器，重新整理或斷線後會接回原局。

## 已知限制

- 中繼站是免費公開服務，沒有可用性保證；可在 `net.js` 的 `RELAYS` 換成自己的站。
- 開房者的頁面要保持開著，牌局才會前進。
- 開房者懂技術的話看得到對手的牌，適合朋友間玩，不適合有獎金的比賽。

## 圖示

[Master Icons](https://icons.master.co)（MIT，授權見 `LICENSE-master-icons.txt`），設定為 20 px、soft 圓角、線寬 1.75。
