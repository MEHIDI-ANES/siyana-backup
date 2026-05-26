/* =============================================================================
 *  PureLightTheme.ts — Siyana CMMS retheme (BizLink-inspired)
 *  Drop-in replacement for: frontend/src/theme/schemes/PureLightTheme.ts
 *
 *  • Preserves the full MUI theme contract (palette, sidebar, header, custom
 *    `colors` keys, breakpoints, all component overrides). Nothing in the
 *    component code or HTML structure needs to change.
 *  • Swaps the brand red for a calm monochrome system: ink-black primary
 *    on warm cream / off-white surfaces, with muted semantic colors.
 *  • Switches typography to General Sans (Fontshare) with Inter fallback.
 *
 *  Font hosting — add ONE line to public/index.html <head>:
 *    <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600,700&display=swap" rel="stylesheet" />
 * ============================================================================= */

import { alpha, createTheme, lighten, darken } from '@mui/material';
import '@mui/lab/themeAugmentation';
import { customColors } from '../../config';
import i18n from 'src/i18n/i18n';

/* ── Brand tokens ─────────────────────────────────────────────────────────── */
const themeColors = {
  primary: '#1F1F1F',     // ink-black — CTAs, active states, headings
  secondary: '#3D3D3D',   // soft ink — secondary surfaces / hover ink
  success: '#4A7A4A',     // muted forest
  warning: '#B9803D',     // muted amber
  error:   '#C25450',     // muted brick
  info:    '#5B7CA8',     // muted steel blue
  black:   '#1F1F1F',
  white:   '#FFFFFF',
  primaryAlt: '#1F1F1F',
  ...customColors
};

/* Warm cream + off-white surface family — matches the BizLink stat strip */
const surface = {
  bodyBg:   '#F4F4F4',   // page background (replaces #F2F2F2)
  warm:     '#F6F7ED',   // cream — used for stat strip / accents
  card:     '#FFFFFF',   // card / sidebar / table
  subtle:   '#FAFAF8',   // alt row, input plate
  border:   '#E6E6E6',   // hairline border
  borderSoft: '#EDEDED'  // row divider
};

const colors = {
  gradients: {
    // Monochrome gradients only — no candy gradients in the new palette.
    blue1:   'linear-gradient(135deg, #2A2A2A 0%, #1F1F1F 100%)',
    blue2:   'linear-gradient(135deg, #5B7CA8 0%, #3E5A80 100%)',
    blue3:   'linear-gradient(127deg, #1F1F1F 0%, #3D3D3D 100%)',
    blue4:   'linear-gradient(-20deg, #2A2A2A 0%, #1F1F1F 100%)',
    blue5:   'linear-gradient(135deg, #5B7CA8 10%, #3E5A80 100%)',
    orange1: 'linear-gradient(135deg, #B9803D 0%, #8E5F2A 100%)',
    orange2: 'linear-gradient(135deg, #C9A171 0%, #B9803D 100%)',
    orange3: 'linear-gradient(120deg, #E8D6B3 0%, #B9803D 100%)',
    purple1: 'linear-gradient(135deg, #6B6B6B 0%, #1F1F1F 100%)',
    purple3: 'linear-gradient(135deg, #5A5A5A 0%, #2A2A2A 100%)',
    pink1:   'linear-gradient(135deg, #F4DFDD 0%, #C25450 100%)',
    pink2:   'linear-gradient(135deg, #C25450 0%, #8E3D3A 100%)',
    green1:  'linear-gradient(135deg, #E8EFE2 0%, #4A7A4A 100%)',
    green2:  'linear-gradient(to bottom, #4A7A4A, #6E9B6E)',
    black1:  'linear-gradient(100.66deg, #3D3D3D 6.56%, #1F1F1F 93.57%)',
    black2:  'linear-gradient(60deg, #2A2A2A 0%, #1F1F1F 100%)'
  },
  shadows: {
    // Soft, low-contrast — replaces the saturated coloured glows.
    success: '0 1px 2px rgba(74,122,74,0.18), 0 6px 16px -8px rgba(74,122,74,0.20)',
    error:   '0 1px 2px rgba(194,84,80,0.18), 0 6px 16px -8px rgba(194,84,80,0.20)',
    info:    '0 1px 2px rgba(91,124,168,0.18), 0 6px 16px -8px rgba(91,124,168,0.20)',
    primary: '0 1px 2px rgba(31,31,31,0.18), 0 6px 16px -8px rgba(31,31,31,0.22)',
    warning: '0 1px 2px rgba(185,128,61,0.18), 0 6px 16px -8px rgba(185,128,61,0.20)',
    card:    '0 1px 0 rgba(0,0,0,0.02), 0 6px 16px -8px rgba(15,15,15,0.08)',
    cardSm:  '0 1px 0 rgba(0,0,0,0.02), 0 1px 2px rgba(15,15,15,0.04)',
    cardLg:  '0 24px 60px -20px rgba(15,15,15,0.18), 0 6px 16px -8px rgba(15,15,15,0.08)'
  },
  layout: {
    general: {
      bodyBg: surface.bodyBg
    },
    sidebar: {
      background: surface.card,
      textColor: themeColors.primary,
      dividerBg: surface.border,
      menuItemColor: '#3D3D3D',
      menuItemColorActive: themeColors.primary,
      menuItemBg: 'transparent',
      menuItemBgActive: '#EFEEE5',           // warm cream active fill (matches primary.lighter)
      menuItemIconColor: '#5A5A5A',
      menuItemIconColorActive: themeColors.primary,
      menuItemHeadingColor: '#7A7A7A'
    }
  },
  alpha: {
    white: {
      5:   alpha(themeColors.white, 0.02),
      10:  alpha(themeColors.white, 0.1),
      30:  alpha(themeColors.white, 0.3),
      50:  alpha(themeColors.white, 0.5),
      70:  alpha(themeColors.white, 0.7),
      100: themeColors.white
    },
    trueWhite: {
      5:   alpha(themeColors.white, 0.02),
      10:  alpha(themeColors.white, 0.1),
      30:  alpha(themeColors.white, 0.3),
      50:  alpha(themeColors.white, 0.5),
      70:  alpha(themeColors.white, 0.7),
      100: themeColors.white
    },
    black: {
      5:   alpha(themeColors.black, 0.02),
      10:  alpha(themeColors.black, 0.1),
      30:  alpha(themeColors.black, 0.3),
      50:  alpha(themeColors.black, 0.5),
      70:  alpha(themeColors.black, 0.7),
      100: themeColors.black
    }
  },
  secondary: {
    lighter: lighten(themeColors.secondary, 0.92),
    light:   lighten(themeColors.secondary, 0.55),
    main:    themeColors.secondary,
    dark:    darken(themeColors.secondary, 0.2)
  },
  primary: {
    lighter: '#EFEEE5',                       // warm cream — visible avatar bg / subtle active fill
    light:   lighten(themeColors.primary, 0.55),
    main:    themeColors.primary,
    dark:    '#000000'
  },
  success: {
    lighter: '#E8EFE2',
    light:   lighten(themeColors.success, 0.35),
    main:    themeColors.success,
    dark:    darken(themeColors.success, 0.2)
  },
  warning: {
    lighter: '#F5EAD6',
    light:   lighten(themeColors.warning, 0.35),
    main:    themeColors.warning,
    dark:    darken(themeColors.warning, 0.2)
  },
  error: {
    lighter: '#F5DFDD',
    light:   lighten(themeColors.error, 0.35),
    main:    themeColors.error,
    dark:    darken(themeColors.error, 0.2)
  },
  info: {
    lighter: '#E3EAF3',
    light:   lighten(themeColors.info, 0.35),
    main:    themeColors.info,
    dark:    darken(themeColors.info, 0.2)
  }
};

export const PureLightTheme = createTheme({
  direction: i18n.dir(),
  colors: {
    gradients: { ...colors.gradients },
    shadows: {
      success: colors.shadows.success,
      error:   colors.shadows.error,
      primary: colors.shadows.primary,
      info:    colors.shadows.info,
      warning: colors.shadows.warning
    },
    alpha: { ...colors.alpha },
    secondary: {
      lighter: alpha(themeColors.secondary, 0.08),
      light:   lighten(themeColors.secondary, 0.4),
      main:    themeColors.secondary,
      dark:    darken(themeColors.secondary, 0.2)
    },
    primary: {
      lighter: '#EFEEE5',
      light:   lighten(themeColors.primary, 0.55),
      main:    themeColors.primary,
      dark:    '#000000'
    },
    success: {
      lighter: '#E8EFE2',
      light:   lighten(themeColors.success, 0.35),
      main:    themeColors.success,
      dark:    darken(themeColors.success, 0.2)
    },
    warning: {
      lighter: '#F5EAD6',
      light:   lighten(themeColors.warning, 0.35),
      main:    themeColors.warning,
      dark:    darken(themeColors.warning, 0.2)
    },
    error: {
      lighter: '#F5DFDD',
      light:   lighten(themeColors.error, 0.35),
      main:    themeColors.error,
      dark:    darken(themeColors.error, 0.2)
    },
    info: {
      lighter: '#E3EAF3',
      light:   lighten(themeColors.info, 0.35),
      main:    themeColors.info,
      dark:    darken(themeColors.info, 0.2)
    }
  },
  general: {
    reactFrameworkColor: '#1F1F1F',
    borderRadiusSm: '8px',
    borderRadius:   '12px',
    borderRadiusLg: '16px',
    borderRadiusXl: '20px'
  },
  sidebar: {
    background:              colors.layout.sidebar.background,
    textColor:               colors.layout.sidebar.textColor,
    dividerBg:               colors.layout.sidebar.dividerBg,
    menuItemColor:           colors.layout.sidebar.menuItemColor,
    menuItemColorActive:     colors.layout.sidebar.menuItemColorActive,
    menuItemBg:              colors.layout.sidebar.menuItemBg,
    menuItemBgActive:        colors.layout.sidebar.menuItemBgActive,
    menuItemIconColor:       colors.layout.sidebar.menuItemIconColor,
    menuItemIconColorActive: colors.layout.sidebar.menuItemIconColorActive,
    menuItemHeadingColor:    colors.layout.sidebar.menuItemHeadingColor,
    boxShadow: 'inset -1px 0 0 ' + surface.border,
    width: '248px'
  },
  header: {
    height: '64px',
    background: surface.bodyBg,                // header floats on body bg
    boxShadow: 'none',
    textColor: themeColors.primary
  },
  spacing: 9,
  palette: {
    common: { black: themeColors.black, white: themeColors.white },
    mode: 'light',
    primary:   { light: colors.primary.light,   main: colors.primary.main,   dark: colors.primary.dark   },
    secondary: { light: colors.secondary.light, main: colors.secondary.main, dark: colors.secondary.dark },
    error:     { light: colors.error.light,     main: colors.error.main,     dark: colors.error.dark,     contrastText: themeColors.white },
    success:   { light: colors.success.light,   main: colors.success.main,   dark: colors.success.dark,   contrastText: themeColors.white },
    info:      { light: colors.info.light,      main: colors.info.main,      dark: colors.info.dark,      contrastText: themeColors.white },
    warning:   { light: colors.warning.light,   main: colors.warning.main,   dark: colors.warning.dark,   contrastText: themeColors.white },
    text: {
      primary:   themeColors.primary,
      secondary: '#5A5A5A',
      disabled:  '#9C9C9C'
    },
    background: {
      paper:   surface.card,
      default: surface.bodyBg
    },
    action: {
      active: themeColors.primary,
      hover: '#F2F2F0',
      hoverOpacity: 0.06,
      selected: '#EDEDED',
      selectedOpacity: 0.08,
      disabled: '#9C9C9C',
      disabledBackground: '#F2F2F0',
      disabledOpacity: 0.38,
      focus: alpha(themeColors.primary, 0.08),
      focusOpacity: 0.06,
      activatedOpacity: 0.10
    },
    tonalOffset: 0.4
  },
  breakpoints: {
    values: { xs: 0, sm: 600, md: 960, lg: 1280, xl: 1840 }
  },
  components: {
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: alpha('#0F0F0F', 0.42),
          backdropFilter: 'blur(2px)',
          '&.MuiBackdrop-invisible': {
            backgroundColor: 'transparent',
            backdropFilter: 'blur(2px)'
          }
        }
      }
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { textTransform: 'none', marginLeft: 4, marginRight: 4, fontWeight: 500 }
      }
    },
    MuiCssBaseline: {
      styleOverrides: {
        'html, body': { width: '100%', height: '100%' },
        body: { display: 'flex', flexDirection: 'column', minHeight: '100%', width: '100%', flex: 1 },
        '#root': { width: '100%', height: '100%', display: 'flex', flex: 1, flexDirection: 'column' },
        html: {
          display: 'flex', flexDirection: 'column', minHeight: '100%', width: '100%',
          MozOsxFontSmoothing: 'grayscale', WebkitFontSmoothing: 'antialiased'
        },
        '.child-popover .MuiPaper-root .MuiList-root': { flexDirection: 'column' },
        '#nprogress': { pointerEvents: 'none' },
        '#nprogress .bar':         { background: themeColors.primary },
        '#nprogress .spinner-icon':{ borderTopColor: themeColors.primary, borderLeftColor: themeColors.primary },
        '#nprogress .peg':         { boxShadow: '0 0 10px ' + themeColors.primary + ', 0 0 5px ' + themeColors.primary },
        ':root': { '--swiper-theme-color': themeColors.primary },
        code: { background: '#F2F2F0', color: themeColors.primary, borderRadius: 4, padding: 4 },
        '@keyframes pulse':  { '0%': { transform: 'scale(.75)' }, '20%': { transform: 'scale(1.1)' }, '40%': { transform: 'scale(.75)' }, '60%': { transform: 'scale(1.05)' }, '80%': { transform: 'scale(.75)' }, '100%': { transform: 'scale(.75)' } },
        '@keyframes ripple': { '0%': { transform: 'scale(.8)', opacity: 1 }, '100%': { transform: 'scale(2.8)', opacity: 0 } },
        '@keyframes float':  { '0%': { transform: 'translate(0%, 0%)' }, '100%': { transform: 'translate(3%, 3%)' } }
      }
    },
    MuiSelect: {
      styleOverrides: {
        iconOutlined: { color: '#7A7A7A' },
        icon: { top: 'calc(50% - 14px)' }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: surface.card,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: surface.border },
          '& .MuiInputAdornment-positionEnd.MuiInputAdornment-outlined': { paddingRight: 6 },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#CFCFCF' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: themeColors.primary, borderWidth: 1 },
          '&.Mui-focused': { boxShadow: '0 0 0 3px ' + alpha(themeColors.primary, 0.06) }
        }
      }
    },
    MuiListSubheader: {
      styleOverrides: {
        colorPrimary: {
          fontWeight: 600, lineHeight: '40px', fontSize: 11,
          textTransform: 'uppercase', letterSpacing: '0.04em',
          background: 'transparent', color: '#7A7A7A'
        }
      }
    },
    MuiCardHeader: {
      styleOverrides: {
        action: { marginTop: -5, marginBottom: -5 },
        title:  { fontSize: 15, fontWeight: 600 }
      }
    },
    MuiRadio: {
      styleOverrides: { root: { borderRadius: '50px' } }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          fontSize: 12,
          letterSpacing: '0.01em',
          borderRadius: 999
        },
        colorSecondary: {
          background: '#EDEDEB',
          color: themeColors.primary,
          '&:hover': { background: '#E6E6E6' }
        },
        // @ts-ignore — colorSuccess/Warning/Error/Info exist at runtime but aren't typed in this MUI version
        colorSuccess: { background: '#E8EFE2', color: colors.success.main, fontWeight: 500 },
        // @ts-ignore
        colorWarning: { background: '#F5EAD6', color: colors.warning.main, fontWeight: 500 },
        // @ts-ignore
        colorError:   { background: '#F5DFDD', color: colors.error.main,   fontWeight: 500 },
        // @ts-ignore
        colorInfo:    { background: '#E3EAF3', color: colors.info.main,    fontWeight: 500 },
        deleteIcon: { color: colors.error.light, '&:hover': { color: colors.error.main } }
      }
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          '&.Mui-expanded': { margin: 0 },
          '&::before':       { display: 'none' }
        }
      }
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          fontSize: 14,
          fontWeight: 600,
          // UserAvatars.tsx renders <Typography variant="h1"> inside an Avatar,
          // which would otherwise blow the initial letter up to 32px+ and overflow
          // the 36px circle. Clamp ANY Typography nested in an Avatar.
          '& .MuiTypography-root': {
            fontSize: 14,
            fontWeight: 600,
            lineHeight: 1,
            letterSpacing: 0
          }
        },
        colorDefault: { background: surface.warm, color: themeColors.primary }
      }
    },
    MuiAvatarGroup: {
      styleOverrides: {
        root: { alignItems: 'center' },
        avatar: {
          background: surface.warm, fontSize: 11, color: themeColors.primary, fontWeight: 600,
          border: '2px solid ' + surface.card,
          '&:first-of-type': { border: 0, background: 'transparent' }
        }
      }
    },
    MuiListItemAvatar: {
      styleOverrides: { alignItemsFlexStart: { marginTop: 0 } }
    },
    MuiPaginationItem: {
      styleOverrides: {
        page: { fontSize: 13, fontWeight: 500, transition: 'all .2s', borderRadius: 8 },
        textPrimary: {
          '&.Mui-selected': {
            background: themeColors.primary,
            color: themeColors.white,
            boxShadow: 'none'
          },
          '&.MuiButtonBase-root:hover': { background: '#F2F2F0' },
          '&.Mui-selected.MuiButtonBase-root:hover': { background: '#000000' }
        }
      }
    },
    MuiButton: {
      defaultProps: { disableRipple: true, disableElevation: true },
      styleOverrides: {
        root: {
          fontWeight: 500,
          textTransform: 'none',
          borderRadius: 8,
          paddingLeft: 16,
          paddingRight: 16,
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' },
          '.MuiSvgIcon-root': { transition: 'all .2s' }
        },
        endIcon: { marginRight: -4 },
        containedPrimary: {
          backgroundColor: themeColors.primary,
          color: themeColors.white,
          '&:hover': { backgroundColor: '#000000' }
        },
        containedSecondary: {
          backgroundColor: surface.card,
          color: themeColors.primary,
          border: '1px solid ' + surface.border,
          '&:hover': { backgroundColor: surface.subtle, borderColor: '#CFCFCF' }
        },
        outlinedPrimary: {
          borderColor: surface.border,
          color: themeColors.primary,
          '&:hover': { backgroundColor: surface.subtle, borderColor: '#CFCFCF' }
        },
        outlinedSecondary: {
          backgroundColor: surface.card,
          borderColor: surface.border,
          color: themeColors.primary,
          '&:hover, &.MuiSelected': {
            backgroundColor: surface.subtle, borderColor: '#CFCFCF', color: themeColors.primary
          }
        },
        text: { color: themeColors.primary, '&:hover': { background: '#F2F2F0' } },
        sizeSmall:    { padding: '6px 14px', lineHeight: 1.5, fontSize: 13 },
        sizeMedium:   { padding: '8px 18px', fontSize: 13.5 },
        sizeLarge:    { padding: '11px 22px', fontSize: 14 },
        textSizeSmall: { padding: '6px 10px' },
        textSizeMedium:{ padding: '8px 12px' },
        textSizeLarge: { padding: '10px 14px' }
      }
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: false },
      styleOverrides: { root: { borderRadius: 8 } }
    },
    MuiToggleButton: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: {
          color: themeColors.primary,
          background: surface.card,
          border: '1px solid ' + surface.border,
          transition: 'all .2s',
          fontWeight: 500,
          textTransform: 'none',
          '&:hover': { background: surface.subtle },
          '&.Mui-selected, &.Mui-selected:hover': {
            color: themeColors.white, background: themeColors.primary, borderColor: themeColors.primary
          }
        }
      }
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: 8,
          color: '#3D3D3D',
          '&:hover': { background: '#F2F2F0', color: themeColors.primary },
          '& .MuiTouchRipple-root': { borderRadius: 8 }
        },
        sizeSmall: { padding: 4 }
      }
    },
    MuiListItemText: { styleOverrides: { root: { margin: 0 } } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          '&.Mui-selected': { background: '#F2F2F0', color: themeColors.primary },
          '&.Mui-selected:hover': { background: '#EDEDED' },
          '&:hover': { background: '#F2F2F0' },
          '& .MuiTouchRipple-root': { opacity: 0.3 }
        }
      }
    },
    MuiDivider: {
      styleOverrides: {
        root: { background: surface.border, border: 0, height: 1 },
        vertical: {
          height: 'auto', width: 1,
          '&.MuiDivider-flexItem.MuiDivider-fullWidth': { height: 'auto' },
          '&.MuiDivider-absolute.MuiDivider-fullWidth': { height: '100%' }
        },
        withChildren: { '&:before, &:after': { border: 0 } },
        wrapper: {
          background: surface.card, fontWeight: 600, height: 24, lineHeight: '24px',
          marginTop: -12, color: 'inherit', textTransform: 'uppercase', fontSize: 11, letterSpacing: '0.06em'
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: { padding: 0, backgroundImage: 'none' },
        rounded: { borderRadius: 16 },
        elevation0:  { boxShadow: 'none' },
        elevation:   { boxShadow: colors.shadows.card, border: '1px solid ' + surface.border },
        elevation1:  { boxShadow: colors.shadows.cardSm, border: '1px solid ' + surface.border },
        elevation2:  { boxShadow: colors.shadows.cardSm, border: '1px solid ' + surface.border },
        elevation24: { boxShadow: colors.shadows.cardLg },
        outlined:    { boxShadow: 'none', border: '1px solid ' + surface.border }
      }
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: { root: { color: themeColors.primary, fontWeight: 500 } }
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 6, height: 6, backgroundColor: '#EDEDED' },
        bar:  { backgroundColor: themeColors.primary }
      }
    },
    MuiSlider: {
      styleOverrides: {
        root: {
          color: themeColors.primary,
          '& .MuiSlider-valueLabelCircle, .MuiSlider-valueLabelLabel': { transform: 'none' },
          '& .MuiSlider-valueLabel': { borderRadius: 6, background: themeColors.primary, color: themeColors.white },
          '& .MuiSlider-rail':       { backgroundColor: '#EDEDED', opacity: 1 }
        }
      }
    },
    MuiList: {
      styleOverrides: {
        root: {
          padding: 0,
          '& .MuiListItem-button': {
            transition: 'all .2s',
            '& > .MuiSvgIcon-root': { minWidth: 34 },
            '& .MuiTouchRipple-root': { opacity: 0.2 }
          },
          '& .MuiListItem-root.MuiButtonBase-root.Mui-selected': { backgroundColor: '#F2F2F0' },
          '& .MuiMenuItem-root.MuiButtonBase-root:active':       { backgroundColor: '#EDEDED' },
          '& .MuiMenuItem-root.MuiButtonBase-root .MuiTouchRipple-root': { opacity: 0.2 }
        },
        padding: {
          padding: '8px',
          '& .MuiListItem-button': { borderRadius: 8, margin: '1px 0' }
        }
      }
    },
    MuiTabs: {
      styleOverrides: {
        root: { height: 38, minHeight: 38, overflow: 'visible' },
        indicator: {
          height: 38, minHeight: 38, borderRadius: 8,
          background: themeColors.primary,
          border: 'none',
          boxShadow: 'none'
        },
        scrollableX: { overflow: 'visible !important' }
      }
    },
    MuiTab: {
      styleOverrides: {
        root: {
          padding: 0, height: 38, minHeight: 38, borderRadius: 8,
          transition: 'color .2s', textTransform: 'none',
          fontSize: 13.5, fontWeight: 500, color: '#7A7A7A',
          '&.MuiButtonBase-root': { minWidth: 'auto', paddingLeft: 16, paddingRight: 16, marginRight: 4 },
          '&.Mui-selected, &.Mui-selected:hover': { color: themeColors.white, zIndex: 5 },
          '&:hover': { color: themeColors.primary }
        }
      }
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          padding: 8,
          borderRadius: 12,
          border: '1px solid ' + surface.border,
          boxShadow: colors.shadows.cardLg
        },
        list: {
          padding: 4,
          '& .MuiMenuItem-root.MuiButtonBase-root': {
            fontSize: 13.5, marginTop: 1, marginBottom: 1, borderRadius: 6,
            transition: 'all .15s', color: '#3D3D3D',
            '& .MuiTouchRipple-root': { opacity: 0.2 },
            '&:hover, &:active, &.active, &.Mui-selected': {
              color: themeColors.primary, background: '#F2F2F0'
            }
          }
        }
      }
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          background: 'transparent', transition: 'all .15s', borderRadius: 6,
          '&:hover, &:active, &.active, &.Mui-selected': {
            color: themeColors.primary, background: '#F2F2F0'
          },
          '&.Mui-selected:hover': { background: '#EDEDED' }
        }
      }
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          '&.MuiButtonBase-root': {
            color: '#3D3D3D',
            '&:hover, &:active, &.active, &.Mui-selected': {
              color: themeColors.primary, background: '#F2F2F0'
            }
          }
        }
      }
    },
    MuiAutocomplete: {
      styleOverrides: {
        tag: { margin: 1 },
        root: {
          '.MuiAutocomplete-inputRoot.MuiOutlinedInput-root .MuiAutocomplete-endAdornment': { right: 14 }
        },
        clearIndicator: {
          background: '#F5DFDD', color: colors.error.main, marginRight: 8,
          '&:hover': { background: '#F5DFDD', color: colors.error.dark }
        },
        popupIndicator: {
          color: '#7A7A7A',
          '&:hover': { background: '#F2F2F0', color: themeColors.primary }
        }
      }
    },
    MuiTablePagination: {
      styleOverrides: {
        toolbar: { '& .MuiIconButton-root': { padding: 8 } },
        select:  { '&:focus': { backgroundColor: 'transparent' } }
      }
    },
    MuiToolbar: {
      styleOverrides: { root: { minHeight: '0 !important', padding: '0 !important' } }
    },
    MuiTableRow: {
      styleOverrides: {
        head: { background: surface.subtle },
        root: {
          transition: 'background-color .2s',
          '&.MuiTableRow-hover:hover': { backgroundColor: surface.subtle }
        }
      }
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottomColor: surface.borderSoft,
          fontSize: 13.5,
          color: '#2A2A2A'
        },
        head: {
          textTransform: 'uppercase',
          fontSize: 11,
          fontWeight: 500,
          letterSpacing: '0.04em',
          color: '#7A7A7A'
        }
      }
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 12 },
        message:      { lineHeight: 1.5, fontSize: 13.5 },
        standardInfo:    { color: colors.info.main,    background: '#E3EAF3' },
        standardSuccess: { color: colors.success.main, background: '#E8EFE2' },
        standardWarning: { color: colors.warning.main, background: '#F5EAD6' },
        standardError:   { color: colors.error.main,   background: '#F5DFDD' },
        action: { color: '#5A5A5A' }
      }
    },
    MuiTimelineDot: {
      styleOverrides: {
        root: { margin: 0, zIndex: 5, position: 'absolute', top: '50%', marginTop: -6, left: -6 },
        outlined:        { backgroundColor: themeColors.white, boxShadow: '0 0 0 6px ' + themeColors.white },
        outlinedPrimary: { backgroundColor: themeColors.white, boxShadow: '0 0 0 6px ' + themeColors.white }
      }
    },
    MuiTimelineConnector: {
      styleOverrides: {
        root: { position: 'absolute', height: '100%', top: 0, borderRadius: 50, backgroundColor: surface.border }
      }
    },
    MuiTimelineItem: {
      styleOverrides: {
        root: { minHeight: 0, padding: '8px 0', '&:before': { display: 'none' } },
        missingOppositeContent: { '&:before': { display: 'none' } }
      }
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: themeColors.primary, padding: '7px 12px', fontSize: 12, borderRadius: 6, fontWeight: 500 },
        arrow:   { color: themeColors.primary }
      }
    },
    MuiSwitch: {
      styleOverrides: {
        root: {
          height: 33, overflow: 'visible',
          '& .MuiButtonBase-root': {
            position: 'absolute', padding: 6,
            transition: 'left 150ms cubic-bezier(0.4, 0, 0.2, 1) 0ms,transform 150ms cubic-bezier(0.4, 0, 0.2, 1) 0ms'
          },
          '& .MuiIconButton-root': { borderRadius: 100 },
          '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { opacity: 0.95, backgroundColor: themeColors.primary }
        },
        thumb: { border: '1px solid ' + surface.border, boxShadow: '0 1px 2px rgba(15,15,15,0.18)' },
        track: { backgroundColor: '#EDEDED', border: '1px solid ' + surface.border, opacity: 1 },
        colorPrimary: {
          '& .MuiSwitch-thumb':         { backgroundColor: themeColors.white },
          '&.Mui-checked .MuiSwitch-thumb': { backgroundColor: themeColors.white }
        }
      }
    },
    MuiStepper: {
      styleOverrides: { root: { paddingTop: 20, paddingBottom: 20, background: surface.subtle } }
    },
    MuiStepIcon: {
      styleOverrides: { root: { '&.MuiStepIcon-completed': { color: colors.success.main } } }
    },
    MuiTypography: {
      defaultProps: {
        variantMapping: {
          h1: 'h1', h2: 'h2', h3: 'div', h4: 'div', h5: 'div', h6: 'div',
          subtitle1: 'div', subtitle2: 'div', body1: 'div', body2: 'div'
        }
      },
      styleOverrides: {
        root:          { letterSpacing: '-0.005em' },
        gutterBottom:  { marginBottom: 4 },
        paragraph:     { fontSize: 16, lineHeight: 1.65 }
      }
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 16, border: '1px solid ' + surface.border } }
    },
    MuiDialogTitle: {
      styleOverrides: { root: { padding: '18px 22px', fontSize: 17, fontWeight: 600, borderBottom: '1px solid ' + surface.borderSoft } }
    },
    MuiDialogActions: {
      styleOverrides: { root: { padding: '14px 22px', background: surface.subtle, borderTop: '1px solid ' + surface.borderSoft } }
    },
    MuiCard: {
      styleOverrides: { root: { borderRadius: 16, border: '1px solid ' + surface.border, boxShadow: 'none' } }
    }
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily:
      '"General Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji"',
    h1: { fontWeight: 600, fontSize: 32, letterSpacing: '-0.02em' },
    h2: { fontWeight: 600, fontSize: 26, letterSpacing: '-0.02em' },
    h3: { fontWeight: 600, fontSize: 22, lineHeight: 1.3, letterSpacing: '-0.015em', color: themeColors.primary },
    h4: { fontWeight: 600, fontSize: 16, letterSpacing: '-0.01em' },
    h5: { fontWeight: 600, fontSize: 14 },
    h6: { fontWeight: 600, fontSize: 14 },
    body1: { fontSize: 14 },
    body2: { fontSize: 13.5 },
    button: { fontWeight: 500, letterSpacing: 0 },
    caption: { fontSize: 12, textTransform: 'none', color: '#7A7A7A', fontWeight: 500 },
    subtitle1: { fontSize: 14, color: '#5A5A5A' },
    subtitle2: { fontWeight: 500, fontSize: 13.5, color: '#5A5A5A' },
    overline: { fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#7A7A7A' }
  },
  shadows: [
    'none','none','none','none','none','none','none','none','none','none',
    'none','none','none','none','none','none','none','none','none','none',
    'none','none','none','none','none'
  ]
});
