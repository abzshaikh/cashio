import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

interface PaginationBarProps {
  count: number;
  page: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  /** Omit to hide the page-size picker. */
  onRowsPerPageChange?: (rowsPerPage: number) => void;
}

const PAGE_SIZES = [10, 25, 50];

export function PaginationBar({ count, page, rowsPerPage, onPageChange, onRowsPerPageChange }: PaginationBarProps) {
  // The empty state above already says there's nothing here.
  if (count === 0) return null;
  const first = page * rowsPerPage + 1;
  const last = Math.min(count, (page + 1) * rowsPerPage);
  const isLastPage = last >= count;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
        px: 2,
        py: 1,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="body2" color="textSecondary" role="status">
          {first}–{last} of {count}
        </Typography>
        {onRowsPerPageChange && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', display: { xs: 'none', sm: 'flex' } }}>
            <Typography id="rows-per-page-label" variant="body2" color="textSecondary">
              Rows per page
            </Typography>
            <TextField
              select
              size="small"
              value={rowsPerPage}
              onChange={(event) => onRowsPerPageChange(Number(event.target.value))}
              slotProps={{ select: { SelectDisplayProps: { 'aria-labelledby': 'rows-per-page-label' } } }}
              sx={{ width: 72 }}
            >
              {PAGE_SIZES.map((size) => (
                <MenuItem key={size} value={size}>
                  {size}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        )}
      </Stack>
      <Stack direction="row" spacing={1}>
        <Button variant="outlined" size="small" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <Button variant="outlined" size="small" disabled={isLastPage} onClick={() => onPageChange(page + 1)}>
          Next
        </Button>
      </Stack>
    </Box>
  );
}
