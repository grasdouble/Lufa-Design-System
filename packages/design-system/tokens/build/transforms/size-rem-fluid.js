const BASE_FONT_SIZE = 16;

/** A single px or unitless number. A unitless number counts as px. */
const PX_VALUE = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:px)?$/;

/**
 * Converts px dimensions to rem, with a 16px base: "16px" → "1rem".
 *
 * Any other value stays unchanged:
 * - a relative unit keeps its meaning ("-0.04em" follows the font size of the element)
 * - a CSS function such as clamp() is already in its final format
 * - a resolved reference is already in rem, and dividing it again would give a wrong size
 */
export const sizeRemFluid = {
  type: 'value',
  name: 'size/rem/fluid',
  transitive: true,
  filter: (token) => (token.$type ?? token.type) === 'dimension',
  transform: (token) => {
    const value = token.$value ?? token.value;
    const px = PX_VALUE.exec(value)?.[1];
    return px === undefined ? value : `${Number(px) / BASE_FONT_SIZE}rem`;
  },
};
