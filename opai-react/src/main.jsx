import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from './lib/serviceWorker.js';
import { supabase } from './lib/supabase.js';
import { adoptUser } from './lib/session.js';
import { startCloudSync } from './lib/cloudSync.js';

/* ONE html file (index.html) for the whole app. Every page is a .jsx component.
   To add a page: create src/<name>/Page.jsx, then add one line to ROUTES below.
   Pages are lazy-loaded, so each one only ships its own CSS. Links between pages are
   normal <a href="/menu"> links (full load), so styles never leak from one page to another. */
const Landing = lazy(() => import('./pages/Landing.jsx'));
const Login = lazy(() => import('./login/LoginPage.jsx'));
const Menu = lazy(() => import('./menu/MenuPage.jsx'));
const Hackathons = lazy(() => import('./hackathons/HackathonsPage.jsx'));
const Academics = lazy(() => import('./academics/AcademicsPage.jsx'));
const IitMail = lazy(() => import('./iitmail/IitMailPage.jsx'));
const Projects = lazy(() => import('./projects/ProjectsPage.jsx'));
const Resume = lazy(() => import('./resume/ResumePage.jsx'));
const Programs = lazy(() => import('./programs/ProgramsPage.jsx'));
const Today = lazy(() => import('./today/TodayPage.jsx'));
const Karna = lazy(() => import('./karna/KarnaPage.jsx'));
const GmailCallback = lazy(() => import('./gmail/GmailCallback.jsx'));
const Feedback = lazy(() => import('./feedback/FeedbackPage.jsx'));

const ROUTES = {
  '/': { Page: Landing, title: 'OPAI \u2014 Your personal operating agent' },
  '/login': { Page: Login, title: 'Log in \u00b7 OPAI' },
  '/signup': { Page: Login, title: 'Sign up \u00b7 OPAI' },
  '/menu': { Page: Menu, title: 'Menu \u00b7 OPAI' },
  '/hackathons': { Page: Hackathons, title: 'Hackathons \u00b7 OPAI' },
  '/iit-mail': { Page: IitMail, title: 'IIT Internship Mail \u00b7 OPAI' },
  '/academics': { Page: Academics, title: 'Academics \u00b7 OPAI' },
  '/projects': { Page: Projects, title: 'Projects \u00b7 OPAI' },
  '/resume': { Page: Resume, title: 'Resume Lab \u00b7 OPAI' },
  '/programs': { Page: Programs, title: 'Programs \u00b7 OPAI' },
  '/today': { Page: Today, title: 'Today \u00b7 OPAI' },
  '/karna': { Page: Karna, title: 'KARNA \u00b7 OPAI' },
  '/gmail/callback': { Page: GmailCallback, title: 'Connecting Gmail \u00b7 OPAI' },
  '/feedback': { Page: Feedback, title: 'Review & feedback \u00b7 OPAI' },
  '/review': { Page: Feedback, title: 'Review & feedback \u00b7 OPAI' },
};

const path = window.location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
const { Page, title } = ROUTES[path] || ROUTES['/'];
document.title = title;

/* Only the landing page and the auth pages are public. Everything else needs a session; the backend re-checks the
   token on every request, so this guard is for experience, not security. */
const PUBLIC = new Set(['/', '/login', '/signup']);

async function boot() {
  if (!PUBLIC.has(path)) {
    const { data } = supabase ? await supabase.auth.getSession() : { data: null };
    if (!data?.session) {
      window.location.replace(`/login?next=${encodeURIComponent(path.slice(1) || 'menu')}`);
      return;
    }
    adoptUser(data.session.user); // different account than last time on this browser? wipe the old local copy first
    await startCloudSync().catch(() => false); // load this account's saved data before any page renders
  }
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    </StrictMode>
  );
}
boot();

registerServiceWorker();
