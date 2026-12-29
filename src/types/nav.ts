import type { SvgIconComponent } from '@mui/icons-material';

export interface NavItem {
  /** Label shown in the sidebar/drawer */
  label: string;
  /** Route path, relative to the app root */
  path: string;
  /** MUI icon component */
  icon: SvgIconComponent;
}

export interface NavGroup {
  /** Omitted for the first group, which needs no introduction. */
  label?: string;
  items: NavItem[];
}
