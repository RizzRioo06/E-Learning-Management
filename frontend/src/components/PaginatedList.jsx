import usePagination from '../hooks/usePagination';
import Pagination from './Pagination';

export default function PaginatedList({ items = [], pageSize = 5, resetKey = '', revealIndex = -1, label = 'items', emptyMessage, children }) {
  const pagination = usePagination(items, { pageSize, resetKey, revealIndex });
  return <>{!pagination.total && emptyMessage && <p className="text-muted py-3">{emptyMessage}</p>}{pagination.items.map((item, index) => children(item, pagination.start - 1 + index))}<Pagination pagination={pagination} label={label} sizes={pageSize === 6 ? [6, 12, 24] : [5, 10, 25, 50]}/></>;
}
