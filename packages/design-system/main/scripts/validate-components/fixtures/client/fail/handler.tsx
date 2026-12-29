export const renderClose = (close: () => void) => (
  <button type="button" onClick={() => close()} /> // expect: MISSING_CLIENT_DIRECTIVE onClick
);
