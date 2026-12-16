// Organism: reusable table with sorting, pagination, loading/empty/error states.
// Rows turn into stacked cards on small screens (see .table--stack in CSS).
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Pagination, EmptyState, ErrorState, SkeletonTable } from '../ui/index.js';

/**
 * columns: [{ key, header, render?(row), sortable?, sortValue?(row), align?, hideLabel? }]
 */
export function DataTable({
  columns, rows, keyField = 'id', pageSize = 10, loading, error, onRetry,
  emptyTitle = 'No records found', emptyMessage, emptyIcon, caption, initialSort,
}) {
  const [sort, setSort] = useState(initialSort || { key: null, dir: 'asc' });
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    if (!sort.key) return rows;
    const column = columns.find((c) => c.key === sort.key);
    const getValue = column?.sortValue || ((row) => row[sort.key]);
    return [...rows].sort((a, b) => {
      const va = getValue(a);
      const vb = getValue(b);
      const result = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va ?? '').localeCompare(String(vb ?? ''));
      return sort.dir === 'asc' ? result : -result;
    });
  }, [rows, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    setSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
    setPage(1);
  };

  if (loading) return <SkeletonTable />;
  if (error) return <div className="card"><ErrorState message={error.message || String(error)} onRetry={onRetry} /></div>;
  if (!rows.length) return <div className="card"><EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} /></div>;

  return (
    <>
      <div className="table-wrap">
        <table className="table table--stack">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = sort.key === col.key;
                const SortIcon = !isSorted ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
                return (
                  <th key={col.key} scope="col" style={{ textAlign: col.align }} aria-sort={isSorted ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {col.sortable ? (
                      <button type="button" className="th-sort" onClick={() => toggleSort(col.key)}>
                        {col.header}<SortIcon aria-hidden="true" />
                      </button>
                    ) : (col.hideLabel ? <span className="sr-only">{col.header}</span> : col.header)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row[keyField]}>
                {columns.map((col) => (
                  <td key={col.key} data-label={col.hideLabel ? '' : col.header} style={{ textAlign: col.align }}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={safePage} totalPages={totalPages} total={sorted.length} pageSize={pageSize} onChange={setPage} />
    </>
  );
}
