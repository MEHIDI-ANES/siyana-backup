import { Avatar, Box, Typography, useTheme } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import useAuth from 'src/hooks/useAuth';

function SidebarFooter() {
  const theme = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (err) {
      console.error(err);
    }
  };

  const initials =
    `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() ||
    user.email?.[0]?.toUpperCase() ||
    '?';

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        px: '14px',
        py: '12px',
        cursor: 'pointer',
        transition: 'background 0.12s',
        '&:hover': { background: theme.sidebar.menuItemBgActive }
      }}
      onClick={handleLogout}
      title="Click to sign out"
    >
      <Avatar
        sx={{
          width: 34,
          height: 34,
          fontSize: 12,
          fontWeight: 600,
          background: theme.colors.primary.lighter,
          color: theme.sidebar.menuItemColorActive,
          flexShrink: 0
        }}
      >
        {initials}
      </Avatar>
      <Box sx={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2, minWidth: 0 }}>
        <Typography
          noWrap
          sx={{
            fontSize: 13,
            fontWeight: 600,
            color: theme.sidebar.menuItemColorActive,
            lineHeight: 1.3
          }}
        >
          {user.firstName} {user.lastName}
        </Typography>
        <Typography
          noWrap
          sx={{
            fontSize: 11,
            color: theme.sidebar.menuItemHeadingColor,
            lineHeight: 1.3
          }}
        >
          {user.role?.name}
        </Typography>
      </Box>
    </Box>
  );
}

export default SidebarFooter;
