import { Typography, Box } from '@mui/material';
import { useAuth } from '../auth/AuthContext';

export default function Pending() {
  const { userDoc } = useAuth();
  return (
    <Box sx={{ textAlign: 'center', py: 8 }}>
      <Typography variant="h4" gutterBottom>Account Awaiting Approval</Typography>
      <Typography color="text.secondary">
        Thanks for joining{userDoc?.firstName ? `, ${userDoc.firstName}` : ''}.
        An administrator will review your account shortly. You&apos;ll get access to more
        features once you&apos;re approved.
      </Typography>
    </Box>
  );
}
