import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Stack, TextField, Typography,
} from '@mui/material';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../auth/AuthContext';

export default function Profile() {
  const { currentUser, userDoc } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', mobile: '' });
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (userDoc) {
      setForm({
        firstName: userDoc.firstName || '',
        lastName: userDoc.lastName || '',
        mobile: userDoc.mobile || '',
      });
    }
  }, [userDoc]);

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const cancel = () => {
    setEditing(false);
    setError('');
    setForm({
      firstName: userDoc.firstName || '',
      lastName: userDoc.lastName || '',
      mobile: userDoc.mobile || '',
    });
  };

  const save = async () => {
    setError(''); setInfo(''); setBusy(true);
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        firstName: form.firstName,
        lastName: form.lastName,
        mobile: form.mobile,
      });
      setInfo('Profile updated.');
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!userDoc) return null;

  return (
    <Box sx={{ maxWidth: 600 }}>
      <Typography variant="h4" gutterBottom>Profile</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {info && <Alert severity="success" sx={{ mb: 2 }}>{info}</Alert>}
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <TextField
              label="First name"
              value={form.firstName}
              onChange={update('firstName')}
              disabled={!editing}
            />
            <TextField
              label="Last name"
              value={form.lastName}
              onChange={update('lastName')}
              disabled={!editing}
            />
            <TextField
              label="Mobile"
              value={form.mobile}
              onChange={update('mobile')}
              disabled={!editing}
            />
            <TextField label="Email" value={currentUser?.email || ''} disabled />
            <TextField
              label="Role"
              value={userDoc.role}
              disabled
              helperText="Only an administrator can change your role."
            />
            <Stack direction="row" spacing={1}>
              {editing ? (
                <>
                  <Button variant="contained" onClick={save} disabled={busy}>Save</Button>
                  <Button onClick={cancel} disabled={busy}>Cancel</Button>
                </>
              ) : (
                <Button variant="contained" onClick={() => setEditing(true)}>Edit</Button>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
