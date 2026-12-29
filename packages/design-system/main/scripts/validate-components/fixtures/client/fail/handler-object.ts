const prevent = (event: { preventDefault: () => void }) => event.preventDefault();

export const inertProps = {
  onClickCapture: undefined,
  onAuxClick: prevent, // expect: MISSING_CLIENT_DIRECTIVE onAuxClick
};
