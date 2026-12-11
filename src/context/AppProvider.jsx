import { createContext, useContext, useEffect, useReducer } from 'react';
import { appReducer, initialState } from './app-reducer.js';
import { readTab, withTab } from './url-state.js';

const AppStateContext = createContext(null);
const AppDispatchContext = createContext(null);

const fromUrl = (state) => ({
  ...state,
  activeTab: readTab(window.location.search),
});

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState, fromUrl);

  // DOM sync only; the reducer itself stays free of side effects.
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  // State -> URL: a new history entry per tab change, none when they match.
  useEffect(() => {
    if (readTab(window.location.search) === state.activeTab) return;
    window.history.pushState(
      null,
      '',
      withTab(window.location.search, state.activeTab)
    );
  }, [state.activeTab]);

  // URL -> state: back / forward switch tabs.
  useEffect(() => {
    const onPopState = () =>
      dispatch({ type: 'SET_TAB', tab: readTab(window.location.search) });
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const state = useContext(AppStateContext);
  if (state === null) throw new Error('useAppState needs <AppProvider>');
  return state;
}

export function useAppDispatch() {
  const dispatch = useContext(AppDispatchContext);
  if (dispatch === null) throw new Error('useAppDispatch needs <AppProvider>');
  return dispatch;
}
