import type { ReactNode } from 'react'
import { RootHtml } from '../../components/RootHtml'
import { en } from '../../lib/copy.en'
import { buildMetadata } from '../../lib/metadata'

export const metadata = buildMetadata(en)

export const viewport = {
  // 받기 페이지(옛 베이지 모습)의 바탕색이다. 랜딩은 자기 페이지에서 덮는다.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6eddc' },
    { media: '(prefers-color-scheme: dark)', color: '#231a13' },
  ],
}

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <RootHtml copy={en}>{children}</RootHtml>
}
