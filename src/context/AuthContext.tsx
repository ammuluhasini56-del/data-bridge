import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  limit,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isOfflineError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  DEFAULT_APP_CONFIG,
  DEFAULT_OPERATOR_PLANS,
  DEFAULT_OPERATORS,
} from '../lib/constants';
import type {
  AccountMode,
  AppConfigDoc,
  LanguageCode,
  OperatorDoc,
  OperatorName,
  OperatorPlanDoc,
  UserProfile,
  WalletRecord,
} from '../types';

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  mobileNumber: string;
  state: string;
  district: string;
  cityOrVillage: string;
  language: LanguageCode;
  operator: OperatorName;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  wallet: WalletRecord | null;
  operators: OperatorDoc[];
  operatorPlans: OperatorPlanDoc[];
  appConfig: AppConfigDoc;
  unreadNotifications: number;
  authReady: boolean;
  isAdmin: boolean;
  isVerified: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: RegisterPayload) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshConfig: () => Promise<void>;
  updateAccountMode: (mode: AccountMode) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallet, setWallet] = useState<WalletRecord | null>(null);
  const [isAdminFlag, setIsAdminFlag] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [operators, setOperators] = useState<OperatorDoc[]>(DEFAULT_OPERATORS);
  const [operatorPlans, setOperatorPlans] = useState<OperatorPlanDoc[]>(DEFAULT_OPERATOR_PLANS);
  const [appConfig, setAppConfig] = useState<AppConfigDoc>(DEFAULT_APP_CONFIG);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const loadPublicConfig = useCallback(async () => {
    try {
      const online = await testConnection();
      if (!online) {
        setOperators(DEFAULT_OPERATORS);
        setOperatorPlans(DEFAULT_OPERATOR_PLANS);
        setAppConfig(DEFAULT_APP_CONFIG);
        return;
      }

      const [opSnap, planSnap, cfgSnap] = await Promise.all([
        getDocs(query(collection(db, 'operators'), limit(20))),
        getDocs(query(collection(db, 'operatorPlans'), limit(50))),
        getDoc(doc(db, 'appConfig', 'main')),
      ]);

      if (!opSnap.empty) {
        setOperators(opSnap.docs.map((d) => d.data() as OperatorDoc));
      } else {
        setOperators(DEFAULT_OPERATORS);
      }

      if (!planSnap.empty) {
        setOperatorPlans(planSnap.docs.map((d) => d.data() as OperatorPlanDoc));
      } else {
        setOperatorPlans(DEFAULT_OPERATOR_PLANS);
      }

      if (cfgSnap.exists()) {
        setAppConfig(cfgSnap.data() as AppConfigDoc);
      } else {
        setAppConfig(DEFAULT_APP_CONFIG);
      }
    } catch {
      // Fallback cleanly to read-only local defaults when catalog docs are not yet seeded
      setOperators(DEFAULT_OPERATORS);
      setOperatorPlans(DEFAULT_OPERATOR_PLANS);
      setAppConfig(DEFAULT_APP_CONFIG);
    }
  }, []);

  useEffect(() => {
    void loadPublicConfig();
  }, [loadPublicConfig]);

  const ensureUserProfile = useCallback(async (user: User, extra?: Partial<RegisterPayload>) => {
    const userRef = doc(db, 'users', user.uid);
    let snap = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        snap = await getDoc(userRef);
        break;
      } catch (error) {
        if (isOfflineError(error) && attempt === 0) {
          await new Promise((res) => setTimeout(res, 700));
          continue;
        }
        if (isOfflineError(error)) {
          console.warn('Firestore temporarily offline during profile load; will sync once connected.');
          return;
        }
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    }

    if (snap && snap.exists()) {
      setProfile(snap.data() as UserProfile);
      return;
    }

    const newProfile = {
      uid: user.uid,
      fullName: (() => {
        const raw = (extra?.fullName || user.displayName || user.email?.split('@')[0] || 'DataBridge User').trim();
        return (raw.length >= 2 ? raw : `${raw} User`).slice(0, 100);
      })(),
      email: (user.email || '').slice(0, 160),
      mobileNumber: (extra?.mobileNumber || '').slice(0, 15),
      state: (extra?.state || '').slice(0, 80),
      district: (extra?.district || '').slice(0, 80),
      cityOrVillage: (extra?.cityOrVillage || '').slice(0, 100),
      language: extra?.language || 'en',
      operator: extra?.operator || 'Jio',
      accountMode: 'both' as AccountMode,
      verificationStatus: 'Not Verified' as const,
      mobileVerified: false,
      emailVerified: Boolean(user.emailVerified),
      photoURL: (user.photoURL || '').slice(0, 500),
      notificationPrefs: {
        matches: true,
        transfers: true,
        rewards: true,
        redemptions: true,
      },
      privacyShowLocation: true,
      totalDataDonatedMb: 0,
      totalDataReceivedMb: 0,
      successfulTransactions: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, newProfile);
      const created = await getDoc(userRef);
      if (created.exists()) {
        setProfile(created.data() as UserProfile);
      }
    } catch (error) {
      if (isOfflineError(error)) {
        console.warn('Firestore temporarily offline during profile creation; retry when online.');
        return;
      }
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setWallet(null);
        setIsAdminFlag(false);
        setUnreadNotifications(0);
        setAuthReady(true);
        return;
      }

      const emailAdmin =
        user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && user.emailVerified;

      try {
        await ensureUserProfile(user);
      } catch (err) {
        console.error('Profile initialization error:', err);
      }

      if (emailAdmin) {
        setIsAdminFlag(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          setIsAdminFlag(adminSnap.exists());
        } catch {
          setIsAdminFlag(false);
        }
      }

      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserProfile]);

  useEffect(() => {
    const handleOnline = () => {
      void testConnection(true).then((ok) => {
        if (!ok) return;
        void loadPublicConfig();
        if (auth.currentUser) {
          void ensureUserProfile(auth.currentUser);
        }
      });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [ensureUserProfile, loadPublicConfig]);

  // Real-time listeners for signed-in user's profile, wallet, and unread notifications
  const uid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      },
      (error) => {
        if (isOfflineError(error)) {
          console.warn('Profile listener waiting for Firestore connection.');
        } else {
          console.error('Profile snapshot error:', error);
        }
      }
    );

    const unsubWallet = onSnapshot(
      doc(db, 'wallets', uid),
      (snap) => {
        if (snap.exists()) {
          setWallet(snap.data() as WalletRecord);
        } else {
          setWallet(null);
        }
      },
      (error) => {
        if (isOfflineError(error)) {
          console.warn('Wallet listener waiting for Firestore connection.');
        } else {
          console.error('Wallet snapshot error:', error);
        }
      }
    );

    const notifQuery = query(
      collection(db, 'notifications'),
      where('uid', '==', uid),
      where('read', '==', false),
      limit(50)
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        setUnreadNotifications(snap.size);
      },
      (error) => {
        if (isOfflineError(error)) {
          console.warn('Notifications listener waiting for Firestore connection.');
        } else {
          console.error('Notifications snapshot error:', error);
        }
      }
    );

    return () => {
      unsubProfile();
      unsubWallet();
      unsubNotifs();
    };
  }, [authReady, uid]);

  const signInWithGoogle = async () => {
    if (auth.currentUser) {
      setFirebaseUser(auth.currentUser);
      return;
    }

    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {
      // Persistence may be restricted in sandboxed iframes; continue with default
    }

    try {
      const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      if (cred?.user) {
        setFirebaseUser(cred.user);
      }
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        console.warn('Google Sign-In popup closed before completing.');
      } else {
        console.error('Google Sign-In error:', error);
      }
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async (payload: RegisterPayload) => {
    const cred = await createUserWithEmailAndPassword(
      auth,
      payload.email.trim(),
      payload.password
    );
    await updateProfile(cred.user, { displayName: payload.fullName.trim() });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email may fail in restricted environments; handled gracefully
    }
    await ensureUserProfile(cred.user, payload);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
    if (snap.exists()) setProfile(snap.data() as UserProfile);
  };

  const updateAccountMode = async (mode: AccountMode) => {
    if (!auth.currentUser) return;
    try {
      const { updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        accountMode: mode,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
    }
  };

  const isVerified = profile?.verificationStatus === 'Verified';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        wallet,
        operators,
        operatorPlans,
        appConfig,
        unreadNotifications,
        authReady,
        isAdmin: isAdminFlag,
        isVerified,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerificationEmail,
        signOut,
        refreshProfile,
        refreshConfig: loadPublicConfig,
        updateAccountMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
