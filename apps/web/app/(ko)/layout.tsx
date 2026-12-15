import type { ReactNode } from 'react'
import { RootHtml } from '../../components/RootHtml'
import { ko } from '../../lib/copy.ko'
import { buildMetadata } from '../../lib/metadata'

export const metadata = buildMetadata(ko)

export const viewport = {
  // 받기 페이지(옛 베이지 모습)의 바탕색이다. 랜딩은 자기 페이지에서 덮는다. 주소창이 페이지와 이어져 보이게 한다.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6eddc' },
    { media: '(prefers-color-scheme: dark)', color: '#231a13' },
  ],
}

export default function KoreanLayout({ children }: { children: ReactNode }) {
  return <RootHtml copy={ko}>{children}</RootHtml>
}
