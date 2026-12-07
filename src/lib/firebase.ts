import { initializeApp } from 'firebase/app';
import { type Auth, getAuth, GoogleAuthProvider } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

try {
  const app = initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  googleProviderInstance = new GoogleAuthProvider();
} catch (err) {
  console.warn('Firebase Auth no disponible en este entorno:', err);
}

export const auth = authInstance;
export const googleAuthProvider = googleProviderInstance;
