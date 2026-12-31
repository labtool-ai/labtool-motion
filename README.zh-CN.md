<p align="center">
  <a name="readme-top"></a>
  <img src="./docs/images/labtool.svg" width="112" height="112" alt="LabTool">
</p>

<h1 align="center">LabTool Motion</h1>

<p align="center">文档语言 &nbsp; <a href="./README.md" lang="en">English</a> · <strong>简体中文</strong> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <a href="./README.ja.md" lang="ja">日本語</a> · <a href="./README.ko.md" lang="ko">한국어</a></p>

<p align="center"><strong>用 3D 分镜预演人物走位和运镜。</strong></p>

<p align="center">
  在浏览器里摆好人物姿势，画出路线，在同一条时间轴上安排动作和镜头切换。<br>
  编辑器可以独立运行，也能嵌入 React 应用或普通 HTML 页面。
</p>

<p align="center">
  <strong>在线体验</strong> &nbsp;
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
  <a href="#快速启动"><img src="./docs/images/badges/webgl.svg" alt="WebGL 2"></a>
  <a href="#动作库"><img src="./docs/images/badges/motions.svg" alt="144 个骨骼动画片段"></a>
  <a href="#授权与署名"><img src="./docs/images/badges/license.svg" alt="原创代码采用 MIT 许可"></a>
</p>

<p align="center">
  <a href="#功能亮点">功能亮点</a> ·
  <a href="#快速启动">快速启动</a> ·
  <a href="#制作第一个分镜">分镜教程</a> ·
  <a href="#动作库">动作库</a> ·
  <a href="#接入应用">应用接入</a> ·
  <a href="#开发与测试">开发指南</a> ·
  <a href="./CHANGELOG.md">更新日志</a> ·
  <a href="#授权与署名">授权说明</a>
</p>

<p align="center"><a href="https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2"><strong>v0.1.0-beta.2</strong></a> · 原生 React 嵌入 · 五种编辑器语言 · <a href="https://labtool.ai/zh/">LabTool AI 官网</a></p>

---

## 功能亮点

- **调整人物姿势。** 拖动手腕或脚踝，手肘和膝盖会跟着弯曲。每个角色都能单独调整身高和身体比例。
- **预演双人走位。** 给两个人选不同的走路动作，分别画出路线，拖动时间轴就能看出他们在哪里相遇。
- **比较不同机位。** 从全景切到特写，或用关键帧安排相机移动，让镜头跟上人物的脚步。
- **导出分镜。** 把镜头序列导出为无声 MP4，也可以截取单帧，或保存角色的 PNG 深度图和 GLB 模型。

![双人交叉走动场景。画布显示两条独立轨迹，右侧是机位预览，下方是动作时间轴](./docs/images/studio-zh.png)

## 快速启动

建议使用 **Node.js 24**（开发环境至少需要 22.12）、**npm** 和支持 **WebGL 2** 的浏览器。导出 MP4 还需要浏览器支持通过 WebCodecs 编码 H.264。项目已在 Node.js 24 和桌面版 Chrome 上测试。

```sh
git clone https://github.com/labtool-ai/labtool-motion.git
cd labtool-motion
npm ci
npm run dev
```

构建完成后，打开[本地示例入口](http://127.0.0.1:4196/)。服务只监听本机地址，使用时请保持终端运行。页面通过 HTTP 加载独立的 JavaScript 模块和二进制资源，直接双击 HTML 文件可能无法打开。

| 本地示例 | 可以体验的功能 |
| --- | --- |
| [中文工作台](http://127.0.0.1:4196/studio/zh-CN.html) | 调整单人姿势，创建第一个机位。 |
| [English editor](http://127.0.0.1:4196/studio/index.html) | 使用英文界面体验同一套工具。 |
| [繁體中文](http://127.0.0.1:4196/studio/zh-Hant.html) · [日本語](http://127.0.0.1:4196/studio/ja.html) · [한국어](http://127.0.0.1:4196/studio/ko.html) | 直接进入对应语言的工作台。 |
| [双人交叉走动与新手引导](http://127.0.0.1:4196/studio/zh-CN.html?demo=crossing&tour=1) | 播放两个人物、两条轨迹和一个运动镜头组成的示例。 |
| [React 示例](http://127.0.0.1:4196/examples/react/) | 切换项目和语言，保存当前场景的 JSON 快照。 |
| [普通 HTML 示例](http://127.0.0.1:4196/examples/vanilla/) | 通过脚本模块将编辑器挂载到普通网页。 |

**编辑器语言。** 在顶部的「在线体验」中选择语言，即可打开对应的在线编辑器。在独立编辑器左上角打开 **LabTool Motion → 语言**，可选择英语、简体中文、繁体中文、日语或韩语。切换会重新加载页面，请先下载需要保留的截图。React 嵌入版通过 `locale` 属性控制语言。

## 制作第一个分镜

建议先打开上面的双人示例，按**空格键**播放，观察人物动作、移动轨迹和机位如何同步。你也可以查看[示例场景数据](./assets/crossing.json)。

1. **搭建场景。** 在「添加元素」中加入人物、道具、灯光或场景。选中人物，拖动手腕或脚踝调整四肢，在右侧属性栏修改体型和朝向。
2. **添加动作。** 点击「添加动作」，搜索动作名称，鼠标悬停在卡片上预览，选中后点「确定」。给人物添加行走动作后，使用「绘制轨迹」指定行进路线。
3. **设置机位。** 选择机位预设，再点击要拍摄的人物。点击机位缩略图进入或退出它的取景视角。拖动焦距刻度尺调整构图。
4. **编排镜头。** 把机位拖进「视频预览」才能加入成片。仅选中机位不会改变镜头顺序。添加运镜预设或手绘镜头轨迹，再拖动时间轴播放头查看效果。
5. **导出。** 选择「导出 → 镜头编排 MP4」生成完整分镜，或选择「运镜 MP4」导出起始和结束机位之间的镜头运动。也可以保存截图、角色深度图 PNG 和角色模型 GLB。

## 动作库

动作库收录了 100STYLE 和 Quaternius 的 **144 个动作**。所有动作在同一个列表中展示，可按名称搜索或按动作类型筛选。男女模型共用同一批来源表演数据。

![中文动作选择器。卡片显示当前角色的动作预览和片段时长，上方可按关键词和动作类型筛选](./docs/images/motion-picker-zh.png)

| 类型 | 数量 | 示例 |
| --- | ---: | --- |
| 移动 | 34 | 后退走、左右侧移、跑步、转身 |
| 日常 | 26 | 坐下、从座位起身、挥手、交谈 |
| 情绪 | 9 | 醉步摇晃、兴奋快走、抬臂遮挡 |
| 运动 | 23 | 收腿跳、前滚翻、拳击、游泳 |
| 互动 | 33 | 从桌上拿取、驾驶、倚栏、攀上平台 |
| 表演 | 19 | 跛行、跌倒、机械步 |

动作和位置轨迹可以独立编辑。行走动作在没有轨迹时原地播放。侧移和后退会保留身体朝向与路径方向之间的夹角。座椅、平台和其他道具需要自行放置。体型变化和动作衔接可能导致局部穿插或轻微滑步。

模型和动作资源按需加载。单人空白时间轴启动时不请求动作文件。[首屏加载实测](./docs/ASSETS.md)约为 3.32 MB，按浏览器解码后的资源大小统计。其他场景需要的素材仍包含在完整构建中。

## 常用操作

| 输入 | 功能 |
| --- | --- |
| 旋转模式下左键拖动、右键拖动、滚轮 | 旋转视角、平移、缩放 |
| `W A S D` 和 `Q E` | 水平移动视角和升降视角 |
| `F` / `O` | 聚焦选中元素或返回 / 查看全景 |
| `C` | 进入或退出选中机位 |
| 空格键 | 时间轴打开时播放或暂停 |
| `←` / `→` | 时间轴打开时逐帧后退或前进 |
| `I` | 时间轴打开时插入相机关键帧 |
| 拖动位置或角度数值 | 左右拖动调整，按住 Shift 加速，按住 Alt 微调，单击直接输入 |
| `Esc` | 取消当前操作或退出当前视角 |

## 接入应用

### React

**原生 React 嵌入。** v0.1.0-beta.2 可直接挂载到宿主页面，无需 iframe。每个编辑器在独立的 Shadow DOM 中渲染。给不同场景设置不同的 `projectId`，即可在同一页同时编辑。启动本地服务后，可打开[双人走位示例](http://127.0.0.1:4196/examples/react/?preview=1&lang=zh-CN)或[双编辑器示例](http://127.0.0.1:4196/examples/react/?dual=1)。

**免登录安装。** 在宿主项目中使用版本匹配的 React 和 React DOM（18.3.1 或 19）。运行以下命令，从 GitHub Releases 安装 [v0.1.0-beta.2](https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2) 并复制同版本的编辑器资源。无需 GitHub 账号、访问令牌或 `.npmrc` 配置。

```sh
npm install "@labtool-ai/motion@https://github.com/labtool-ai/labtool-motion/releases/download/v0.1.0-beta.2/labtool-motion-0.1.0-beta.2.tgz"
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

安装命令为 `@labtool/motion` 设置了别名 `@labtool-ai/motion`，与下方示例的导入路径一致。升级时请更新 URL 中的两处版本号，并重新复制资源。

请将整个 `dist/studio/` 部署在与宿主应用**同源**的静态路径下。如果宿主使用其他静态资源目录，同步修改复制位置和 `editorBase`。

```tsx
import { LabToolMotion } from '@labtool-ai/motion'

export function ShotEditor() {
  return (
    <LabToolMotion
      projectId="shot-001"
      editorBase="/labtool-motion/"
      locale="zh-CN"
      demo="crossing"
      style={{ height: '85dvh' }}
      onError={(error) => console.error(error.message)}
    />
  )
}
```

**跟随宿主语言。** 将应用当前语言传给 `locale`。组件按需加载英语（`en`）、简体中文（`zh-CN`）、繁体中文（`zh-Hant`）、日语（`ja`）或韩语（`ko`）。切换时保持 `projectId` 不变，已保存的编辑和自定义名称会保留。切换语言会重新挂载编辑器，请提前下载临时截图并保留导入的原始文件。[查看五种语言的桌面和手机截图](./docs/INTEGRATION.md#native-editor-previews)。

**从 beta.1 升级。** 更新安装包后，同步替换整个 `dist/studio/` 目录，保持原来的站点来源和项目 ID。若原先通过 iframe 读取场景，请改用组件的 `ref.current?.getScene()` 和回调。保留 `demo="crossing"` 可在新项目中载入双人示例，去掉它即可从单人场景开始。

使用 `initialScene` 初始化新项目，`onChange` 接收场景快照，`onExport` 接管导出文件。[React 示例源码](./examples/react/index.tsx)展示了项目切换和 `getScene()` 的用法。完整参数和场景字段见[组件 API 和场景格式](./docs/INTEGRATION.md)。

<details>
<summary>其他安装方式（本地安装包、GitHub Packages、源码）</summary>

直接安装本地 `.tgz` 或从源码构建时，请将上方示例的导入路径改为 `@labtool/motion`。

**本地安装包。** 从 [GitHub Releases](https://github.com/labtool-ai/labtool-motion/releases) 下载所需版本的 `.tgz` 和 `SHA256SUMS`，核对校验值后将安装包改名为 `labtool-motion.tgz`。在使用 React 18.3.1 或 19 的项目中运行以下命令。无需 GitHub Packages 权限，当前版本尚未发布到 npmjs.com。

```sh
npm install ./labtool-motion.tgz
node -e "require('node:fs').cpSync('node_modules/@labtool/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

测试最新改动时，也可以从成功的 [main 分支构建](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml?query=branch%3Amain) 的 **Artifacts** 中下载安装包。

**GitHub Packages 私有包。** 该渠道需要维护者单独确认发布。确认该版本已发布且你有读取权限后，先在宿主项目中[配置访问权限](./docs/INTEGRATION.md#github-packages)，再运行以下命令。在此之前可直接使用上方的免登录安装方式。

```sh
npm install @labtool-ai/motion@0.1.0-beta.2 --registry=https://npm.pkg.github.com
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

也可以从源码构建。以下命令假设宿主应用与本仓库位于同一上级目录。第一条命令在 `labtool-motion` 中执行，请将 `my-app` 替换成实际宿主目录名。

```sh
npm run build
cd ../my-app
npm install ../labtool-motion
node -e "require('node:fs').cpSync('../labtool-motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

</details>

### 普通 HTML

按上面的步骤部署安装包中的 `dist/studio/`，即可在普通网页中导入 `mountMotion`。移除编辑器时调用返回的 `unmount()`。可参考 [HTML 示例源码](./examples/vanilla/index.html)。

```html
<div id="studio" style="height:85dvh"></div>
<script type="module">
  import { mountMotion } from '/labtool-motion/modules/embed.js'
  const unmount = mountMotion(document.querySelector('#studio'), {
    projectId: 'my-shot',
    demo: 'crossing',
    locale: 'zh-CN',
  })
</script>
```

## 数据保存与隐私

- 项目按浏览器、站点来源和项目 ID 隔离。每个项目使用独立的 `projectId`。本地已有数据优先于 `initialScene` 中的同名字段。
- 截图、导入的 GLB、全景图和撤销记录只在当前会话有效。请另行备份重要文件，只加载可信的场景快照和编辑器文件。
- 默认关闭视频输入。React 可使用 `videoInput={true}` 启用，独立编辑器可在地址末尾添加 `?video=1`。首次分析会联网加载 MediaPipe 代码和姿势模型。视频在浏览器内处理，提取的关节数据会存入项目。详见[安全与隐私说明](./SECURITY.md)。

## 开发与测试

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 构建一次并启动本地服务 |
| `npm run build` | 重新生成工作台、React 包、类型声明和示例 |
| `npm start` | 启动服务，使用已有构建 |
| `npm run lint` | 使用 Oxlint 检查 JavaScript、TypeScript 和 React 代码 |
| `npm test` | 检查类型、翻译、构建产物、授权清单和资源，运行测试 |
| `npm run pack:check` | 在 `npm test` 后执行，打包并在临时 React 项目中试装，核对构建产物 |
| `npm run test:browser` | 使用本机 Chrome 或 Chromium 验证界面、导出和嵌入 |

向 `main` 提交或更新 PR、推送到 `main` 时，[流水线](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml)会自动检查代码、运行测试并验证安装包。构建成功后，安装包保留 14 天。也可以在 Actions 页面手动构建。

独立预览修改源码后需重新运行 `npm run build` 并刷新页面。在 Vite 宿主中开发时，可按[源码热更新指南](./docs/DEVELOPMENT.md#react-hot-updates)配置 Fast Refresh。浏览器测试需要先构建。如果浏览器的安装位置不在默认搜索路径中，可设置 `CHROME_PATH`。

### 常见问题

| 现象 | 排查方法 |
| --- | --- |
| 4196 端口被占用 | 启动前设置 `PORT`，访问示例时使用相同端口。 |
| 页面空白或模型缺失 | 检查 WebGL 2、同源静态目录和资源 MIME 类型。确认宿主没有将缺失的二进制文件请求重定向到 HTML 首页。 |
| 视频预览为空 | 将机位拖进预览区，创建第一个镜头。 |
| 无法导出 MP4 | 检查浏览器是否支持 WebCodecs 的 H.264 编码，并使用本机回环地址或 HTTPS。 |

[开发指南](./docs/DEVELOPMENT.md) · [资源格式](./docs/ASSETS.md) · [参与贡献](./CONTRIBUTING.md) · [反馈安全问题](./SECURITY.md#reporting)

## 授权与署名

项目原创代码采用 [MIT 许可](./LICENSE)。第三方代码、字体、模型和动作文件分别遵循各自的授权条款。

- [Ian Mason 的 100STYLE 数据集](https://www.ianxmason.com/100style/)提供 79 个动作，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。部分源骨骼由 [codepawl](https://huggingface.co/datasets/codepawl/100style-glb) 转换。
- [Quaternius 动作库第一套](https://quaternius.com/packs/universalanimationlibrary.html)和[第二套](https://quaternius.com/packs/universalanimationlibrary2.html)的 CC0 标准版提供 65 个动作。

动作经过选段、裁切、朝向校正、循环或时间调整，并重定向至编辑器的人物骨骼。截图展示了这些适配结果。再次分发前，请查看[逐条动作来源](./licenses/CLIPS.txt)、[素材许可清单](./licenses/README.md)和[再分发检查清单](./docs/THIRD_PARTY_AUDIT.md#redistribution-checklist)。

<p align="center">文档语言 &nbsp; <a href="./README.md" lang="en">English</a> · <strong>简体中文</strong> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <a href="./README.ja.md" lang="ja">日本語</a> · <a href="./README.ko.md" lang="ko">한국어</a> · <a href="#readme-top">返回顶部</a></p>
