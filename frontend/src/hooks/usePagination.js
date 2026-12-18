import { useEffect, useState } from 'react';
import { paginate } from '../utils/pagination';

export default function usePagination(items = [], { pageSize = 10, resetKey = '', revealIndex = -1 } = {}) {
  const [selection, setSelection] = useState({ page: 1, size: pageSize, key: resetKey });
  const requestedPage = selection.key === resetKey ? selection.page : 1;
  const result = paginate(items, requestedPage, selection.size);
  const { page, pageSize: size } = result;
  useEffect(() => {
    setSelection(previous => previous.page === page && previous.key === resetKey ? previous : { ...previous, page, key: resetKey });
  }, [page, resetKey]);
  useEffect(() => {
    if (revealIndex >= 0) setSelection(previous => ({ ...previous, page: Math.floor(revealIndex / size) + 1 }));
  }, [revealIndex, size]);
  return { ...result, setPage: next => setSelection(previous => ({ ...previous, page: next, key: resetKey })), setPageSize: next => setSelection({ page: 1, size: Number(next), key: resetKey }) };
}
