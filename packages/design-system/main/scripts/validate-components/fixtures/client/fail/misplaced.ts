import { useRef } from 'react';

('use client');

export const useNode = () => useRef(null); // expect: MISSING_CLIENT_DIRECTIVE useRef
