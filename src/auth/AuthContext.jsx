import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userDoc, setUserDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubDoc = () => {};
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      unsubDoc();
      unsubDoc = () => {};
      setCurrentUser(user);
      if (!user) {
        setUserDoc(null);
        setLoading(false);
        return;
      }
      const ref = doc(db, 'users', user.uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        // First sign-in. Check for a matching invite from an admin; if one
        // exists, use its name/role. Otherwise fall back to pending.
        let invite = null;
        if (user.email) {
          const inviteRef = doc(db, 'invites', user.email);
          try {
            const inviteSnap = await getDoc(inviteRef);
            if (inviteSnap.exists()) invite = inviteSnap.data();
          } catch {
            // Rules may deny if email doesn't match doc id casing — treat as no invite.
          }
        }
        const [firstName = '', ...rest] = (user.displayName || '').split(' ');
        await setDoc(ref, {
          firstName: invite?.firstName || firstName,
          lastName: invite?.lastName || rest.join(' '),
          email: user.email || '',
          mobile: user.phoneNumber || '',
          role: invite?.role || 'pending',
          createdAt: serverTimestamp(),
        });
        if (invite) {
          try { await deleteDoc(doc(db, 'invites', user.email)); } catch { /* best-effort */ }
        }
      }
      // Live-subscribe so role/profile edits reflect immediately.
      unsubDoc = onSnapshot(ref, async (s) => {
        const data = s.exists() ? s.data() : null;
        if (data?.role === 'deleted') {
          // Admin marked this user for deletion — self-purge the auth account.
          // The Firestore doc is left orphaned; the uid is dead so it's harmless.
          try {
            await auth.currentUser.delete();
          } catch {
            // Likely auth/requires-recent-login. Sign out so they're locked out;
            // the next sign-in re-enters this branch and tries again with a fresh token.
            await signOut(auth);
          }
          return;
        }
        setUserDoc(s.exists() ? { id: user.uid, ...data } : null);
        setLoading(false);
      });
    });
    return () => {
      unsubDoc();
      unsubAuth();
    };
  }, []);

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ currentUser, userDoc, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
