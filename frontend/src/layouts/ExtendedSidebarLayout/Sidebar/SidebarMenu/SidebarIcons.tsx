import { SvgIcon, SvgIconProps } from '@mui/material';

const s = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const
};

export const SiyWrenchIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M14.7 6.3a4 4 0 0 0-5.5 5.2L3 17.8 6.2 21l6.3-6.3a4 4 0 0 0 5.2-5.5l-2.5 2.5-2.5-2.5 2-2.4z" />
  </SvgIcon>
);

export const SiyClipboardIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M9 4h6v3H9V4zm-2 1H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M8 12h8M8 16h6" />
  </SvgIcon>
);

export const SiyBoxIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v9" />
  </SvgIcon>
);

export const SiyChartIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M3 3v18h18M7 14v4M12 9v9M17 4v14" />
  </SvgIcon>
);

export const SiyUsersIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7-8a4 4 0 0 1 0 8" />
  </SvgIcon>
);

export const SiyPinIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M12 22s8-7.5 8-13a8 8 0 1 0-16 0c0 5.5 8 13 8 13zm0-11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
  </SvgIcon>
);

export const SiyCogIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5h0a1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
  </SvgIcon>
);

export const SiyCalIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM16 2v4M8 2v4M3 10h18" />
  </SvgIcon>
);

export const SiyAttachIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M21.4 11l-9 9a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8L14 7" />
  </SvgIcon>
);

export const SiyClockIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2" />
  </SvgIcon>
);

export const SiyQuestionIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20z" />
  </SvgIcon>
);

export const SiyShoppingCartIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} sx={{ fill: 'none', ...props.sx }}>
    <path {...s} d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0" />
  </SvgIcon>
);
