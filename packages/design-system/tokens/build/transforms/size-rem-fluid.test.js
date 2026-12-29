import assert from 'node:assert/strict';
import test from 'node:test';
import StyleDictionary from 'style-dictionary';

import { sizeRemFluid } from './size-rem-fluid.js';

const convert = (value) => {
  const token = { $type: 'dimension', $value: value };
  return sizeRemFluid.filter(token) ? sizeRemFluid.transform(token) : value;
};

test('converts px to rem with a 16px base', () => {
  assert.equal(convert('16px'), '1rem');
  assert.equal(convert('1px'), '0.0625rem');
  assert.equal(convert('-2px'), '-0.125rem');
  assert.equal(convert('.5px'), '0.03125rem');
});

test('converts unitless numbers as px, zero included', () => {
  assert.equal(convert('24'), '1.5rem');
  assert.equal(convert(24), '1.5rem');
  assert.equal(convert('0'), '0rem');
  assert.equal(convert(0), '0rem');
});

test('leaves every other unit unchanged', () => {
  for (const value of ['-0.04em', '0.1em', '1.4rem', '50%', '100vw', '65ch', '20dvh']) {
    assert.equal(convert(value), value);
  }
});

test('leaves CSS functions, keywords and lists unchanged', () => {
  for (const value of ['clamp(48px, 8vw, 96px)', 'calc(100% - 16px)', 'auto', '8px 16px']) {
    assert.equal(convert(value), value);
  }
});

test('ignores tokens that are not dimensions', () => {
  assert.equal(sizeRemFluid.filter({ $type: 'fontWeight', $value: 700 }), false);
});

test('converts the value of a reference once', async () => {
  const dimension = ($value) => ({ $type: 'dimension', $value });
  const dictionary = new StyleDictionary({
    log: { verbosity: 'silent' },
    hooks: { transforms: { [sizeRemFluid.name]: sizeRemFluid } },
    tokens: {
      primitive: { gap: dimension('16px'), tracking: dimension('-0.02em') },
      core: { gap: dimension('{primitive.gap}'), tracking: dimension('{primitive.tracking}') },
      semantic: { gap: dimension('{core.gap}'), tracking: dimension('{core.tracking}') },
    },
    platforms: { json: { transforms: [sizeRemFluid.name] } },
  });
  const { tokens } = await dictionary.getPlatformTokens('json');

  for (const level of ['primitive', 'core', 'semantic']) {
    assert.equal(tokens[level].gap.$value, '1rem');
    assert.equal(tokens[level].tracking.$value, '-0.02em');
  }
});
