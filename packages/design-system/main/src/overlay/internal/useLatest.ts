'use client';

import type { RefObject } from 'react';
import { useLayoutEffect, useRef } from 'react';

/** The value of the last render, for effects and listeners that must not start again when it changes. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
