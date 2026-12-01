import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Components } from 'react-markdown'
import { useImage } from '../hooks/useImage'

// `![](1718267361000-media.jpg)` names a file in the home (snapshots write these); web addresses load as they are.
function NoteImage({ src, alt }: { src: string; alt: string }) {
  const web = /^(https?:|data:|blob:)/.test(src)
  const local = useImage(web ? undefined : src)
  const url = web ? src : local
  return url ? (
    <img src={url} alt={alt} className="my-4 w-full border border-ink-surface2" />
  ) : (
    <span className="my-4 block h-40 w-full bg-ink-surface" />
  )
}

// Rendered in the reading font (var(--font-read)), which the parent sets, and styled like
// grailnotebook.com: gold headings that keep their #s, `- ` bullets, gold code, blue links, dashed tables.
// #tags are shown in gold.
const components: Components = {
  h1: ({ children }) => (
    <h1 className="mb-2 mt-6 font-bold text-accent-light before:content-['#_']">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-6 font-bold text-accent-light before:content-['##_']">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-5 font-bold text-accent-light before:content-['###_']">{children}</h3>
  ),
  p: ({ children }) => <p className="my-3 leading-[1.7] text-paper">{children}</p>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-link underline underline-offset-4">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="my-3 space-y-1">{children}</ul>,
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-1 pl-[3ch] marker:text-paper-dimmer">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="leading-[1.65] [ul>&]:pl-[2ch] [ul>&]:-indent-[2ch] [ul>&]:before:text-paper-dimmer [ul>&]:before:content-['-_']">
      {children}
    </li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-2 border-accent pl-4 text-paper-dim">{children}</blockquote>
  ),
  code: ({ className, children }) =>
    className?.includes('language-') ? (
      <code className="my-3 block overflow-x-auto border border-ink-surface2 bg-ink-surface p-4 font-mono text-[13px] leading-relaxed text-paper">
        {children}
      </code>
    ) : String(children).startsWith('#') ? (
      <span className="font-mono text-accent-light">{children}</span>
    ) : (
      <code className="font-mono text-accent-light">{children}</code>
    ),
  pre: ({ children }) => <pre className="my-3">{children}</pre>,
  strong: ({ children }) => <strong className="font-bold text-paper">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  hr: () => <hr className="my-8 border-0 border-t border-dashed border-ink-surface2" />,
  img: ({ src, alt }) => <NoteImage src={String(src ?? '')} alt={alt ?? ''} />,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-[0.92em]">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-dashed border-ink-surface2 py-1.5 pr-6 text-left font-normal text-paper-dimmer">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-dashed border-ink-surface2 py-1.5 pr-6">{children}</td>
  ),
  input: ({ checked }) => (
    <input type="checkbox" checked={!!checked} readOnly className="mr-2 accent-[rgb(var(--accent))]" />
  ),
}

// Wrap bare #tags so they render as tag labels.
// Code fences (odd-numbered parts after splitting on ```) are left untouched.
function tagify(md: string): string {
  return md
    .split('```')
    .map((part, i) => (i % 2 ? part : part.replace(/(^|\s)#([\wͰ-Ͽἀ-῿]+)/g, '$1`#$2`')))
    .join('```')
}

export default function MarkdownRenderer({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {tagify(children)}
    </ReactMarkdown>
  )
}
