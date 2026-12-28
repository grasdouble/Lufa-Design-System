import fs from 'node:fs';
import { URL } from 'node:url';

const TOKEN_REFERENCE = /--lufa-(primitive|core)-[\w-]+/g;
const COLOR_FUNCTION = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;
const HEX_COLOR = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi;
const KEYWORD = /(?<![\w.#-])[a-z]+(?![\w(-])/gi;
const QUANTITY = /(?<![\w.#-])([+-]?(?:\d+\.?\d*|\.\d+))(%|[a-z]+)/gi;
/** A number without a unit, outside the line height of a `font` shorthand. */
const PLAIN_NUMBER = /(?<![\w.#-]|\/\s*)\d+(?![\w.%])/g;

const LENGTH_UNIT =
  /^(?:px|r?em|r?ex|r?ch|r?cap|r?ic|r?lh|cm|mm|q|in|pt|pc|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))$/i;
const DURATION_UNIT = /^m?s$/i;

/** `font-weight`, `font`, `fontWeight`, and custom properties named after them. */
const FONT_WEIGHT_PROPERTY = /^font$|font-?weight$/i;

/** Proportions that describe a layout, not a design value: a full or half size, and centering. */
const ALLOWED_PERCENTAGES = new Set([50, 100]);

/** The 1px box of the visually-hidden pattern, allowed only in a rule that has the whole pattern. */
const VISUALLY_HIDDEN_BOX = { width: '1px', height: '1px', margin: '-1px' };

/** Allowed only inside `@media (forced-colors: active)`, where they are the user's own palette. */
const SYSTEM_COLORS = new Set(
  `accentcolor accentcolortext activetext buttonborder buttonface buttontext canvas canvastext field fieldtext
  graytext highlight highlighttext linktext mark marktext selecteditem selecteditemtext visitedtext`.split(/\s+/)
);

const NAMED_COLORS = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray
  darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
  lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue
  mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred
  midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow
  yellowgreen`.split(/\s+/)
);

// Media queries cannot read custom properties, so they have to repeat the breakpoint values.
const { breakpoint } = JSON.parse(
  fs.readFileSync(new URL('../../../tokens/src/primitives/breakpoint.json', import.meta.url), 'utf8')
).primitive;
const BREAKPOINTS = new Set(Object.values(breakpoint).map(({ $value }) => $value));

const blank = (text) => text.replace(/[^\n]/g, ' ');

/** Blanks what is not a value: comments, strings, and URLs. Offsets and lines are kept. */
const blankOpaque = (text) =>
  text.replace(/\/\*[\s\S]*?\*\/|url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*'/gi, blank);

function closingParenthesis(text, start) {
  let depth = 0;
  for (let index = start; index < text.length; index++) {
    if (text[index] === '(') depth++;
    if (text[index] === ')' && --depth === 0) return index + 1;
  }
  return text.length;
}

const tokenReferences = (text) =>
  [...text.matchAll(TOKEN_REFERENCE)].map(({ 0: value, 1: layer, index }) => ({
    rule: layer === 'core' ? 'CORE_TOKEN' : 'PRIMITIVE_TOKEN',
    value,
    index,
    message: `"${value}" is a ${layer} token. Components use semantic or component tokens.`,
  }));

const hardCodedColor = (value, index) => ({
  rule: 'HARD_CODED_COLOR',
  value,
  index,
  message: `Hard-coded color "${value}". Use a semantic or component token.`,
});

function quantityFinding(value, amount, unit, index) {
  if (Number(amount) === 0) return [];
  if (DURATION_UNIT.test(unit)) {
    return [
      {
        rule: 'HARD_CODED_DURATION',
        value,
        index,
        message: `Hard-coded duration "${value}". Use a semantic or component token.`,
      },
    ];
  }
  const allowed = unit === '%' ? ALLOWED_PERCENTAGES.has(Math.abs(Number(amount))) : !LENGTH_UNIT.test(unit);
  if (allowed) return [];
  return [
    {
      rule: 'HARD_CODED_DIMENSION',
      value,
      index,
      message: `Hard-coded dimension "${value}". Use a semantic or component token.`,
    },
  ];
}

/**
 * Finds the literals and token references a component style must not contain.
 * `index` in each finding is an offset in `source`.
 */
export function checkValue(source, { property, forcedColors = false, visuallyHidden = false, keywords = true }) {
  let text = blankOpaque(source);
  const findings = tokenReferences(text);

  // The name of a custom property is not a literal, but the fallback of `var()` is.
  text = text.replace(/--[\w-]+/g, blank);

  for (const { index } of text.matchAll(COLOR_FUNCTION)) {
    const end = closingParenthesis(text, index);
    findings.push(hardCodedColor(source.slice(index, end), index));
    text = text.slice(0, index) + blank(text.slice(index, end)) + text.slice(end);
  }
  for (const { 0: value, index } of text.matchAll(HEX_COLOR)) findings.push(hardCodedColor(value, index));

  if (keywords) {
    for (const { 0: value, index } of text.matchAll(KEYWORD)) {
      const name = value.toLowerCase();
      if (NAMED_COLORS.has(name) || (SYSTEM_COLORS.has(name) && !forcedColors)) {
        findings.push(hardCodedColor(value, index));
      }
    }
  }

  const isVisuallyHiddenBox = visuallyHidden && VISUALLY_HIDDEN_BOX[property] === text.trim();
  if (!isVisuallyHiddenBox) {
    for (const { 0: value, 1: amount, 2: unit, index } of text.matchAll(QUANTITY)) {
      findings.push(...quantityFinding(value, amount, unit, index));
    }
  }
  if (FONT_WEIGHT_PROPERTY.test(property)) {
    for (const { 0: value, index } of text.matchAll(PLAIN_NUMBER)) {
      findings.push({
        rule: 'HARD_CODED_FONT_WEIGHT',
        value,
        index,
        message: `Hard-coded font weight "${value}". Use a semantic or component token.`,
      });
    }
  }
  return findings;
}

/** Finds the lengths of a media or container query that are not breakpoints. */
export function checkQuery(source) {
  return [...blankOpaque(source).matchAll(QUANTITY)]
    .filter(([value, amount, unit]) => Number(amount) !== 0 && LENGTH_UNIT.test(unit) && !BREAKPOINTS.has(value))
    .map(({ 0: value, index }) => ({
      rule: 'HARD_CODED_BREAKPOINT',
      value,
      index,
      message: `"${value}" is not a breakpoint. Use one of ${[...BREAKPOINTS].join(', ')}.`,
    }));
}
