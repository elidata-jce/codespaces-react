import { useState } from 'react';
import { Box, Button, TextField, Typography, Divider, Alert, Stack } from '@mui/material';
import {
  createUserWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  sendSignInLinkToEmail,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';

const actionCodeSettings = {
  url: window.location.origin + '/finishSignIn',
  handleCodeInApp: true,
};

export default function Join() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', mobile: '', password: '',
  });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const signupEmail = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);
      await updateProfile(cred.user, {
        displayName: `${form.firstName} ${form.lastName}`.trim(),
      });
      await setDoc(doc(db, 'users', cred.user.uid), {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        mobile: form.mobile,
        role: 'pending',
        createdAt: serverTimestamp(),
      });
      navigate('/pending');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const signupGoogle = async () => {
    setError(''); setInfo(''); setBusy(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      navigate('/pending');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendLink = async () => {
    setError(''); setInfo(''); setBusy(true);
    try {
      await sendSignInLinkToEmail(auth, form.email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', form.email);
      setInfo('Check your email for a sign-in link.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>Join</Typography>
      <Typography paragraph color="text.secondary">
        New accounts start as <strong>pending</strong> until an administrator approves you.
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {info && <Alert severity="info" sx={{ mb: 2 }}>{info}</Alert>}

      <Stack component="form" spacing={2} onSubmit={signupEmail}>
        <TextField label="First name" value={form.firstName} onChange={update('firstName')} required />
        <TextField label="Last name" value={form.lastName} onChange={update('lastName')} required />
        <TextField label="Email" type="email" value={form.email} onChange={update('email')} required />
        <TextField label="Mobile" value={form.mobile} onChange={update('mobile')} />
        <TextField label="Password" type="password" value={form.password} onChange={update('password')} required />
        <Button type="submit" variant="contained" disabled={busy}>
          Sign up with email + password
        </Button>
      </Stack>

      <Divider sx={{ my: 3 }}>or</Divider>

      <Stack spacing={1}>
        <Button variant="outlined" onClick={signupGoogle} disabled={busy}>
          Continue with Google
        </Button>
        <Button variant="outlined" onClick={sendLink} disabled={busy || !form.email}>
          Email me a sign-in link
        </Button>
      </Stack>
    </Box>
  );
}
