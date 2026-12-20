# Invoice notes/terms keep a native textarea; Prism paints an overlay

Notes and terms are a form field: typing, selection, IME, undo, `name`, and the accessible name live on a real `<textarea>`. A native control’s value is not a DOM text node, so neither token `<span>`s nor the CSS Custom Highlight API can style it.

The shipped answer is the overlay: a decorative `<pre>` under a transparent textarea, Prism `tokenize` plus a local serializer that emits escaped text and `span.token` only. Do not call `Prism.highlight` / `Token.stringify` (markdown `wrap` can rewrite HTML). Overlay markup is paint. Persisted HTML is `markdownToHtml` on the server after auth.

Rejected for this field: CodeMirror/Monaco (not a textarea), MicroLighter / `contenteditable` (caret, form wiring, and the bundled markdown grammar miss `**bold**` / `*italic*`).

Contract: [`highlight-markdown.ts`](../../src/lib/components/patterns/form/highlight-markdown.ts), [`HighlightedTextarea.svelte`](../../src/lib/components/patterns/form/HighlightedTextarea.svelte).
