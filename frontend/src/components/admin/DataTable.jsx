import usePagination from '../../hooks/usePagination';
import Pagination from '../Pagination';

export default function DataTable({ columns, data = [], onRowClick, emptyMessage = 'No data found', resetKey = '', label = 'records', pageSize = 10 }) {
  const pagination = usePagination(data, { pageSize, resetKey });
  return <div className="paginated-table">
    <div className="table-responsive"><table className="table align-middle w-100" aria-label={`${label} records`}><thead><tr>{columns.map((column, index) => <th key={column.key || index} scope="col" className={column.align === 'end' ? 'text-end' : ''}>{column.label}</th>)}</tr></thead><tbody>
      {pagination.items.map((row, index) => <tr key={row.id ?? row.adminId ?? row.enrollmentId ?? row.studentId ?? row.instructorId ?? row.courseId ?? index} className={onRowClick ? 'clickable-row' : ''} tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? event => { if (event.target === event.currentTarget && ['Enter', ' '].includes(event.key)) { event.preventDefault(); onRowClick(row); } } : undefined} onClick={onRowClick ? () => onRowClick(row) : undefined}>{columns.map((column, cell) => <td key={column.key || cell} className={column.align === 'end' ? 'text-end' : ''}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}
      {!data.length && <tr><td colSpan={columns.length} className="text-center text-secondary py-4">{emptyMessage}</td></tr>}
    </tbody></table></div>
    <Pagination pagination={pagination} label={label}/>
  </div>;
}
