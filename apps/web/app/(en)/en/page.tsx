import '../../miniroom.css'
import { Landing } from '../../../components/Landing'
import { en } from '../../../lib/copy.en'

export default function EnglishLanding() {
  return <Landing copy={en} />
}

// 랜딩 바탕(하늘색)에 주소창을 맞춘다. 레이아웃의 받기 페이지용 베이지 값을 덮는다.
export const viewport = { themeColor: '#d6ecf8' }
