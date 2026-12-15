/* Loaded on demand by MathText, so KaTeX (and its CSS and fonts) stay out of the main bundle. */
import katex from "katex"
import "katex/dist/katex.min.css"

export function renderMath(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, { displayMode, throwOnError: false, output: "htmlAndMathml", strict: "ignore" })
}
