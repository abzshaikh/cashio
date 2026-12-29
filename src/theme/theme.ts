import { createTheme, type PaletteMode, type ThemeOptions } from '@mui/material/styles';
// Types only: lets the date fields below be themed alongside every other field.
import type {} from '@mui/x-date-pickers/themeAugmentation';

/**
 * Coinlo's design tokens. `.ux-profile.md` at the repo root records the
 * decisions behind them (Stripe-like balance, deep green accent, WCAG AA);
 * this file is where they become values. Three rules to keep when editing:
 *
 * - Green is the one interactive colour. Income reuses it with a plus sign;
 *   spending is plain ink. Red is reserved for errors, destructive actions
 *   and "over".
 * - Raised surfaces get a hairline border first, then at most a faint shadow.
 * - Three weights only: 400, 500, 600.
 */
interface StatusPalette {
  safe: string;
  warning: string;
  nearLimit: string;
  over: string;
}
/** Chart series. Checked for colour-blind separation and 3:1 contrast on
 * each mode's surface, so change the two as a pair. */
interface SeriesPalette {
  income: string;
  expense: string;
}

declare module '@mui/material/styles' {
  interface Palette {
    status: StatusPalette;
    series: SeriesPalette;
    /** One quiet step off `background.paper`: table headers, meter tracks. */
    surfaceMuted: string;
  }
  interface PaletteOptions {
    status?: StatusPalette;
    series?: SeriesPalette;
    surfaceMuted?: string;
  }
}

export const FONT_FAMILY =
  '"Host Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

/** Widest the main content column gets. Applied to page content only, never
 * to the shell, sidebar or header. */
export const PAGE_MAX_WIDTH = 1280;

/** Phones and any touch device: controls grow to the 44px touch floor. */
export const TOUCH = '@media (pointer: coarse), (max-width: 767.98px)';

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_IN = 'cubic-bezier(0.7, 0, 0.84, 0)';

function buildPalette(mode: PaletteMode): ThemeOptions['palette'] {
  if (mode === 'light') {
    return {
      mode,
      primary: { main: '#0b5d44', dark: '#084733', light: '#2c7d62', contrastText: '#ffffff' },
      secondary: { main: '#53625b', contrastText: '#ffffff' },
      success: { main: '#0b7a54', contrastText: '#ffffff' },
      warning: { main: '#a15c07', contrastText: '#ffffff' },
      error: { main: '#b42318', dark: '#8f1b12', contrastText: '#ffffff' },
      info: { main: '#2b5fa8', contrastText: '#ffffff' },
      background: { default: '#f5f7f6', paper: '#ffffff' },
      text: { primary: '#16221d', secondary: '#53625b', disabled: '#7d8a84' },
      divider: 'rgba(22, 34, 29, 0.11)',
      action: {
        hover: 'rgba(22, 34, 29, 0.045)',
        selected: 'rgba(11, 93, 68, 0.09)',
        focus: 'rgba(11, 93, 68, 0.12)',
        disabled: '#7d8a84',
        disabledBackground: 'rgba(22, 34, 29, 0.08)',
      },
      surfaceMuted: '#f1f4f2',
      status: { safe: '#0b7a54', warning: '#b7791f', nearLimit: '#c2500b', over: '#b42318' },
      series: { income: '#0b7a54', expense: '#c77b30' },
    };
  }
  return {
    mode,
    primary: { main: '#6fd3a8', dark: '#55bd90', light: '#93e2c0', contrastText: '#06231a' },
    secondary: { main: '#9dada5', contrastText: '#0c1210' },
    success: { main: '#6fd3a8', contrastText: '#06231a' },
    warning: { main: '#e3b05c', contrastText: '#2a1c03' },
    error: { main: '#f28b80', dark: '#e2695c', contrastText: '#330a06' },
    info: { main: '#8fb8ee', contrastText: '#071a33' },
    background: { default: '#0c1210', paper: '#131b18' },
    text: { primary: '#e6ede9', secondary: '#9dada5', disabled: '#6d7b74' },
    divider: 'rgba(230, 237, 233, 0.13)',
    action: {
      hover: 'rgba(230, 237, 233, 0.06)',
      selected: 'rgba(111, 211, 168, 0.14)',
      focus: 'rgba(111, 211, 168, 0.18)',
      disabled: '#6d7b74',
      disabledBackground: 'rgba(230, 237, 233, 0.1)',
    },
    surfaceMuted: '#1a2420',
    status: { safe: '#4fb78b', warning: '#d9a441', nearLimit: '#e58a4a', over: '#ef7568' },
    series: { income: '#23805d', expense: '#cc8b48' },
  };
}

export function createAppTheme(mode: PaletteMode) {
  const isLight = mode === 'light';
  const edgeLight = isLight ? 'none' : 'inset 0 1px 0 rgba(255, 255, 255, 0.05)';
  const floatingShadow = isLight ? '0 4px 16px rgba(16, 28, 23, 0.07)' : edgeLight;
  const overlayShadow = isLight ? '0 8px 28px rgba(16, 28, 23, 0.078)' : edgeLight;

  return createTheme({
    palette: buildPalette(mode),
    shape: { borderRadius: 8 },
    // narrow / medium / wide. `sm` is where phone chrome ends, `md` is where
    // pages may go multi-column.
    breakpoints: { values: { xs: 0, sm: 768, md: 1200, lg: 1536, xl: 1920 } },
    transitions: {
      duration: {
        shortest: 100,
        shorter: 150,
        short: 200,
        standard: 200,
        complex: 300,
        enteringScreen: 200,
        leavingScreen: 150,
      },
      easing: { easeInOut: EASE_OUT, easeOut: EASE_OUT, easeIn: EASE_IN, sharp: EASE_IN },
    },
    typography: {
      fontFamily: FONT_FAMILY,
      fontWeightLight: 400,
      fontWeightRegular: 400,
      fontWeightMedium: 500,
      fontWeightBold: 600,
      // Minor third scale from 1rem: 1.2, 1.44, 1.728, 2.074…
      h1: { fontSize: '1.728rem', fontWeight: 600, lineHeight: 1.2, letterSpacing: 0 },
      h2: { fontSize: '1.44rem', fontWeight: 600, lineHeight: 1.2, letterSpacing: 0 },
      h3: { fontSize: '1.2rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: 0 },
      h4: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: 0 },
      h5: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: 0 },
      h6: { fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: 0 },
      subtitle1: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.5, letterSpacing: 0 },
      subtitle2: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5, letterSpacing: 0 },
      body1: { fontSize: '1rem', lineHeight: 1.55, letterSpacing: 0 },
      body2: { fontSize: '0.875rem', lineHeight: 1.5, letterSpacing: 0 },
      caption: { fontSize: '0.75rem', lineHeight: 1.4, letterSpacing: 0 },
      button: {
        fontSize: '0.875rem',
        fontWeight: 500,
        lineHeight: 1.5,
        letterSpacing: 0,
        textTransform: 'none',
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: (theme) => ({
          // One focus ring for the whole app. MUI strips the native outline
          // on its own controls, so it's restored here with enough weight to
          // win over those resets.
          '*:focus-visible': {
            outline: `2px solid ${theme.palette.primary.main} !important`,
            outlineOffset: '2px',
          },
          // Fields draw their ring on the fieldset, and `main` only takes
          // focus from the skip link.
          'input:focus-visible, textarea:focus-visible, [role="combobox"]:focus-visible, .MuiPickersSectionList-root *:focus-visible, main:focus-visible, .MuiDrawer-paper:focus-visible, .MuiDialog-container:focus-visible, .MuiDialog-paper:focus-visible':
            { outline: 'none !important' },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              animationIterationCount: '1 !important',
              transitionDuration: '0.01ms !important',
              scrollBehavior: 'auto !important',
            },
          },
        }),
      },
      MuiButtonBase: { defaultProps: { disableRipple: true } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            minHeight: 40,
            paddingInline: 16,
            whiteSpace: 'nowrap',
            transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
            [TOUCH]: { minHeight: 44 },
          },
          sizeSmall: { minHeight: 36, paddingInline: 12 },
          sizeLarge: { minHeight: 48, paddingInline: 20, fontSize: '1rem' },
          text: { paddingInline: 12 },
          outlined: ({ theme }) => ({
            borderColor: theme.palette.divider,
            backgroundColor: theme.palette.background.paper,
            color: theme.palette.text.primary,
            '&:hover': {
              borderColor: theme.palette.text.disabled,
              backgroundColor: theme.palette.background.paper,
            },
          }),
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            width: 40,
            height: 40,
            borderRadius: 8,
            color: theme.palette.text.secondary,
            '&:hover': { color: theme.palette.text.primary },
            [TOUCH]: { width: 44, height: 44 },
          }),
          sizeSmall: { width: 36, height: 36, [TOUCH]: { width: 44, height: 44 } },
        },
      },
      MuiSvgIcon: { styleOverrides: { root: { fontSize: '1.25rem' } } },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: ({ theme }) => ({ borderColor: theme.palette.divider, boxShadow: edgeLight }),
        },
      },
      MuiCard: { styleOverrides: { root: { borderRadius: 12 } } },
      MuiAppBar: { styleOverrides: { root: { boxShadow: 'none' } } },
      MuiMenu: {
        styleOverrides: {
          paper: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: floatingShadow,
            borderRadius: 8,
            minWidth: 192,
          }),
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: floatingShadow,
            borderRadius: 12,
          }),
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            fontSize: '0.875rem',
            minHeight: 40,
            // Inside the row: the menu clips anything drawn outside it.
            '&:focus-visible': { outlineOffset: '-2px' },
            [TOUCH]: { minHeight: 44 },
          },
        },
      },
      MuiListItemIcon: { styleOverrides: { root: { minWidth: 32, color: 'inherit' } } },
      MuiTooltip: {
        defaultProps: { enterDelay: 200, enterNextDelay: 100 },
        styleOverrides: {
          tooltip: ({ theme }) => ({
            fontSize: '0.75rem',
            fontWeight: 500,
            lineHeight: 1.4,
            padding: '4px 8px',
            borderRadius: 4,
            backgroundColor: isLight ? theme.palette.text.primary : theme.palette.surfaceMuted,
            color: isLight ? '#ffffff' : theme.palette.text.primary,
            border: isLight ? 'none' : `1px solid ${theme.palette.divider}`,
          }),
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: ({ theme }) => ({
            borderRadius: 12,
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: overlayShadow,
          }),
        },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontSize: '1.2rem', fontWeight: 600, lineHeight: 1.25, padding: '24px 24px 8px' } },
      },
      MuiDialogContent: { styleOverrides: { root: { padding: '0 24px 16px' } } },
      MuiDialogActions: { styleOverrides: { root: { padding: '8px 24px 24px', gap: 8 } } },
      MuiDialogContentText: { styleOverrides: { root: { fontSize: '0.875rem', lineHeight: 1.5 } } },
      MuiBackdrop: {
        styleOverrides: {
          root: {
            '&:not(.MuiBackdrop-invisible)': {
              backgroundColor: isLight ? 'rgba(16, 28, 23, 0.4)' : 'rgba(0, 0, 0, 0.6)',
            },
          },
        },
      },

      // Fields: the label is a plain line of text above the box, always
      // visible, so a placeholder is only ever a format hint.
      MuiInputLabel: {
        defaultProps: { shrink: true },
        styleOverrides: {
          root: ({ theme }) => ({
            position: 'static',
            transform: 'none',
            maxWidth: '100%',
            marginBottom: 4,
            fontSize: '0.875rem',
            fontWeight: 500,
            lineHeight: 1.5,
            color: theme.palette.text.primary,
            '&.Mui-focused, &.Mui-error': { color: theme.palette.text.primary },
            '&.Mui-disabled': { color: theme.palette.text.secondary },
          }),
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: theme.palette.background.paper,
            minHeight: 40,
            fontSize: '0.875rem',
            '&.Mui-disabled': { backgroundColor: theme.palette.surfaceMuted },
            '&:hover:not(.Mui-disabled):not(.Mui-error):not(.Mui-focused) .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.palette.text.secondary,
            },
            // 16px on touch also stops iOS zooming the page on focus.
            [TOUCH]: { minHeight: 44, fontSize: '1rem' },
          }),
          input: { padding: '8px 12px', height: '1.5em' },
          multiline: { padding: 0 },
          notchedOutline: {
            top: 0,
            borderColor: isLight ? 'rgba(22, 34, 29, 0.46)' : 'rgba(230, 237, 233, 0.4)',
            '& legend': { display: 'none' },
          },
        },
      },
      MuiPickersOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: theme.palette.background.paper,
            minHeight: 40,
            padding: '0 12px',
            fontSize: '0.875rem',
            [TOUCH]: { minHeight: 44, fontSize: '1rem' },
          }),
          sectionsContainer: { padding: '8px 0' },
          notchedOutline: {
            top: 0,
            borderColor: isLight ? 'rgba(22, 34, 29, 0.46)' : 'rgba(230, 237, 233, 0.4)',
            '& legend': { display: 'none' },
          },
        },
      },
      MuiSelect: {
        styleOverrides: { select: { display: 'flex', alignItems: 'center', minHeight: '1.5em !important' } },
      },
      MuiFormHelperText: {
        styleOverrides: { root: ({ theme }) => ({
            marginInline: 0,
            marginTop: 4,
            fontSize: '0.75rem',
            lineHeight: 1.4,
            // The note under a locked field still has to be readable.
            '&.Mui-disabled': { color: theme.palette.text.secondary },
          }),
        },
      },
      MuiFormControlLabel: { styleOverrides: { label: { fontSize: '0.875rem' } } },
      MuiAutocomplete: {
        styleOverrides: {
          inputRoot: { padding: '3px 8px', '& .MuiAutocomplete-input': { padding: '4px' } },
          option: { fontSize: '0.875rem' },
          paper: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: floatingShadow,
          }),
        },
      },

      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 8, fontWeight: 500, fontSize: '0.875rem' },
          sizeSmall: { fontSize: '0.75rem' },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: '0.875rem',
            lineHeight: 1.5,
            padding: '8px 16px',
            borderColor: theme.palette.divider,
          }),
          head: ({ theme }) => ({
            fontSize: '0.875rem',
            fontWeight: 500,
            color: theme.palette.text.secondary,
            backgroundColor: theme.palette.surfaceMuted,
            whiteSpace: 'nowrap',
          }),
        },
      },
      MuiTablePagination: {
        styleOverrides: {
          root: ({ theme }) => ({ color: theme.palette.text.secondary, overflowX: 'hidden' }),
          selectLabel: { fontSize: '0.875rem' },
          displayedRows: { fontSize: '0.875rem' },
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: ({ theme }) => ({ minHeight: 44, borderBottom: `1px solid ${theme.palette.divider}` }),
          indicator: { height: 2 },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: { minHeight: 44, minWidth: 0, paddingInline: 0, marginRight: 24, fontSize: '0.875rem' },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            minHeight: 40,
            fontWeight: 500,
            color: theme.palette.text.secondary,
            borderColor: theme.palette.divider,
            '&.Mui-selected, &.Mui-selected:hover': {
              color: theme.palette.primary.main,
              backgroundColor: theme.palette.action.selected,
            },
            [TOUCH]: { minHeight: 44 },
          }),
        },
      },
      MuiAlert: {
        styleOverrides: { root: { fontSize: '0.875rem', lineHeight: 1.5, alignItems: 'center', borderRadius: 8 } },
      },
      MuiLink: { defaultProps: { underline: 'hover' }, styleOverrides: { root: { fontWeight: 500 } } },
      MuiSkeleton: { defaultProps: { animation: 'pulse' } },
      MuiStepLabel: { styleOverrides: { label: { fontSize: '0.875rem' } } },
    },
  });
}
