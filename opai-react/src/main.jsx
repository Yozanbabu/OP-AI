import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { registerServiceWorker } from './lib/serviceWorker.js';

/* ONE html file (index.html) for the whole app. Every page is a .jsx component.
   To add a page: create src/<name>/Page.jsx, then add one line to ROUTES below.
   Pages are lazy-loaded, so each one only ships its own CSS. Links between pages are
   normal <a href="/menu"> links (full load), so styles never leak from one page to another. */
const Landing = lazy(() => import('./pages/Landing.jsx'));
const Login = lazy(() => import('./login/LoginPage.jsx'));
const Menu = lazy(() => import('./menu/MenuPage.jsx'));

const ROUTES = {
  '/': { Page: Landing, title: 'OPAI \u2014 Your personal operating agent' },
  '/login': { Page: Login, title: 'Log in \u00b7 OPAI' },
  '/signup': { Page: Login, title: 'Sign up \u00b7 OPAI' },
  '/menu': { Page: Menu, title: 'Menu \u00b7 OPAI' },
  // '/today': { Page: Today, title: 'Today \u00b7 OPAI' },   <- next page goes here
};

const path = window.location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
const { Page, title } = ROUTES[path] || ROUTES['/'];
document.title = title;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </StrictMode>
);

registerServiceWorker();
