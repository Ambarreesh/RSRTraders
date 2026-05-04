import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCitrMhAB53gLKC7faAW0_ezmeyUYnilos",
  authDomain: "rsrbill.firebaseapp.com",
  projectId: "rsrbill",
  storageBucket: "rsrbill.firebasestorage.app",
  messagingSenderId: "124736243754",
  appId: "1:124736243754:web:e3e62dab0c9f4910c39b53",
  measurementId: "G-H9YPR5M9V2"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

export { auth, db, provider };
