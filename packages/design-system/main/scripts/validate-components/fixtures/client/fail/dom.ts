import { flushSync } from 'react-dom';

export const flush = (update: () => void) => flushSync(update); // expect: MISSING_CLIENT_DIRECTIVE flushSync
