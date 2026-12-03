import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB02LNJfuDva_WH3QBF9EZbSx0tW8fxBz8",
  authDomain: "nirman-zone.firebaseapp.com",
  projectId: "nirman-zone",
  storageBucket: "nirman-zone.firebasestorage.app",
  messagingSenderId: "964321309020",
  appId: "1:964321309020:web:b0c286a4cb41bda16fc719",
  measurementId: "G-522MKCDE7F"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
