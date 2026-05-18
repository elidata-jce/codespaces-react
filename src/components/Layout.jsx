import { AppBar, Toolbar, Button, Box, Container, Typography } from '@mui/material';
import { Link as RouterLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const menusByRole = {
  anonymous: [
    { label: 'About Us', to: '/about' },
    { label: 'Donate', to: '/donate' },
    { label: 'Join', to: '/join' },
    { label: 'Login', to: '/login' },
  ],
  pending: [
    { label: 'Awaiting Approval', to: '/pending' },
    { label: 'Profile', to: '/profile' },
  ],
  guest: [
    { label: 'Events', to: '/events' },
    { label: 'Donate', to: '/donate' },
    { label: 'Profile', to: '/profile' },
  ],
  volunteer: [
    { label: 'Events', to: '/events' },
    { label: 'My Events', to: '/my-events' },
    { label: 'Donate', to: '/donate' },
    { label: 'Profile', to: '/profile' },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin' },
    { label: 'Events', to: '/events' },
    { label: 'Users', to: '/admin/users' },
    { label: 'Profile', to: '/profile' },
  ],
};

export default function Layout() {
  const { currentUser, userDoc, logout } = useAuth();
  const navigate = useNavigate();
  const role = currentUser ? (userDoc?.role || 'pending') : 'anonymous';
  const items = menusByRole[role] || menusByRole.anonymous;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            sx={{ flexGrow: 1, color: 'inherit', textDecoration: 'none' }}
          >
            Kehila CRM
          </Typography>
          {items.map((item) => (
            <Button key={item.to} color="inherit" component={RouterLink} to={item.to}>
              {item.label}
            </Button>
          ))}
          {currentUser && (
            <Button color="inherit" onClick={handleLogout}>Logout</Button>
          )}
        </Toolbar>
      </AppBar>
      <Container sx={{ flexGrow: 1, py: 4 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
