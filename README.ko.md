<p align="center">
  <a name="readme-top"></a>
  <img src="./docs/images/labtool.svg" width="112" height="112" alt="LabTool">
</p>

<h1 align="center">LabTool Motion</h1>

<p align="center">문서 언어 &nbsp; <a href="./README.md" lang="en">English</a> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <a href="./README.ja.md" lang="ja">日本語</a> · <strong>한국어</strong></p>

<p align="center"><strong>브라우저에서 3D 스토리보드로 인물의 동선과 카메라 움직임을 미리 확인하세요.</strong></p>

<p align="center">
  캐릭터의 포즈를 잡고 이동 경로를 그린 뒤, 하나의 타임라인에서 동작과 카메라 전환 시점을 조절할 수 있습니다.<br>
  편집기를 단독으로 실행하거나 React 앱과 일반 HTML 페이지에 삽입할 수 있습니다.
</p>

<p align="center">
  <strong>온라인 체험</strong> &nbsp;
  <a href="https://labtool.ai/motion/" lang="en">English</a> ·
  <a href="https://labtool.ai/zh/motion/" lang="zh-CN">简体中文</a> ·
  <a href="https://labtool.ai/zh-hant/motion/" lang="zh-Hant">繁體中文</a> ·
  <a href="https://labtool.ai/ja/motion/" lang="ja">日本語</a> ·
  <a href="https://labtool.ai/ko/motion/" lang="ko">한국어</a>
</p>

<p align="center">
  <a href="#react"><img src="./docs/images/badges/react.svg" alt="React 18.3.1 또는 19"></a>
  <a href="./package.json"><img src="./docs/images/badges/typescript.svg" alt="TypeScript 5.8"></a>
  <a href="./package.json"><img src="./docs/images/badges/three.svg" alt="Three.js r182"></a>
  <a href="#빠른-시작"><img src="./docs/images/badges/webgl.svg" alt="WebGL 2"></a>
  <a href="#동작-라이브러리"><img src="./docs/images/badges/motions.svg" alt="모션 클립 144개"></a>
  <a href="#라이선스"><img src="./docs/images/badges/license.svg" alt="자체 개발 코드에 적용되는 MIT 라이선스"></a>
</p>

<p align="center">
  <a href="#주요-기능">주요 기능</a> ·
  <a href="#빠른-시작">빠른 시작</a> ·
  <a href="#첫-장면-만들기">첫 장면 만들기</a> ·
  <a href="#동작-라이브러리">동작 라이브러리</a> ·
  <a href="#앱-연동">앱 연동</a> ·
  <a href="#개발-및-테스트">개발 및 테스트</a> ·
  <a href="./CHANGELOG.md">변경 이력</a> ·
  <a href="#라이선스">라이선스</a>
</p>

<p align="center"><a href="https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2"><strong>v0.1.0-beta.2</strong></a> · React 직접 연동 · 편집기 언어 5개 지원 · <a href="https://labtool.ai/ko/">LabTool AI 공식 사이트</a></p>

---

## 주요 기능

- **캐릭터 포즈 조절.** 손목이나 발목을 드래그하면 팔꿈치와 무릎이 함께 구부러집니다. 캐릭터별로 키와 신체 비율을 조절할 수 있습니다.
- **두 사람의 동선 확인.** 인물마다 다른 걸음걸이를 선택하고 각자의 경로를 그려 보세요. 재생 헤드를 움직이면 두 사람이 어디에서 마주치는지 확인할 수 있습니다.
- **카메라 구도 비교.** 전신 샷에서 클로즈업으로 전환하거나 키프레임으로 인물을 따라가는 카메라 움직임을 만들 수 있습니다.
- **스토리보드 내보내기.** 시퀀스 전체를 무음 MP4로 내보내거나, 한 장면을 캡처하고 캐릭터의 깊이 맵(PNG)이나 3D 모델(GLB)을 저장할 수 있습니다.

![두 사람의 동선이 교차하는 한국어 편집기 화면. 오른쪽에는 카메라 미리보기가, 아래에는 캐릭터별 동작 트랙이 표시됩니다.](./docs/images/react-ko-desktop.png)

## 빠른 시작

**Node.js 24**(개발 환경은 22.12 이상), **npm**, **WebGL 2**를 지원하는 브라우저를 준비하세요. MP4 내보내기에는 WebCodecs로 H.264를 인코딩할 수 있는 브라우저가 필요합니다. Node.js 24와 데스크톱 Chrome에서 테스트했습니다.

```sh
git clone https://github.com/labtool-ai/labtool-motion.git
cd labtool-motion
npm ci
npm run dev
```

빌드가 끝나면 [로컬 예제 목록](http://127.0.0.1:4196/)을 여세요. 서버는 로컬 컴퓨터에서만 접속할 수 있습니다. 사용하는 동안 터미널을 열어 두세요. 브라우저에서 ES 모듈과 바이너리 파일을 불러올 수 있도록 HTTP로 접속하세요.

| 로컬 예제 | 사용 방법 |
| --- | --- |
| [한국어 편집기](http://127.0.0.1:4196/studio/ko.html) | 캐릭터 한 명의 포즈를 잡고 첫 카메라를 배치합니다. |
| [English](http://127.0.0.1:4196/studio/index.html) · [日本語](http://127.0.0.1:4196/studio/ja.html) | 영어 또는 일본어로 편집기를 엽니다. |
| [简体中文](http://127.0.0.1:4196/studio/zh-CN.html) · [繁體中文](http://127.0.0.1:4196/studio/zh-Hant.html) | 중국어 간체 또는 번체로 편집기를 엽니다. |
| [두 사람의 동선과 시작 가이드](http://127.0.0.1:4196/studio/ko.html?demo=crossing&tour=1) | 두 사람이 각자의 경로를 따라 걷고 카메라가 움직이는 장면을 재생합니다. |
| [React 예제](http://127.0.0.1:4196/examples/react/?lang=ko) | 프로젝트와 언어를 전환하고 현재 장면의 스냅샷을 JSON으로 저장합니다. |
| [일반 HTML 예제](http://127.0.0.1:4196/examples/vanilla/) | JavaScript 모듈로 웹페이지에 편집기를 삽입합니다. |

**편집기 언어.** 위의 ‘온라인 체험’에서 원하는 언어를 선택하세요. 독립 실행형 편집기에서는 왼쪽 위 **LabTool Motion → 언어** 메뉴에서 바꿀 수 있습니다. 언어를 변경하면 페이지가 새로고침되므로 필요한 캡처 이미지는 먼저 다운로드하세요. React에서는 앱의 `locale` 속성으로 편집기 언어를 지정합니다.

## 첫 장면 만들기

[두 사람이 교차하는 예제](./assets/crossing.json)로 시작해 보세요. 위의 시작 가이드가 포함된 장면을 열고 **스페이스바**를 눌러 인물과 카메라가 함께 움직이는 모습을 확인하세요.

1. **장면 구성하기.** ‘요소 추가’에서 인물, 소품, 조명, 세트를 배치하세요. 인물을 선택하고 손목이나 발목을 드래그한 뒤 오른쪽 패널에서 체형과 방향을 조정하세요.
2. **동작 선택하기.** ‘동작 추가’를 열고 동작을 검색하세요. 카드에 마우스를 올려 미리 보고, 원하는 동작을 선택한 뒤 ‘확인’을 누르세요. ‘걷기’를 추가했다면 ‘경로 그리기’로 이동할 길을 지정하세요.
3. **구도 잡기.** 카메라 프리셋을 고르고 촬영할 인물을 클릭하세요. 카메라 썸네일을 클릭하면 해당 카메라 시점으로 들어가거나 나올 수 있습니다. 초점 거리 눈금을 드래그해 구도를 조절하세요.
4. **샷 배치하기.** 카메라를 ‘미리보기’로 드래그하면 시퀀스에 추가됩니다. 카메라를 선택하기만 하면 순서는 그대로 유지됩니다. 카메라 이동 프리셋을 적용하거나 경로를 직접 그린 뒤 타임라인의 재생 헤드를 움직여 확인하세요.
5. **내보내기.** ‘내보내기 → 시퀀스 MP4’로 전체 스토리보드를 저장하거나 ‘카메라 이동 MP4’로 시작 시점부터 종료 시점까지의 카메라 움직임을 저장하세요. 캡처 이미지, 캐릭터 깊이 맵(PNG), 캐릭터 모델(GLB)도 저장할 수 있습니다.

## 동작 라이브러리

100STYLE과 Quaternius Universal Animation Libraries에서 가져온 **동작 144개**를 제공합니다. 이름으로 검색하거나 유형별로 필터링할 수 있습니다. 두 캐릭터 리그 모두 같은 원본 모션 데이터를 사용합니다.

![동작별 미리보기와 길이, 검색창, 유형 필터가 있는 한국어 동작 라이브러리](./docs/images/motion-picker-ko.png)

| 유형 | 클립 수 | 예시 |
| --- | ---: | --- |
| 이동 | 34 | 뒤로 걷기, 옆걸음, 달리기, 돌아서기 |
| 일상 | 26 | 앉기, 자리에서 일어나기, 손 흔들기, 대화하기 |
| 감정 | 9 | 취해서 비틀거리기, 신나서 빠르게 걷기, 팔로 얼굴 가리기 |
| 스포츠 | 23 | 점프, 앞구르기, 복싱, 수영 |
| 상호작용 | 33 | 탁자에서 집기, 운전하기, 난간에 기대기 |
| 연기 | 19 | 다리 절기, 넘어지기, 로봇 걸음 |

동작과 이동 경로는 별도의 트랙에서 편집합니다. 경로를 그리기 전에는 캐릭터가 제자리에서 걷습니다. 옆걸음과 뒤로 걷기는 경로를 따라 움직이면서 진행 방향과 몸이 향하는 방향 사이의 각도를 유지합니다. 의자, 단상, 소품은 따로 배치하세요. 동작을 연결하거나 신체 비율을 변경하면 발이 조금 미끄러지거나 모델 일부가 겹칠 수 있습니다.

모델과 동작 파일은 필요할 때만 불러옵니다. 인물이 한 명이고 타임라인이 비어 있는 장면에서는 처음에 동작 파일을 요청하지 않습니다. [초기 로딩 측정 결과](./docs/ASSETS.md) 브라우저에서 디코딩한 리소스의 크기는 약 3.32 MB였습니다. 전체 빌드에는 다른 장면에 필요한 리소스도 포함됩니다.

## 기본 조작

| 입력 | 기능 |
| --- | --- |
| 회전 모드에서 왼쪽 드래그, 오른쪽 드래그, 마우스 휠 | 시점 회전, 이동, 확대 및 축소 |
| `W A S D`와 `Q E` | 시점 수평 이동 및 높이 조절 |
| `F` / `O` | 선택한 요소에 초점 맞추기 또는 돌아가기 / 전체 보기 |
| `C` | 선택한 카메라 시점으로 들어가기 또는 나가기 |
| 스페이스바 | 타임라인이 열려 있을 때 재생 또는 일시 정지 |
| `←` / `→` | 타임라인에서 한 프레임 뒤로 또는 앞으로 이동 |
| `I` | 열린 타임라인에 카메라 키프레임 삽입 |
| 위치 또는 각도 값 드래그 | 좌우로 드래그해 조정합니다. Shift를 누르면 빠르게, Alt를 누르면 미세하게 조정할 수 있습니다. 클릭하면 값을 직접 입력할 수 있습니다. |
| `Esc` | 현재 조작 취소 또는 현재 시점에서 나가기 |

## 앱 연동

### React

**React에 직접 삽입하기.** v0.1.0-beta.2는 iframe 없이 앱 페이지에 직접 마운트됩니다. 편집기마다 독립된 Shadow DOM을 사용합니다. 장면별로 `projectId`를 다르게 지정하면 한 페이지에서 여러 장면을 나란히 편집할 수 있습니다. 로컬 서버를 시작한 뒤 [두 사람의 동선 예제](http://127.0.0.1:4196/examples/react/?preview=1&lang=ko)와 [편집기 두 개를 나란히 배치한 예제](http://127.0.0.1:4196/examples/react/?dual=1&lang=ko)를 확인해 보세요.

**로그인 없이 설치하기.** 호스트 프로젝트에서 React와 React DOM의 버전을 맞추세요(18.3.1 또는 19). 프로젝트 루트에서 다음 명령을 실행하면 GitHub Releases에서 [v0.1.0-beta.2](https://github.com/labtool-ai/labtool-motion/releases/tag/v0.1.0-beta.2)를 설치하고 편집기 리소스를 복사합니다. GitHub 계정, 토큰, `.npmrc` 설정은 필요하지 않습니다.

```sh
npm install "@labtool-ai/motion@https://github.com/labtool-ai/labtool-motion/releases/download/v0.1.0-beta.2/labtool-motion-0.1.0-beta.2.tgz"
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

위 명령은 `@labtool/motion`을 아래 예제에서 사용하는 별칭 `@labtool-ai/motion`으로 설치합니다. 업그레이드할 때는 URL에 두 번 나오는 버전 번호를 모두 바꾸고 리소스를 다시 복사하세요.

`dist/studio/` 디렉터리 전체를 호스트 앱과 **동일한 출처**에서 정적 파일로 제공하세요. 프레임워크에서 다른 정적 디렉터리를 사용하면 복사할 위치와 `editorBase`를 함께 변경하세요.

```tsx
import { LabToolMotion } from '@labtool-ai/motion'

export function ShotEditor() {
  return (
    <LabToolMotion
      projectId="shot-001"
      editorBase="/labtool-motion/"
      locale="ko"
      demo="crossing"
      style={{ height: '85dvh' }}
      onError={(error) => console.error(error.message)}
    />
  )
}
```

**앱 언어에 맞추기.** 앱에서 선택한 언어를 `locale`에 전달하세요. 영어(`en`), 중국어 간체(`zh-CN`), 중국어 번체(`zh-Hant`), 일본어(`ja`), 한국어(`ko`) 중 선택한 언어만 불러옵니다. 언어를 바꿀 때 `projectId`를 유지하면 저장한 작업과 직접 지정한 이름이 보존됩니다. 편집기가 다시 마운트되므로 필요한 캡처 이미지는 미리 다운로드하고 가져온 파일의 원본을 보관하세요. [5개 언어의 데스크톱 및 모바일 미리보기](./docs/INTEGRATION.md#native-editor-previews).

**beta.1에서 업그레이드하기.** 패키지를 업데이트할 때 배포한 `dist/studio/` 디렉터리 전체를 교체하세요. 기존 출처와 프로젝트 ID를 유지하세요. iframe을 통해 장면을 읽었다면 이제 `ref.current?.getScene()`과 컴포넌트 콜백을 사용하세요. 새 프로젝트에 `demo="crossing"`을 지정하면 두 사람의 장면으로, 생략하면 한 사람의 장면으로 시작합니다.

`initialScene`으로 새 프로젝트를 초기화하고, `onChange`로 장면 스냅샷을 받으며, `onExport`로 내보낸 파일을 처리합니다. [React 예제 코드](./examples/react/index.tsx)에서 프로젝트 전환과 `getScene()` 사용법을 확인할 수 있습니다. 전체 API와 데이터 구조는 [컴포넌트 API 및 장면 형식](./docs/INTEGRATION.md)을 참고하세요.

<details>
<summary>다른 설치 방법(로컬 패키지, GitHub Packages, 소스 코드)</summary>

로컬 `.tgz` 파일이나 소스 빌드를 사용할 때는 위 예제의 가져오기 경로를 `@labtool/motion`으로 바꾸세요.

**로컬 패키지.** [GitHub Releases](https://github.com/labtool-ai/labtool-motion/releases)에서 `.tgz`와 `SHA256SUMS`를 다운로드하세요. 체크섬을 확인한 후 파일 이름을 `labtool-motion.tgz`로 바꾸고 React 18.3.1 또는 19 프로젝트에서 다음 명령을 실행하세요. GitHub Packages 접근 권한은 필요하지 않습니다. 현재 npmjs.com에는 게시되지 않았습니다.

```sh
npm install ./labtool-motion.tgz
node -e "require('node:fs').cpSync('node_modules/@labtool/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

최신 변경 사항을 테스트하려면 [main 브랜치 빌드](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml?query=branch%3Amain) 중 성공한 실행의 **Artifacts**에서 패키지를 다운로드하세요.

**GitHub Packages.** 이 비공개 패키지는 관리자가 별도로 게시를 승인해야 합니다. 해당 버전이 게시되어 있고 읽기 권한이 있다면 [인증을 설정](./docs/INTEGRATION.md#github-packages)한 후 다음 명령을 실행하세요. 위의 공개 GitHub Release를 통해서도 설치할 수 있습니다.

```sh
npm install @labtool-ai/motion@0.1.0-beta.2 --registry=https://npm.pkg.github.com
node -e "require('node:fs').cpSync('node_modules/@labtool-ai/motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

**소스에서 빌드하기.** 첫 명령은 `labtool-motion`에서, 나머지는 호스트 프로젝트에서 실행하세요. `my-app`을 실제 디렉터리 이름으로 바꾸세요.

```sh
npm run build
cd ../my-app
npm install ../labtool-motion
node -e "require('node:fs').cpSync('../labtool-motion/dist/studio', 'public/labtool-motion', { recursive: true })"
```

</details>

### 일반 HTML

앞서 설명한 대로 패키지의 `dist/studio/` 디렉터리를 정적 파일로 제공하세요. 편집기를 제거할 때는 반환된 `unmount()`를 호출하세요. [HTML 예제](./examples/vanilla/index.html)에서 확인할 수 있습니다.

```html
<div id="studio" style="height:85dvh"></div>
<script type="module">
  import { mountMotion } from '/labtool-motion/modules/embed.js'
  const unmount = mountMotion(document.querySelector('#studio'), {
    projectId: 'my-shot',
    demo: 'crossing',
    locale: 'ko',
  })
</script>
```

## 저장 및 개인정보 보호

- 프로젝트 데이터는 브라우저, 출처, 프로젝트 ID별로 저장됩니다. 프로젝트마다 고유한 `projectId`를 사용하세요. 브라우저에 저장된 값과 `initialScene`의 값이 겹치면 저장된 값이 우선합니다.
- 캡처 이미지, 가져온 GLB, 파노라마, 실행 취소 기록은 현재 세션에서만 유지됩니다. 중요한 파일은 따로 백업하고 신뢰할 수 있는 장면 스냅샷과 편집기 파일만 불러오세요.
- 동영상 입력은 기본적으로 꺼져 있습니다. React에서는 `videoInput={true}`로, 독립 실행형 편집기에서는 URL 끝에 `?video=1`을 추가해 활성화하세요. 첫 분석 시 MediaPipe 코드와 포즈 모델을 다운로드합니다. 동영상은 브라우저에서 처리되며 추출된 관절 데이터는 프로젝트에 저장됩니다. [보안 및 개인정보 보호 안내](./SECURITY.md)를 참고하세요.

## 개발 및 테스트

| 명령 | 용도 |
| --- | --- |
| `npm run dev` | 한 번 빌드하고 로컬 서버 시작 |
| `npm run build` | 편집기, React 패키지, 타입 선언 및 예제 다시 빌드 |
| `npm start` | 기존 빌드로 서버 시작 |
| `npm run lint` | Oxlint로 JavaScript, TypeScript, React 코드 검사 |
| `npm test` | 타입, 번역, 빌드 결과, 라이선스 목록 및 리소스 검사 후 테스트 실행 |
| `npm run pack:check` | `npm test` 이후 임시 React 프로젝트에 패키지를 설치해 배포 파일 검증 |
| `npm run test:browser` | 로컬 Chrome 또는 Chromium에서 편집기, 내보내기 및 삽입 기능 테스트 |

`main`을 대상으로 PR을 만들거나 업데이트할 때, 또는 `main`에 푸시할 때 [워크플로](https://github.com/labtool-ai/labtool-motion/actions/workflows/ci.yml)가 코드 검사, 테스트, 패키지 검증을 실행합니다. 성공한 빌드의 패키지는 14일간 보관됩니다. Actions에서 직접 빌드를 시작할 수도 있습니다.

독립 실행형 예제의 소스를 수정한 뒤에는 `npm run build`를 실행하고 페이지를 새로고침하세요. Vite 호스트에서는 [Fast Refresh 가이드](./docs/DEVELOPMENT.md#react-hot-updates)를 참고하세요. 브라우저 테스트 전에 빌드를 완료해야 합니다. 브라우저가 기본 경로에 없다면 `CHROME_PATH`를 설정하세요.

### 문제 해결

| 증상 | 확인 사항 |
| --- | --- |
| 포트 4196 사용 중 | 서버를 시작하기 전에 `PORT`를 설정하고 예제 URL에도 같은 포트를 사용하세요. |
| 편집기가 비어 있거나 모델이 보이지 않음 | WebGL 2 지원 여부, 동일 출처의 리소스 경로, 서버의 MIME 유형을 확인하세요. 바이너리 파일 요청이 HTML 첫 페이지로 연결되는지도 확인하세요. |
| 동영상 미리보기가 비어 있음 | 미리보기 영역에 카메라를 드래그해 첫 샷을 만드세요. |
| MP4를 내보낼 수 없음 | WebCodecs H.264 인코딩 지원 여부를 확인하고 루프백 주소나 HTTPS를 사용하세요. |

[개발 가이드](./docs/DEVELOPMENT.md) · [리소스 형식](./docs/ASSETS.md) · [기여 방법](./CONTRIBUTING.md) · [보안 문제 신고](./SECURITY.md#reporting)

## 라이선스

자체 개발 코드에는 [MIT 라이선스](./LICENSE)가 적용됩니다. 타사 코드, 글꼴, 모델, 동작 파일에는 각각의 라이선스가 적용됩니다.

- [Ian Mason의 100STYLE](https://www.ianxmason.com/100style/)에서 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)에 따라 클립 79개를 가져왔습니다. 원본 골격 중 일부는 [codepawl](https://huggingface.co/datasets/codepawl/100style-glb)이 변환했습니다.
- Quaternius의 [라이브러리 1](https://quaternius.com/packs/universalanimationlibrary.html)과 [라이브러리 2](https://quaternius.com/packs/universalanimationlibrary2.html)에서 CC0 Standard 버전의 클립 65개를 가져왔습니다.

클립을 선별한 뒤 필요에 따라 구간 자르기, 방향 보정, 반복 처리, 재생 시간 조정을 거쳐 편집기의 캐릭터 리그에 리타기팅했습니다. 스크린샷은 이 과정을 거친 동작을 보여 줍니다. 재배포하기 전에 [클립별 출처](./licenses/CLIPS.txt), [리소스 라이선스](./licenses/README.md), [재배포 체크리스트](./docs/THIRD_PARTY_AUDIT.md#redistribution-checklist)를 확인하세요.

<p align="center">문서 언어 &nbsp; <a href="./README.md" lang="en">English</a> · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="./README.zh-Hant.md" lang="zh-Hant">繁體中文</a> · <a href="./README.ja.md" lang="ja">日本語</a> · <strong>한국어</strong> · <a href="#readme-top">맨 위로</a></p>
