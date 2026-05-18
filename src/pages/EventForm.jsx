import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Alert, Autocomplete, Box, Button, FormControl, InputLabel, MenuItem,
  Select, Stack, TextField, Typography,
} from '@mui/material';
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp,
  Timestamp, updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../auth/AuthContext';

const STATUSES = ['plan', 'active', 'cancelled', 'completed'];

const pad = (n) => String(n).padStart(2, '0');

function todayLocalDate() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function splitTimestamp(ts) {
  if (!ts) return { date: todayLocalDate(), time: '18:00' };
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || u.id;

export default function EventForm() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    eventName: '',
    eventDescription: '',
    date: todayLocalDate(),
    time: '18:00',
    durationMinutes: 120,
    status: 'plan',
    manager: null,
    volunteers: [],
  });

  useEffect(() => {
    (async () => {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        const list = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setUsers(list);

        if (editing) {
          const eSnap = await getDoc(doc(db, 'events', id));
          if (!eSnap.exists()) {
            setError('Event not found.');
            return;
          }
          const e = eSnap.data();
          const { date, time } = splitTimestamp(e.startsAt);
          setForm({
            eventName: e.eventName || '',
            eventDescription: e.eventDescription || '',
            date,
            time,
            durationMinutes: e.durationMinutes || 0,
            status: e.status || 'plan',
            manager: list.find((u) => u.id === e.eventManager) || null,
            volunteers: list.filter((u) => (e.eventVolunteers || []).includes(u.id)),
          });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, editing]);

  const managerOptions = users.filter((u) => ['volunteer', 'admin'].includes(u.role));
  const volunteerOptions = users.filter((u) => u.role === 'volunteer');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    setBusy(true); setError('');
    try {
      const startsAt = Timestamp.fromDate(new Date(`${form.date}T${form.time}`));
      const data = {
        eventName: form.eventName,
        eventDescription: form.eventDescription,
        startsAt,
        durationMinutes: Number(form.durationMinutes) || 0,
        status: form.status,
        eventManager: form.manager?.id || null,
        eventVolunteers: form.volunteers.map((v) => v.id),
      };
      if (editing) {
        await updateDoc(doc(db, 'events', id), data);
      } else {
        await addDoc(collection(db, 'events'), {
          ...data,
          createdAt: serverTimestamp(),
          createdBy: currentUser.uid,
        });
      }
      navigate('/events');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete event "${form.eventName}"? This cannot be undone.`)) return;
    setBusy(true); setError('');
    try {
      await deleteDoc(doc(db, 'events', id));
      navigate('/events');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (loading) return null;

  return (
    <Box sx={{ maxWidth: 700, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>{editing ? 'Edit Event' : 'New Event'}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack spacing={2}>
        <TextField
          label="Event name"
          value={form.eventName}
          onChange={set('eventName')}
          required
        />
        <TextField
          label="Description"
          value={form.eventDescription}
          onChange={set('eventDescription')}
          multiline
          minRows={3}
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Date"
            type="date"
            value={form.date}
            onChange={set('date')}
            InputLabelProps={{ shrink: true }}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Time"
            type="time"
            value={form.time}
            onChange={set('time')}
            InputLabelProps={{ shrink: true }}
            sx={{ flex: 1 }}
          />
          <TextField
            label="Duration (min)"
            type="number"
            value={form.durationMinutes}
            onChange={set('durationMinutes')}
            sx={{ flex: 1 }}
          />
        </Stack>
        <FormControl>
          <InputLabel>Status</InputLabel>
          <Select label="Status" value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
        <Autocomplete
          options={managerOptions}
          value={form.manager}
          onChange={(_, v) => setForm({ ...form, manager: v })}
          getOptionLabel={fullName}
          isOptionEqualToValue={(o, v) => o.id === v.id}
          renderInput={(p) => <TextField {...p} label="Event manager" />}
        />
        <Autocomplete
          multiple
          options={volunteerOptions}
          value={form.volunteers}
          onChange={(_, v) => setForm({ ...form, volunteers: v })}
          getOptionLabel={fullName}
          isOptionEqualToValue={(o, v) => o.id === v.id}
          renderInput={(p) => <TextField {...p} label="Volunteers" />}
        />

        <Stack direction="row" spacing={1} justifyContent="space-between">
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              onClick={save}
              disabled={busy || !form.eventName}
            >
              {editing ? 'Save' : 'Create event'}
            </Button>
            <Button component={RouterLink} to="/events" disabled={busy}>Cancel</Button>
          </Stack>
          {editing && (
            <Button color="error" onClick={remove} disabled={busy}>Delete event</Button>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}
