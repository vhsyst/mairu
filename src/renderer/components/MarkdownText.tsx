import Markdown from 'react-markdown'

/** O HTML do texto não é executado (RNF-09). Links viram texto, e imagens não aparecem. */
export function MarkdownText({ children }: { children: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 break-words [&_blockquote]:border-l-4 [&_blockquote]:border-stone-300 [&_blockquote]:pl-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6">
      <Markdown disallowedElements={['a', 'img']} unwrapDisallowed>
        {children}
      </Markdown>
    </div>
  )
}
