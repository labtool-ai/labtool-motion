<p align="center">
  <a name="readme-top"></a>
  <img src="./docs/images/labtool.svg" width="112" height="112" alt="LabTool">
</p>

<h1 align="center">LabTool Motion</h1>

<p align="center">文件語言 &nbsp; <a href="./README.md" lang="en">English</a> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <strong>繁體中文</strong> · <a href="./README.ja.md" lang="ja">日本語</a> · <a href="./README.ko.md" lang="ko">한국어</a></p>

<p align="center"><strong>在瀏覽器裡用 3D 分鏡預演人物走位與運鏡。</strong></p>

<p align="center">
  調整角色姿勢、畫出移動路線，再用同一條時間軸安排動作和鏡頭切換。<br>
  編輯器可以獨立執行，也可以嵌入 React 應用程式或一般 HTML 網頁。
</p>

<p align="center">
  <strong>線上體驗</strong> &nbsp;
  <a href="https://labtool.ai/motion/" lang="en">English</a> ·
  <a href="https://labtool.ai/zh/motion/" lang="zh-CN">简体中文</a> ·
  <a href="https://labtool.ai/zh-hant/motion/" lang="zh-Hant">繁體中文</a> ·
  <a href="https://labtool.ai/ja/motion/" lang="ja">日本語</a> ·
  <a href="https://labtool.ai/ko/motion/" lang="ko">한국어</a>
</p>

<p align="center">
  <a href="#react"><img src="./docs/images/badges/react.svg" alt="React 18.3.1 或 19"></a>
  <a href="./package.json"><img src="./docs/images/badges/typescript.svg" alt="TypeScript 5.8"></a>
  <a href="./package.json"><img src="./docs/images/badges/three.svg" alt="Three.js r182"></a>
  <a href="#快速開始"><img src="./docs/images/badges/webgl.svg" alt="WebGL 2"></a>
  <a href="#動作庫"><img src="./docs/images/badges/motions.svg" alt="144 個骨骼動畫片段"></a>
  <a href="#授權與署名"><img src="./docs/images/badges/license.svg" alt="原創程式碼採用 MIT 授權"></a>
</p>

<p align="center">
  <a href="#功能亮點">功能亮點</a> ·
  <a href="#快速開始">快速開始</a> ·
  <a href="#製作第一段分鏡">製作第一段分鏡</a> ·
  <a href="#動作庫">動作庫</a> ·
  <a href="#整合方式">整合方式</a> ·
  <a href="#開發與測試">開發與測試</a> ·
  <a href="./CHANGELOG.md">更新紀錄</a> ·
  <a href="#授權與署名">授權與署名</a>
</p>

<p align="center"><a href="https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2"><strong>v0.1.0-beta.2</strong></a> · 原生 React 嵌入 · 支援五種介面語言 · <a href="https://labtool.ai/zh-hant/">LabTool AI 官網</a></p>

---

## 功能亮點

- **調整角色姿勢。** 拖曳手腕或腳踝，手肘和膝蓋會跟著彎曲。每個角色的身高與身體比例都能單獨調整。
- **預演雙人走位。** 為兩人選擇不同的步態，分別畫出路線，再拖曳播放頭，看看兩人會在哪裡交會。
- **比較不同機位。** 從全景切換到特寫，或設定關鍵影格，讓鏡頭跟著人物移動。
- **匯出分鏡。** 將整段分鏡匯出為無聲 MP4，也可以擷取單張畫面、儲存 PNG 深度圖或 GLB 角色模型。

![繁體中文編輯器中的雙人交叉走位，右側為機位預覽，下方為各角色的動作軌道](./docs/images/react-zh-Hant-desktop.png)

## 快速開始

建議使用 **Node.js 24**（開發環境至少需要 22.12）、**npm** 和支援 **WebGL 2** 的瀏覽器。匯出 MP4 需要瀏覽器能透過 WebCodecs 進行 H.264 編碼。專案已在 Node.js 24 和桌面版 Chrome 上測試。

```sh
git clone https://github.com/labtool-ai/labtool-motion.git
cd labtool-motion
npm ci
npm run dev
```

建置完成後，開啟[本機範例首頁](http://127.0.0.1:4196/)。伺服器只接受本機連線，使用期間請保持終端機開啟。請透過 HTTP 存取網頁，讓瀏覽器能載入 ES 模組和二進位資源。

| 本機範例 | 操作方式 |
| --- | --- |
| [繁體中文編輯器](http://127.0.0.1:4196/studio/zh-Hant.html) | 調整一個角色的姿勢，建立第一個機位。 |
| [English](http://127.0.0.1:4196/studio/index.html) · [简体中文](http://127.0.0.1:4196/studio/zh-CN.html) | 切換到英文或簡體中文介面。 |
| [日本語](http://127.0.0.1:4196/studio/ja.html) · [한국어](http://127.0.0.1:4196/studio/ko.html) | 切換到日文或韓文介面。 |
| [雙人走位與新手引導](http://127.0.0.1:4196/studio/zh-Hant.html?demo=crossing&tour=1) | 播放包含兩個角色、兩條路線和移動鏡頭的場景。 |
| [React 範例](http://127.0.0.1:4196/examples/react/?lang=zh-Hant) | 切換專案與語言，將場景快照儲存為 JSON。 |
| [一般 HTML 範例](http://127.0.0.1:4196/examples/vanilla/) | 透過 JavaScript 模組在一般網頁上掛載編輯器。 |

**編輯器語言。** 在上方的「線上體驗」選擇語言即可開啟對應版本。獨立版可從左上角的 **LabTool Motion → 語言** 切換。網頁會重新載入，請先下載要保留的截圖。嵌入 React 時，由外層應用程式透過 `locale` 屬性控制語言。

## 製作第一段分鏡

先試試[雙人交叉走位範例](./assets/crossing.json)。開啟上方附有新手引導的場景，按下**空白鍵**，觀察兩人的走位與攝影機如何配合。

1. **佈置場景。** 在「新增元素」中加入人物、道具、燈光或場景。選取人物後，拖曳手腕或腳踝調整姿勢，再到右側面板修改體型與朝向。
2. **新增動作。** 點選「新增動作」，搜尋動作名稱。將滑鼠移到卡片上預覽，選好後按「確定」。加入行走動作後，用「繪製軌跡」指定路線。
3. **設定機位。** 選擇機位預設，再點選拍攝對象。點選機位縮圖可進入或離開該視角，拖曳焦距刻度尺可調整構圖。
4. **編排鏡頭。** 將機位拖入「影片預覽」才會加入鏡頭編排。單純選取機位不會改變順序。套用運鏡預設或手繪軌跡，再拖曳播放頭查看效果。
5. **匯出。** 選擇「匯出 → 鏡頭編排 MP4」儲存整段分鏡，或選擇「運鏡 MP4」匯出兩個機位之間的鏡頭移動。也可以儲存截圖、角色深度圖 PNG 和角色模型 GLB。

## 動作庫

動作庫收錄 100STYLE 與 Quaternius Universal Animation Libraries 的 **144 個動作**。可依名稱搜尋，或按類型篩選。兩種角色骨架共用同一批原始動作。

![繁體中文動作庫，可搜尋名稱、篩選類型並查看動作預覽與長度](./docs/images/motion-picker-zh-Hant.png)

| 類型 | 片段數 | 範例 |
| --- | ---: | --- |
| 移動 | 34 | 後退、側移、跑步、轉身 |
| 日常 | 26 | 坐下、起身、揮手、交談 |
| 情緒 | 9 | 醉步搖晃、興奮快走、抬臂遮擋 |
| 運動 | 23 | 收腿跳、前滾翻、拳擊、游泳 |
| 互動 | 33 | 從桌上拿取物品、駕駛、倚靠欄杆 |
| 表演 | 19 | 跛行、跌倒、機械步 |

動作與移動軌跡分屬不同軌道。還沒畫出路線時，角色會原地行走。側移與後退時，角色會維持身體朝向和路線之間的夾角。請另外放置座椅、平台等道具。切換動作或調整身體比例時，腳底可能稍微滑動，模型也可能局部穿透。

編輯器會依需求載入模型與動作。開啟只有一個角色且時間軸空白的場景時，不會下載動作檔案。[首次載入實測](./docs/ASSETS.md)約為 3.32 MB，以瀏覽器解碼後的資源大小計算。完整建置仍包含其他場景需要的素材。

## 常用操作

| 操作 | 功能 |
| --- | --- |
| 旋轉模式下以滑鼠左鍵拖曳、右鍵拖曳、捲動滾輪 | 旋轉視角、平移、縮放 |
| `W A S D` 和 `Q E` | 水平移動視角、降低或升高視角 |
| `F` / `O` | 聚焦所選元素或返回 / 顯示全景 |
| `C` | 進入或離開所選機位 |
| 空白鍵 | 時間軸開啟時播放或暫停 |
| `←` / `→` | 在時間軸上退後或前進一個影格 |
| `I` | 在開啟的時間軸上插入攝影機關鍵影格 |
| 拖曳位置或角度數值 | 左右拖曳調整，按住 Shift 加速或按住 Alt 微調。按一下即可輸入數值。 |
| `Esc` | 取消操作或離開目前視角 |

## 整合方式

### React

**原生 React 嵌入。** v0.1.0-beta.2 直接掛載在應用程式的頁面上，無需 iframe。每個編輯器都有獨立的 Shadow DOM。為不同場景設定不同的 `projectId`，就能在同一頁並排編輯。啟動本機服務後，可試用[雙人走位](http://127.0.0.1:4196/examples/react/?preview=1&lang=zh-Hant)與[雙編輯器範例](http://127.0.0.1:4196/examples/react/?dual=1&lang=zh-Hant)。

**免登入安裝。** 請在專案中使用版本相符的 React 與 React DOM（18.3.1 或 19）。在專案根目錄執行下列指令，從 GitHub Releases 安裝 [v0.1.0-beta.2](https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2) 並複製編輯器資源。無需 GitHub 帳號、權杖或 `.npmrc` 設定。

```sh
npm install "@labtool-ai/motion@https://github.com/labtool-ai/labtool-motion/releases/download/v0.1.0-beta.2/labtool-motion-0.1.0-beta.2.tgz"
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

上述指令將 `@labtool/motion` 安裝為別名 `@labtool-ai/motion`，與下方範例的匯入路徑一致。升級時請同步更新網址中的兩處版本號，再複製一次資源。

請將整個 `dist/studio/` 目錄部署到與應用程式**同源**的靜態路徑。若框架使用其他靜態目錄，請一併修改複製目的地和 `editorBase`。

```tsx
import { LabToolMotion } from '@labtool-ai/motion'

export function ShotEditor() {
  return (
    <LabToolMotion
      projectId="shot-001"
      editorBase="/labtool-motion/"
      locale="zh-Hant"
      demo="crossing"
      style={{ height: '85dvh' }}
      onError={(error) => console.error(error.message)}
    />
  )
}
```

**配合應用程式語言。** 將目前的語言傳給 `locale`。編輯器會按需載入英文（`en`）、簡體中文（`zh-CN`）、繁體中文（`zh-Hant`）、日文（`ja`）或韓文（`ko`）。切換時請維持相同的 `projectId`，保留已儲存的編輯內容與自訂名稱。切換語言會重新掛載編輯器，請先下載暫存截圖並保留匯入的原始檔案。[查看五種語言的桌面與手機預覽](./docs/INTEGRATION.md#native-editor-previews)。

**從 beta.1 升級。** 更新套件時請一併替換整個 `dist/studio/` 目錄，並維持原來的網站來源和專案 ID。若之前透過 iframe 讀取場景，請改用 `ref.current?.getScene()` 與元件回呼。保留 `demo="crossing"` 會以雙人範例開啟新專案，移除這個屬性則從單人場景開始。

使用 `initialScene` 初始化新專案，透過 `onChange` 接收場景快照，並用 `onExport` 處理匯出檔案。[React 範例原始碼](./examples/react/index.tsx)示範如何切換專案及使用 `getScene()`。完整說明請參閱[元件 API 與場景格式](./docs/INTEGRATION.md)。

<details>
<summary>其他安裝方式（本機套件、GitHub Packages、原始碼）</summary>

使用本機 `.tgz` 或從原始碼建置時，請將上方範例的匯入路徑改為 `@labtool/motion`。

**本機套件。** 從 [GitHub Releases](https://github.com/labtool-ai/labtool-motion/releases) 下載 `.tgz` 與 `SHA256SUMS`。驗證校驗碼後，將套件重新命名為 `labtool-motion.tgz`，在 React 18.3.1 或 19 專案中執行下列指令。無需 GitHub Packages 權限。目前尚未發佈至 npmjs.com。

```sh
npm install ./labtool-motion.tgz
node -e "require('node:fs').cpSync('node_modules/@labtool/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

若要測試最新變更，可從成功的 [main 分支建置](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml?query=branch%3Amain) 頁面，在 **Artifacts** 下載套件。

**GitHub Packages。** 此私人套件需由維護者另行確認發佈。當版本已發佈且你有讀取權限時，請先[設定驗證方式](./docs/INTEGRATION.md#github-packages)，再執行下列指令。也可直接使用上方的公開 GitHub Release。

```sh
npm install @labtool-ai/motion@0.1.0-beta.2 --registry=https://npm.pkg.github.com
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

**從原始碼建置。** 在 `labtool-motion` 目錄執行第一個指令，其餘指令在要嵌入編輯器的專案中執行。請將 `my-app` 換成實際的資料夾名稱。

```sh
npm run build
cd ../my-app
npm install ../labtool-motion
node -e "require('node:fs').cpSync('../labtool-motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

</details>

### 一般 HTML

依照上方步驟提供套件內的 `dist/studio/` 靜態檔案。移除編輯器時呼叫回傳的 `unmount()`。請參閱 [HTML 範例](./examples/vanilla/index.html)。

```html
<div id="studio" style="height:85dvh"></div>
<script type="module">
  import { mountMotion } from '/labtool-motion/modules/embed.js'
  const unmount = mountMotion(document.querySelector('#studio'), {
    projectId: 'my-shot',
    demo: 'crossing',
    locale: 'zh-Hant',
  })
</script>
```

## 資料儲存與隱私

- 專案資料依瀏覽器、網站來源與專案 ID 區分。每個專案都應使用獨立的 `projectId`。若瀏覽器已有資料，會優先使用已儲存的欄位值，再以 `initialScene` 填入缺少的欄位。
- 截圖、匯入的 GLB、全景圖和復原紀錄只保留到本次使用結束。請另外備份重要檔案，並只載入可信的場景快照和編輯器檔案。
- 預設關閉影片輸入。可在 React 中設定 `videoInput={true}`，或在獨立編輯器的網址後加上 `?video=1`。首次分析會下載 MediaPipe 程式碼與姿勢模型。影片在瀏覽器中處理，擷取的關節資料會儲存在專案中。詳見[安全與隱私說明](./SECURITY.md)。

## 開發與測試

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 建置一次並啟動本機伺服器 |
| `npm run build` | 重新建置編輯器、React 套件、型別宣告與範例 |
| `npm start` | 使用現有的建置結果啟動服務 |
| `npm run lint` | 使用 Oxlint 檢查 JavaScript、TypeScript 與 React 程式碼 |
| `npm test` | 檢查型別、翻譯、建置結果、授權清單與資源，並執行測試 |
| `npm run pack:check` | 在 `npm test` 後執行，將套件試裝到暫存 React 專案並驗證內容 |
| `npm run test:browser` | 透過本機的 Chrome 或 Chromium 測試介面、匯出與嵌入功能 |

向 `main` 提交或更新 PR，或推送至 `main` 時，[自動化工作流程](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml)會檢查程式碼、執行測試並驗證套件。成功建置的套件會保留 14 天。也可以從 Actions 手動啟動建置。

修改獨立預覽的原始碼後，請執行 `npm run build` 再重新整理頁面。使用 Vite 時，請參閱 [Fast Refresh 指南](./docs/DEVELOPMENT.md#react-hot-updates)。執行瀏覽器測試前須先建置。若瀏覽器不在預設路徑，請設定 `CHROME_PATH`。

### 常見問題

| 問題 | 檢查方式 |
| --- | --- |
| 4196 連接埠已被占用 | 啟動前設定 `PORT`，並在範例網址使用相同的連接埠。 |
| 頁面空白或模型未顯示 | 確認 WebGL 2 支援、靜態資源同源設定與 MIME 類型。檢查伺服器是否將找不到的二進位檔案請求導向 HTML 首頁。 |
| 影片預覽空白 | 將機位拖入預覽區，建立第一個鏡頭。 |
| 無法匯出 MP4 | 檢查 WebCodecs 是否支援 H.264 編碼，並使用本機回送位址或 HTTPS。 |

[開發指南](./docs/DEVELOPMENT.md) · [資源格式](./docs/ASSETS.md) · [參與貢獻](./CONTRIBUTING.md) · [回報安全問題](./SECURITY.md#reporting)

## 授權與署名

原創程式碼採用 [MIT 授權](./LICENSE)。第三方程式碼、字型、模型與動作檔案各自適用原有的授權條款。

- [Ian Mason 的 100STYLE](https://www.ianxmason.com/100style/) 提供 79 個動作片段，採用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授權。部分原始骨架由 [codepawl](https://huggingface.co/datasets/codepawl/100style-glb) 轉換。
- [Quaternius 動作庫第一套](https://quaternius.com/packs/universalanimationlibrary.html)與[第二套](https://quaternius.com/packs/universalanimationlibrary2.html)的 CC0 標準版提供 65 個動作片段。

這些片段經過篩選、裁切、朝向校正、循環或時間調整，再重新對應到編輯器的角色骨架。截圖展示調整後的動作。再次散布前，請查看[逐項動作來源](./licenses/CLIPS.txt)、[素材授權清單](./licenses/README.md)與[再散布檢查清單](./docs/THIRD_PARTY_AUDIT.md#redistribution-checklist)。

<p align="center">文件語言 &nbsp; <a href="./README.md" lang="en">English</a> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <strong>繁體中文</strong> · <a href="./README.ja.md" lang="ja">日本語</a> · <a href="./README.ko.md" lang="ko">한국어</a> · <a href="#readme-top">回到頂端</a></p>
