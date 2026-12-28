/** Accessibility contract: adds no role or keyboard behavior. */
export const Inline = () => (
  <div
    style={{
      padding: '16px', // expect: HARD_CODED_DIMENSION 16px
      marginTop: 8, // expect: HARD_CODED_DIMENSION 8px
      marginLeft: -4, // expect: HARD_CODED_DIMENSION -4px
      color: 'red', // expect: HARD_CODED_COLOR red
      fontWeight: 700, // expect: HARD_CODED_FONT_WEIGHT 700
      background: `rgba(0, 0, 0, 0.5)`, // expect: HARD_CODED_COLOR rgba(0, 0, 0, 0.5)
      transitionDuration: '200ms', // expect: HARD_CODED_DURATION 200ms
      gap: 'var(--lufa-primitive-spacing-4)', // expect: PRIMITIVE_TOKEN --lufa-primitive-spacing-4
    }}
  />
);
