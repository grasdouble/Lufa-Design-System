'use client';

import { createContext } from 'react';

/** Lets an item close its menu. The focus is back on the trigger when the function returns. */
export const DropdownMenuContext = createContext<(() => void) | null>(null);
