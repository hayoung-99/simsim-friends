import type { Copy } from './copy'
import { RELEASES_PAGE } from './site'

/**
 * 영어판. 시안이 한국어뿐이라 문장은 2026-12 미니룸 시안을 옮겨 **새로 쓴 것**이다. 부르는 말은
 * 기획서대로 team · teammate · invite code 이고, 뮤트는 앱 영어판 버튼 이름을 괄호로 붙이며
 * ("Let it sleep"), 미니룸의 두 칸은 room 이 아니라 screen 이라 부른다. 받기 화면 문장은 예전
 * `site/en/index.html` 에서 옮겨 온 그대로다.
 */
export const en: Copy = {
  locale: 'en',
  other: { href: '/', lang: 'ko', short: '한국어', long: '한국어' },

  skipToContent: 'Skip to content',

  nav: {
    tabsLabel: 'Page sections',
    room: 'Mini room',
    signals: 'Signals',
    friends: 'Friends',
    start: 'Get started',
    download: 'Download',
  },

  profile: { alt: 'A dog waving hello' },

  hero: {
    lead: 'On your desktop,',
    emphasis: 'Tap',
    tail: ' to say hi!',
    sub: "Tap the characters on each other's screens.",
    points: [
      'Up to five people in one team',
      '5 cute 3D animals',
      '5 little moves',
      'Need quiet? Mute (“Let it sleep” in the app)',
    ],
    freeNote: '100% free! Try it right now :)',
    download: 'Download the app',
    warns: 'Your computer will warn you once, the first time.',
    warnsLink: 'How to get past it',
  },

  room: {
    heading: "Your screen · Friend's screen",
    howTo: 'How do I start?',
    mine: 'Your screen',
    friend: "Friend's screen",
    hint: 'Tap the animal!',
    pokeLabel: 'Tap your cat',
    chip: 'You just nudged!',
    lineupLabel: 'Meet the animals',
  },

  quiet: {
    heading: 'Say “what are you up to?” with a character',
    stickers: ['Why no reply?', 'What are you doing?', 'Ding!', '12 unread'],
    bodyStrong: 'No need to reply, and no pile of notifications to catch up on.',
    body: 'Your character sits quietly on your screen. When a teammate taps, it lets you know with a little move.',
  },

  signals: {
    heading: 'Five moves.\nPick the one to show your teammates',
    sub: "Pick one and use it to make your teammate's character move.",
    pickerLabel: 'Pick a move',
    items: [
      { id: 'poke', name: 'Nudge', meaning: "I'm here", motion: 'Dances with both arms in a V', alt: 'A dog dancing with both arms in a V' },
      { id: 'hop', name: 'Hop', meaning: 'Hey, yay!', motion: 'Bounces on the spot', alt: 'A cat hopping on the spot' },
      { id: 'wave', name: 'Wave', meaning: 'Hello', motion: 'Bends an elbow and waves', alt: 'A panda waving with a bent elbow' },
      { id: 'heart', name: 'Heart', meaning: 'Thanks, love you', motion: 'Presses both hands to its cheeks', alt: 'A duck with both hands on its blushing cheeks' },
      { id: 'sulk', name: 'Sulk', meaning: 'Look at me', motion: 'Flops down and flails its arms', alt: 'A bunny flopped down, flailing its arms' },
    ],
  },

  friends: {
    heading: 'Meet the animals',
    sub: 'Five cute 3D animals.\nGive each team a different one.',
    items: [
      { id: 'cat', name: 'Shy Cat', trait: 'A little bashful' },
      { id: 'dog', name: 'Crazy Dog', trait: 'Always excited' },
      { id: 'panda', name: 'Cozy Panda', trait: 'Takes it easy' },
      { id: 'duck', name: 'Whisky Duck', trait: 'Slightly spaced out' },
      { id: 'bunny', name: 'Just Bunny', trait: 'Just a bunny' },
    ],
  },

  start: {
    heading: 'No sign up, just an invite code',
    steps: [
      { title: 'Download the app', body: 'Grab the installer that fits\nyour computer (Windows or Mac).' },
      { title: 'Create a team, share the invite code', body: 'Enter a nickname and create a team.\nSend the invite code to your teammates.' },
      { title: 'Give it a tap', body: 'When a teammate joins, one more animal shows up on your desktop.' },
    ],
    codeSample: 'K7QX2MPA',
    codeNote: 'Works for 24 hours',
    roster: { label: 'The member list of a team after a friend joined, with two members', room: 'My team', count: '2/5', me: 'You', friend: 'Friend' },
  },

  rules: {
    heading: 'Team rules',
    members: { big: '5', unit: 'per team', body: 'Up to 5 teammates can be in one team.' },
    rooms: { big: '3', unit: 'teams', body: 'You can create up to 3 teams. Friends, family, just the two of you.' },
    mute: { title: 'Need quiet? Mute (“Let it sleep” in the app)', body: 'Quiet the signals coming from a team whenever you like.' },
    float: {
      title: 'It floats on your desktop',
      body: 'Your character always floats above your desktop.\nTo hide it for a while, use “Hide this character”.',
    },
  },

  final: {
    heading: '100% free!\nDownload it now',
    note: 'Free on macOS and Windows.\nThe app speaks English, 한국어, 日本語 and 中文.',
  },

  download: {
    label: 'Download',
    heading: 'The file for your machine',
    sub: 'Every version stays here. Most people just want the latest one.',
    metaTitle: 'SimSim Friends · Download',
    metaDescription: 'Download SimSim Friends for macOS and Windows. Older versions stay available too.',
    ogDescription: 'Pick the file for your machine. Older versions are still here if you need them.',
    backHome: 'Back to SimSim Friends',
    latest: 'Latest',
    releaseNotes: 'View release notes',
    button: 'Download',
    rows: [
      { asset: 'mac-arm64', label: 'macOS', name: 'Mac (ARM64)' },
      { asset: 'mac-x64', label: 'macOS', name: 'Mac (x64)' },
      { asset: 'windows', label: 'Windows', name: 'Windows (x64)' },
    ],
    mobileGateHeading: 'Open this on a computer',
    mobileGateBody:
      'SimSim Friends is a macOS and Windows desktop app, and the files here only open on a computer. Send yourself this link and open it there.',
    pending: (
      <>
        Nothing has been published yet. It will show up here as soon as it is ready.{' '}
        <a href={RELEASES_PAGE}>Check the releases page</a>
      </>
    ),
  },

  install: {
    label: 'First launch',
    heading: 'It is free, so your computer may warn you the first time.\nDo not worry, it is safe to go on!',
    sub: 'Follow these steps the first time you install it. You only do this once.',
    macos: {
      title: 'macOS',
      howToName: 'Open SimSim Friends for the first time on macOS',
      steps: [
        ['Move the app into your ', { strong: 'Applications' }, ' folder.'],
        ['Double click the app. When the warning appears, press ', { strong: 'Done' }, '.'],
        [{ strong: 'System Settings → Privacy & Security' }, ' → near the bottom, press ', { strong: 'Open Anyway' }, '.'],
        ['Open the app once more. If it opens, you are done.'],
      ],
    },
    windows: {
      title: 'Windows',
      howToName: 'Install SimSim Friends on Windows',
      steps: [
        ['Double click the file you downloaded.'],
        ['When the blue box appears, click ', { strong: 'More info' }, '.'],
        ['Click ', { strong: 'Run anyway' }, ' and the install continues.'],
      ],
    },
  },

  faq: {
    label: 'Questions',
    heading: 'FAQ',
    items: [
      {
        id: 'faq-what',
        question: 'What is SimSim Friends?',
        answer:
          'A macOS and Windows app that keeps a 3D animal character on your desktop. Tap your own and everyone on that team sees theirs dance. It is free and there is no sign up.',
      },
      {
        id: 'faq-invite',
        question: 'How do I invite teammates?',
        answer:
          'Create a team and you get an eight character invite code. Send it to your teammates. Once they have the app open, they just type the code and land in the same team. The code works for 24 hours.',
      },
      {
        id: 'faq-free',
        question: 'Is it really free?',
        answer: 'Yes. No ads, no paid tier. No email and no password either.',
      },
      {
        id: 'faq-alone',
        question: 'Can I use it alone?',
        answer:
          'A character appears for each team you are in, so you need at least one team. A team of one is still a team and the character lives on your desktop just the same. There is simply nobody to nudge yet. Up to three teams, five people each.',
      },
      {
        id: 'faq-work',
        question: 'Can I install it on a work computer?',
        answer:
          'All that travels is the fact that somebody tapped, plus a name. Nothing on your screen and none of your files goes anywhere.',
      },
      {
        id: 'faq-first-open',
        question: 'It will not open the first time.',
        answer: 'That happens once. Follow the steps above and it opens normally from then on.',
      },
    ],
  },

  footer: {
    github: 'GitHub',
    releases: 'Releases',
  },

  downloadStrings: {
    pending: 'Coming soon',
    heroFor: 'Download for {target}',
    copied: 'Copied',
    sendToComputer: 'Send to my computer',
  },

  visits: {
    label: '{today} visits today, {total} visits in total',
  },

  app: {
    description:
      "A desktop app that puts a 3D animal friend on your screen. Tap your own character and your teammates' characters dance on theirs.",
    subCategory: 'Desktop pet app',
    featureList: [
      'A 3D animal character lives on your desktop',
      'Tap your own character and everyone on that team sees theirs dance',
      'No sign up: join with a nickname and an eight character invite code',
      'Clicks in the empty space around the character pass through to the desktop',
      'Remembers where you dragged it and how big you made it',
      'Makes no sound, and the menu bar icon hides every character at once',
      'Up to 3 teams per person, up to 5 people per team',
      'Free on macOS and Windows',
    ],
  },

  meta: {
    title: 'SimSim Friends · A free desktop pet your teammates can feel',
    description:
      "Put a 3D animal friend on your desktop. Tap yours and your teammates' characters dance on theirs. Free for macOS and Windows, no sign up needed.",
    ogDescription:
      'Tap your own character and your teammates’ characters dance. The lightest way to say I am here without saying anything.',
    imageAlt: 'Five characters standing in a row: a cat, a dog, a panda, a duck and a bunny',
  },
}
