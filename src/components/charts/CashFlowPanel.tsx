import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Panel } from '../common/Panel';
import { CurrencyText } from '../common/CurrencyText';
import { chartAxisProps } from '../../config/chartColors';
import { formatCurrency, formatCurrencyCompact } from '../../utils/formatCurrency';

export interface CashFlowPoint {
  label: string;
  income: number;
  expense: number;
}

interface CashFlowPanelProps {
  title: string;
  description?: string;
  data: CashFlowPoint[];
  currency?: string;
}

/** Income against spending per month, as bars or as the table behind them. */
export function CashFlowPanel({ title, description, data, currency }: CashFlowPanelProps) {
  const theme = useTheme();
  const [asTable, setAsTable] = useState(false);
  const { series } = theme.palette;
  const hasData = data.some((point) => point.income !== 0 || point.expense !== 0);

  return (
    <Panel
      title={title}
      description={description}
      flush={asTable}
      action={
        hasData ? (
          <Button size="small" onClick={() => setAsTable((prev) => !prev)}>
            {asTable ? 'Show chart' : 'Show table'}
          </Button>
        ) : undefined
      }
    >
      {!hasData && (
        <Typography variant="body2" color="textSecondary">
          Nothing recorded in this period. Income and spending appear here as you log them.
        </Typography>
      )}

      {hasData && asTable && (
        <TableContainer role="region" aria-label={`${title}, table`} tabIndex={0}>
          <Table sx={{ '& th, & td': { whiteSpace: 'nowrap', '@media (max-width: 767.98px)': { px: 1, '&:first-of-type': { pl: 2 }, '&:last-of-type': { pr: 2 } } } }}>
            <TableHead>
              <TableRow>
                <TableCell>Month</TableCell>
                <TableCell align="right">Income</TableCell>
                <TableCell align="right">Spending</TableCell>
                <TableCell align="right">Net</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((point) => (
                <TableRow key={point.label} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  <TableCell>{point.label}</TableCell>
                  <TableCell align="right">
                    <CurrencyText amount={point.income} currency={currency} />
                  </TableCell>
                  <TableCell align="right">
                    <CurrencyText amount={point.expense} currency={currency} />
                  </TableCell>
                  <TableCell align="right">
                    <CurrencyText amount={point.income - point.expense} currency={currency} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {hasData && !asTable && (
        <>
          <Stack direction="row" spacing={3} sx={{ mb: 2 }}>
            {[
              { label: 'Income', color: series.income },
              { label: 'Spending', color: series.expense },
            ].map((entry) => (
              <Stack key={entry.label} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: 0.25, bgcolor: entry.color }} />
                <Typography variant="body2" color="textSecondary">
                  {entry.label}
                </Typography>
              </Stack>
            ))}
          </Stack>
          <Box sx={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={theme.palette.divider} vertical={false} />
                <XAxis dataKey="label" {...chartAxisProps(theme)} />
                <YAxis
                  {...chartAxisProps(theme)}
                  axisLine={false}
                  width={56}
                  tickCount={5}
                  tickFormatter={(value: number) => formatCurrencyCompact(value, currency)}
                />
                <Tooltip
                  cursor={{ fill: theme.palette.action.hover }}
                  formatter={(value, name) => [formatCurrency(Number(value), { currency }), name]}
                  contentStyle={{
                    background: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 8,
                    fontSize: 14,
                  }}
                  labelStyle={{ color: theme.palette.text.secondary }}
                  itemStyle={{ color: theme.palette.text.primary, padding: 0 }}
                />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill={series.income}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="expense"
                  name="Spending"
                  fill={series.expense}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </>
      )}
    </Panel>
  );
}
