import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

// Firebase project: realesatate-e6c23
const firebaseConfig = {
  apiKey: 'AIzaSyBogUh7JUiX-RudrPwTlmMpu_MvhZB5ULk',
  authDomain: 'realesatate-e6c23.firebaseapp.com',
  projectId: 'realesatate-e6c23',
  storageBucket: 'realesatate-e6c23.firebasestorage.app',
  messagingSenderId: '150061092514',
  appId: '1:150061092514:web:87f462e2fad1c02d0811fb',
  measurementId: 'G-NCS3GQM8E0',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

// Local development runs against the Firebase emulator suite.
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
  connectFirestoreEmulator(db, '127.0.0.1', 8081);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}
