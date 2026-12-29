import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { BreakdownList } from '../../components/common/BreakdownList';
import { CoinloMark } from '../../components/common/CoinloMark';
import { CurrencyText } from '../../components/common/CurrencyText';
import { Meter } from '../../components/common/Meter';
import { StatusLabel } from '../../components/common/StatusLabel';
import { usePageTitle } from '../../hooks/usePageTitle';
import { PAGE_MAX_WIDTH } from '../../theme/theme';

/*
 * What a signed-out visitor sees at "/". Everything claimed here is
 * something the app does today; the figures in the panels are made up and
 * labelled as such. Amounts are minor units, like everywhere else.
 */

const SAMPLE_ROWS = [
  { name: 'Salary', detail: 'Income', amount: 6200000 },
  { name: 'Rent', detail: 'Housing', amount: -1800000 },
  { name: 'Groceries', detail: 'Food', amount: -324000 },
  { name: 'Electricity bill', detail: 'Housing', amount: -142000 },
  { name: 'Dinner out', detail: 'Food', amount: -118000 },
];
const SAMPLE_BALANCE = SAMPLE_ROWS.reduce((sum, row) => sum + row.amount, 0);

const SAMPLE_BUDGETS = [
  { name: 'Food', spent: 442000, limit: 800000, status: 'safe', label: 'On track' },
  { name: 'Transport', spent: 285000, limit: 300000, status: 'nearLimit', label: 'Near limit' },
  { name: 'Shopping', spent: 610000, limit: 500000, status: 'over', label: 'Over budget' },
] as const;

const SAMPLE_SPENDING = [
  { label: 'Housing', amount: 1942000 },
  { label: 'Shopping', amount: 610000 },
  { label: 'Food', amount: 442000 },
  { label: 'Transport', amount: 285000 },
];

const ALSO_INCLUDED = [
  { name: 'Savings goals', text: 'Set a target and a date, then add money towards it.' },
  { name: 'Debts', text: 'Record each payment and see what’s left to clear.' },
  { name: 'Recurring entries', text: 'Rent, salary and bills added for you when they fall due.' },
  { name: 'Subscriptions', text: 'What every service costs per month and per year.' },
  { name: 'Net worth', text: 'Accounts, property and debts in one figure.' },
  { name: 'Receipts', text: 'Photos and PDFs kept with the transaction they belong to.' },
  { name: 'Monthly and yearly summaries', text: 'One page per period, with a PDF to keep.' },
  { name: 'CSV import and export', text: 'Bring your history in, and take it with you.' },
];

const QUESTIONS = [
  {
    question: 'Does Coinlo connect to my bank?',
    answer:
      'No. You add transactions yourself or import a CSV file from your bank. Coinlo never asks for your bank login.',
  },
  {
    question: 'Can I bring in what I’ve already tracked?',
    answer:
      'Yes, for income and expenses. Upload a CSV, match its columns once, and check every row before anything is saved.',
  },
  {
    question: 'Can other people see my records?',
    answer:
      'Not other people using Coinlo. The database checks that every read and write comes from the account that owns the record. There are no ads or analytics trackers in the app.',
  },
  {
    question: 'Does it work on a phone?',
    answer: 'Yes, in the browser. Every page and form fits a phone screen, and there’s nothing to install.',
  },
];

function Section({ children, muted = false, id }: { children: ReactNode; muted?: boolean; id?: string }) {
  return (
    <Box
      component="section"
      id={id}
      sx={{
        borderTop: 1,
        borderColor: 'divider',
        bgcolor: muted ? 'background.default' : 'background.paper',
        scrollMarginTop: 64,
      }}
    >
      <Box sx={{ maxWidth: PAGE_MAX_WIDTH, mx: 'auto', px: { xs: 2, sm: 4 }, py: { xs: 6, sm: 10 } }}>{children}</Box>
    </Box>
  );
}

/** A piece of the real interface with invented figures in it. */
function Sample({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper component="figure" variant="outlined" sx={{ m: 0, borderRadius: 1.5, overflow: 'hidden' }}>
      <Box
        component="figcaption"
        sx={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 2,
          px: { xs: 2, sm: 3 },
          py: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Typography variant="h4" component="p">
          {title}
        </Typography>
        <Typography variant="caption" color="textSecondary">
          Sample figures
        </Typography>
      </Box>
      {children}
    </Paper>
  );
}

function Feature({
  heading,
  children,
  sample,
  flip = false,
}: {
  heading: string;
  children: ReactNode;
  sample: ReactNode;
  flip?: boolean;
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 3, md: 10 },
        alignItems: 'center',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
      }}
    >
      <Box sx={{ order: { md: flip ? 1 : 0 } }}>
        <Typography variant="h2" sx={{ fontSize: { xs: '1.44rem', sm: '1.728rem' } }}>
          {heading}
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 1.5, maxWidth: '52ch' }}>
          {children}
        </Typography>
      </Box>
      {sample}
    </Box>
  );
}

const CREATE_ACCOUNT = (
  <Button component={RouterLink} to="/register" variant="contained" size="large">
    Create account
  </Button>
);

export function LandingPage() {
  usePageTitle(null);

  return (
    <Box sx={{ bgcolor: 'background.paper', minHeight: '100vh' }}>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 'appBar',
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            maxWidth: PAGE_MAX_WIDTH,
            mx: 'auto',
            px: { xs: 2, sm: 4 },
            height: 64,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flex: 1 }}>
            <CoinloMark size={28} />
            <Typography variant="h3" component="span">
              Coinlo
            </Typography>
          </Stack>
          <Button component={RouterLink} to="/login" sx={{ minWidth: 48 }}>
            Sign in
          </Button>
          <Button component={RouterLink} to="/register" variant="outlined">
            Create account
          </Button>
        </Box>
      </Box>

      <Box component="main">
        <Box
          sx={{
            maxWidth: PAGE_MAX_WIDTH,
            mx: 'auto',
            px: { xs: 2, sm: 4 },
            py: { xs: 6, md: 12 },
            display: 'grid',
            gap: { xs: 6, md: 10 },
            alignItems: 'center',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 6fr) minmax(0, 5fr)' },
          }}
        >
          <Box>
            <Typography
              component="h1"
              sx={{
                fontSize: { xs: '2.488rem', md: '3.583rem' },
                fontWeight: 600,
                lineHeight: 1.1,
                letterSpacing: '-0.01em',
                textWrap: 'balance',
              }}
            >
              Know where your money went
            </Typography>
            <Typography color="textSecondary" sx={{ mt: 3, fontSize: { sm: '1.2rem' }, maxWidth: '46ch' }}>
              Coinlo is a personal budget and expense tracker. Log what you earn and spend, set limits, and see what’s
              left before the month runs out.
            </Typography>
            <Stack direction="row" useFlexGap spacing={1} sx={{ mt: 4, flexWrap: 'wrap' }}>
              {CREATE_ACCOUNT}
              <Button href="#how-it-works" variant="outlined" size="large">
                See how it works
              </Button>
            </Stack>
          </Box>

          <Sample title="This month">
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {SAMPLE_ROWS.map((row) => (
                <Box
                  component="li"
                  key={row.name}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 2,
                    px: { xs: 2, sm: 3 },
                    py: 1.5,
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  <Typography component="span">
                    {row.name}
                    <Typography component="span" variant="body2" color="textSecondary" sx={{ ml: 1 }}>
                      {row.detail}
                    </Typography>
                  </Typography>
                  <CurrencyText
                    amount={row.amount}
                    signDisplay="exceptZero"
                    sx={{ fontWeight: 500, color: row.amount > 0 ? 'success.main' : 'text.primary' }}
                  />
                </Box>
              ))}
            </Box>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                px: { xs: 2, sm: 3 },
                py: 2,
                bgcolor: 'surfaceMuted',
              }}
            >
              <Typography sx={{ fontWeight: 500 }}>Left to spend or save</Typography>
              <Typography variant="h2" component="p">
                <CurrencyText amount={SAMPLE_BALANCE} />
              </Typography>
            </Box>
          </Sample>
        </Box>

        <Section muted id="how-it-works">
          <Stack spacing={{ xs: 8, md: 12 }}>
            <Feature
              heading="Set a limit, then spend with it in view"
              sample={
                <Sample title="Budgets">
                  <Stack spacing={2.5} sx={{ p: { xs: 2, sm: 3 } }}>
                    {SAMPLE_BUDGETS.map((budget) => (
                      <Box key={budget.name}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 0.5 }}>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {budget.name}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            <CurrencyText amount={budget.spent} /> of <CurrencyText amount={budget.limit} />
                          </Typography>
                        </Box>
                        <Meter
                          value={budget.spent / budget.limit}
                          color={`status.${budget.status}`}
                          label={`${budget.name} budget used`}
                        />
                        <Box sx={{ mt: 0.5 }}>
                          <StatusLabel color={`status.${budget.status}`}>{budget.label}</StatusLabel>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                </Sample>
              }
            >
              Budget the whole month or a single category. Coinlo counts what you’ve logged against it and warns you while
              there’s still time to change course. If you have a few months of history, it suggests amounts from what you
              usually spend.
            </Feature>

            <Feature
              flip
              heading="See the big things first"
              sample={
                <Sample title="Spending by category">
                  <Box sx={{ p: { xs: 2, sm: 3 } }}>
                    <BreakdownList entries={SAMPLE_SPENDING} />
                  </Box>
                </Sample>
              }
            >
              Categories are ranked by what they cost you, with six months of income and spending alongside. Insights point
              out what changed, like a category running well above its usual or a loan payment due this week.
            </Feature>
          </Stack>
        </Section>

        <Section>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.44rem', sm: '1.728rem' } }}>
            Also in Coinlo
          </Typography>
          <Box
            component="dl"
            sx={{
              m: 0,
              mt: 4,
              display: 'grid',
              columnGap: 6,
              rowGap: 3,
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            }}
          >
            {ALSO_INCLUDED.map((item) => (
              <Box key={item.name} sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
                <Typography component="dt" sx={{ fontWeight: 500 }}>
                  {item.name}
                </Typography>
                <Typography component="dd" variant="body2" color="textSecondary" sx={{ m: 0, mt: 0.5 }}>
                  {item.text}
                </Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <Section muted>
          <Box
            sx={{
              display: 'grid',
              gap: { xs: 4, md: 10 },
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 4fr) minmax(0, 7fr)' },
            }}
          >
            <Typography variant="h2" sx={{ fontSize: { xs: '1.44rem', sm: '1.728rem' } }}>
              Before you sign up
            </Typography>
            <Stack component="dl" spacing={4} sx={{ m: 0 }}>
              {QUESTIONS.map(({ question, answer }) => (
                <Box key={question}>
                  <Typography component="dt" variant="h3">
                    {question}
                  </Typography>
                  <Typography component="dd" color="textSecondary" sx={{ m: 0, mt: 1, maxWidth: '65ch' }}>
                    {answer}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        </Section>

        <Section>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
              gap: 3,
            }}
          >
            <Box>
              <Typography variant="h2" sx={{ fontSize: { xs: '1.44rem', sm: '1.728rem' } }}>
                Start with this month
              </Typography>
              <Typography color="textSecondary" sx={{ mt: 1 }}>
                Add one account and today’s spending. That’s enough to begin.
              </Typography>
            </Box>
            {CREATE_ACCOUNT}
          </Box>
        </Section>
      </Box>

      <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Box
          sx={{
            maxWidth: PAGE_MAX_WIDTH,
            mx: 'auto',
            px: { xs: 2, sm: 4 },
            py: 3,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CoinloMark size={20} />
            <Typography variant="body2" color="textSecondary">
              Coinlo, a personal budget and expense tracker
            </Typography>
          </Stack>
          <Stack direction="row" spacing={3}>
            <Link component={RouterLink} to="/login" variant="body2" sx={{ py: 1.5 }}>
              Sign in
            </Link>
            <Link component={RouterLink} to="/register" variant="body2" sx={{ py: 1.5 }}>
              Create account
            </Link>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
