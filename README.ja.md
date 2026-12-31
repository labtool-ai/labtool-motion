<p align="center">
  <a name="readme-top"></a>
  <img src="./docs/images/labtool.svg" width="112" height="112" alt="LabTool">
</p>

<h1 align="center">LabTool Motion</h1>

<p align="center">ドキュメント &nbsp; <a href="./README.md" lang="en">English</a> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md" lang="ko">한국어</a></p>

<p align="center"><strong>ブラウザーで人物の動きとカメラワークを試せる 3D 絵コンテツール。</strong></p>

<p align="center">
  人物にポーズを付けて移動経路を描き、同じタイムラインでカメラの切り替えを調整できます。<br>
  単体で使うことも、React アプリや通常の HTML ページに組み込むこともできます。
</p>

<p align="center">
  <strong>オンラインで試す</strong> &nbsp;
  <a href="https://labtool.ai/motion/" lang="en">English</a> ·
  <a href="https://labtool.ai/zh/motion/" lang="zh-CN">简体中文</a> ·
  <a href="https://labtool.ai/zh-hant/motion/" lang="zh-Hant">繁體中文</a> ·
  <a href="https://labtool.ai/ja/motion/" lang="ja">日本語</a> ·
  <a href="https://labtool.ai/ko/motion/" lang="ko">한국어</a>
</p>

<p align="center">
  <a href="#react"><img src="./docs/images/badges/react.svg" alt="React 18.3.1 または 19"></a>
  <a href="./package.json"><img src="./docs/images/badges/typescript.svg" alt="TypeScript 5.8"></a>
  <a href="./package.json"><img src="./docs/images/badges/three.svg" alt="Three.js r182"></a>
  <a href="#クイックスタート"><img src="./docs/images/badges/webgl.svg" alt="WebGL 2"></a>
  <a href="#モーションライブラリ"><img src="./docs/images/badges/motions.svg" alt="144 種類のモーションクリップ"></a>
  <a href="#ライセンス"><img src="./docs/images/badges/license.svg" alt="独自コードは MIT ライセンス"></a>
</p>

<p align="center">
  <a href="#主な機能">主な機能</a> ·
  <a href="#クイックスタート">クイックスタート</a> ·
  <a href="#最初のシーン">最初のシーン</a> ·
  <a href="#モーションライブラリ">モーションライブラリ</a> ·
  <a href="#アプリへの組み込み">アプリへの組み込み</a> ·
  <a href="#開発とテスト">開発とテスト</a> ·
  <a href="./CHANGELOG.md">変更履歴</a> ·
  <a href="#ライセンス">ライセンス</a>
</p>

<p align="center"><a href="https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2"><strong>v0.1.0-beta.2</strong></a> · React への直接組み込み · 5 言語対応 · <a href="https://labtool.ai/ja/">LabTool AI 公式サイト</a></p>

---

## 主な機能

- **人物にポーズを付ける。** 手首や足首をドラッグすると、肘や膝が連動して曲がります。身長や体の比率は人物ごとに調整できます。
- **すれ違う場面を作る。** 2 人に別々の歩き方と経路を設定し、再生ヘッドを動かして、どこですれ違うかを確認できます。
- **カメラアングルを比べる。** 全身を捉えたカットから顔のアップに切り替えたり、キーフレームで人物を追うカメラワークを作ったりできます。
- **絵コンテを書き出す。** シーケンス全体を音声なしの MP4 に書き出せます。静止画、人物の深度マップ（PNG）、人物モデル（GLB）も保存できます。

![2 人の移動経路を表示した日本語版の編集画面。右側にカメラのプレビュー、下部に人物ごとの動作トラックがある](./docs/images/react-ja-desktop.png)

## クイックスタート

**Node.js 24**（開発には 22.12 以降）、**npm**、**WebGL 2** 対応ブラウザーを用意します。MP4 の書き出しには、WebCodecs で H.264 をエンコードできるブラウザーが必要です。Node.js 24 とデスクトップ版 Chrome で動作を確認しています。

```sh
git clone https://github.com/labtool-ai/labtool-motion.git
cd labtool-motion
npm ci
npm run dev
```

ビルドが完了したら、[サンプル一覧](http://127.0.0.1:4196/)を開きます。サーバーはローカルマシンからの接続だけを受け付けます。使用中はターミナルを開いたままにしてください。ES モジュールとバイナリファイルを読み込むため、HTTP 経由でアクセスします。

| ローカルサンプル | 試せること |
| --- | --- |
| [日本語版エディター](http://127.0.0.1:4196/studio/ja.html) | 人物にポーズを付け、最初のカメラを配置します。 |
| [English](http://127.0.0.1:4196/studio/index.html) · [한국어](http://127.0.0.1:4196/studio/ko.html) | 英語版または韓国語版を開きます。 |
| [简体中文](http://127.0.0.1:4196/studio/zh-CN.html) · [繁體中文](http://127.0.0.1:4196/studio/zh-Hant.html) | 簡体字版または繁体字版を開きます。 |
| [すれ違いのシーンと使い方ガイド](http://127.0.0.1:4196/studio/ja.html?demo=crossing&tour=1) | 2 人がそれぞれの経路を歩き、カメラが移動するシーンを再生します。 |
| [React の例](http://127.0.0.1:4196/examples/react/?lang=ja) | プロジェクトと言語を切り替え、シーンのスナップショットを JSON で保存します。 |
| [HTML の例](http://127.0.0.1:4196/examples/vanilla/) | JavaScript モジュールからエディターをマウントします。 |

**表示言語の切り替え。** 上部の「オンラインで試す」から使いたい言語を選べます。単体版では左上の **LabTool Motion → 言語** を開きます。切り替えるとページが再読み込みされるので、必要な静止画は先にダウンロードしてください。React 版ではアプリ側の `locale` プロパティで言語を指定します。

## 最初のシーン

まずは[すれ違いのサンプル](./assets/crossing.json)を使ってみましょう。上の使い方ガイド付きシーンを開き、**スペースキー**を押して、2 人の動きとカメラワークを確認します。

1. **シーンを作る。** 「要素を追加」から人物、小道具、照明、セットを配置します。人物を選んで手首や足首をドラッグし、右側のパネルで体型と向きを調整します。
2. **動作を選ぶ。** 「動作を追加」を開いて動作を検索します。カードにカーソルを合わせてプレビューし、使う動作を選んで「決定」を押します。「歩く」を追加したら「経路を描く」で通り道を指定します。
3. **構図を決める。** カメラプリセットを選び、撮影したい人物をクリックします。カメラのサムネイルをクリックすると、そのカメラの視点と元の視点を切り替えられます。焦点距離の目盛りをドラッグして画角を調整します。
4. **ショットを並べる。** カメラを「プレビュー」にドラッグするとシーケンスに追加されます。カメラを選択するだけでは順番は変わりません。カメラ移動のプリセットを使うか経路を手描きし、再生ヘッドを動かして確認します。
5. **書き出す。** 「書き出し → シーケンス MP4」で全体を、「カメラ移動 MP4」で開始位置から終了位置までのカメラワークを書き出します。静止画、人物の深度マップ（PNG）、人物モデル（GLB）も保存できます。

## モーションライブラリ

100STYLE と Quaternius Universal Animation Libraries から **144 種類の動作**を収録しています。名前で検索するか、動作の種類で絞り込めます。どちらの人物リグにも同じモーションデータを使用できます。

![動作のプレビュー、長さ、検索欄、種類フィルターを備えた日本語版のモーションライブラリ](./docs/images/motion-picker-ja.png)

| 種類 | クリップ数 | 例 |
| --- | ---: | --- |
| 移動 | 34 | 後ろ歩き、横移動、走る、振り向く |
| 日常 | 26 | 座る、席から立つ、手を振る、立ち話 |
| 感情 | 9 | 酔ってふらつく、弾むように早歩き、腕で顔を守る |
| スポーツ | 23 | ジャンプ、前転、ボクシング、水泳 |
| 交流 | 33 | 机から取る、運転する、手すりにもたれる |
| 演技 | 19 | 片足をかばう、転ぶ、ロボット歩き |

動作と移動経路は別々のトラックで編集します。経路を描くまでは、その場で足踏みします。横移動や後ろ歩きでは、進行方向に対する体の向きを保ちます。椅子、台、小道具は別途配置してください。動作の切り替え時や体の比率を変えた後に、足が少し滑ったり、モデルの一部がめり込んだりすることがあります。

モデルと動作のファイルは必要に応じて読み込みます。人物が 1 人でタイムラインが空のとき、起動時に動作ファイルはダウンロードされません。[初回読み込みの測定結果](./docs/ASSETS.md)では、ブラウザーでデコードした後のリソースは約 3.32 MB でした。ほかのシーンで使う素材も配布パッケージに含まれます。

## 基本操作

| 入力 | 操作 |
| --- | --- |
| 回転モードで左ドラッグ、右ドラッグ、ホイール | 視点の回転、平行移動、ズーム |
| `W A S D` と `Q E` | 視点を水平に移動、下降・上昇 |
| `F` / `O` | 選択対象にフォーカスまたは元に戻る / シーン全体を表示 |
| `C` | 選択したカメラの視点に切り替える、または元に戻る |
| スペースキー | タイムラインを開いた状態で再生・一時停止 |
| `←` / `→` | 1 フレーム戻る・進む |
| `I` | タイムラインを開いた状態でカメラのキーフレームを挿入 |
| 位置や角度の数値をドラッグ | 左右に動かして調整。Shift で大きく変更、Alt で微調整。クリックで直接入力。 |
| `Esc` | 操作をキャンセル、または現在のビューを終了 |

## アプリへの組み込み

### React

**React に直接組み込む。** v0.1.0-beta.2 は iframe を使わずにアプリのページにマウントできます。エディターごとに独立した Shadow DOM を使います。シーンごとに別の `projectId` を指定すると、複数のシーンを並べて編集できます。ローカルサーバーの起動後に、[すれ違いのデモ](http://127.0.0.1:4196/examples/react/?preview=1&lang=ja)や [2 つのエディターを並べた例](http://127.0.0.1:4196/examples/react/?dual=1&lang=ja)をお試しください。

**ログイン不要のインストール。** アプリ側で React と React DOM のバージョンを揃えてください（18.3.1 または 19）。プロジェクトのルートで次のコマンドを実行すると、GitHub Releases から [v0.1.0-beta.2](https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2) をインストールし、エディターのアセットをコピーできます。GitHub アカウント、トークン、`.npmrc` の設定は不要です。

```sh
npm install "@labtool-ai/motion@https://github.com/labtool-ai/labtool-motion/releases/download/v0.1.0-beta.2/labtool-motion-0.1.0-beta.2.tgz"
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

このコマンドは `@labtool/motion` に `@labtool-ai/motion` という別名を付けてインストールします。以下のコードはこの別名を使います。更新時には URL 内のバージョン番号を 2 か所とも変更し、アセットを再度コピーしてください。

`dist/studio/` の内容をすべて、アプリと**同一オリジン**の静的ファイルとして配信します。静的ファイルのディレクトリが異なる場合は、コピー先と `editorBase` を合わせて変更してください。

```tsx
import { LabToolMotion } from '@labtool-ai/motion'

export function ShotEditor() {
  return (
    <LabToolMotion
      projectId="shot-001"
      editorBase="/labtool-motion/"
      locale="ja"
      demo="crossing"
      style={{ height: '85dvh' }}
      onError={(error) => console.error(error.message)}
    />
  )
}
```

**アプリの言語に合わせる。** アプリで選択中の言語を `locale` に渡します。英語（`en`）、簡体字中国語（`zh-CN`）、繁体字中国語（`zh-Hant`）、日本語（`ja`）、韓国語（`ko`）のうち、指定された言語を読み込みます。切り替え時に `projectId` を変えなければ、保存済みの編集内容や変更した名前は保持されます。エディターが再マウントされるため、必要な静止画は先にダウンロードし、インポートしたファイルの原本は手元に残してください。[5 言語のデスクトップ版とモバイル版を見る](./docs/INTEGRATION.md#native-editor-previews)。

**beta.1 からの移行。** パッケージの更新時には、配信中の `dist/studio/` もディレクトリごと入れ替えます。オリジンとプロジェクト ID は維持してください。iframe 経由でシーンを取得していた場合は `ref.current?.getScene()` とコールバックに切り替えます。新規プロジェクトで `demo="crossing"` を指定すると 2 人のシーンから、省略すると 1 人のシーンから始まります。

`initialScene` で初期シーンを設定し、`onChange` でスナップショットを受け取り、`onExport` で書き出したファイルを処理します。[React のサンプル](./examples/react/index.tsx)ではプロジェクトの切り替えと `getScene()` の使い方を確認できます。詳細は[コンポーネント API とシーン形式](./docs/INTEGRATION.md)をご覧ください。

<details>
<summary>その他のインストール方法（ローカルファイル、GitHub Packages、ソースコード）</summary>

ローカルの `.tgz` やソースからのビルドを使う場合は、上のインポート先を `@labtool/motion` に変更してください。

**ローカルファイル。** [GitHub Releases](https://github.com/labtool-ai/labtool-motion/releases) から `.tgz` と `SHA256SUMS` をダウンロードします。チェックサムを検証し、アーカイブを `labtool-motion.tgz` に変更して、React 18.3.1 または 19 のプロジェクトで以下のコマンドを実行します。GitHub Packages のアクセス権は不要です。npmjs.com には公開されていません。

```sh
npm install ./labtool-motion.tgz
node -e "require('node:fs').cpSync('node_modules/@labtool/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

最新の変更を試す場合は、[main ブランチのビルド](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml?query=branch%3Amain)で成功した実行を開き、**Artifacts** からパッケージをダウンロードします。

**GitHub Packages。** この非公開パッケージの公開には別途メンテナーの承認が必要です。対象のバージョンが公開済みで読み取り権限がある場合は、[認証を設定](./docs/INTEGRATION.md#github-packages)して次のコマンドを実行します。上記の公開 GitHub Release からもインストールできます。

```sh
npm install @labtool-ai/motion@0.1.0-beta.2 --registry=https://npm.pkg.github.com
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

**ソースからビルドする。** 最初のコマンドは `labtool-motion` で実行します。続きは組み込み先のプロジェクトで実行してください。`my-app` は実際のディレクトリ名に置き換えます。

```sh
npm run build
cd ../my-app
npm install ../labtool-motion
node -e "require('node:fs').cpSync('../labtool-motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

</details>

### 通常の HTML

上記の手順でパッケージの `dist/studio/` を配信します。エディターを取り外すときは、戻り値の `unmount()` を呼び出します。[HTML のサンプル](./examples/vanilla/index.html)も参照してください。

```html
<div id="studio" style="height:85dvh"></div>
<script type="module">
  import { mountMotion } from '/labtool-motion/modules/embed.js'
  const unmount = mountMotion(document.querySelector('#studio'), {
    projectId: 'my-shot',
    demo: 'crossing',
    locale: 'ja',
  })
</script>
```

## 保存とプライバシー

- データはブラウザー、オリジン、プロジェクト ID ごとに保存されます。プロジェクトごとに固有の `projectId` を指定します。同じ項目がブラウザーと `initialScene` の両方にある場合、ブラウザーの保存値が優先されます。
- 静止画、インポートした GLB、パノラマ、取り消し履歴はセッション中だけ保持されます。重要なファイルは別途保存し、信頼できるスナップショットとエディターファイルだけを読み込んでください。
- 動画入力は初期設定でオフです。React では `videoInput={true}`、単体版では URL 末尾の `?video=1` で有効にできます。初回の解析時に MediaPipe のコードと姿勢推定モデルをダウンロードします。動画はブラウザー内で処理され、関節のサンプルデータがプロジェクトに保存されます。[セキュリティとプライバシー](./SECURITY.md)をご覧ください。

## 開発とテスト

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 一度ビルドしてローカルサーバーを起動 |
| `npm run build` | エディター、React パッケージ、型定義、サンプルを再ビルド |
| `npm start` | ビルド済みのファイルを配信 |
| `npm run lint` | Oxlint で JavaScript、TypeScript、React のコードを検査 |
| `npm test` | 型、翻訳、ビルド結果、ライセンス、アセットを確認し、テストを実行 |
| `npm run pack:check` | `npm test` の後、一時的な React プロジェクトにパッケージをインストールして配布内容を検証 |
| `npm run test:browser` | インストール済みの Chrome または Chromium で操作、書き出し、組み込みをテスト |

`main` 宛てのプルリクエストの作成・更新時と `main` へのプッシュ時に、コード検査、テスト、パッケージ検証が行われます。[ワークフロー](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml)の実行が成功すると、パッケージが 14 日間保存されます。Actions から手動で実行することもできます。

単体版のソースを変更したら `npm run build` を実行してページを再読み込みします。Vite を使う場合は [Fast Refresh の設定方法](./docs/DEVELOPMENT.md#react-hot-updates)をご覧ください。ブラウザーテストの前にビルドが必要です。ブラウザーが標準の場所にない場合は `CHROME_PATH` を設定します。

### トラブルシューティング

| 症状 | 確認すること |
| --- | --- |
| ポート 4196 が使用中 | 起動前に `PORT` を設定し、サンプルの URL も同じポートに変更します。 |
| 画面が空白、またはモデルが表示されない | WebGL 2、同一オリジンのアセット配信、MIME タイプを確認します。バイナリファイルの代わりにアプリの HTML が返っていないか確認してください。 |
| 動画プレビューが空白 | カメラをプレビューにドラッグして、最初のショットを作成します。 |
| MP4 が書き出せない | WebCodecs の H.264 エンコードに対応しているか確認し、ループバックアドレスまたは HTTPS を使います。 |

[開発ガイド](./docs/DEVELOPMENT.md) · [アセット形式](./docs/ASSETS.md) · [コントリビューション](./CONTRIBUTING.md) · [セキュリティ問題の報告](./SECURITY.md#reporting)

## ライセンス

独自のコードには [MIT ライセンス](./LICENSE)が適用されます。サードパーティ製のコード、フォント、モデル、モーションファイルにはそれぞれのライセンスが適用されます。

- [Ian Mason 氏の 100STYLE](https://www.ianxmason.com/100style/) からは [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) の下で 79 クリップを使用しています。一部のスケルトンは [codepawl](https://huggingface.co/datasets/codepawl/100style-glb) が変換したものです。
- Quaternius の[ライブラリ 1](https://quaternius.com/packs/universalanimationlibrary.html) と[ライブラリ 2](https://quaternius.com/packs/universalanimationlibrary2.html) の CC0 Standard 版から 65 クリップを使用しています。

各クリップを選定し、必要に応じてトリミング、向きの補正、ループ化、再生時間の調整を行い、エディターのリグにリターゲットしました。スクリーンショットには調整後の動作が含まれます。再配布前に[クリップ別の出典](./licenses/CLIPS.txt)、[アセットのライセンス](./licenses/README.md)、[再配布チェックリスト](./docs/THIRD_PARTY_AUDIT.md#redistribution-checklist)を確認してください。

<p align="center">ドキュメント &nbsp; <a href="./README.md" lang="en">English</a> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <strong>日本語</strong> · <a href="./README.ko.md" lang="ko">한국어</a> · <a href="#readme-top">先頭に戻る</a></p>
