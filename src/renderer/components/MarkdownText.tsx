import Markdown, { type Components } from 'react-markdown'
import { ExternalLink } from './ExternalLink'

const COMPONENTS: Components = {
  a: ({ href, children }) => <ExternalLink href={href}>{children}</ExternalLink>,
}

/** O HTML do texto não é executado (RNF-09). Links abrem no navegador, e imagens não aparecem. */
export function MarkdownText({ children }: { children: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 break-words [&_blockquote]:border-l-4 [&_blockquote]:border-line-strong [&_blockquote]:pl-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6">
      <Markdown components={COMPONENTS} disallowedElements={['img']} unwrapDisallowed>
        {children}
      </Markdown>
    </div>
  )
}
