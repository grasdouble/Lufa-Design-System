import { OpenContext } from './context';

export const renderOpen = () => <OpenContext.Provider value />; // expect: MISSING_CLIENT_DIRECTIVE Provider
