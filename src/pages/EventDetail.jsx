import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, Chip, Divider, List, ListItem,
  ListItemText, Stack, Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import {
  arrayRemove, arrayUnion, doc, getDoc, onSnapshot, updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../auth/AuthContext';
import {
  effectiveStatus, eventEndDate, formatDuration, formatStart,
} from '../lib/events';

const STATUS_COLORS = {
  plan: 'default',
  active: 'success',
  cancelled: 'error',
  completed: 'info',
};

const fullName = (u) => {
  if (!u) return '—';
  const name = `${u.firstName || ''} ${u.lastName || ''}`.trim();
  return name || u.email || '—';
};

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userDoc } = useAuth();

  const [event, setEvent] = useState(null);
  const [manager, setManager] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return onSnapshot(
      doc(db, 'events', id),
      (snap) => {
        if (!snap.exists()) {
          setEvent(null);
          setError('Event not found.');
        } else {
          setEvent({ id: snap.id, ...snap.data() });
        }
      },
      (err) => setError(err.message),
    );
  }, [id]);

  useEffect(() => {
    if (!event) return;
    let cancelled = false;
    (async () => {
      try {
        if (event.eventManager) {
          const m = await getDoc(doc(db, 'users', event.eventManager));
          if (!cancelled) setManager(m.exists() ? { id: m.id, ...m.data() } : null);
        } else if (!cancelled) {
          setManager(null);
        }
        const uids = event.eventVolunteers || [];
        const vols = await Promise.all(
          uids.map((uid) =>
            getDoc(doc(db, 'users', uid)).then((s) => (s.exists() ? { id: s.id, ...s.data() } : null)),
          ),
        );
        if (!cancelled) setVolunteers(vols.filter(Boolean));
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [event]);

  if (error && !event) return <Alert severity="error">{error}</Alert>;
  if (!event) return null;

  const isAdmin = userDoc?.role === 'admin';
  const isVolunteer = userDoc?.role === 'volunteer';
  const signedUp = event.eventVolunteers?.includes(currentUser?.uid);
  const status = effectiveStatus(event);
  const endDate = eventEndDate(event);
  const canSignup = isVolunteer && event.status === 'active' && endDate && endDate > new Date();

  const toggleSignup = async () => {
    setBusy(true); setError('');
    try {
      await updateDoc(doc(db, 'events', id), {
        eventVolunteers: signedUp ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Button onClick={() => navigate('/events')} size="small" sx={{ mb: 2 }}>
        ← Back to Events
      </Button>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack direction="row" alignItems="center" spacing={2} mb={2} flexWrap="wrap">
        <Typography variant="h4">{event.eventName}</Typography>
        <Chip label={status} color={STATUS_COLORS[status]} />
        {isAdmin && (
          <Button
            component={RouterLink}
            to={`/events/${id}/edit`}
            variant="outlined"
            startIcon={<EditIcon />}
          >
            Edit
          </Button>
        )}
      </Stack>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack spacing={1}>
            <Typography><strong>When:</strong> {formatStart(event)}</Typography>
            <Typography><strong>Duration:</strong> {formatDuration(event.durationMinutes)}</Typography>
            <Typography><strong>Manager:</strong> {fullName(manager)}</Typography>
            {event.eventDescription && (
              <>
                <Divider />
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>{event.eventDescription}</Typography>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
            <Typography variant="h6">Volunteers ({volunteers.length})</Typography>
            {canSignup && (
              <Button
                variant={signedUp ? 'outlined' : 'contained'}
                color={signedUp ? 'error' : 'primary'}
                onClick={toggleSignup}
                disabled={busy}
              >
                {signedUp ? 'Withdraw' : 'Sign up'}
              </Button>
            )}
          </Stack>
          {volunteers.length === 0 ? (
            <Typography color="text.secondary">No volunteers yet.</Typography>
          ) : (
            <List dense>
              {volunteers.map((v) => (
                <ListItem key={v.id} disableGutters>
                  <ListItemText primary={fullName(v)} secondary={v.email} />
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
