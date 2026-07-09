import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyCuFiuZdk_E7O2Zo8rm8xRPb21NOJPg2sY",
  authDomain: "gen-lang-client-0650630522.firebaseapp.com",
  databaseURL: "https://gen-lang-client-0650630522-default-rtdb.firebaseio.com",
  projectId: "gen-lang-client-0650630522",
  storageBucket: "gen-lang-client-0650630522.firebasestorage.app",
  messagingSenderId: "920845848192",
  appId: "1:920845848192:web:626d441f6e194a3fb7e065"
};

const app = initializeApp(firebaseConfig);
export const rtdb = getDatabase(app);
