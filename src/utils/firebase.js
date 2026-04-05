import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyA1KWbo76tNANJmEVaqwgSSMZ6w4k8pFxE",
  authDomain: "sundischargemaker-22250.firebaseapp.com",
  projectId: "sundischargemaker-22250",
  storageBucket: "sundischargemaker-22250.firebasestorage.app",
  messagingSenderId: "270576546039",
  appId: "1:270576546039:web:be97cbd9ea9f74a04e63f2",
  measurementId: "G-33ZK1M7PX9"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
