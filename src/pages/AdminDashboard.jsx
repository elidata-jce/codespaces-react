import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export default function AdminDashboard() {
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Admin Dashboard</Typography>
      <Card>
        <CardContent>
          <Stack spacing={2} alignItems="flex-start">
            <Typography>Manage your CRM.</Typography>
            <Button component={RouterLink} to="/admin/users" variant="contained">
              Manage Users
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
