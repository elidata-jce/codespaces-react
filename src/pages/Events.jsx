import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, FormControl, InputLabel, MenuItem, Select,
  Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { Link as RouterLink } from 'react-router-dom';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../auth/AuthContext';
import { effectiveStatus, formatStart, isPast } from '../lib/events';

const STATUS_COLORS = {
  plan: 'default',
  active: 'success',
  cancelled: 'error',
  completed: 'info',
};

export default function Events() {
  const { userDoc } = useAuth();
  const isAdmin = userDoc?.role === 'admin';

  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showPast, setShowPast] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('startsAt', 'asc'));
    return onSnapshot(
      q,
      (snap) => setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message),
    );
  }, []);

  const visible = useMemo(() => {
    let list = events.map((e) => ({ ...e, _status: effectiveStatus(e) }));
    if (!isAdmin) {
      // Non-admins don't see drafts or cancelled events.
      list = list.filter((e) => e._status === 'active' || e._status === 'completed');
    }
    if (statusFilter !== 'all') {
      list = list.filter((e) => e._status === statusFilter);
    }
    if (!showPast) {
      list = list.filter((e) => !isPast(e));
    }
    return list;
  }, [events, isAdmin, statusFilter, showPast]);

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
        <Typography variant="h4">Events</Typography>
        {isAdmin && (
          <Button
            component={RouterLink}
            to="/events/new"
            variant="contained"
            startIcon={<AddIcon />}
          >
            New Event
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack direction="row" spacing={2} mb={2}>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Status</InputLabel>
          <Select label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="plan">Plan</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
          </Select>
        </FormControl>
        <Button variant="outlined" onClick={() => setShowPast((v) => !v)}>
          {showPast ? 'Hide past' : 'Show past'}
        </Button>
      </Stack>

      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Event</TableCell>
            <TableCell>When</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Volunteers</TableCell>
            <TableCell align="right" />
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((e) => (
            <TableRow key={e.id} hover>
              <TableCell>{e.eventName}</TableCell>
              <TableCell>{formatStart(e)}</TableCell>
              <TableCell>
                <Chip size="small" label={e._status} color={STATUS_COLORS[e._status]} />
              </TableCell>
              <TableCell>{e.eventVolunteers?.length || 0}</TableCell>
              <TableCell align="right">
                <Button component={RouterLink} to={`/events/${e.id}`} size="small">View</Button>
              </TableCell>
            </TableRow>
          ))}
          {visible.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} align="center">No events.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Box>
  );
}
