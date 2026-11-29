import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase.ts';
import type { StudentProfile } from '../types.ts';

const TEACHER_ADMIN_CODE = 'Soasc234';

export function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please verify your credentials and try again.';
      case 'auth/email-already-in-use':
        return 'An account with this email is already registered. Please log in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Please choose a password with at least 6 characters.';
      case 'auth/network-request-failed':
        return 'Network error: unable to reach Firebase Authentication. Please check your connection and try again.';
      case 'auth/too-many-requests':
        return 'Too many authentication attempts. Please wait a moment before trying again.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is disabled in Firebase Console. Enable it under Authentication → Sign-in method.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'auth/missing-password':
        return 'Please enter your password.';
      case 'auth/missing-email':
        return 'Please enter your email address.';
      case 'auth/unauthorized-continue-uri':
      case 'auth/invalid-continue-uri':
        return 'Password reset link domain is not authorized in Firebase Console.';
      default:
        return `Authentication error (${error.code}): ${error.message}`;
    }
  }
  if (error instanceof Error) {
    if (error.message.toLowerCase().includes('network') || error.message.toLowerCase().includes('offline')) {
      return 'Network error: unable to connect to authentication or database services. Please try again.';
    }
    return error.message;
  }
  return 'Authentication failed. Please try again.';
}

let pendingProfileWrite: Promise<void> | null = null;

export async function loadSessionProfile(user: User): Promise<StudentProfile> {
  if (pendingProfileWrite) {
    try {
      await pendingProfileWrite;
    } catch {
      // Ignore write failure here; proceed to check Firestore
    }
  }

  // Check if user is a verified Teacher Admin first
  const adminPath = `admins/${user.uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      return {
        id: user.uid,
        name: String(data.name || user.displayName || 'Teacher'),
        className: 'Teacher Admin',
        email: String(data.email || user.email || ''),
        role: 'teacher',
        createdAt:
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, adminPath);
  }

  return loadOrProvisionStudentProfile(user);
}

export async function loadOrProvisionStudentProfile(user: User): Promise<StudentProfile> {
  if (pendingProfileWrite) {
    try {
      await pendingProfileWrite;
    } catch {
      // Ignore write failure here; proceed to check Firestore or report
    }
  }
  const path = `students/${user.uid}`;
  try {
    const ref = doc(db, 'students', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const readTopicIds = Array.isArray(data.readTopicIds)
        ? data.readTopicIds.filter((v: unknown): v is string => typeof v === 'string')
        : [];
      return {
        id: user.uid,
        name: String(data.name || user.displayName || 'Student'),
        className: String(data.className || 'General'),
        email: String(data.email || user.email || ''),
        role: 'student',
        readTopicIds,
        createdAt:
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    }

    const fallbackName = (user.displayName || user.email?.split('@')[0] || 'Student').trim().slice(0, 60);
    const validName = fallbackName.length >= 2 ? fallbackName : 'Student';
    const fallbackEmail = (user.email || '').trim().slice(0, 120);

    await setDoc(ref, {
      uid: user.uid,
      name: validName,
      className: 'General',
      email: fallbackEmail,
      seenQuestionIds: [],
      readTopicIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: user.uid,
      name: validName,
      className: 'General',
      email: fallbackEmail,
      role: 'student',
      readTopicIds: [],
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function signUpStudent(params: {
  name: string;
  className: string;
  email: string;
  password: string;
}): Promise<StudentProfile> {
  const name = params.name.trim();
  const className = params.className.trim();
  const email = params.email.trim();
  const password = params.password;

  if (name.length < 2 || name.length > 60) {
    throw new Error('Student name must be between 2 and 60 characters.');
  }
  if (className.length < 1 || className.length > 30) {
    throw new Error('Please enter your class (max 30 characters).');
  }
  if (email.length < 3 || email.length > 120 || !email.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  let resolveWrite!: () => void;
  pendingProfileWrite = new Promise<void>((resolve) => {
    resolveWrite = resolve;
  });

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    try {
      await updateProfile(cred.user, { displayName: name });
    } catch {
      // Non-fatal if displayName update fails
    }

    const path = `students/${cred.user.uid}`;
    try {
      await setDoc(doc(db, 'students', cred.user.uid), {
        uid: cred.user.uid,
        name,
        className,
        email: cred.user.email || email,
        seenQuestionIds: [],
        readTopicIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    return {
      id: cred.user.uid,
      name,
      className,
      email: cred.user.email || email,
      role: 'student',
      readTopicIds: [],
      createdAt: new Date().toISOString(),
    };
  } finally {
    resolveWrite();
    pendingProfileWrite = null;
  }
}

export async function signUpTeacher(params: {
  name: string;
  email: string;
  password: string;
  teacherCode: string;
}): Promise<StudentProfile> {
  const name = params.name.trim();
  const email = params.email.trim();
  const password = params.password;
  const teacherCode = params.teacherCode.trim();

  if (teacherCode !== TEACHER_ADMIN_CODE) {
    throw new Error('Invalid teacher code. Please enter the correct teacher access code.');
  }
  if (name.length < 2 || name.length > 60) {
    throw new Error('Teacher name must be between 2 and 60 characters.');
  }
  if (email.length < 3 || email.length > 120 || !email.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  let resolveWrite!: () => void;
  pendingProfileWrite = new Promise<void>((resolve) => {
    resolveWrite = resolve;
  });

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    try {
      await updateProfile(cred.user, { displayName: name });
    } catch {
      // Non-fatal
    }

    const adminPath = `admins/${cred.user.uid}`;
    try {
      await setDoc(doc(db, 'admins', cred.user.uid), {
        uid: cred.user.uid,
        name,
        email: cred.user.email || email,
        role: 'teacher_admin',
        inviteCode: teacherCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, adminPath);
    }

    return {
      id: cred.user.uid,
      name,
      className: 'Teacher Admin',
      email: cred.user.email || email,
      role: 'teacher',
      createdAt: new Date().toISOString(),
    };
  } finally {
    resolveWrite();
    pendingProfileWrite = null;
  }
}

export async function loginStudent(params: {
  email: string;
  password: string;
}): Promise<StudentProfile> {
  const email = params.email.trim();
  const password = params.password;

  if (!email || !password) {
    throw new Error('Please enter both your email address and password.');
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  const adminSnap = await getDoc(doc(db, 'admins', cred.user.uid));
  if (adminSnap.exists()) {
    await signOut(auth);
    throw new Error('This account is registered as a Teacher Admin. Please select Teacher (Admin) and enter your teacher code to log in.');
  }
  return loadOrProvisionStudentProfile(cred.user);
}

export async function loginTeacher(params: {
  email: string;
  password: string;
  teacherCode: string;
}): Promise<StudentProfile> {
  const email = params.email.trim();
  const password = params.password;
  const teacherCode = params.teacherCode.trim();

  if (teacherCode !== TEACHER_ADMIN_CODE) {
    throw new Error('Invalid teacher code. Please enter the correct teacher access code.');
  }
  if (!email || !password) {
    throw new Error('Please enter your teacher email address and password.');
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  const adminPath = `admins/${cred.user.uid}`;
  let adminSnap;
  try {
    adminSnap = await getDoc(doc(db, 'admins', cred.user.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, adminPath);
  }

  if (!adminSnap.exists()) {
    await signOut(auth);
    throw new Error('No Teacher Admin account exists for this email. Please use Teacher Sign Up with the teacher code first.');
  }

  const data = adminSnap.data();
  return {
    id: cred.user.uid,
    name: String(data.name || cred.user.displayName || 'Teacher'),
    className: 'Teacher Admin',
    email: String(data.email || cred.user.email || ''),
    role: 'teacher',
    createdAt:
      data.createdAt && typeof data.createdAt.toDate === 'function'
        ? data.createdAt.toDate().toISOString()
        : new Date().toISOString(),
  };
}

export async function markTopicNotesRead(studentId: string, topicId: string): Promise<string[]> {
  const cleanTopic = topicId.trim().slice(0, 32);
  if (!cleanTopic) return [];
  const studentPath = `students/${studentId}`;
  try {
    const ref = doc(db, 'students', studentId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return [cleanTopic];
    const existing: string[] = Array.isArray(snap.data().readTopicIds)
      ? snap.data().readTopicIds.filter((v: unknown): v is string => typeof v === 'string')
      : [];
    const merged = Array.from(new Set([...existing, cleanTopic])).slice(0, 60);
    await updateDoc(ref, {
      readTopicIds: merged,
      updatedAt: serverTimestamp(),
    });
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, studentPath);
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  const trimmed = email.trim();
  if (trimmed.length < 3 || trimmed.length > 120 || !trimmed.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  await sendPasswordResetEmail(auth, trimmed);
}

export async function logoutStudent(): Promise<void> {
  await signOut(auth);
}
