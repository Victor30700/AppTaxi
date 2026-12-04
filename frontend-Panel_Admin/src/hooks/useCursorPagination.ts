import { useEffect, useState } from 'react';

/**
 * Maneja una pila de cursores para paginación forward/back sobre endpoints
 * paginados por cursor, reiniciando automáticamente cuando cambia filterKey.
 */
export function useCursorPagination(filterKey: string, defaultLimit = 25) {
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [limit, setLimit] = useState<number>(defaultLimit);

  useEffect(() => {
    setCursorHistory([]);
  }, [filterKey]);

  const currentCursor =
    cursorHistory.length > 0
      ? cursorHistory[cursorHistory.length - 1]
      : undefined;

  const goToNext = (nextCursor: string | null | undefined) => {
    if (!nextCursor) return;
    setCursorHistory((prev) => [...prev, nextCursor]);
  };

  const goToPrev = () => {
    setCursorHistory((prev) => prev.slice(0, -1));
  };

  const changeLimit = (nextLimit: number) => {
    setLimit(nextLimit);
    setCursorHistory([]);
  };

  return {
    cursor: currentCursor,
    limit,
    pageNumber: cursorHistory.length + 1,
    goToNext,
    goToPrev,
    changeLimit,
  };
}
