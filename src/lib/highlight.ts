/**
 * Syntax colours for the editor: a small scanner per language that turns source text into HTML
 * spans (classes hl-*, coloured with the IDE editor's palette through the --syn-* variables).
 * Shown in a <pre> under the transparent textarea, so it only has to be close, never exact:
 * the text you edit is always the textarea's.
 */

export interface Lang {
  /** label of the chip next to the file name */
  label: string
  line?: string[]
  block?: [string, string][]
  /** quote characters that open a string; ` spans lines */
  quotes?: string
  kw?: Set<string>
  ctl?: Set<string>
  ty?: Set<string>
  /** SQL: keywords in any case */
  ci?: boolean
  /** a word followed by ":" is a key (JSON, YAML, CSS properties) */
  keys?: boolean
  /** C-like: a Capitalized word is a type */
  capsType?: boolean
  /** prefix of variables / attributes coloured as types: @ (C# attributes are [..]), $ (shell) */
  prefix?: string
  /** C#: @"..." verbatim strings; Python: """...""" */
  verbatim?: boolean
  triple?: boolean
  markup?: boolean
}

const words = (s: string) => new Set(s.split(/\s+/).filter(Boolean))

const C_CTL = words('if else for foreach while do switch case default break continue return throw try catch finally goto yield await')
const CS: Lang = {
  label: 'C#',
  line: ['//'],
  block: [['/*', '*/']],
  quotes: `"'`,
  verbatim: true,
  capsType: true,
  kw: words(
    'using namespace class interface struct enum record public private protected internal static abstract sealed virtual override readonly const new async this base null true false typeof nameof sizeof var get set init value is as in out ref params partial where operator implicit explicit extern unsafe fixed lock checked unchecked delegate event volatile with when select from orderby group by into join let on equals ascending descending global required file scoped'
  ),
  ctl: words([...C_CTL, 'foreach', 'yield'].join(' ')),
  ty: words('bool byte sbyte char decimal double float int uint long ulong short ushort string object void dynamic nint nuint')
}
const TS: Lang = {
  label: 'TypeScript',
  line: ['//'],
  block: [['/*', '*/']],
  quotes: '"\'`',
  capsType: true,
  kw: words(
    'import export from as default const let var function class interface type enum extends implements new this super null undefined true false typeof instanceof in of void delete async public private protected readonly static abstract declare namespace module keyof infer satisfies get set override accessor is asserts unique'
  ),
  ctl: C_CTL,
  ty: words('string number boolean any unknown never object symbol bigint')
}
const JS: Lang = { ...TS, label: 'JavaScript' }
const JSON_: Lang = { label: 'JSON', line: ['//'], block: [['/*', '*/']], quotes: '"', keys: true, kw: words('true false null') }
const SQL: Lang = {
  label: 'SQL',
  line: ['--'],
  block: [['/*', '*/']],
  quotes: `'"`,
  ci: true,
  prefix: '@',
  kw: words(
    'select from where and or not insert into values update set delete create alter drop table view index procedure proc function trigger as on join inner left right full outer cross apply group by order having distinct top union all exists in like between is null declare exec execute with case when then else end primary key foreign references default identity constraint unique asc desc go use database schema returns return begin commit rollback transaction tran offset fetch next rows only over partition merge using matched output inserted deleted nolock cast convert isnull coalesce count sum avg min max'
  ),
  ctl: words('if while break continue goto try catch throw waitfor'),
  ty: words(
    'int bigint smallint tinyint bit decimal numeric money float real date datetime datetime2 datetimeoffset time char varchar nchar nvarchar text ntext binary varbinary uniqueidentifier xml max'
  )
}
const CSS: Lang = {
  label: 'CSS',
  line: [],
  block: [['/*', '*/']],
  quotes: `"'`,
  keys: true,
  prefix: '@',
  kw: words('important inherit initial unset revert none auto')
}
const SCSS: Lang = { ...CSS, label: 'SCSS', line: ['//'], prefix: '$' }
const YAML: Lang = { label: 'YAML', line: ['#'], quotes: `"'`, keys: true, kw: words('true false null yes no on off ~') }
const PY: Lang = {
  label: 'Python',
  line: ['#'],
  quotes: `"'`,
  triple: true,
  prefix: '@',
  capsType: true,
  kw: words('import from as def class lambda global nonlocal None True False and or not is in del pass with async await self cls'),
  ctl: words('if elif else for while break continue return raise try except finally yield assert match case'),
  ty: words('int float str bool list dict set tuple bytes object')
}
const SH: Lang = {
  label: 'Shell',
  line: ['#'],
  quotes: `"'`,
  prefix: '$',
  kw: words('function local export readonly declare set unset source alias echo cd exit true false in'),
  ctl: words('if then else elif fi for while until do done case esac return break continue select')
}
const PS: Lang = {
  label: 'PowerShell',
  line: ['#'],
  block: [['<#', '#>']],
  quotes: `"'`,
  ci: true,
  prefix: '$',
  kw: words('function param begin process end filter in true false null'),
  ctl: words('if elseif else foreach for while do until switch break continue return throw try catch finally trap exit')
}
const CLIKE = (label: string, kw: string, ty = ''): Lang => ({
  label,
  line: ['//'],
  block: [['/*', '*/']],
  quotes: `"'\``,
  capsType: true,
  kw: words(kw),
  ctl: C_CTL,
  ty: words(ty)
})
const JAVA = CLIKE('Java', 'package import class interface enum extends implements new this super null true false public private protected static final abstract synchronized volatile transient native instanceof var record sealed permits throws', 'int long short byte char boolean float double void')
const KT = CLIKE('Kotlin', 'package import class interface object fun val var new this super null true false public private protected internal open override abstract data sealed companion is as in out by lateinit suspend when', 'Int Long Short Byte Char Boolean Float Double Unit String Any')
const GO = CLIKE('Go', 'package import func var const type struct interface map chan go defer select range nil true false', 'int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 float32 float64 string bool byte rune error any')
const RS = CLIKE('Rust', 'use mod pub fn let mut const static struct enum trait impl type where as in ref move self Self super crate dyn unsafe extern true false async match loop', 'i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str')
const CPP = CLIKE('C/C++', 'include define ifdef ifndef endif pragma struct union enum typedef class namespace using template typename public private protected virtual override static const constexpr extern inline new delete this nullptr NULL true false auto sizeof', 'int long short char bool float double void unsigned signed size_t')
const MARKUP = (label: string): Lang => ({ label, markup: true })

const BY_EXT: Record<string, Lang> = {
  cs: CS, csx: CS,
  ts: TS, tsx: TS, mts: TS, cts: TS,
  js: JS, jsx: JS, mjs: JS, cjs: JS,
  json: JSON_, jsonc: JSON_,
  sql: SQL,
  css: CSS, scss: SCSS, less: SCSS,
  html: MARKUP('HTML'), htm: MARKUP('HTML'), cshtml: MARKUP('Razor'), razor: MARKUP('Razor'), vue: MARKUP('Vue'),
  xml: MARKUP('XML'), csproj: MARKUP('XML'), props: MARKUP('XML'), targets: MARKUP('XML'), config: MARKUP('XML'),
  xaml: MARKUP('XAML'), svg: MARKUP('SVG'), resx: MARKUP('XML'), nuspec: MARKUP('XML'),
  yml: YAML, yaml: YAML,
  py: PY,
  sh: SH, bash: SH, zsh: SH,
  ps1: PS, psm1: PS,
  java: JAVA, kt: KT, kts: KT, go: GO, rs: RS,
  c: CPP, h: CPP, cpp: CPP, cc: CPP, hpp: CPP
}

/** The file's language by its extension (case ignored); null = plain text. */
export function languageOf(file: string | null): Lang | null {
  if (!file) return null
  const name = file.slice(Math.max(file.lastIndexOf('/'), file.lastIndexOf('\\')) + 1).toLowerCase()
  if (name === 'dockerfile') return SH
  const dot = name.lastIndexOf('.')
  return dot > 0 ? BY_EXT[name.slice(dot + 1)] ?? null : null
}

/** Past this size the editor stays plain: a phone re-colours the whole file on every keystroke. */
export const HIGHLIGHT_MAX_CHARS = 120_000

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const span = (cls: string, text: string) => `<span class="hl-${cls}">${esc(text)}</span>`

const ID_START = /[A-Za-z_À-￿]/
const ID_PART = /[\w$À-￿-]/
const DIGIT = /[0-9]/
const NUMBER = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(\.\d+)?([eE][+-]?\d+)?)[a-zA-Z%]*/

/** Next non-blank character at or after i on the same line. */
function peek(src: string, i: number): string {
  while (i < src.length && (src[i] === ' ' || src[i] === '\t')) i++
  return src[i] ?? ''
}

/** What ends at i is a key: a ":" follows (not "::" nor the "://" of a URL). */
function isKey(src: string, i: number): boolean {
  while (i < src.length && (src[i] === ' ' || src[i] === '\t')) i++
  return src[i] === ':' && src[i + 1] !== ':' && src[i + 1] !== '/'
}

function code(src: string, l: Lang): string {
  let out = ''
  let plain = ''
  const flush = () => {
    if (plain) out += esc(plain)
    plain = ''
  }
  const emit = (cls: string, text: string) => {
    flush()
    out += span(cls, text)
  }
  const hyphenWords = l.keys && !l.capsType // CSS / YAML keys may hold "-"
  let i = 0
  const n = src.length
  outer: while (i < n) {
    const c = src[i]
    // comments
    if (l.block) {
      for (const [open, close] of l.block) {
        if (src.startsWith(open, i)) {
          const end = src.indexOf(close, i + open.length)
          const stop = end < 0 ? n : end + close.length
          emit('com', src.slice(i, stop))
          i = stop
          continue outer
        }
      }
    }
    if (l.line) {
      for (const lc of l.line) {
        // "#" in YAML / shell starts a comment only at a word boundary (not in "a#b" or "${#x}")
        if (src.startsWith(lc, i) && (lc !== '#' || i === 0 || /\s/.test(src[i - 1]))) {
          const end = src.indexOf('\n', i)
          const stop = end < 0 ? n : end
          emit('com', src.slice(i, stop))
          i = stop
          continue outer
        }
      }
    }
    // strings
    if (l.triple && (src.startsWith('"""', i) || src.startsWith("'''", i))) {
      const q = src.slice(i, i + 3)
      const end = src.indexOf(q, i + 3)
      const stop = end < 0 ? n : end + 3
      emit('str', src.slice(i, stop))
      i = stop
      continue
    }
    if (l.verbatim && (src.startsWith('@"', i) || src.startsWith('$@"', i) || src.startsWith('@$"', i))) {
      let j = src.indexOf('"', i) + 1
      while (j < n && !(src[j] === '"' && src[j + 1] !== '"')) j += src[j] === '"' ? 2 : 1
      emit('str', src.slice(i, Math.min(n, j + 1)))
      i = Math.min(n, j + 1)
      continue
    }
    if (l.quotes && (l.quotes.includes(c) || (c === '$' && l.verbatim && src[i + 1] === '"'))) {
      const start = i
      if (c === '$') i++
      const q = src[i]
      let j = i + 1
      while (j < n && src[j] !== q && (q === '`' || src[j] !== '\n')) j += src[j] === '\\' ? 2 : 1
      const text = src.slice(start, Math.min(n, j + 1))
      i = Math.min(n, j + 1)
      // a quoted JSON / YAML key
      emit(l.keys && isKey(src, i) ? 'ty' : 'str', text)
      continue
    }
    // numbers (not inside a word: "x1" stays one identifier)
    if (DIGIT.test(c) || (c === '.' && DIGIT.test(src[i + 1] ?? '') && !ID_PART.test(src[i - 1] ?? ''))) {
      const m = NUMBER.exec(src.slice(i, i + 64))
      if (m) {
        emit('num', m[0])
        i += m[0].length
        continue
      }
    }
    if (c === '#' && l.keys && /[0-9a-fA-F]{3,8}\b/.test(src.slice(i + 1, i + 9))) {
      // CSS colour
      const m = /^#[0-9a-fA-F]{3,8}/.exec(src.slice(i, i + 9))!
      emit('num', m[0])
      i += m[0].length
      continue
    }
    // variables, attributes, decorators
    if (l.prefix && c === l.prefix && ID_START.test(src[i + 1] ?? '')) {
      let j = i + 1
      while (j < n && ID_PART.test(src[j]) && (src[j] !== '-' || hyphenWords)) j++
      emit(l.prefix === '@' && !l.ci ? 'kw' : 'ty', src.slice(i, j))
      i = j
      continue
    }
    // words
    if (ID_START.test(c)) {
      let j = i + 1
      while (j < n && ID_PART.test(src[j]) && (src[j] !== '-' || hyphenWords)) j++
      const w = src.slice(i, j)
      const k = l.ci ? w.toLowerCase() : w
      const next = peek(src, j)
      i = j
      if (l.keys && isKey(src, j)) emit('ty', w)
      else if (l.ctl?.has(k)) emit('ctl', w)
      else if (l.kw?.has(k)) emit('kw', w)
      else if (l.ty?.has(k)) emit('ty', w)
      else if (next === '(' && !l.keys) emit('fn', w)
      else if (l.capsType && /^[A-Z]/.test(w) && /[a-z]/.test(w)) emit('ty', w)
      else plain += w
      continue
    }
    if ('{}[]()'.includes(c)) {
      emit('dl', c)
      i++
      continue
    }
    plain += c
    i++
  }
  flush()
  return out
}

/** HTML / XML: tags, attributes, values, comments; what's between tags stays plain. */
function markup(src: string): string {
  let out = ''
  let i = 0
  const n = src.length
  while (i < n) {
    const lt = src.indexOf('<', i)
    if (lt < 0) {
      out += esc(src.slice(i))
      break
    }
    out += esc(src.slice(i, lt))
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt + 4)
      const stop = end < 0 ? n : end + 3
      out += span('com', src.slice(lt, stop))
      i = stop
      continue
    }
    const m = /^<\/?[!?]?[\w:.-]*/.exec(src.slice(lt, lt + 200))!
    if (m[0].length === 1 || m[0] === '</') {
      // a "<" in the text, not a tag
      out += esc(m[0])
      i = lt + m[0].length
      continue
    }
    out += span('dl', m[0].slice(0, m[0].search(/[\w!?]|$/))) + span('kw', m[0].replace(/^<\/?/, ''))
    i = lt + m[0].length
    // attributes up to the closing ">"
    while (i < n && src[i] !== '>' && src[i] !== '<') {
      const c = src[i]
      if (c === '"' || c === "'") {
        const end = src.indexOf(c, i + 1)
        const stop = end < 0 ? n : end + 1
        out += span('str', src.slice(i, stop))
        i = stop
      } else if (/[\w:@.-]/.test(c)) {
        let j = i
        while (j < n && /[\w:@.-]/.test(src[j])) j++
        out += span('ty', src.slice(i, j))
        i = j
      } else {
        out += esc(c)
        i++
      }
    }
    if (src[i] === '>') {
      const slash = out.endsWith('/') || out.endsWith('?')
      if (slash) out = out.slice(0, -1)
      out += span('dl', (slash ? src[i - 1] : '') + '>')
      i++
    }
  }
  return out
}

/** The text as coloured HTML, or null when it is plain text or too big to colour. */
export function highlight(src: string, lang: Lang | null): string | null {
  if (!lang || src.length > HIGHLIGHT_MAX_CHARS) return null
  return lang.markup ? markup(src) : code(src, lang)
}
