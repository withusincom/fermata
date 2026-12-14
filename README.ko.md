<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo.svg" width="96" height="96" alt="">
  </picture>
</p>

<h1 align="center">fermata</h1>

<p align="center"><b>AI가 코드를 쓰기 전에, 모든 화면을 먼저 눌러 봅니다.</b></p>

<p align="center">AI 코딩 도구에 앱이나 변경을 요청하면 fermata가 화면부터 그립니다. 모든 경우를 담은, 눌러 볼 수 있는 화면설계서로 보여 주고 멈춥니다. 만들라고 하면 그때 만듭니다.</p>

<p align="center">Claude Sonnet 5.5로 잰 기록 10건에서 시안 한 번에 AI가 일한 시간은 81초, 비용은 0.45달러였습니다(중앙값). <a href="#잰-값">잰 방법</a></p>

<p align="center">
  <a href="https://withusincom.github.io/fermata/examples/book-club/">예제</a> · <a href="https://withusincom.github.io/fermata/">홈페이지</a> · <a href="README.md">English</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Agent_Skill-1b1b1b" alt="Agent Skill">
  <img src="https://img.shields.io/badge/tested_with-Claude_Code-1b1b1b" alt="시험한 도구: Claude Code">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-1b1b1b" alt="라이선스: Apache-2.0"></a>
</p>

<p align="center">
  <a href="#만든-이유">만든 이유</a> · <a href="#시안-먼저">시안 먼저</a> · <a href="#이렇게-만들어집니다">만드는 과정</a> · <a href="#설치">설치</a> · <a href="#쓸-수-있는-도구">쓸 수 있는 도구</a> · <a href="#이렇게-말하면-됩니다">말하는 법</a> · <a href="#기존-앱에-쓰기">기존 앱</a> · <a href="#만들어지는-것">만들어지는 것</a> · <a href="#잰-값">잰 값</a> · <a href="#검사">검사</a> · <a href="#문제가-생기면">문제가 생기면</a> · <a href="#개인정보">개인정보</a> · <a href="#설치-없이-보기">설치 없이 보기</a> · <a href="#기여">기여</a> · <a href="#라이선스">라이선스</a>
</p>

!["로그인 5번 틀리면 잠가줘"라고 요청하는 모습: AI가 질문 하나를 묻고, 앱 코드를 쓰기 전에 로그인 화면을 시안으로 그립니다. 시안을 잠김 상태로 바꾸면 바뀌는 부분이 색 테두리로 보이고, 마지막에 "좋아, 만들어줘"라고 답합니다](docs/images/loop.gif)

```sh
npx skills add withusincom/fermata
```

설치한 뒤에는 평소처럼 요청하면 됩니다. 예를 들어 `로그인 5번 틀리면 잠가줘`라고 하면 시안부터 그립니다. 필요한 것과 Claude Code 플러그인, 다른 설치 방법은 [아래](#설치)에 있습니다.

## 만든 이유

바이브 코딩으로 그 어느 때보다 많은 사람이 앱을 만듭니다. 하지만 AI에게 맡기다 보면 길을 잃기 쉽습니다.

fermata는 악보의 늘임표를 가리키는 말이고, 이탈리아어로 '멈춤'이라는 뜻입니다. 그 뜻대로 fermata는 말 한마디로 앱 전체를 만들지 않습니다. 설계서를 한 단계씩 쓰고 멈추므로, 그때마다 직접 눌러 보고 빠진 것을 말할 수 있습니다. 화면마다 성공, 실패, 빈 상태, 불러오는 중, 뒤로 가기까지 모든 경우를 채우고, 모호한 것은 먼저 묻습니다.

## 시안 먼저

AI에게 무언가를 만들거나 바꿔 달라고 하면, fermata가 먼저 시안을 그립니다. 바뀌는 화면을 모든 경우까지 담아 눌러 볼 수 있는 설계서로 보여 주고, 거기서 멈춥니다. 빠진 것을 말하거나 만들라고 하면 시안대로 만들고, 결과가 시안과 다른 곳을 알려 줍니다.

!["로그인 5번 틀리면 잠가줘"의 시안: 잠김 상태의 로그인 화면입니다. 바뀌는 부분이 색 테두리로 보이고, 변경 예정 내용이 지금 동작 옆에 적혀 있습니다](docs/images/draft-first.png)

이 시안은 [`examples/seat-booking`](examples/seat-booking/fermata/index.html)에 있습니다. 바뀌는 부분은 색으로 보이고, 그 옆에 지금 동작이 적혀 있습니다.

- 이미 만든 앱이라면 바뀌는 화면에서 요청이 닿는 부분만 그립니다. 지금 있는 부분은 지금 모습대로 두고, 바뀌는 부분은 바뀐 뒤의 모습으로 그려 '변경 예정'으로 표시합니다. 그 부분은 설계서에서 색으로 보입니다. 화면의 나머지는 회색 점선 상자로 자리만 잡아 둡니다.
- 사람이 그 일을 실행하거나 설정하는 화면을 찾아서 그립니다. 그런 화면이 없다고 직접 말할 때만 와이어프레임 없이 설계서만 보여 줍니다.
- 리팩터링과 테스트, 문구나 값을 A에서 B로 바꾸는 변경(예: 한도를 3번에서 5번으로), 시안 없이 하라고 한 일은 시안을 건너뜁니다. 설계서가 있는 프로젝트라면 그런 변경 뒤에 설계서도 맞춰 고칩니다.
- 색이나 글꼴만 바꾸는 일은 회색 설계서로 보여 줄 수 없습니다. 그래서 무엇을 바꿀지 글로 알려 주고 확인을 기다립니다.

AI 도구는 스킬이 맞는다고 판단할 때만 스킬을 불러오기 때문에, 시안 없이 코드를 쓸 때도 있습니다. 매번 시안을 받으려면 프로젝트의 `CLAUDE.md`나 `AGENTS.md`에 다음 한 줄을 넣어 두세요.

```text
사람이 보거나 하는 것이 달라지는 코드나 디자인을 만들거나 바꾸기 전에는 fermata 스킬로 시안을 먼저 보여 주고 확인을 받는다.
```

## 이렇게 만들어집니다

fermata는 AI 코딩 도구가 쓰는 스킬입니다. 평소처럼 말로 요청하면 AI가 프로젝트 안에 설계서를 세 단계로 만들고, 단계마다 멈춥니다. 그때 직접 눌러 보고 빠진 것을 말하면 됩니다.

1. **주요 기능.** 프로젝트에 이미 적힌 내용을 먼저 읽고, 주요 기능과 진입페이지(온보딩, 회원가입, 로그인, 홈 …)를 제안합니다. 모호한 것은 짐작하지 않고 쓰기 전에 추천 답과 함께 먼저 묻습니다. 질문 창이 있는 도구(Claude Code)에서는 선택지를 골라 답하고, 답하지 않은 질문은 추천 답으로 갑니다.
2. **눌러 볼 수 있는 거친 흐름.** 진입페이지 → 기능 흐름 → 서로 이어진 거친 화면. 첫 화면에서 모든 화면으로 눌러서 갈 수 있습니다.
3. **기능 하나씩 자세히.** 번호마다 기능명세서 한 줄이 됩니다. 기능 설명, 사전조건, 규칙, 데이터, 그리고 모든 경우(성공, 실패, 취소, 통신 오류, 예외)를 채웁니다. 문구는 한 번만 적고, 빈 화면이나 불러오는 중 같은 상태는 바꿔 볼 수 있습니다.

<img src="docs/images/demo.gif" width="640" alt="북클럽 예제를 눌러 보는 모습: 불러오는 중·불러오기 실패 상태 바꾸기, 검색, 가입을 눌러 다음 화면으로">

## 설치

필요한 것:

- Skills CLI(`npx skills`)에는 Node.js 22.20 이상. Claude Code나 Codex의 플러그인으로 설치하면 필요 없습니다.
- 스크립트에는 Node 18 이상
- `look.mjs`와 `export.mjs`에는 Chrome·Chromium·Edge·Brave 중 하나. 다른 곳에 설치한 브라우저는 `FERMATA_BROWSER`에 실행 파일 경로를 적어 주면 됩니다.

```sh
npx skills add withusincom/fermata
```

[Skills CLI](https://skills.sh)를 씁니다. 프로젝트 폴더에서 실행하면 어떤 AI 도구에 넣을지 묻고, 그 프로젝트에 설치합니다(Claude Code라면 `.claude/skills/fermata`). 모든 프로젝트에서 쓰려면 `-g`를 붙여 `~/.agents/skills`에 한 번 설치합니다. 업데이트와 삭제는 이렇게 합니다.

```sh
npx skills update fermata
npx skills remove fermata
```

`-g`로 설치했다면 이 명령에도 `-g`를 붙입니다.

Skills CLI 없이 쓰려면 이 저장소의 [`skills/fermata`](skills/fermata) 폴더를 프로젝트의 `.claude/skills/`(Claude Code)나 `.agents/skills/`(Codex, Cursor, Gemini CLI, OpenCode 등)에 복사합니다.

### Claude Code 플러그인

Claude Code 2.1.275 이상에서는 Claude Code 안에서 이렇게 입력합니다.

```
/plugin install fermata --marketplace withusincom/fermata
```

그보다 낮은 버전에서는 `/plugin marketplace add withusincom/fermata`를 입력한 다음 `/plugin install fermata@fermata`를 입력합니다. 이 저장소가 플러그인 마켓플레이스를 겸합니다. 플러그인에는 스킬 하나만 들어 있고 훅은 없으며, 모든 프로젝트에 설치되고, 스킬은 `fermata:fermata`라는 이름으로 보입니다. 업데이트와 삭제는 터미널에서 이렇게 합니다.

```sh
claude plugin update fermata@fermata
claude plugin uninstall fermata@fermata
```

### Codex 플러그인

터미널에서 이렇게 입력합니다.

```sh
codex plugin marketplace add withusincom/fermata
codex plugin add fermata@fermata
```

이 저장소는 Codex의 플러그인 마켓플레이스도 겸합니다. 플러그인은 모든 프로젝트에 설치되고, 스킬은 `fermata:fermata`라는 이름으로 보입니다. 업데이트와 삭제는 이렇게 합니다.

```sh
codex plugin marketplace upgrade fermata
codex plugin remove fermata@fermata
```

설치는 한 가지 방법으로만 하세요. 플러그인과 `.claude/skills`나 `.agents/skills`의 사본이 함께 있으면 AI에게 같은 스킬이 두 번 보입니다.

## 쓸 수 있는 도구

fermata는 `SKILL.md`와 스크립트 다섯 개뿐이고 훅이 없어서, Agent Skills를 읽는 도구라면 불러올 수 있습니다.

| 도구 | | 참고 |
| --- | --- | --- |
| Claude Code | 시험함 | 질문 창으로 묻고, 선택지를 골라 답합니다. |
| Codex | 시험함 | Codex CLI 0.163에서 변경 시안 한 건과, 새 앱의 기능 목록과 흐름을 시험했습니다. 새 앱에서는 질문을 채팅으로 했고, 변경 시안에서는 질문하지 않았습니다. 샌드박스 안에서는 화면 확인이 실행되지 않습니다. [문제가 생기면](#문제가-생기면)을 보세요. 페이지를 지켜보며 기다리지 못하므로, 페이지 대화창에 쓴 뒤 "페이지 메모 봐 줘"라고 말해야 답이 옵니다. |
| Agent Skills를 읽는 그 밖의 도구 | 시험 안 함 | 불러올 수는 있습니다. Skills CLI는 OpenCode, Claude Code, Codex, Cursor 외 75개 도구에 설치합니다. |

## 이렇게 말하면 됩니다

| 한국어 | English |
| --- | --- |
| 북클럽 앱 화면설계서 만들어줘 | Make a screen spec for my book club app |
| 좋아, 이대로 만들어줘 | Looks good, go ahead |
| 모임 가입 자세히 | Detail the join feature |
| 모임 가입 화면 보고 시험해줘 | Look at the join screens and test them |
| 모임 나가기 화면 추가해줘 | Add a screen for leaving a club |
| 이 앱 화면설계서 만들어줘 (이미 만든 앱) | Make a screen spec of this app (one you've already built) |
| 로그인 5번 틀리면 잠가줘 (시안부터 그립니다) | Lock the login after 5 wrong passwords (fermata drafts it first) |
| 좋아, 만들어줘 (시안을 본 뒤) | Looks good, build it (after the draft) |

## 기존 앱에 쓰기

이미 만든 앱이라면 "이 앱 화면설계서 만들어줘"라고 하면 됩니다. 코드에서 화면 지도를 만들어 보여 주고 멈춥니다. 지도를 확인하면 모든 화면의 뼈대를 만듭니다. 화면마다 큰 덩어리만 회색 점선 상자로 자리를 잡아 두는 것입니다. 그다음에는 요청한 기능만 하나씩 자세히 채웁니다.

- 코드와 함께 계획서, 디자인 문서, 테스트 화면 같은 프로젝트의 AI 작업 기록도 읽습니다. 기록과 코드가 다르거나 모호한 것은 단계마다 묻습니다. 앱 전체에 관한 것은 쓰기 전에 묻고, 한 화면에 관한 것은 페이지에서 묻습니다.
- 화면마다 소스 파일이, 항목과 결과마다 코드 위치가 적힙니다(페이지에서는 마우스를 올리면 보입니다). 실제 화면과 대조했는지도 보입니다(실제 화면 확인 / 코드로만 확인).
- 거친 흐름부터는 설계서를 로컬 주소로 열고 앱도 함께 띄웁니다(`serve.mjs`). 화면에 대한 질문은 그 부분에 선택지와 함께 적힙니다. 페이지에서 하나를 고르거나 답을 직접 써서 보내면 됩니다. 화면 틀 위의 설계서 | 라이브 단추로 그 화면의 실제 앱을 볼 수 있습니다.
- 바라는 변경은 지금 동작 옆에 '변경 예정'으로 남습니다. 코드로 알 수 없는 것은 그 부분에 '확인 필요' 질문으로 적힙니다. 답하기 전까지 그 부분의 번호에 작은 물음표(?)가 붙고, 만들기 전에 꼭 답해야 하는 질문(돈, 삭제, 권한, 남에게 보이는 것, 법)이면 느낌표(!)가 붙습니다. 답은 그 번호의 설명에서 합니다.
- 정확성: `check.mjs`가 문구를 코드와 글자 그대로 대조하고, 메모(.md)를 근거로 쓰면 오류를 냅니다. `look.mjs --app`이 실행 중인 앱의 화면과 설계서 그림을 함께 찍습니다.
- 설계서를 쓰는 동안에는 앱 코드를 고치지 않습니다. 코드는 시안을 보고 만들라고 할 때만 고칩니다. 로그인 뒤 화면은 테스트 계정(프로젝트에 있는 것이나 알려 주신 것)으로만 로그인해 대조하고, 없으면 코드로만 확인합니다.

## 만들어지는 것

```
fermata/
  index.html   설계서. 더블클릭해서 엽니다
  context.md   앱 전체 메모: 쓰는 사람, 말투, 용어, 결정한 것, 아직 정하지 않은 것
  flows.js     진입페이지, 그 아래 기능, 기능마다 화면 순서와 진행 상태
  screens/     화면마다 파일 하나: S-01.js, S-02.js, …, 그리고 공통 규칙
  runtime/     fermata.js와 fermata.css (스킬에서 복사)
```

![북클럽 예제: 위에는 진입페이지 탭, 기능, 지금 화면과 앞뒤 화면 카드가 있고 아래에는 번호가 붙은 와이어프레임과 설명 표가 있습니다](docs/images/spec-page.png)

페이지는 위에서부터 이렇게 보입니다.

- 진입페이지 탭. 맨 앞의 '공통'에는 여러 부품이 같이 하는 동작을 규칙 하나에 번호 하나씩 쓴 공통 규칙이 있습니다
- 고른 진입페이지의 기능과, 그 아래 고른 기능의 목표 한 줄
- 지금 화면과, 고른 기능 안에서 그 앞뒤 화면의 카드. 카드마다 작은 미리보기와 두 화면 사이를 오갈 때 누르는 부분이 보입니다
- 그 아래: 번호가 붙은 와이어프레임과 설명 표. 상태가 있는 화면은 폰 틀 위 버튼으로 상태를 바꿔 봅니다
- 설명 표 위에는 화면 자체의 덩어리가 번호 하나와 같은 꼴로 보입니다. 기능 설명, 사전조건, 들어오는 곳, 그리고 화면을 열 때의 결과(사전조건이 맞지 않을 때, 예를 들어 로그인하지 않고 열면)와 테스트 줄이 있습니다. 이 결과가 빠져 있으면 화면 번호가 점선으로 보입니다
- 설명 표에서는 번호 하나가 기능명세서의 한 줄처럼 읽히고, 한 덩어리로 보입니다. 첫 줄에 번호, 이름, 종류가 있고, 이 줄은 그 덩어리를 스크롤하는 동안 위에 붙어 있습니다. 그 아래에 기능 설명, 사전조건, 기본 상태, 규칙, 데이터, 시스템 처리를 쓰고, 그다음 결과를 경우의 차례(성공, 실패, 취소, 통신 오류, 예외)로 씁니다. 결과마다 시험하는 방법을 적은 '테스트' 줄이 있고, 그 뒤에 '확인 필요', 맨 아래에 예시가 옵니다
- 화면과 설명 표에서 점선 원으로 보이는 번호는 설명이 아직 완성되지 않은 것입니다. 칸이나 경우, 종류마다 꼭 정할 것 가운데 빠진 것이 있습니다
- 질문이 남은 번호에는 작은 물음표(?)가 붙고, 만들기 전에 꼭 답해야 하는 질문이면 느낌표(!)가 붙습니다(화면 전체에 관한 질문은 화면 번호에 붙습니다). 답은 그 번호의 설명에서 합니다
- 설명 표의 글은 눌러서 그 자리에서 고칠 수 있고, '확인 필요' 질문에는 답을 고르거나 쓸 수 있습니다. 페이지에서 보내면 AI가 설계서에 반영합니다. 파일로 연 페이지에서는 복사해서 AI에게 붙여 넣으면 됩니다
- 번호나 화면 번호를 누르면 창 아래에 작은 대화창이 열립니다. 그 부분을 AI에게 묻거나 바꿀 것을 말하면 AI의 답이 대화창에 보입니다. 폰 틀 위의 +를 켜고 와이어프레임에서 번호가 없는 것을 누르면 다음 번호가 붙고, 무슨 기능인지 말하면 AI가 설명을 씁니다. 파일로 연 페이지에서는 쓴 글이 복사되니 AI에게 붙여 넣으면 됩니다

서버도 인터넷도 없이 더블클릭으로 열립니다. 주소 끝에 `#S-04`를 붙이면 그 화면이 열리므로, 새로고침하거나 링크를 보내도 보던 화면이 그대로입니다.

## 잰 값

Claude Sonnet 5.5로 잰 기록입니다. 앞의 네 줄은 2026년 12월 7~9일에 쟀습니다. 그중 세 줄은 작은 웹앱(`examples/seat-booking`의 좌석 예약 앱, 파일 21개)에서, 한 줄은 새 앱에서 쟀습니다. 마지막 줄은 12월 12일에 더 큰 앱에서 쟀습니다. [umami](https://github.com/umami-software/umami)의 커밋 `71b7be5`이고, 파일은 2,204개, 그중 화면 파일이 64개입니다. 시간은 요청 한 번에 AI가 일한 시간이고, 비용은 Agent SDK가 알려 준 값입니다.

| | 횟수 | 시간 | 비용 |
| --- | --- | --- | --- |
| 변경 하나의 시안 | 10번 (변경 6가지) | 중앙값 81초 (38초~2분 16초) | 중앙값 0.45달러 (0.28~0.61달러) |
| 시안대로 만들기 | 3번 | 30초, 44초, 55초 | 0.15달러, 0.57달러, 0.48달러 |
| `examples/seat-booking`의 설계서: 지도, 뼈대, 변경 하나의 시안, 기능 하나의 상세 | 요청 4번 | 모두 5분 17초 | 모두 1.87달러 |
| 말 한마디로 시작한 새 앱: 세 단계를 거쳐 첫 기능을 만들기까지 | 요청 4번 | 모두 3분 59초 | 모두 1.81달러 |
| 더 큰 앱에서 변경 하나의 시안: 앱을 설치하거나 실행하지 않고 코드만 읽음 | 3번 (변경 2가지) | 53초, 58초, 64초 | 0.44달러, 0.43달러, 0.52달러 |

`examples/seat-booking`의 설계서는 이 요청들이 쓴 것입니다. 그 뒤 테스트 계정의 주소를 바꿨고, 자세히 채운 기능의 화면(S-03~S-06)은 지금 양식에 맞춰 손으로 고쳤습니다. 부분마다 기능 설명, 사전조건, 생길 수 없는 경우를 더했고, 경우 몇 개를 더하거나 다시 나눴습니다. 공통 규칙(S-07)과, 로그인하지 않고 내 예약을 열 때의 일은 코드를 보고 썼습니다. 그 안의 런타임 파일은 릴리스에 맞춰 갱신합니다. `examples/seat-booking-en`은 그 번역본입니다. 요청은 한국어로 했습니다.

한계:

- 작은 앱 하나와 모델 하나로 쟀고, 더 큰 앱 하나에서는 시안만 쟀습니다. 요청은 대부분 한 번씩만 돌렸습니다.
- fermata의 질문(시안마다 0~4개)에는 시험 도구가 추천 답으로 바로 답했고, 권한 요청에도 시험 도구가 답했습니다. 그래서 사람이 읽고 답하는 시간은 들어 있지 않습니다.
- Claude Code의 기본 권한 모드에서 아무것도 미리 허용하지 않고 처음 쓰면, 작은 앱의 시안 한 번에 권한을 한 번은 9번, 한 번은 7번 물었습니다. 스킬의 스크립트를 실행할 때 4번과 2번, 파일을 쓰거나 고칠 때 5번과 4번 물었고, 한 번은 파일을 고치는 인라인 Python 스크립트의 실행도 물었습니다. 이 세션의 편집을 모두 허용하고 스크립트마다 "Yes, and don't ask again"을 골랐다면 두 번 모두 4번입니다.
- 재는 동안에도 스킬이 바뀌었고, 모두 이번 릴리스 전의 판입니다.
- 더 큰 앱의 시안 세 번은 시간과 비용이 작은 앱의 범위 안이었습니다. 시안은 요청이 닿는 곳만 읽기 때문입니다. 앱을 설치하거나 실행하지 않고 코드만 읽고 쓴 시안이어서, 실행 중인 앱과 비교하지는 않았습니다. 세 번 모두 화면 하나를 그렸고 검사를 통과했습니다. 자세히 보니 한 번은 적힌 줄 번호 둘이 최대 5줄 어긋났고, 다른 한 번은 상태 하나가 기본 상태와 똑같이 보였습니다.
- 화면이 없는 프로젝트(작은 명령줄 도구, 4번 측정)에서 옵션 하나를 추가해 달라고 하자, AI는 설계서를 만들지 않고 요청한 변경만 했습니다.
- 실행 기록은 이 저장소에 없습니다.

## 검사

`check.mjs`와 `look.mjs`는 AI가 알아서 돌립니다. 직접 돌려 보려면 프로젝트 폴더에서 이렇게 합니다.

```sh
node .claude/skills/fermata/scripts/check.mjs fermata
node .claude/skills/fermata/scripts/look.mjs fermata --feature "모임 가입"
node .claude/skills/fermata/scripts/look.mjs fermata --app http://localhost:5173
```

fermata를 설치한 폴더를 쓰면 됩니다. 프로젝트에 설치했다면 `.claude/skills/fermata`, `-g`로 설치했다면 `~/.agents/skills/fermata`입니다. Claude Code 플러그인으로 설치했다면 `~/.claude/plugins/cache/fermata/fermata/<버전>/skills/fermata`, Codex 플러그인으로 설치했다면 `~/.codex/plugins/cache/fermata/fermata/<버전>/skills/fermata`입니다. 버전마다 폴더가 달라지므로 AI에게 실행해 달라고 하는 편이 쉽습니다.

- `check.mjs`: `index.html`, 런타임 버전, 화면마다 필드·번호·결과·상태, `flows.js`를 검사하고, 오류가 있으면 종료 코드 1로 끝납니다. 기존 앱이면 적힌 파일과 줄이 있는지, 문구가 적힌 줄 근처 코드에 글자 그대로 있는지도 대조합니다.
- `look.mjs`: 화면과 상태마다 그림을 한 장씩 `fermata/.look/`에 찍습니다(`--feature "기능 이름"`, `--screens S-01,S-02`, 옵션이 없으면 전체). AI가 그림을 모두 보고 화면별로 찾은 점을 알려 주면, 고칠 것만 고르면 됩니다. `.look/`은 언제 지워도 됩니다. `--app http://localhost:5173`을 붙이면 설계서는 화면마다 기본 상태만 찍고, 실행 중인 앱의 기존 화면도 기기 폭에 맞춰 끝까지 `fermata/.look/app/`에 찍어 설계서 그림과 견줘 봅니다. `--sign-in "/login" --press "…"`을 더하면 받은 테스트 계정으로 먼저 로그인합니다.

`node .claude/skills/fermata/scripts/export.mjs fermata`를 실행하면, 표지와 화면별 그림, 설명 표가 담긴 PDF 한 권이 `fermata/export/<설계서 제목>.pdf`로 만들어집니다. 화면 그림은 설명 표 옆에 놓이고, PC 화면은 표 위에 놓입니다. 화면과 상태마다 SVG 파일도 하나씩 `fermata/export/svg/`에 만들어지며, 이 파일은 도형과 글자로 이루어져 있으므로 Figma나 Penpot 창에 끌어 넣은 뒤 그 안에서 고칠 수 있습니다. `--pdf`나 `--svg`를 붙이면 둘 중 하나만 만들고, `--feature "기능 이름"`이나 `--screens S-01,S-02`를 붙이면 그 화면만 내보냅니다. 이때 PDF 이름은 `<설계서 제목> - <기능 또는 화면>.pdf`가 됩니다.

런타임은 첫 줄에 버전이 적혀 있습니다. AI가 기존 설계서를 고칠 때 `fermata/runtime/`이 스킬의 런타임과 다르면 스킬의 런타임으로 바꿉니다.

## 문제가 생기면

- **Claude Code가 스크립트를 실행할 때마다 물을 때**: 기본 권한 모드에서는 스킬의 스크립트를 처음 실행할 때마다 묻습니다. "Yes, and don't ask again"을 고르면 이 프로젝트에서는 그 명령을 다시 묻지 않습니다. 인자가 달라도 묻지 않도록 미리 허용하려면 `.claude/settings.local.json`의 `permissions.allow`에 규칙을 추가합니다. 규칙은 명령과 글자 그대로 비교되므로, 스크립트 경로를 AI가 쓰는 형태 그대로 적습니다: `"Bash(node /전체/경로/skills/fermata/scripts/check.mjs *)"`. `serve.mjs`와 `look.mjs`를 이렇게 허용할 때는 주의하세요. `serve.mjs --run`은 받은 명령을 실행하고, `look.mjs --app`은 받은 주소를 엽니다.
- **`look.mjs`나 `export.mjs`가 브라우저를 못 찾을 때**(종료 코드 3): `FERMATA_BROWSER="/path/to/chrome"`처럼 `FERMATA_BROWSER`에 브라우저 실행 파일 경로를 적어 주세요.
- **4747 포트를 이미 쓰고 있을 때**: `serve.mjs`가 다음 빈 포트를 쓰고 페이지 주소를 찍습니다. 그 주소를 여세요.
- **`look.mjs --app`이 앱에 닿지 못할 때**: 앱을 먼저 켜 주세요.
- **서버를 끄려면**: `node .claude/skills/fermata/scripts/serve.mjs --stop fermata`를 실행합니다. AI가 띄울 때처럼 `--background`로 띄운 서버는 마지막 페이지를 닫고 30분이 지나면 스스로 꺼집니다.
- **Codex에서 `look.mjs`나 `export.mjs`가 `the browser was stopped (SIGABRT)`로 끝나거나, `serve.mjs`가 127.0.0.1에서 포트를 열지 못할 때**: Codex 샌드박스가 브라우저와 로컬 포트를 막은 것입니다(macOS에서 확인). Codex가 샌드박스 밖에서 실행해도 되는지 물으면 허용하거나, 터미널에서 직접 실행하세요. 설계서 페이지는 그대로 더블클릭으로 열립니다.

## 개인정보

- fermata는 사용 기록을 보내지 않습니다. (설치에 쓰는 Skills CLI는 익명 사용 기록을 모읍니다. `DISABLE_TELEMETRY=1`이나 `DO_NOT_TRACK=1`로 끌 수 있습니다.)
- `check.mjs`와 `init.mjs`는 네트워크를 쓰지 않습니다.
- 스크립트는 설계서를 읽으려고 `fermata/`의 화면 파일을 실행하고, 설계서 페이지도 브라우저에서 그 파일을 실행합니다. 남이 만든 `fermata/` 폴더는 남의 코드처럼 다루세요.
- `look.mjs`와 `export.mjs`는 이 컴퓨터에서 브라우저를 띄웁니다. `look.mjs`에 `--app`을 주면 그 주소에도 요청합니다. `--sign-in`을 주면 받은 값을 그 앱의 화면에 입력합니다. `--press`로 넘긴 값은 이 컴퓨터의 프로세스 목록과 AI의 작업 기록에 남으므로 시험용 계정만 쓰세요.
- `serve.mjs`는 127.0.0.1에서만 듣습니다. 자기 주소와 `--app` 주소, 그리고 `fermata/.serve/`에 적어 둔 그 폴더의 서버 주소에 요청합니다. 그런 기록이 없으면(예전 버전이 띄운 서버) 127.0.0.1의 4747–4776번 포트마다 `/__fermata/info`를 요청해 서버를 찾습니다.

## 설치 없이 보기

이 저장소를 내려받아 [`examples/book-club/index.html`](examples/book-club/index.html)을 열어 보세요. S-01은 자세히 채운 화면이고 상태 버튼이 있습니다. S-02는 거친 흐름 단계의 화면이고, 가입하지 않은 사람이 열 때의 일이 적혀 있습니다. S-03은 아직 쓰지 않은 화면이라 점선 카드로 보입니다. '공통' 탭의 S-04에는 공통 규칙이 있습니다. 같은 예제의 영어판은 [`examples/book-club-en`](examples/book-club-en/index.html)에 있습니다.

이미 만든 앱과 그 위에 그린 시안도 있습니다. [`examples/seat-booking`](examples/seat-booking)에는 작은 좌석 예약 앱이 있고, 그 안의 `fermata/` 폴더에 설계서가 있습니다. [`examples/seat-booking/fermata/index.html`](examples/seat-booking/fermata/index.html)을 열면 S-01에 "로그인 5번 틀리면 잠가줘"의 시안이 '변경 예정'으로 그려져 있고, 잠김 상태로 바꿔 볼 수 있습니다. 같은 예제의 영어판은 [`examples/seat-booking-en`](examples/seat-booking-en/fermata/index.html)에 있습니다.

온라인: [withusincom.github.io/fermata/examples/book-club](https://withusincom.github.io/fermata/examples/book-club/) · [withusincom.github.io/fermata/examples/seat-booking/fermata](https://withusincom.github.io/fermata/examples/seat-booking/fermata/)

## 기여

버그와 생각은 [이슈](https://github.com/withusincom/fermata/issues)로 남겨 주세요.

기여하는 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다.

보안 문제는 [SECURITY.md](SECURITY.md)에 적힌 대로 비공개로 알려 주세요.

시험은 저장소 루트에서 `node --test`로 돌립니다. Node 18.8 이상만 있으면 되고, 따로 설치할 것은 없습니다. 브라우저 시험까지 돌리려면 Chrome, Chromium, Edge, Brave 가운데 하나가 있어야 하며, `FERMATA_TEST_BROWSER=1 node --test`로 돌립니다.

## 라이선스

[Apache-2.0](LICENSE). withusin이 만들었습니다.

와이어프레임 부품의 크기와 회색은 Figma의 [Simple Design System](https://github.com/figma/sds)(MIT)을 따릅니다.
