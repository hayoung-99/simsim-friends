/**
 * 랜딩 한 벌의 모양.
 *
 * 마크업은 `components/` 에 한 번만 쓰고, 나라말마다 다른 것은 전부 여기로 모은다.
 * 예전에는 `site/index.html` 과 `site/en/index.html` 두 벌이 통째로 따로 있어서,
 * 한쪽만 고치면 조용히 어긋났다.
 *
 * 문장 안에 굵은 글씨가 들어가는 설치 안내는 `Step` 조각으로 둔다. 줄바꿈이 필요한 곳은 문장에
 * `\n` 을 적고 `components/Lines.tsx` 가 `<br>` 로 바꾼다 — 구조화 데이터가 맨 문장으로도
 * 쓰는 곳은 `ReactNode` 대신 문자열이어야 하기 때문이다.
 */

import type { ReactNode } from 'react'

export type Locale = 'ko' | 'en'

/**
 * 설치 안내의 한 단계.
 *
 * 조각으로 쪼개 두는 이유가 있다. 이 문장은 **화면(굵은 글씨가 있는 마크업)과
 * 구조화 데이터(굵기가 없는 맨 문장) 두 모양**으로 쓰인다. 예전에는 HTML 과
 * JSON-LD 에 같은 문장을 두 벌 적어 두어서, 한쪽만 고치면 조용히 어긋났다.
 * 여기 한 벌만 두고 양쪽을 만들어 쓴다.
 */
export type StepPart = string | { strong: string }
export type Step = StepPart[]

/** 조각들을 이어 맨 문장으로 (구조화 데이터가 쓴다) */
export const stepText = (step: Step): string =>
  step.map((part) => (typeof part === 'string' ? part : part.strong)).join('')

export interface DownloadRow {
  /** `releases.ts` 가 릴리스 자산을 짝지을 때 쓰는 열쇠 */
  asset: 'mac-arm64' | 'mac-x64' | 'windows'
  /** 같은 값끼리 macOS · Windows 카드로 묶을 때 쓰는 이름 */
  label: string
  /** 카드 안 한 줄에 그대로 보이는 환경 이름. "요즘 맥" 같은 설명은 붙이지 않는다 */
  name: string
}

export interface Question {
  /** 주소에 남는 값. 구조화 데이터(FAQPage)도 이걸 가리킨다. */
  id: string
  question: string
  answer: string
}

/** 몸짓 다섯 가지. 그림 파일 이름(`miniroom/signal-*.webp`)이 이 열쇠를 쓴다. */
export type SignalId = 'poke' | 'hop' | 'wave' | 'heart' | 'sulk'

/** 다섯 친구. 그림 파일 이름(`miniroom/still-*.webp` · `shelf-*.webp`)이 이 열쇠를 쓴다. */
export type FriendId = 'cat' | 'dog' | 'panda' | 'duck' | 'bunny'

export interface Copy {
  locale: Locale
  /** 다른 언어로 건너가는 곳 */
  other: { href: string; lang: Locale; short: string; long: string }

  skipToContent: string

  /**
   * 미니홈피 메뉴. 탭 다섯은 데스크톱에서 틀 오른쪽 밖에 세로로, 태블릿 · 모바일에서 틀 맨 위에 가로로
   * 서는 **한 벌**이다. `download` 는 머리줄 단추 · 탭이 함께 쓰는 말이고, 둘 다 받기 페이지 · `#download`
   * 칸으로 간다.
   */
  nav: {
    tabsLabel: string
    room: string
    signals: string
    friends: string
    start: string
    download: string
  }

  /** 왼쪽 프로필 칸의 그림 설명. 옆의 노란 인사 표시는 마크업의 SVG 라 글이 없다 */
  profile: { alt: string }

  hero: {
    /** 제목은 두 줄이다 — 작은 줄과 큰 줄. 큰 줄은 `emphasis`(강조색) + `tail` 로 이어진다 */
    lead: string
    emphasis: string
    tail: string
    /** 제목 아래 한 줄 */
    sub: string
    /** 점 목록 네 줄 */
    points: string[]
    /** 받기 상자의 첫 줄 */
    freeNote: string
    /** 히어로의 받기 단추. `DownloadButtons` 가 OS 에 맞춰 바꿔 단다. 마지막 칸의 단추도 이 말을 쓴다 */
    download: string
    /**
     * 받기 단추 아래 한 줄. 처음 열 때 경고가 뜬다는 것을 **누르기 전에** 알려 준다 — 받기 단추는 파일을
     * 내려받고 페이지를 떠나므로, 넘기는 법이 아래에 있다는 사실을 여기서 알리지 않으면 아무도 다시
     * 찾아오지 않는다. (둘이 함께 받아야 시작된다는 경고는 두지 않는다 — 기획서 "미니룸 랜딩")
     */
    warns: string
    warnsLink: string
  }

  /** 미니룸 칸. 두 화면의 이름표는 "방" 이 아니라 "화면" 이다 — 기획서 낱말 표 */
  room: {
    heading: string
    howTo: string
    mine: string
    friend: string
    /** 말풍선. 아직 안 눌렀을 때만 뜬다 */
    hint: string
    /** 고양이 단추의 `aria-label` */
    pokeLabel: string
    /** 친구 화면에 뜨는 칩이자 낭독기에 알리는 문장 */
    chip: string
    /** 칸 아래 동그라미 다섯 줄의 이름 */
    lineupLabel: string
  }

  /** "지금 뭐해?" 칸 — 이 제품이 무엇을 일부러 안 하는지 */
  quiet: {
    heading: string
    /** 줄을 그어 지우는 메신저의 흔적들 */
    stickers: string[]
    bodyStrong: string
    body: string
  }

  signals: {
    /** 줄바꿈은 `\n` — `Lines` 가 `<br>` 로 바꾼다 */
    heading: string
    sub: string
    /** 몸짓 목록 전체의 이름 (낭독기용) */
    pickerLabel: string
    items: { id: SignalId; name: string; meaning: string; motion: string; alt: string }[]
  }

  friends: {
    heading: string
    sub: string
    items: { id: FriendId; name: string; trait: string }[]
  }

  start: {
    heading: string
    /** 순서가 곧 내용인 세 단계 — 받기, 방 만들고 코드 나누기, 눌러 보기. 본문의 줄바꿈은 `\n` */
    steps: { title: string; body: string }[]
    /** 두 번째 단계 안에 그리는 예시 코드. 자릿수가 실제와 같아야 한다 */
    codeSample: string
    codeNote: string
    /** 셋째 단계의 멤버 목록 모형 */
    roster: { label: string; room: string; count: string; me: string; friend: string }
  }

  /** "이 방의 규칙" 네 줄 */
  rules: {
    heading: string
    members: { big: string; unit: string; body: string }
    rooms: { big: string; unit: string; body: string }
    mute: { title: string; body: string }
    float: { title: string; body: string }
  }

  /** 맨 끝 받기 칸. 단추 글자는 `hero.download` 를 함께 쓴다 */
  final: {
    heading: string
    note: string
  }

  /**
   * `/download`(영어는 `/en/download`) — 버전 히스토리를 보여 주는 별도 화면.
   *
   * 예전에는 이 사전이 랜딩 안의 "받기" 판 하나만 채웠는데, 그 판이 통째로 이
   * 화면으로 옮겨 가면서 페이지 자체의 몫(`metaTitle`·`backHome` 등)이 늘었다.
   */
  download: {
    label: string
    heading: string
    /** 큰 제목 바로 아래 한 줄 */
    sub: string
    metaTitle: string
    metaDescription: string
    ogDescription: string
    /** 창 제목줄에서 랜딩으로 돌아가는 링크 */
    backHome: string
    /** 맨 위 버전에 붙는 꼬리표 */
    latest: string
    /** 버전마다 붙는, 그 버전의 깃허브 릴리스로 가는 링크 글자 */
    releaseNotes: string
    button: string
    rows: DownloadRow[]
    pending: ReactNode
    /**
     * 폰으로 열었을 때 목록 대신 보여 주는 화면(`DownloadMobileGate`) 전용 문구.
     * 이 화면이 이미 "컴퓨터에서 열라" 는 뜻을 지고 있어서, 목록 화면 쪽에는
     * 더 이상 그 안내를 따로 두지 않는다.
     */
    mobileGateHeading: string
    mobileGateBody: string
  }

  install: {
    label: string
    /** 줄바꿈은 `\n` */
    heading: string
    sub: string
    macos: { title: string; howToName: string; steps: Step[] }
    windows: { title: string; howToName: string; steps: Step[] }
  }

  faq: {
    label: string
    heading: string
    items: Question[]
  }

  footer: { github: string; releases: string }

  /** 받기 단추가 상태에 따라 바꿔 다는 말 (예전 `dl-strings` 스크립트가 하던 일) */
  downloadStrings: {
    pending: string
    heroFor: string
    copied: string
    /** 폰에서는 받을 수 없으므로, 대신 이 주소를 컴퓨터로 보내게 한다 */
    sendToComputer: string
  }

  /**
   * 머리줄의 방문자 카운터. 눈에 보이는 `TODAY` · `TOTAL` 은 두 언어 모두 영문 그대로라
   * 사전에 두지 않는다. 여기 있는 것은 화면 읽기가 대신 읽을 문장 하나다.
   * `{today}` · `{total}` 자리에 숫자가 들어간다 — 사람 수가 아니라 **열린 횟수**다.
   */
  visits: { label: string }

  /** 구조화 데이터가 앱을 설명할 때 쓰는 말 (SoftwareApplication) */
  app: {
    description: string
    subCategory: string
    featureList: string[]
  }

  meta: {
    title: string
    description: string
    ogDescription: string
    imageAlt: string
  }
}
