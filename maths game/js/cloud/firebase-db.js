import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

const firebaseConfig = {
  apiKey: "AIzaSyCO1QeRL__hu9J1mJgmG85mXfJu2R4M92s",
  authDomain: "twsps-math.firebaseapp.com",
  projectId: "twsps-math",
  storageBucket: "twsps-math.firebasestorage.app",
  messagingSenderId: "821369326870",
  appId: "1:821369326870:web:e7928756e92f9f415bd437"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
