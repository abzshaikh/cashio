import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Stepper from '@mui/material/Stepper';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import LinearProgress from '@mui/material/LinearProgress';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import FormHelperText from '@mui/material/FormHelperText';
import { StatusLabel } from '../../components/common/StatusLabel';
import { pickAccountId } from '../../utils/localMemory';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { DataTable, type DataTableColumn } from '../../components/common/DataTable';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useAccounts } from '../../hooks/useAccounts';
import { useExpenseCategories } from '../../hooks/useExpenseCategories';
import { createExpenseTransaction, createIncomeTransaction } from '../../services/transactionService';
import { parseCsv } from '../../utils/csvParser';
import {
  IMPORT_COLUMNS,
  IMPORT_COLUMN_LABELS,
  REQUIRED_IMPORT_COLUMNS,
  guessColumnMapping,
  isMappingComplete,
  parseImportRow,
  summarizeImportRows,
  type ColumnMapping,
  type ImportRowResult,
} from '../../utils/csvTransactionImport';
import { formatCurrency } from '../../utils/formatCurrency';
import { toMinorUnits } from '../../utils/money';

const STEPS = ['Add your file', 'Match columns', 'Preview'];

export function ImportPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: notifyError } = useNotification();
  const { accounts } = useAccounts();
  const { categories } = useExpenseCategories();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeStep, setActiveStep] = useState(0);
  // Null until someone picks; the account used last fills in meanwhile.
  const [chosenAccountId, setChosenAccountId] = useState<string | null>(null);
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [columnNames, setColumnNames] = useState<string[]>([]);
  const [dataRows, setDataRows] = useState<string[][]>([]);
  const [mappingChecked, setMappingChecked] = useState(false);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<{ imported: number; failed: number } | null>(
    null,
  );

  const accountOptions = useMemo(
    () => (accounts ?? []).map((a) => ({ value: a.id, label: a.name })),
    [accounts],
  );

  const accountId = chosenAccountId ?? pickAccountId(null, accountOptions.map((option) => option.value));

  const results: ImportRowResult[] = useMemo(() => {
    if (dataRows.length === 0 || !isMappingComplete(mapping) || !accountId) return [];
    return dataRows.map((row, index) =>
      parseImportRow(row, index + 2, mapping, accountId, categories ?? []),
    );
  }, [dataRows, mapping, accountId, categories]);

  const summary = useMemo(() => summarizeImportRows(results), [results]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleParse = () => {
    setParseError(null);
    if (!csvText.trim()) {
      setParseError('Choose a CSV file or paste its text to continue');
      return;
    }
    const rows = parseCsv(csvText);
    if (rows.length < 2) {
      setParseError('Add a row of column names and at least one transaction under it');
      return;
    }
    const [headerRow, ...rest] = rows;
    setColumnNames(headerRow);
    setDataRows(rest);
    setMapping(guessColumnMapping(headerRow));
    setActiveStep(1);
  };

  const handleMappingChange = (key: (typeof IMPORT_COLUMNS)[number]) => (event: SelectChangeEvent) => {
    const value = event.target.value;
    setMapping((prev) => ({ ...prev, [key]: value === '' ? undefined : Number(value) }));
  };

  const handleConfirmMapping = () => {
    setMappingChecked(true);
    if (isMappingComplete(mapping)) setActiveStep(2);
  };

  const handleStartOver = () => {
    setMappingChecked(false);
    setActiveStep(0);
    setCsvText('');
    setFileName(null);
    setParseError(null);
    setColumnNames([]);
    setDataRows([]);
    setMapping({});
    setImportResult(null);
  };

  const handleImport = async () => {
    if (!user) return;
    const validRows = results.filter((r) => r.status === 'valid');
    if (validRows.length === 0) {
      notifyError('No rows are ready to import. Go back and check the columns.');
      return;
    }
    setImporting(true);
    setImportProgress(0);
    let imported = 0;
    let failed = 0;
    for (const row of validRows) {
      try {
        if (row.type === 'expense' && row.expenseInput) {
          await createExpenseTransaction(user.uid, row.expenseInput);
        } else if (row.type === 'income' && row.incomeInput) {
          await createIncomeTransaction(user.uid, row.incomeInput);
        }
        imported += 1;
      } catch {
        failed += 1;
      }
      setImportProgress((p) => p + 1);
    }
    setImporting(false);
    setImportResult({ imported, failed });
    if (imported > 0) {
      success(`Imported ${imported} transaction${imported === 1 ? '' : 's'}`);
    }
    if (failed > 0) {
      notifyError(`We couldn’t save ${failed} row${failed === 1 ? '' : 's'}. Check your connection and import ${failed === 1 ? 'it' : 'them'} again.`);
    }
  };

  const previewColumns: DataTableColumn<ImportRowResult & { __index: number }>[] = [
    {
      id: 'row',
      header: 'Row',
      accessor: (r) => r.rowNumber,
      render: (r) => r.rowNumber,
      sortable: true,
      width: 70,
    },
    {
      id: 'status',
      header: 'Status',
      render: (r) =>
        r.status === 'valid' ? (
          <StatusLabel color="success.main">Ready</StatusLabel>
        ) : (
          <StatusLabel color="error.main">Error</StatusLabel>
        ),
    },
    {
      id: 'type',
      header: 'Type',
      render: (r) => (r.status === 'valid' ? r.type : '—'),
    },
    {
      id: 'date',
      header: 'Date',
      render: (r) => (r.status === 'valid' ? r.preview.date : '—'),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      // `r.preview.amount` is a major-unit decimal parsed straight from the
      // CSV (same contract as `NewExpenseInput`/`NewIncomeInput` — see
      // csvTransactionImport.ts), so it needs converting to minor units
      // before `formatCurrency` (which now expects minor units) displays it.
      render: (r) => (r.status === 'valid' ? formatCurrency(toMinorUnits(r.preview.amount)) : '—'),
    },
    {
      id: 'category',
      header: 'Category',
      render: (r) => (r.status === 'valid' ? r.preview.category : '—'),
    },
    {
      id: 'payee',
      header: 'Merchant / Source',
      render: (r) => (r.status === 'valid' ? r.preview.payee || '—' : '—'),
    },
    {
      id: 'message',
      header: 'Notes',
      render: (r) => {
        if (r.status === 'error') return r.message;
        if (r.warnings.length === 0) return '—';
        return r.warnings.join(' ');
      },
    },
  ];

  const noAccountsYet = accounts !== null && accounts.length === 0;
  const header = (
    <PageHeader
      title="Import transactions"
      subtitle="Bring in income and expenses from a CSV file. Refunds, adjustments and transfers have to be added by hand."
    />
  );

  if (noAccountsYet) {
    return (
      <Box>
        {header}
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <EmptyState
            icon={<AccountBalanceWalletOutlinedIcon fontSize="inherit" />}
            title="Add an account first"
            description="Imported transactions need an account to belong to."
            actionLabel="Add account"
            onAction={() => navigate('/accounts')}
          />
        </Paper>
      </Box>
    );
  }

  const isPreview = activeStep === 2 && !importResult;

  return (
    <Box>
      {header}

      <Typography variant="body2" color="textSecondary" sx={{ display: { sm: 'none' }, mb: 2 }}>
        Step {activeStep + 1} of {STEPS.length}: {STEPS[activeStep]}
      </Typography>
      <Stepper activeStep={importResult ? STEPS.length : activeStep} sx={{ display: { xs: 'none', sm: 'flex' }, maxWidth: 640, mb: 4 }}>
        {STEPS.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Box sx={{ maxWidth: isPreview ? 'none' : 640 }}>
        {activeStep === 0 && (
          <Stack spacing={3}>
            <FormControl fullWidth>
              <InputLabel id="import-account-label">Import into account</InputLabel>
              <Select
                labelId="import-account-label"
                label="Import into account"
                value={accountId}
                onChange={(e) => setChosenAccountId(e.target.value)}
              >
                {accountOptions.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Box>
              <Typography variant="subtitle2" component="p" sx={{ mb: 0.5 }}>
                CSV file
              </Typography>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <Button
                  variant="outlined"
                  startIcon={<UploadFileOutlinedIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  sx={{ flexShrink: 0 }}
                >
                  {fileName ? 'Replace file' : 'Choose file'}
                </Button>
                <input ref={fileInputRef} type="file" hidden accept=".csv,text/csv" onChange={handleFileChange} />
                {fileName && (
                  <Typography variant="body2" noWrap>
                    {fileName}
                  </Typography>
                )}
              </Stack>
            </Box>

            <TextField
              label="Or paste CSV text"
              multiline
              minRows={6}
              fullWidth
              placeholder={'Date,Amount,Category,Merchant\n2026-03-15,-450,Food,Cafe Coffee Day'}
              helperText={
                parseError ?? 'The first row names the columns. Negative amounts are expenses, positive ones are income.'
              }
              error={Boolean(parseError)}
              value={fileName ? '' : csvText}
              onChange={(e) => {
                setFileName(null);
                setParseError(null);
                setCsvText(e.target.value);
              }}
            />

            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => navigate('/transactions')}>
                Cancel
              </Button>
              <Button variant="contained" onClick={handleParse}>
                Continue to columns
              </Button>
            </Stack>
          </Stack>
        )}

        {activeStep === 1 && (
          <Stack spacing={3}>
            <Typography variant="body2" color="textSecondary">
              Match each detail to a column in your file. Date and amount are required.
            </Typography>
            <Stack spacing={2.5}>
              {IMPORT_COLUMNS.map((key) => {
                const isRequired = REQUIRED_IMPORT_COLUMNS.includes(key);
                const isMissing = mappingChecked && isRequired && mapping[key] === undefined;
                const label = `${IMPORT_COLUMN_LABELS[key]}${isRequired ? '' : ' (optional)'}`;
                return (
                  <FormControl key={key} fullWidth error={isMissing}>
                    <InputLabel id={`mapping-${key}-label`}>{label}</InputLabel>
                    <Select
                      labelId={`mapping-${key}-label`}
                      label={label}
                      displayEmpty
                      value={mapping[key] !== undefined ? String(mapping[key]) : ''}
                      onChange={handleMappingChange(key)}
                    >
                      <MenuItem value="">Not in this file</MenuItem>
                      {columnNames.map((h, index) => (
                        <MenuItem key={index} value={String(index)}>
                          {h || `Column ${index + 1}`}
                        </MenuItem>
                      ))}
                    </Select>
                    {isMissing && (
                      <FormHelperText>
                        Choose the column that holds the {IMPORT_COLUMN_LABELS[key].toLowerCase()}
                      </FormHelperText>
                    )}
                  </FormControl>
                );
              })}
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => setActiveStep(0)}>
                Go back
              </Button>
              <Button variant="contained" onClick={handleConfirmMapping}>
                Continue to preview
              </Button>
            </Stack>
          </Stack>
        )}

        {isPreview && (
          <Stack spacing={3}>
            <Alert severity={summary.errorCount > 0 ? 'warning' : 'info'}>
              {summary.validCount} of {summary.total} row{summary.total === 1 ? '' : 's'} ready to
              import.
              {summary.errorCount > 0 &&
                ` ${summary.errorCount} row${summary.errorCount === 1 ? '' : 's'} will be skipped because of errors.`}
              {summary.warningCount > 0 &&
                ` ${summary.warningCount} row${summary.warningCount === 1 ? ' has a warning and' : 's have warnings and'} will still be imported.`}
            </Alert>

            <DataTable
              columns={previewColumns}
              rows={results.map((r, i) => ({ ...r, __index: i }))}
              getRowId={(r) => String(r.__index)}
              defaultRowsPerPage={10}
            />

            {importing && (
              <Box role="status">
                <LinearProgress
                  variant="determinate"
                  aria-label="Import progress"
                  value={(importProgress / Math.max(summary.validCount, 1)) * 100}
                />
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                  Importing {importProgress} of {summary.validCount}
                </Typography>
              </Box>
            )}

            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => setActiveStep(1)} disabled={importing}>
                Go back
              </Button>
              <Button variant="contained" loading={importing} onClick={handleImport}>
                Import {summary.validCount} transaction{summary.validCount === 1 ? '' : 's'}
              </Button>
            </Stack>
          </Stack>
        )}

        {activeStep === 2 && importResult && (
          <Box>
            <Typography variant="h2">Import complete</Typography>
            <Typography color="textSecondary" sx={{ mt: 1 }}>
              {importResult.imported} transaction{importResult.imported === 1 ? '' : 's'} imported
              {importResult.failed > 0
                ? `. ${importResult.failed} couldn’t be saved. Check your connection and import those rows again.`
                : '.'}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
              <Button variant="outlined" onClick={handleStartOver}>
                Import another file
              </Button>
              <Button variant="contained" onClick={() => navigate('/transactions')}>
                View transactions
              </Button>
            </Stack>
          </Box>
        )}
      </Box>
    </Box>
  );
}
