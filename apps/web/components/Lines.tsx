import { Fragment } from 'react'

/**
 * 사전 문장의 `\n` 을 `<br>` 로 바꾼다.
 *
 * 줄바꿈이 든 문장을 `ReactNode` 로 두지 않고 문자열에 `\n` 으로 적는 이유는, 같은 사전의 다른 곳
 * (구조화 데이터 · 낭독기용 문장)이 맨 문장으로도 읽기 때문이다.
 */
export function Lines({ text }: { text: string }) {
  const lines = text.split('\n')
  return lines.map((line, index) => (
    // 줄은 순서가 곧 내용이라 index 를 열쇠로 써도 흔들리지 않는다
    <Fragment key={index}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ))
}
