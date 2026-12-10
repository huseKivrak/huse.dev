// The short common words the morpheme reader passes over still have a
// history, nearly all of it Old English (a few words Old Norse): written up
// here as a dictionary would, so a word of two letters gets an entry too.

import type { Analysis } from './analyze.ts'
import type { Morpheme, Origin } from './lexicon.ts'

export type FunctionWord = { pos: string; lang: 'OE.' | 'ON.' | 'ME.'; source: string; note: string }

const ORIGIN: Record<FunctionWord['lang'], Origin> = { 'OE.': 'ang', 'ON.': 'non', 'ME.': 'enm' }

const ROWS = `
a|indef. art.|ME.|a|reduced from an, before consonants
an|indef. art.|OE.|ān|‘one’
the|def. art.|OE.|þē|a late form of se ‘that’
and|conj.|OE.|and, ond|
or|conj.|ME.|or|reduced from other ‹ OE. oþþe
but|conj.|OE.|būtan|‘outside, without’
if|conj.|OE.|gif|
of|prep.|OE.|of|‘away from’
to|prep.|OE.|tō|
in|prep.|OE.|in|
on|prep.|OE.|on, an|
at|prep.|OE.|æt|
by|prep.|OE.|bī|
for|prep.|OE.|for|
with|prep.|OE.|wiþ|‘against’
from|prep.|OE.|fram|
as|conj.|ME.|as|reduced from also ‹ OE. ealswā ‘just so’
is|v.|OE.|is|3rd sing. of beon, wesan ‘be’
are|v.|OE.|aron|Anglian; the West Saxon was sindon
was|v.|OE.|wæs|past of wesan ‘be’
were|v.|OE.|wǣron|past plural of wesan ‘be’
be|v.|OE.|bēon|
been|v.|ME.|been|past participle of be ‹ OE. bēon
it|pron.|OE.|hit|
its|pron.|ME.|its|it + ’s, late 16th c., displacing his
this|pron.|OE.|þis|
that|pron.|OE.|þæt|
these|pron.|ME.|these|plural of this
those|pron.|OE.|þās|plural of this
i|pron.|OE.|ic|
me|pron.|OE.|mē|
my|pron.|ME.|mi|reduced from mine ‹ OE. mīn
we|pron.|OE.|wē|
our|pron.|OE.|ūre|
you|pron.|OE.|ēow|object form of ġē ‘ye’
your|pron.|OE.|ēower|
he|pron.|OE.|hē|
him|pron.|OE.|him|
his|pron.|OE.|his|
she|pron.|ME.|sche|perhaps ‹ OE. hēo, sēo; disputed
her|pron.|OE.|hire|
they|pron.|ON.|þeir|
them|pron.|ON.|þeim|
their|pron.|ON.|þeira|
not|adv.|ME.|not|reduced from nought ‹ OE. nāwiht ‘no thing’
no|adv.|OE.|nā|‘never’
so|adv.|OE.|swā|
do|v.|OE.|dōn|
does|v.|OE.|dēþ|3rd sing. of dōn
did|v.|OE.|dyde|past of dōn
have|v.|OE.|habban|
has|v.|OE.|hafað|3rd sing. of habban
had|v.|OE.|hæfde|past of habban
will|v.|OE.|willan|‘wish’
would|v.|OE.|wolde|past of willan
can|v.|OE.|cann|‘know how’
could|v.|OE.|cūþe|the l by analogy with would and should
should|v.|OE.|sceolde|past of sculan ‘owe, must’
there|adv.|OE.|þǣr|
then|adv.|OE.|þonne, þænne|
than|conj.|OE.|þanne|a form of then
what|pron.|OE.|hwæt|
which|pron.|OE.|hwilc|‘of what kind’
who|pron.|OE.|hwā|
when|adv.|OE.|hwanne|
where|adv.|OE.|hwǣr|
how|adv.|OE.|hū|
all|adj.|OE.|eall|
any|adj.|OE.|ǣnig|from ān ‘one’
some|adj.|OE.|sum|
one|adj.|OE.|ān|
up|adv.|OE.|up, uppe|
out|adv.|OE.|ūt|
over|prep.|OE.|ofer|
under|prep.|OE.|under|
into|prep.|OE.|intō|in + to
about|prep.|OE.|onbūtan|‘on the outside of’
`

export const FUNCTION_WORDS = new Map<string, FunctionWord>(
  ROWS.trim()
    .split('\n')
    .map((row) => {
      const [word, pos, lang, source, note] = row.split('|')
      return [word, { pos, lang: lang as FunctionWord['lang'], source, note }]
    }),
)

// The word read as one piece from its source, so the specimen can set it
// like any other: the over þē, they over þeir.
export function functionReading(word: string): Analysis | null {
  const fw = FUNCTION_WORDS.get(word.toLowerCase())
  if (!fw) return null
  // The sense: the whole note when it is one, else the last sense quoted
  // in it (the: a late form of se ‘that’).
  const quoted = fw.note.match(/^‘(.+)’$/) ?? [...fw.note.matchAll(/‘([^’]+)’/g)].at(-1) ?? null
  const m: Morpheme = {
    id: `fw:${word.toLowerCase()}`,
    origin: ORIGIN[fw.lang],
    role: 'root',
    forms: [word.toLowerCase()],
    source: fw.source,
    gloss: quoted ? quoted[1] : '',
    examples: [],
  }
  return {
    word,
    pieces: [{ text: word.toLowerCase(), morpheme: m, alts: [] }],
    pending: '',
    options: [],
    literal: null,
    hybrid: false,
  }
}
