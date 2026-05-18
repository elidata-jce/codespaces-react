import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { CssBaseline } from '@mui/material';
import { isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth';
import { auth } from './firebase';
import { AuthProvider } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import Layout from './components/Layout';
import AboutUs from './pages/AboutUs';
import Donate from './pages/Donate';
import Join from './pages/Join';
import Login from './pages/Login';
import Pending from './pages/Pending';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import EventForm from './pages/EventForm';
import MyEvents from './pages/MyEvents';

function FinishSignIn() {
  const navigate = useNavigate();
  useEffect(() => {
    (async () => {
      if (!isSignInWithEmailLink(auth, window.location.href)) {
        navigate('/login', { replace: true });
        return;
      }
      let email = window.localStorage.getItem('emailForSignIn');
      if (!email) email = window.prompt('Please confirm your email for sign-in');
      try {
        await signInWithEmailLink(auth, email, window.location.href);
        window.localStorage.removeItem('emailForSignIn');
        navigate('/', { replace: true });
      } catch (err) {
        alert('Sign-in link failed: ' + err.message);
        navigate('/login', { replace: true });
      }
    })();
  }, [navigate]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="finishSignIn" element={<FinishSignIn />} />
          <Route element={<Layout />}>
            <Route index element={<AboutUs />} />
            <Route path="about" element={<AboutUs />} />
            <Route path="donate" element={<Donate />} />
            <Route path="join" element={<Join />} />
            <Route path="login" element={<Login />} />
            <Route path="pending" element={<Pending />} />
            <Route
              path="profile"
              element={
                <ProtectedRoute allow={['pending', 'guest', 'volunteer', 'admin']}>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="events"
              element={
                <ProtectedRoute allow={['guest', 'volunteer', 'admin']}>
                  <Events />
                </ProtectedRoute>
              }
            />
            <Route
              path="events/new"
              element={
                <ProtectedRoute allow={['admin']}>
                  <EventForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="events/:id"
              element={
                <ProtectedRoute allow={['guest', 'volunteer', 'admin']}>
                  <EventDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="events/:id/edit"
              element={
                <ProtectedRoute allow={['admin']}>
                  <EventForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="my-events"
              element={
                <ProtectedRoute allow={['volunteer', 'admin']}>
                  <MyEvents />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin"
              element={
                <ProtectedRoute allow={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/users"
              element={
                <ProtectedRoute allow={['admin']}>
                  <AdminUsers />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
