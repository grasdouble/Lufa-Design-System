/** Pure color helpers of the package. They run in Node, without a page. */

import { expect, test } from '@playwright/experimental-ct-react';

import {
  getContrastLevel,
  getContrastRatio,
  getSuggestedTextColor,
  hexToRgb,
  isValidHex,
  meetsWCAG,
  meetsWCAGForUI,
} from '@grasdouble/lufa_design-system';

test.describe('Accessibility utilities', () => {
  test('hexToRgb reads six digits in any case, with or without the hash', () => {
    expect(hexToRgb('#0a80FF')).toEqual({ r: 10, g: 128, b: 255 });
    expect(hexToRgb('0A80ff')).toEqual({ r: 10, g: 128, b: 255 });
  });

  test('getContrastRatio follows the WCAG formula in both directions', () => {
    expect(getContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(getContrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(getContrastRatio('#336699', '#336699')).toBe(1);
    expect(getContrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(getContrastRatio('#ff0000', '#ffffff')).toBeCloseTo(4, 2);
  });

  test('meetsWCAG separates the greys on each side of every threshold', () => {
    const passes = (color: string, ...rest: ['AA' | 'AAA', boolean]) => meetsWCAG(color, '#ffffff', ...rest);
    expect([passes('#767676', 'AA', false), passes('#777777', 'AA', false)]).toEqual([true, false]);
    expect([passes('#949494', 'AA', true), passes('#959595', 'AA', true)]).toEqual([true, false]);
    expect([passes('#595959', 'AAA', false), passes('#5a5a5a', 'AAA', false)]).toEqual([true, false]);
    expect([passes('#767676', 'AAA', true), passes('#777777', 'AAA', true)]).toEqual([true, false]);
    expect([meetsWCAG('#767676', '#ffffff'), meetsWCAG('#777777', '#ffffff')]).toEqual([true, false]);
    expect([meetsWCAGForUI('#949494', '#ffffff'), meetsWCAGForUI('#959595', '#ffffff')]).toEqual([true, false]);
  });

  test('getContrastLevel names the best level a ratio reaches', () => {
    expect([21, 7, 6.99, 4.5, 4.49, 3, 2.99].map(getContrastLevel)).toEqual([
      'AAA (Normal Text)',
      'AAA (Normal Text)',
      'AA (Normal Text)',
      'AA (Normal Text)',
      'AA (Large Text)',
      'AA (Large Text)',
      'Fail',
    ]);
  });

  test('getSuggestedTextColor picks the readable color on light and dark backgrounds', () => {
    for (const background of ['#ffffff', '#ffe08a']) expect(getSuggestedTextColor(background)).toBe('#000000');
    for (const background of ['#000000', '#1e3a8a']) expect(getSuggestedTextColor(background)).toBe('#FFFFFF');
  });

  test('isValidHex rejects what is not a hex color', () => {
    expect(isValidHex('#A1b2C3')).toBe(true);
    for (const value of ['', 'red', 'A1b2C3', '#12345', '#1234567', '#gggggg'])
      expect(isValidHex(value), value).toBe(false);
  });

  test('getSuggestedTextColor never picks the less readable of black and white', () => {
    const worse = Array.from({ length: 256 }, (_, level) => `#${level.toString(16).padStart(2, '0').repeat(3)}`).filter(
      (background) => {
        const suggested = getSuggestedTextColor(background);
        const other = suggested === '#000000' ? '#FFFFFF' : '#000000';
        return getContrastRatio(suggested, background) < getContrastRatio(other, background);
      }
    );
    expect(worse).toEqual([]);
  });

  test('a color that cannot be read never meets WCAG', () => {
    for (const [foreground, background] of [
      ['not-a-color', '#ffffff'],
      ['#ffffff', 'rgb(0, 0, 0)'],
    ]) {
      expect(getContrastRatio(foreground, background)).toBeNaN();
      expect(meetsWCAG(foreground, background)).toBe(false);
      expect(meetsWCAGForUI(foreground, background)).toBe(false);
      expect(getContrastLevel(getContrastRatio(foreground, background))).toBe('Fail');
    }
  });

  test('hexToRgb reads the three-digit notation', () => {
    expect(hexToRgb('#0af')).toEqual({ r: 0, g: 170, b: 255 });
    expect(hexToRgb('0AF')).toEqual({ r: 0, g: 170, b: 255 });
    expect(getContrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
    for (const value of ['#0a', '#0aff', '#00aaf', '#ggg']) expect(hexToRgb(value), value).toBeNull();
  });

  test('isValidHex accepts the three-digit notation', () => {
    expect(isValidHex('#0af')).toBe(true);
  });
});
