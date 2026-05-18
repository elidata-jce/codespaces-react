import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, IconButton, InputLabel, MenuItem, Select, Stack, Table,
  TableBody, TableCell, TableHead, TableRow, TableSortLabel, TextField,
  Tooltip, Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import {
  collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc,
} from 'firebase/firestore';
import { sendSignInLinkToEmail } from 'firebase/auth';
import { auth, db } from '../firebase';
import { useAuth } from '../auth/AuthContext';

const ROLES = ['pending', 'guest', 'volunteer', 'admin'];
const INVITE_ROLES = ['guest', 'volunteer', 'admin'];

const COLUMNS = [
  { id: 'name',   label: 'Name',   value: (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim().toLowerCase() },
  { id: 'email',  label: 'Email',  value: (u) => (u.email  || '').toLowerCase() },
  { id: 'mobile', label: 'Mobile', value: (u) => (u.mobile || '').toLowerCase() },
  { id: 'role',   label: 'Role',   value: (u) => u.role    || '' },
];

const actionCodeSettings = {
  url: window.location.origin + '/finishSignIn',
  handleCodeInApp: true,
};

export default function AdminUsers() {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [deleteUser, setDeleteUser] = useState(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', mobile: '', role: 'pending' });
  const [inviteForm, setInviteForm] = useState({ firstName: '', lastName: '', email: '', role: 'volunteer' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  useEffect(() => {
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message),
    );
    const unsubInvites = onSnapshot(
      collection(db, 'invites'),
      (snap) => setInvites(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message),
    );
    return () => { unsubUsers(); unsubInvites(); };
  }, []);

  const handleSort = (id) => {
    if (sortBy === id) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(id);
      setSortDir('asc');
    }
  };

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const col = COLUMNS.find((c) => c.id === sortBy) || COLUMNS[0];
    const live = users.filter((u) => u.role !== 'deleted');
    const filtered = term
      ? live.filter((u) => COLUMNS.some((c) => c.value(u).includes(term)))
      : live;
    return [...filtered].sort((a, b) => {
      const av = col.value(a);
      const bv = col.value(b);
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [users, search, sortBy, sortDir]);

  const openEdit = (u) => {
    setError('');
    setEditUser(u);
    setForm({
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      mobile: u.mobile || '',
      role: u.role || 'pending',
    });
  };

  const closeEdit = () => setEditUser(null);

  const save = async () => {
    setBusy(true); setError('');
    try {
      await updateDoc(doc(db, 'users', editUser.id), form);
      closeEdit();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const closeDelete = () => setDeleteUser(null);

  const confirmDelete = async () => {
    setBusy(true); setError('');
    try {
      await updateDoc(doc(db, 'users', deleteUser.id), { role: 'deleted' });
      closeDelete();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openInvite = () => {
    setError(''); setInfo('');
    setInviteForm({ firstName: '', lastName: '', email: '', role: 'volunteer' });
    setInviteOpen(true);
  };

  const closeInvite = () => setInviteOpen(false);

  const sendInvite = async () => {
    setBusy(true); setError(''); setInfo('');
    const email = inviteForm.email.trim();
    try {
      if (!email) throw new Error('Email is required.');
      const existing = users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase() && u.role !== 'deleted');
      if (existing) throw new Error('A user with that email already exists.');
      if (invites.find((i) => i.id.toLowerCase() === email.toLowerCase())) {
        throw new Error('An invite for that email is already outstanding.');
      }

      await setDoc(doc(db, 'invites', email), {
        email,
        firstName: inviteForm.firstName,
        lastName: inviteForm.lastName,
        role: inviteForm.role,
        invitedBy: currentUser.uid,
        invitedAt: serverTimestamp(),
      });
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);

      setInfo(`Invite sent to ${email}.`);
      setInviteOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const revokeInvite = async (email) => {
    if (!window.confirm(`Revoke invite for ${email}?`)) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'invites', email));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
        <Typography variant="h4">Users</Typography>
        <Button variant="contained" startIcon={<PersonAddIcon />} onClick={openInvite}>
          Invite User
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {info && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setInfo('')}>{info}</Alert>}

      {invites.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>Pending invites</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Email</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Role</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {invites.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>{i.email || i.id}</TableCell>
                  <TableCell>{i.firstName} {i.lastName}</TableCell>
                  <TableCell><Chip size="small" label={i.role} /></TableCell>
                  <TableCell align="right">
                    <Button size="small" color="error" onClick={() => revokeInvite(i.id)}>
                      Revoke
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      <TextField
        label="Search"
        placeholder="Name, email, mobile, role"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        size="small"
        sx={{ mb: 2, width: { xs: '100%', sm: 360 } }}
      />

      <Table>
        <TableHead>
          <TableRow>
            {COLUMNS.map((c) => (
              <TableCell key={c.id} sortDirection={sortBy === c.id ? sortDir : false}>
                <TableSortLabel
                  active={sortBy === c.id}
                  direction={sortBy === c.id ? sortDir : 'asc'}
                  onClick={() => handleSort(c.id)}
                >
                  {c.label}
                </TableSortLabel>
              </TableCell>
            ))}
            <TableCell align="right" />
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map((u) => {
            const isSelf = u.id === currentUser?.uid;
            return (
              <TableRow key={u.id} hover>
                <TableCell>{u.firstName} {u.lastName}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>{u.mobile || '—'}</TableCell>
                <TableCell>{u.role}</TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => openEdit(u)} size="small" aria-label="Edit">
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <Tooltip title={isSelf ? "You can't delete yourself" : 'Delete'}>
                    <span>
                      <IconButton
                        onClick={() => setDeleteUser(u)}
                        size="small"
                        disabled={isSelf}
                        aria-label="Delete"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </TableCell>
              </TableRow>
            );
          })}
          {visible.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} align="center">No users match.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Dialog open={!!editUser} onClose={closeEdit} fullWidth maxWidth="sm">
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="First name"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
            <TextField
              label="Last name"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
            <TextField
              label="Mobile"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
            <FormControl>
              <InputLabel>Role</InputLabel>
              <Select
                label="Role"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {ROLES.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEdit} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={busy}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteUser} onClose={closeDelete} maxWidth="xs" fullWidth>
        <DialogTitle>Delete user?</DialogTitle>
        <DialogContent>
          <Typography paragraph>
            Are you sure you want to delete{' '}
            <strong>
              {deleteUser?.firstName} {deleteUser?.lastName}
            </strong>
            {deleteUser?.email ? <> ({deleteUser.email})</> : null}?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            They lose access immediately. Their account is fully removed the next
            time they sign in.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDelete} disabled={busy}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDelete} disabled={busy}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={inviteOpen} onClose={closeInvite} fullWidth maxWidth="sm">
        <DialogTitle>Invite User</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Typography variant="body2" color="text.secondary" paragraph>
            A sign-in link is emailed to the invitee. When they click it, an account
            is created with the role you choose here — no &quot;pending&quot; step.
          </Typography>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="First name"
              value={inviteForm.firstName}
              onChange={(e) => setInviteForm({ ...inviteForm, firstName: e.target.value })}
            />
            <TextField
              label="Last name"
              value={inviteForm.lastName}
              onChange={(e) => setInviteForm({ ...inviteForm, lastName: e.target.value })}
            />
            <TextField
              label="Email"
              type="email"
              value={inviteForm.email}
              onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
              required
            />
            <FormControl>
              <InputLabel>Role</InputLabel>
              <Select
                label="Role"
                value={inviteForm.role}
                onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
              >
                {INVITE_ROLES.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeInvite} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={sendInvite} disabled={busy || !inviteForm.email}>
            Send invite
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
