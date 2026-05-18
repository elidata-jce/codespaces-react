import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Table, TableBody, TableCell, TableHead,
  TableRow, Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../auth/AuthContext';
import { effectiveStatus, formatStart } from '../lib/events';

const STATUS_COLORS = {
  plan: 'default',
  active: 'success',
  cancelled: 'error',
  completed: 'info',
};

const sortByStart = (list) =>
  [...list].sort((a, b) => (a.startsAt?.toMillis?.() || 0) - (b.startsAt?.toMillis?.() || 0));

export default function MyEvents() {
  const { currentUser } = useAuth();
  const [signedUp, setSignedUp] = useState([]);
  const [managing, setManaging] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentUser) return;
    const uid = currentUser.uid;
    const ev = collection(db, 'events');

    // Two single-filter queries to avoid composite-index requirements.
    const unsub1 = onSnapshot(
      query(ev, where('eventVolunteers', 'array-contains', uid)),
      (snap) => setSignedUp(sortByStart(snap.docs.map((d) => ({ id: d.id, ...d.data() })))),
      (err) => setError(err.message),
    );
    const unsub2 = onSnapshot(
      query(ev, where('eventManager', '==', uid)),
      (snap) => setManaging(sortByStart(snap.docs.map((d) => ({ id: d.id, ...d.data() })))),
      (err) => setError(err.message),
    );

    return () => { unsub1(); unsub2(); };
  }, [currentUser]);

  const row = (e) => {
    const status = effectiveStatus(e);
    return (
      <TableRow key={e.id} hover>
        <TableCell>{e.eventName}</TableCell>
        <TableCell>{formatStart(e)}</TableCell>
        <TableCell><Chip size="small" label={status} color={STATUS_COLORS[status]} /></TableCell>
        <TableCell align="right">
          <Button component={RouterLink} to={`/events/${e.id}`} size="small">View</Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>My Events</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Typography variant="h6" gutterBottom>I&apos;m volunteering for</Typography>
      <Table sx={{ mb: 4 }}>
        <TableHead>
          <TableRow>
            <TableCell>Event</TableCell>
            <TableCell>When</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right" />
          </TableRow>
        </TableHead>
        <TableBody>
          {signedUp.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} align="center">
                You haven&apos;t signed up for any events.
              </TableCell>
            </TableRow>
          ) : signedUp.map(row)}
        </TableBody>
      </Table>

      {managing.length > 0 && (
        <>
          <Typography variant="h6" gutterBottom>I&apos;m managing</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Event</TableCell>
                <TableCell>When</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>{managing.map(row)}</TableBody>
          </Table>
        </>
      )}
    </Box>
  );
}
