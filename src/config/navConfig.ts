import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import PieChartOutlineOutlinedIcon from '@mui/icons-material/PieChartOutlineOutlined';
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined';
import SubscriptionsOutlinedIcon from '@mui/icons-material/SubscriptionsOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import RequestQuoteOutlinedIcon from '@mui/icons-material/RequestQuoteOutlined';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import type { NavGroup, NavItem } from '../types/nav';

/**
 * Primary navigation, grouped by what someone came to do: see where things
 * stand, plan ahead, look back, or find a record.
 */
export const navGroups: NavGroup[] = [
  {
    items: [
      { label: 'Dashboard', path: '/', icon: DashboardOutlinedIcon },
      { label: 'Transactions', path: '/transactions', icon: ReceiptLongOutlinedIcon },
      { label: 'Accounts', path: '/accounts', icon: AccountBalanceWalletOutlinedIcon },
      { label: 'Net worth', path: '/net-worth', icon: TrendingUpOutlinedIcon },
    ],
  },
  {
    label: 'Plan',
    items: [
      { label: 'Budgets', path: '/budgets', icon: PieChartOutlineOutlinedIcon },
      { label: 'Goals', path: '/goals', icon: FlagOutlinedIcon },
      { label: 'Debts', path: '/debts', icon: RequestQuoteOutlinedIcon },
      { label: 'Recurring', path: '/recurring', icon: AutorenewOutlinedIcon },
      { label: 'Subscriptions', path: '/subscriptions', icon: SubscriptionsOutlinedIcon },
    ],
  },
  {
    label: 'Review',
    items: [
      { label: 'Insights', path: '/insights', icon: InsightsOutlinedIcon },
      { label: 'Reports', path: '/reports', icon: AssessmentOutlinedIcon },
      { label: 'Monthly summary', path: '/monthly-summary', icon: CalendarMonthOutlinedIcon },
      { label: 'Yearly summary', path: '/yearly-summary', icon: EventNoteOutlinedIcon },
    ],
  },
  {
    label: 'Records',
    items: [
      { label: 'Receipts', path: '/receipts', icon: ReceiptOutlinedIcon },
      { label: 'Audit log', path: '/audit-log', icon: HistoryOutlinedIcon },
    ],
  },
];

/** Sits on its own at the foot of the sidebar. */
export const settingsNavItem: NavItem = { label: 'Settings', path: '/settings', icon: SettingsOutlinedIcon };

const allNavItems: NavItem[] = [...navGroups.flatMap((group) => group.items), settingsNavItem];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
}

/** The page name for a route, for the browser tab. */
export function getPageLabel(pathname: string): string | null {
  // Reached from Transactions rather than the sidebar.
  if (pathname.startsWith('/import')) return 'Import transactions';
  return allNavItems.find((item) => isNavItemActive(item, pathname))?.label ?? null;
}
