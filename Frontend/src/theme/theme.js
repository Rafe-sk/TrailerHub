import { createTheme } from '@mui/material/styles';

const colors = {
  dark: {
    background: { default: '#101014', paper: '#1C1C24' },
    primary: { main: '#F5B942', contrastText: '#17171C' },
    text: { primary: '#F5F5F5', secondary: '#9CA3AF' },
    divider: '#2D2D35',
  },
  light: {
    background: { default: '#F7F7F9', paper: '#FFFFFF' },
    primary: { main: '#A66500', contrastText: '#FFFFFF' },
    text: { primary: '#17171C', secondary: '#606570' },
    divider: '#E2E2E8',
  },
};

export function createTrailerTheme(mode) {
  return createTheme({
    palette: { mode, ...colors[mode] },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Inter Variable", Inter, system-ui, sans-serif',
      h1: { fontFamily: '"Outfit Variable", Outfit, system-ui, sans-serif', fontWeight: 650 },
      h2: { fontFamily: '"Outfit Variable", Outfit, system-ui, sans-serif', fontWeight: 600 },
      h3: { fontFamily: '"Outfit Variable", Outfit, system-ui, sans-serif', fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 650 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 44 } } },
      MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
      MuiPaginationItem: { styleOverrides: { root: { minWidth: 44, height: 44, margin: 0 } } },
      MuiCssBaseline: {
        styleOverrides: theme => ({
          html: { colorScheme: mode },
          ':root': {
            '--surface': theme.palette.background.paper,
            '--page': theme.palette.background.default,
            '--ink': theme.palette.text.primary,
            '--muted': theme.palette.text.secondary,
            '--accent': theme.palette.primary.main,
            '--accent-text': mode === 'light' ? '#915700' : theme.palette.primary.main,
            '--line': theme.palette.divider,
          },
        }),
      },
    },
  });
}
