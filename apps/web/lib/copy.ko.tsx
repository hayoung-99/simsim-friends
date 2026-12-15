import type { Copy } from './copy'
import { RELEASES_PAGE } from './site'

/**
 * 한국어판. 랜딩 문장은 2026-12 미니룸 시안에서 옮긴 것이고, 시안과 다른 곳(초대코드 · 뮤트(재우기) ·
 * 내 화면 · 친구 화면 · 5명 설명 · FAQ 두 답)은 기획서 "미니룸 랜딩" 의 낱말 표를 따른다. 받기 화면 문장은
 * 예전 `site/index.html` 에서 옮겨 온 그대로다.
 */
export const ko: Copy = {
  locale: 'ko',
  other: { href: '/en/', lang: 'en', short: 'EN', long: 'English' },

  skipToContent: '본문으로 건너뛰기',

  nav: {
    tabsLabel: '미니홈피 메뉴',
    room: '미니룸',
    signals: '신호',
    friends: '친구들',
    start: '시작하기',
    download: '다운로드',
  },

  profile: { alt: '손을 흔들어 인사하는 강아지' },

  hero: {
    lead: '데스크탑 PC에서,',
    emphasis: '몸짓',
    tail: '으로 대화해요!',
    sub: '서로의 화면에서 캐릭터를 눌러보세요.',
    points: [
      '한 방에 다섯 명까지 초대 가능',
      '3D 동물 캐릭터 5종',
      '귀여운 5가지 동작',
      '조용히 하고 싶을 땐, 뮤트(재우기) 가능',
    ],
    freeNote: '100% 무료! 지금 바로 사용해보세요 :)',
    download: '다운로드 받기',
    warns: '처음 열 때 경고가 한 번 떠요.',
    warnsLink: '넘기는 법 보기',
  },

  room: {
    heading: '내 화면 · 친구 화면',
    howTo: '어떻게 시작해요?',
    mine: '내 화면',
    friend: '친구 화면',
    hint: '동물 캐릭터를 눌러 보세요!',
    pokeLabel: '내 고양이를 톡 누르기',
    chip: '방금 내가 콕!',
    lineupLabel: '캐릭터 소개',
  },

  quiet: {
    heading: '"지금 뭐해?" 캐릭터로 신호를 보내 보세요',
    stickers: ['왜 답이 없어?', '뭐하고 있어?', '띠링!', '안 읽은 알림 12'],
    bodyStrong: '답장을 하지 않아도, 밀린 알림을 볼 필요도 없어요.',
    body: '평소에는 화면에서 캐릭터가 조용히 있다가, 친구가 콕콕 찌르면 캐릭터가 몸짓으로 알려줘요.',
  },

  signals: {
    heading: '동작은 총 5가지,\n친구에게 보여줄 몸짓을 정하세요',
    sub: '한 가지를 선택해서, 고른 몸짓으로 친구의 캐릭터를 움직여 보세요.',
    pickerLabel: '몸짓 고르기',
    items: [
      { id: 'poke', name: '콕', meaning: '나 여기 있어', motion: '두 팔을 V자로 살랑이며 춤춰요', alt: '두 팔을 V자로 흔들며 춤추는 강아지' },
      { id: 'hop', name: '폴짝', meaning: '반가워, 신나', motion: '제자리에서 통통 뛰어요', alt: '제자리에서 폴짝 뛰어오른 고양이' },
      { id: 'wave', name: '손 흔들기', meaning: '안녕', motion: '팔꿈치를 꺾어 손을 흔들어요', alt: '팔꿈치를 꺾어 손을 흔드는 판다' },
      { id: 'heart', name: '하트', meaning: '고마워, 좋아해', motion: '두 손을 볼에 대고 수줍어해요', alt: '두 손을 볼에 대고 볼이 붉어진 오리' },
      { id: 'sulk', name: '앙탈', meaning: '날 좀 봐줘', motion: '털썩 주저앉아 팔을 휘저어요', alt: '털썩 주저앉아 팔을 휘젓는 토끼' },
    ],
  },

  friends: {
    heading: '캐릭터 소개',
    sub: '3D의 귀여운 동물 캐릭터를 소개합니다.\n방마다 캐릭터를 다르게 설정할 수 있어요.',
    items: [
      { id: 'cat', name: '샤이 캣', trait: '낯가림 담당' },
      { id: 'dog', name: '크레이지 독', trait: '늘 신나 있음' },
      { id: 'panda', name: '코지 판다', trait: '느긋함 그 자체' },
      { id: 'duck', name: '위스키 덕', trait: '어딘가 멍함' },
      { id: 'bunny', name: '저스트 버니', trait: '그냥 토끼' },
    ],
  },

  start: {
    heading: '가입 X, 초대는 초대코드로 간편하게',
    steps: [
      { title: '앱 설치', body: '내 컴퓨터(Windows/Mac)에 맞는\n앱 설치 파일을 다운로드 하세요.' },
      { title: '방을 만들고 초대코드 공유', body: '닉네임을 입력하고 방을 만드세요.\n방에 있는 초대코드를 친구들에게 공유하세요.' },
      { title: '톡 눌러 보기', body: '멤버가 들어오면 바탕화면에 한 마리가 더 나타나요.' },
    ],
    codeSample: 'K7QX2MPA',
    codeNote: '24시간 동안 쓸 수 있어요',
    roster: { label: '친구가 들어와 멤버가 두 명이 된 방의 멤버 목록', room: '내 방', count: '2/5명', me: '나', friend: '친구' },
  },

  rules: {
    heading: '이 방의 규칙',
    members: { big: '5명', unit: '멤버까지', body: '한 방에 5명의 멤버까지 함께할 수 있어요.' },
    rooms: { big: '3개', unit: '방으로', body: '방은 3개까지 만들 수 있어요. - 친구, 가족, 연인끼리 자유롭게' },
    mute: { title: '조용히 하고 싶으면 뮤트(재우기)', body: '친구한테 오는 신호를 조용히 할 수 있어요. 원할 때마다 뮤트하세요.' },
    float: {
      title: '바탕화면 위에 떠있어요',
      body: "캐릭터는 데스크톱 화면 위에 항상 떠 있어요.\n잠깐 안 보이게 하고 싶다면 '이 캐릭터 숨기기'로 화면에서 숨길 수 있어요.",
    },
  },

  final: {
    heading: '100% 무료!\n바로 다운로드하세요',
    note: 'macOS와 Windows에서 무료로 사용할 수 있어요.\n앱 언어는 한국어, English, 일본어, 중국어를 지원해요.',
  },

  download: {
    label: '받기',
    heading: '내 컴퓨터에 맞는 파일',
    sub: '버전마다 다시 받을 수 있어요. 평소에는 최신 버전이면 충분해요.',
    metaTitle: 'SimSim Friends · 받기',
    metaDescription: 'macOS·Windows용 SimSim Friends를 받아요. 지난 버전도 그대로 남아 있어요.',
    ogDescription: '내 컴퓨터에 맞는 파일을 골라 받아요. 지난 버전도 여기서 다시 받을 수 있어요.',
    backHome: 'SimSim Friends로 돌아가기',
    latest: '최신',
    releaseNotes: '릴리스 노트 보기',
    button: '받기',
    rows: [
      { asset: 'mac-arm64', label: 'macOS', name: 'Mac (ARM64)' },
      { asset: 'mac-x64', label: 'macOS', name: 'Mac (x64)' },
      { asset: 'windows', label: 'Windows', name: 'Windows (x64)' },
    ],
    mobileGateHeading: '컴퓨터에서 열어 주세요',
    mobileGateBody:
      'SimSim Friends는 macOS·Windows 데스크톱 앱이에요. 받는 파일도 컴퓨터에서만 열려요 — 지금 보고 있는 이 주소를 컴퓨터로 보내 두세요.',
    pending: (
      <>
        아직 올라온 파일이 없어요. 준비되면 여기에 나타나요.{' '}
        <a href={RELEASES_PAGE}>릴리스 보러 가기</a>
      </>
    ),
  },

  install: {
    label: '처음 열 때',
    heading: '무료 배포라서 처음 설치할 때 경고가 뜰 수 있어요.\n안심하고 사용하세요!',
    sub: '처음 설치할 때 아래대로 진행해 주세요. 최초 설치 시 한 번만 진행해요.',
    macos: {
      title: 'macOS',
      howToName: 'macOS에서 SimSim Friends 처음 열기',
      steps: [
        ['받은 앱을 ', { strong: '응용 프로그램' }, ' 폴더로 옮기세요.'],
        ['설치한 앱을 더블 클릭하고, 경고가 뜨면 ', { strong: '완료' }, '를 눌러 주세요.'],
        [{ strong: '시스템 설정 → 개인 정보 보호 및 보안' }, ' → 아래에 ', { strong: "'확인 없이 열기'" }, '를 눌러 주세요.'],
        ['설치한 앱을 다시 한 번 열어 주세요. 제대로 열리면 성공입니다.'],
      ],
    },
    windows: {
      title: 'Windows',
      howToName: 'Windows에서 SimSim Friends 설치하기',
      steps: [
        ['받은 파일을 더블 클릭해 주세요.'],
        ['팝업창이 뜨면 ', { strong: '추가 정보' }, '를 눌러 주세요.'],
        ['아래에 나타나는 ', { strong: '실행' }, '을 누르면 설치가 됩니다.'],
      ],
    },
  },

  faq: {
    label: '궁금한 것',
    heading: 'FAQ',
    items: [
      {
        id: 'faq-what',
        question: 'SimSim Friends는 무슨 앱인가요?',
        answer:
          '바탕화면에 3D 동물 캐릭터를 띄워 두는 macOS·Windows 앱이에요. 내 캐릭터를 누르면 같은 방 사람들 화면에서 캐릭터가 춤을 춰요. 무료이고 가입도 없어요.',
      },
      {
        id: 'faq-invite',
        question: '멤버 초대는 어떻게 하나요?',
        answer:
          '방을 만들면 8자리 초대코드가 나와요. 그 코드를 멤버에게 보내면, 멤버는 앱을 받아 켠 뒤 코드만 넣으면 같은 방에 들어와요. 코드는 24시간 동안 쓸 수 있어요.',
      },
      {
        id: 'faq-free',
        question: '완전 무료인가요?',
        answer: '네. 광고도 유료 기능도 없어요. 이메일도 비밀번호도 받지 않고요.',
      },
      {
        id: 'faq-alone',
        question: '혼자 쓸 수 있나요?',
        answer:
          '캐릭터는 방마다 한 마리씩 떠서 방은 하나 있어야 해요. 혼자 만든 방도 방이라 캐릭터는 그대로 살아요. 콕 찌를 상대가 아직 없을 뿐이에요. 방은 최대 3개, 한 방에 5명까지예요.',
      },
      {
        id: 'faq-work',
        question: '회사 컴퓨터에 깔아도 될까요?',
        answer: '오가는 건 누가 눌렀다는 신호와 이름뿐이에요. 화면에 뭐가 떠 있는지도, 파일도 밖으로 나가지 않아요.',
      },
      {
        id: 'faq-first-open',
        question: '처음 설치할 때 실행이 안 돼요.',
        answer: '처음 한 번만 그래요. 위의 순서대로 하면 다음부터는 그냥 열려요.',
      },
    ],
  },

  footer: {
    github: 'GitHub',
    releases: '릴리스',
  },

  downloadStrings: {
    pending: '곧 올라와요',
    heroFor: '{target}용 받기',
    copied: '복사됨',
    sendToComputer: '내 컴퓨터로 보내기',
  },

  visits: {
    label: '오늘 방문 {today}회, 전체 방문 {total}회',
  },

  app: {
    description:
      '바탕화면에 3D 동물 친구를 띄우고, 내 캐릭터를 누르면 멤버들 화면에서 캐릭터가 춤추는 데스크톱 앱이에요.',
    subCategory: '바탕화면 캐릭터 앱',
    featureList: [
      '바탕화면 위에 3D 동물 캐릭터가 떠 있어요',
      '내 캐릭터를 누르면 같은 방 사람들 화면에서 캐릭터가 춤을 춰요',
      '가입 없이 닉네임과 8자리 초대코드로 방에 들어가요',
      '캐릭터 옆 빈 자리는 클릭이 그대로 바탕화면으로 통과해요',
      '끌어서 옮긴 자리와 키운 크기를 기억해요',
      '소리가 나지 않고, 메뉴 막대에서 한 번에 숨길 수 있어요',
      '한 사람이 최대 3개 방, 방 하나에 최대 5명',
      'macOS와 Windows에서 무료',
    ],
  },

  meta: {
    title: 'SimSim Friends · 친구들과 함께 쓰는 무료 바탕화면 캐릭터 앱',
    description:
      '바탕화면에 3D 동물 친구를 띄우고, 내 캐릭터를 누르면 멤버들 화면에서 캐릭터가 춤을 춰요. macOS·Windows 무료. 가입 없이 닉네임과 8자리 초대코드로 시작해요.',
    ogDescription:
      '내 캐릭터를 누르면 멤버들 화면에서 캐릭터가 춤을 춰요. 말을 걸지 않고도 나 여기 있어를 전하는 가장 가벼운 방법.',
    imageAlt: '크림색 배경 위에 선 고양이, 강아지, 판다, 오리, 토끼 캐릭터 다섯 마리',
  },
}
