import { useState } from 'react';
import { Box, Button, TextField, Typography, Divider, Alert, Stack } from '@mui/material';
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendSignInLinkToEmail,
} from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase';

const actionCodeSettings = {
  url: window.location.origin + '/finishSignIn',
  handleCodeInApp: true,
};

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const loginEmail = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const loginGoogle = async () => {
    setError(''); setInfo(''); setBusy(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendLink = async () => {
    setError(''); setInfo(''); setBusy(true);
    try {
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', email);
      setInfo('Check your email for a sign-in link.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 400, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>Login</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {info && <Alert severity="info" sx={{ mb: 2 }}>{info}</Alert>}

      <Stack component="form" spacing={2} onSubmit={loginEmail}>
        <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" variant="contained" disabled={busy}>Sign in</Button>
      </Stack>

      <Divider sx={{ my: 3 }}>or</Divider>

      <Stack spacing={1}>
        <Button variant="outlined" onClick={loginGoogle} disabled={busy}>
          Continue with Google
        </Button>
        <Button variant="outlined" onClick={sendLink} disabled={busy || !email}>
          Email me a sign-in link
        </Button>
      </Stack>
    </Box>
  );
}
