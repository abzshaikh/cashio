import { useMemo, useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { Theme } from '@mui/material/styles';
import { LoadingState } from './LoadingState';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { PaginationBar } from './PaginationBar';
import { visuallyHidden } from '../../utils/visuallyHidden';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  /** Renders a cell's contents. Falls back to a stringified accessor value. */
  render?: (row: T) => ReactNode;
  /** Value used for sorting and as the default render when `render` is omitted. */
  accessor?: (row: T) => string | number | null | undefined;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  sortable?: boolean;
  /** The cell that names the row. With `onRowClick` it becomes the button
   * that opens the row, so the action is visible and reachable by keyboard. */
  primary?: boolean;
  /** Second, quieter line under the cell's contents. */
  secondary?: (row: T) => ReactNode;
  /** Keeps a short value (a date, an amount) on one line. */
  noWrap?: boolean;
  /** Names a column whose header is blank on screen, e.g. row actions. */
  srHeader?: string;
}

type Order = 'asc' | 'desc';

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  loadingMessage?: string;
  error?: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptySecondaryActionLabel?: string;
  onEmptySecondaryAction?: () => void;
  onRowClick?: (row: T) => void;
  /** Sort applied before anyone touches a header. */
  defaultSort?: { columnId: string; order: Order };
  /** Two-line row used below the narrow breakpoint instead of the table. */
  renderNarrowRow?: (row: T) => ReactNode;
  /** Enable built-in client-side pagination. Omit for server-driven pagination. */
  defaultRowsPerPage?: number;
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  loadingMessage,
  error = false,
  onRetry,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,
  emptySecondaryActionLabel,
  onEmptySecondaryAction,
  onRowClick,
  defaultSort,
  renderNarrowRow,
  defaultRowsPerPage = 10,
}: DataTableProps<T>) {
  const [orderBy, setOrderBy] = useState<string | null>(defaultSort?.columnId ?? null);
  const [order, setOrder] = useState<Order>(defaultSort?.order ?? 'asc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage);
  const isNarrow = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'));

  const sortedRows = useMemo(() => {
    if (!orderBy) return rows;
    const column = columns.find((c) => c.id === orderBy);
    if (!column?.accessor) return rows;
    const accessor = column.accessor;
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = accessor(a) ?? '';
      const bv = accessor(b) ?? '';
      if (av < bv) return order === 'asc' ? -1 : 1;
      if (av > bv) return order === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [rows, orderBy, order, columns]);

  // Filtering can shrink the list to fewer pages than the one being viewed.
  const lastPage = Math.max(0, Math.ceil(sortedRows.length / rowsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);

  const pagedRows = useMemo(
    () => sortedRows.slice(currentPage * rowsPerPage, currentPage * rowsPerPage + rowsPerPage),
    [sortedRows, currentPage, rowsPerPage],
  );

  const handleSort = (columnId: string) => {
    if (orderBy === columnId) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrderBy(columnId);
      setOrder('asc');
    }
  };

  if (loading) return <LoadingState message={loadingMessage} />;

  const isEmpty = rows.length === 0;
  const showNarrow = isNarrow && Boolean(renderNarrowRow);

  const renderCell = (column: DataTableColumn<T>, row: T): ReactNode => {
    const main = renderCellMain(column, row);
    const secondary = column.secondary?.(row);
    if (!secondary) return main;
    return (
      <>
        {main}
        <Box sx={{ color: 'text.secondary' }}>{secondary}</Box>
      </>
    );
  };

  const renderCellMain = (column: DataTableColumn<T>, row: T): ReactNode => {
    const content = column.render ? column.render(row) : (column.accessor?.(row) ?? '—');
    if (!column.primary) return content;
    if (!onRowClick) return <Box sx={{ fontWeight: 500 }}>{content}</Box>;
    return (
      <Link
        component="button"
        type="button"
        underline="hover"
        onClick={(event) => {
          event.stopPropagation();
          onRowClick(row);
        }}
        sx={{ font: 'inherit', fontWeight: 500, textAlign: 'left', display: 'block' }}
      >
        {content}
      </Link>
    );
  };

  return (
    <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
      {error ? (
        <ErrorState onRetry={onRetry} />
      ) : (
        <>
          {showNarrow ? (
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {pagedRows.map((row) => (
                <Box
                  component="li"
                  key={getRowId(row)}
                  sx={{ '& + &': { borderTop: 1, borderColor: 'divider' } }}
                >
                  {renderNarrowRow?.(row)}
                </Box>
              ))}
            </Box>
          ) : (
            // `relative` keeps the visually hidden header text inside the scroll
            // area; without it, that text stretches the whole page.
            <TableContainer sx={{ overflowX: 'auto', position: 'relative' }}>
              <Table>
                <TableHead>
                  <TableRow>
                    {columns.map((col) => (
                      <TableCell
                        key={col.id}
                        align={col.align ?? 'left'}
                        width={col.width}
                        sortDirection={orderBy === col.id ? order : undefined}
                      >
                        {col.sortable ? (
                          <TableSortLabel
                            active={orderBy === col.id}
                            direction={orderBy === col.id ? order : 'asc'}
                            onClick={() => handleSort(col.id)}
                          >
                            {col.header}
                          </TableSortLabel>
                        ) : (
                          col.header || <span style={visuallyHidden}>{col.srHeader ?? 'Actions'}</span>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pagedRows.map((row) => (
                    <TableRow
                      key={getRowId(row)}
                      hover={Boolean(onRowClick)}
                      onClick={() => onRowClick?.(row)}
                      sx={{
                        height: 56,
                        cursor: onRowClick ? 'pointer' : 'default',
                        '&:last-child td': { borderBottom: 0 },
                      }}
                    >
                      {columns.map((col) => (
                        <TableCell
                          key={col.id}
                          align={col.align ?? 'left'}
                          sx={col.noWrap ? { whiteSpace: 'nowrap' } : undefined}
                        >
                          {renderCell(col, row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          {isEmpty && (
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              actionLabel={emptyActionLabel}
              onAction={onEmptyAction}
              secondaryActionLabel={emptySecondaryActionLabel}
              onSecondaryAction={onEmptySecondaryAction}
            />
          )}
          <PaginationBar
            count={sortedRows.length}
            page={currentPage}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(next) => {
              setRowsPerPage(next);
              setPage(0);
            }}
          />
        </>
      )}
    </Paper>
  );
}
