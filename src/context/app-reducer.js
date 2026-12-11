import { EVIDENCE } from '../data/evidence.js';

export const initialState = {
  theme: 'dark',
  activeTab: 'evidence',
  activeRoom: 'appeal-hub',
  evidenceList: EVIDENCE,
  filterTag: '',
  currentPage: 1,
  pageSize: 6,
  messages: [],
  reelFilters: { player: '', stage: '' },
};

// Pure: no I/O, no DOM, no mutation; unknown actions return the same object.
export function appReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_THEME':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'SET_TAB':
      return { ...state, activeTab: action.tab };
    case 'SET_REEL_FILTER':
      return {
        ...state,
        reelFilters: { ...state.reelFilters, [action.key]: action.value },
      };
    case 'SET_REEL_FILTERS':
      return { ...state, reelFilters: action.filters };
    case 'SET_PAGE':
      return { ...state, currentPage: action.page };
    case 'SET_FILTER':
      return { ...state, filterTag: action.tag, currentPage: 1 };
    case 'SET_ROOM':
      return { ...state, activeRoom: action.roomId, messages: [] };
    case 'SET_MESSAGES':
      return { ...state, messages: action.messages };
    case 'APPEND_MESSAGE':
      // Optimistic echo and the stream event can deliver the same _id twice.
      if (state.messages.some((m) => m._id === action.payload._id)) {
        return state;
      }
      return { ...state, messages: [...state.messages, action.payload] };
    default:
      return state;
  }
}
