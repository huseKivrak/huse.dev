// Where a character of a textarea is drawn, which the browser does not say.
// The usual trick: lay the text out again in an invisible div styled exactly
// like the textarea, and measure a span placed at that character.

const COPIED = [
  'boxSizing', 'width', 'height', 'borderTopWidth', 'borderRightWidth',
  'borderBottomWidth', 'borderLeftWidth', 'borderStyle', 'paddingTop',
  'paddingRight', 'paddingBottom', 'paddingLeft', 'fontStyle', 'fontVariant',
  'fontWeight', 'fontStretch', 'fontSize', 'lineHeight', 'fontFamily',
  'fontFeatureSettings', 'fontKerning', 'textAlign', 'textTransform',
  'textIndent', 'letterSpacing', 'wordSpacing', 'tabSize', 'whiteSpace',
  'wordBreak', 'overflowWrap',
] as const

// The top-left of character `index` and the line height, in viewport pixels.
export function caretRect(el: HTMLTextAreaElement, index: number) {
  const style = getComputedStyle(el)
  const mirror = document.createElement('div')
  for (const prop of COPIED) mirror.style[prop] = style[prop]
  Object.assign(mirror.style, {
    position: 'absolute',
    visibility: 'hidden',
    top: '0',
    left: '-9999px',
    // Match the width the scrollbar leaves for the text.
    overflowY: el.scrollHeight > el.clientHeight ? 'scroll' : 'hidden',
  })
  mirror.textContent = el.value.slice(0, index)
  const marker = document.createElement('span')
  marker.textContent = el.value.slice(index) || '.'
  mirror.append(marker)
  document.body.append(mirror)
  const box = el.getBoundingClientRect()
  const rect = {
    x: box.left + el.clientLeft + marker.offsetLeft - el.scrollLeft,
    y: box.top + el.clientTop + marker.offsetTop - el.scrollTop,
    lineHeight: parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2,
  }
  mirror.remove()
  return rect
}
