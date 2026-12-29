/** A comment can come before the directive. */
'use client';

import { useState } from 'react';

export const useCount = () => useState(0)[0];
