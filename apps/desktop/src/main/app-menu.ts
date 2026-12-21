/**
 * 맥 메뉴 막대의 앱 메뉴.
 *
 * 앱이 Dock 에 보이게 된 뒤로는 방 창을 앞에 둘 때마다 메뉴 막대에 우리 앱의 메뉴가 뜬다.
 * 메뉴를 정하지 않으면 Electron 이 범용 메뉴를 대신 거는데, 거기에는 **새로고침 · 개발자 도구**
 * 와 Electron 홈페이지로 가는 도움말이 들어 있다. 캐릭터 창을 새로고침하면 화면 상태가 꼬이고,
 * 도움말은 우리 앱의 것이 아니다. 그래서 쓰는 것만 남긴 메뉴를 직접 건다.
 *
 * **편집 메뉴는 빼면 안 된다.** 닉네임·초대코드 칸의 ⌘C · ⌘V · ⌘A 가 이 메뉴의 단축키로
 * 동작한다. 메뉴 글자는 macOS 가 시스템 언어로 붙여 주는 기본 항목(role)을 써서, 앱의 네 언어
 * 사전을 늘리지 않는다. 종료만은 트레이와 같은 문장을 쓴다 — 같은 일을 하는 항목이다.
 */

import type { MenuItemConstructorOptions } from 'electron'

export interface AppMenuOptions {
  /** 첫 메뉴의 제목. 맥은 이 자리에 앱 이름을 쓴다 */
  appName: string
  /** 종료 항목의 글자 (트레이의 종료와 같은 문장) */
  quitLabel: string
  /** 종료 — 트레이와 같은 종료 문(`quit.ts`)을 지난다 */
  quit: () => void
}

export function appMenuTemplate({ appName, quitLabel, quit }: AppMenuOptions): MenuItemConstructorOptions[] {
  return [
    {
      label: appName,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        // role: 'quit' 은 곧바로 `app.quit()` 을 부른다. 우리 종료 문을 지나게 하려고 손으로 단다
        { label: quitLabel, accelerator: 'Command+Q', click: () => quit() },
      ],
    },
    { role: 'editMenu' },
    { role: 'windowMenu' },
  ]
}
