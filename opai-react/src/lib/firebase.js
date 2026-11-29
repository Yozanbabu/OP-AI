import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

/* Firebase web config. These values identify the project and are safe to ship in client code. */
const CONFIG = {
  apiKey: 'AIzaSyCIXqCDmMDSO8ch451PGCbZjMYCVJLtGNs',
  authDomain: 'opagent-3ef8b.firebaseapp.com',
  projectId: 'opagent-3ef8b',
  appId: '1:701157045370:web:386c270095d7655d5037c3',
};

/* Initialised once per page load. `auth` is null if setup throws, and the UI says so. */
let auth = null;
try {
  const app = getApps().length ? getApp() : initializeApp(CONFIG);
  auth = getAuth(app);
} catch (e) {
  auth = null;
}

export { auth };
