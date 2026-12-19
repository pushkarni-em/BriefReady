
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'briefready.session.v1';
const HISTORY_KEY = 'briefready.history.v1';

function readStored() {
  try {
    if (localStorage.getItem('briefready.remember') === 'false')
      return { request: '', brief: null, activeHistoryId: null };

    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { request: '', brief: null, activeHistoryId: null };

    const parsed = JSON.parse(raw);

    return {
      request: typeof parsed.request === 'string' ? parsed.request : '',
      brief: parsed.brief && typeof parsed.brief === 'object' ? parsed.brief : null,
      activeHistoryId: parsed.activeHistoryId || null
    };
  } catch {
    return { request: '', brief: null, activeHistoryId: null };
  }
}

function readHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(parsed)
      ? parsed.filter(item => item && item.id && typeof item.request === 'string' && item.brief)
      : [];
  } catch {
    return [];
  }
}

const BriefContext = createContext(null);

export function BriefProvider({ children }) {
  const [state, setState] = useState(readStored);
  const [history, setHistory] = useState(readHistory);

  useEffect(() => {
    try {
      if (localStorage.getItem('briefready.remember') === 'false') {
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      /* Storage may be unavailable. */
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      /* Storage may be unavailable. */
    }
  }, [history]);

  const setRequest = useCallback(request => {
    setState(prev => ({ ...prev, request }));
  }, []);

  const setBrief = useCallback(brief => {
    setState(prev => ({ ...prev, brief }));
  }, []);

  const addHistory = useCallback((request, brief) => {
    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: request.trim().replace(/\s+/g, ' ').slice(0, 58) || 'Untitled analysis',
      request,
      brief,
      createdAt: new Date().toISOString()
    };

    setHistory(prev =>
      [
        item,
        ...prev
      ]
        .sort(
          (a, b) =>
            Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
            new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        )
        .slice(0, 50)
    );

    setState({
      request,
      brief,
      activeHistoryId: item.id
    });
  }, []);

  const openHistory = useCallback(item => {
    setState({
      request: item.request,
      brief: item.brief,
      activeHistoryId: item.id
    });
  }, []);

  const deleteHistoryItem = useCallback(id => {
    setHistory(prev => prev.filter(item => item.id !== id));

    setState(prev =>
      prev.activeHistoryId === id
        ? { ...prev, activeHistoryId: null }
        : prev
    );
  }, []);

  const renameHistoryItem = useCallback((id, title) => {
    const cleanTitle = title.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!cleanTitle) return;

    setHistory(prev =>
      prev.map(item => item.id === id ? { ...item, title: cleanTitle } : item)
    );
  }, []);

  const togglePinHistoryItem = useCallback(id => {
    setHistory(prev =>
      prev.map(item => item.id === id ? { ...item, pinned: !item.pinned } : item)
    );
  }, []);

  const reset = useCallback(() => {
    setState({
      request: '',
      brief: null,
      activeHistoryId: null
    });
  }, []);

  const value = useMemo(
    () => ({
      request: state.request,
      brief: state.brief,
      activeHistoryId: state.activeHistoryId || null,
      setRequest,
      setBrief,
      addHistory,
      history,
      openHistory,
      deleteHistoryItem,
      renameHistoryItem,
      togglePinHistoryItem,
      reset
    }),
    [
      state,
      setRequest,
      setBrief,
      addHistory,
      history,
      openHistory,
      deleteHistoryItem,
      renameHistoryItem,
      togglePinHistoryItem,
      reset
    ]
  );

  return (
    <BriefContext.Provider value={value}>
      {children}
    </BriefContext.Provider>
  );
}

export function useBrief() {
  const context = useContext(BriefContext);

  if (!context)
    throw new Error('useBrief must be used inside BriefProvider');

  return context;
}
