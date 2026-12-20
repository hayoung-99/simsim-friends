import '../miniroom.css'
import { Landing } from '../../components/Landing'
import { ko } from '../../lib/copy.ko'

export default function KoreanLanding() {
  return <Landing copy={ko} />
}

// 랜딩 바탕(하늘색)에 주소창을 맞춘다. 레이아웃의 받기 페이지용 베이지 값을 덮는다.
export const viewport = { themeColor: '#d6ecf8' }
