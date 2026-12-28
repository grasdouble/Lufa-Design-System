import fs from 'node:fs';
import postcss from 'postcss';

import { checkQuery, checkValue } from './check-values.mjs';
import { createSourceLocator } from './generated-source.mjs';

const countLines = (text) => text.split('\n').length - 1;

function isInForcedColors(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    const isActive = parent.name === 'media' && /\(\s*forced-colors\s*:\s*active\s*\)/i.test(parent.params);
    // `not`, `or` and a comma also match users without forced colors.
    if (isActive && !/\bnot\b|\bor\b|,/i.test(parent.params)) return true;
  }
  return false;
}

function isVisuallyHidden(rule) {
  const has = (property, pattern) =>
    rule.nodes?.some((node) => node.type === 'decl' && node.prop === property && pattern.test(node.value));
  return (
    has('position', /^absolute$/) &&
    has('overflow', /^(?:hidden|clip)$/) &&
    (has('clip', /^rect\(0(?:px)?(?:,?\s*0(?:px)?){3}\)$/) || has('clip-path', /^inset\((?:50|100)%\)$/))
  );
}

/** Checks a stylesheet. Findings in a generated one point to its `.utilities.config.cjs`. */
export function checkStylesheet(file) {
  const root = postcss.parse(fs.readFileSync(file, 'utf8'), { from: file });
  const locateSource = createSourceLocator(file);
  const findings = [];

  root.walkDecls((declaration) => {
    const { prop, raws, source } = declaration;
    const value = raws.value?.raw ?? declaration.value;
    const text = `${prop}${raws.between}${value}`;
    const context = {
      property: prop,
      forcedColors: isInForcedColors(declaration),
      visuallyHidden: isVisuallyHidden(declaration.parent),
    };
    const offset = text.length - value.length;
    const inName = checkValue(prop, { ...context, keywords: false });
    const inValue = checkValue(value, context).map((finding) => ({ ...finding, index: finding.index + offset }));

    for (const { index, ...finding } of [...inName, ...inValue]) {
      const location = locateSource(declaration, finding.value) ?? {
        file,
        line: source.start.line + countLines(text.slice(0, index)),
      };
      findings.push({ ...finding, ...location, property: prop });
    }
  });

  root.walkAtRules(/^(?:media|container|custom-media|import)$/, ({ name, params, raws, source }) => {
    const text = raws.params?.raw ?? params;
    for (const { index, ...finding } of checkQuery(text)) {
      findings.push({
        ...finding,
        file,
        line: source.start.line + countLines(raws.afterName + text.slice(0, index)),
        property: `@${name}`,
      });
    }
  });

  return findings;
}
