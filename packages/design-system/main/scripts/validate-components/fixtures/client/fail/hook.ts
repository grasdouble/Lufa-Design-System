import { useId, useState } from 'react';

export const useCount = () => {
  const id = useId();
  const [count] = useState(0); // expect: MISSING_CLIENT_DIRECTIVE useState
  return `${id}-${count}`;
};
