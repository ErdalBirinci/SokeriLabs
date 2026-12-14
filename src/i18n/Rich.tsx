import { Fragment } from 'react'

/**
 * The headings carry one italic word, as they always have. A translation keeps
 * that with *asterisks* rather than with HTML, so no dictionary entry can inject
 * markup into the page.
 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean)
  return (
    <>
      {parts.map((part, index) =>
        part.length > 2 && part.startsWith('*') && part.endsWith('*') ? (
          <em key={index}>{part.slice(1, -1)}</em>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  )
}

/** Two or three lines of a heading, broken exactly where the design breaks it. */
export function RichLines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 ? <br /> : null}
          <RichText text={line} />
        </Fragment>
      ))}
    </>
  )
}
