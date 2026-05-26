import { useContext } from 'react';
import Scrollbar from 'src/components/Scrollbar';
import { SidebarContext } from 'src/contexts/SidebarContext';

import {
  Box,
  Divider,
  Drawer,
  styled,
  Typography,
  useTheme
} from '@mui/material';
import SidebarMenu from './SidebarMenu';
import SidebarFooter from './SidebarFooter';
import { isWhiteLabeled } from '../../../config';

const SidebarWrapper = styled(Box)(
  ({ theme }) => `
        width: ${theme.sidebar.width};
        min-width: ${theme.sidebar.width};
        color: ${theme.sidebar.menuItemColor};
        position: relative;
        z-index: 7;
        height: 100%;
        padding-bottom: 61px;
`
);

function BrandHeader() {
  const theme = useTheme();
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        px: '14px',
        pt: '22px',
        pb: '18px'
      }}
    >
      <Box
        sx={{
          width: 26,
          height: 26,
          borderRadius: '7px',
          background: theme.sidebar.menuItemColorActive,
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
          fontSize: '13px',
          fontWeight: 700,
          flexShrink: 0,
          lineHeight: 1
        }}
      >
        S
      </Box>
      {!isWhiteLabeled && (
        <Typography
          sx={{
            fontSize: '19px',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: theme.sidebar.menuItemColorActive,
            lineHeight: 1
          }}
        >
          Siyana
        </Typography>
      )}
    </Box>
  );
}

function Sidebar() {
  const { sidebarToggle, toggleSidebar } = useContext(SidebarContext);
  const closeSidebar = () => toggleSidebar();
  const theme = useTheme();

  return (
    <>
      <SidebarWrapper
        sx={{
          display: {
            xs: 'none',
            lg: 'inline-block'
          },
          position: 'fixed',
          left: 0,
          top: 0,
          background: theme.sidebar.background,
          boxShadow: theme.sidebar.boxShadow
        }}
      >
        <Scrollbar>
          <BrandHeader />
          <Divider
            sx={{
              mx: theme.spacing(2),
              mb: theme.spacing(1),
              background: theme.sidebar.dividerBg
            }}
          />
          <SidebarMenu />
        </Scrollbar>
        <Divider
          sx={{
            background: theme.sidebar.dividerBg
          }}
        />
        <SidebarFooter />
      </SidebarWrapper>
      <Drawer
        sx={{
          boxShadow: `${theme.sidebar.boxShadow}`
        }}
        anchor={theme.direction === 'rtl' ? 'right' : 'left'}
        open={sidebarToggle}
        onClose={closeSidebar}
        variant="temporary"
        elevation={9}
      >
        <SidebarWrapper
          sx={{
            background: theme.sidebar.background
          }}
        >
          <Scrollbar>
            <BrandHeader />
            <Divider
              sx={{
                mx: theme.spacing(2),
                mb: theme.spacing(1),
                background: theme.sidebar.dividerBg
              }}
            />
            <SidebarMenu />
          </Scrollbar>
          <SidebarFooter />
        </SidebarWrapper>
      </Drawer>
    </>
  );
}

export default Sidebar;
