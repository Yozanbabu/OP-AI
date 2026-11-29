import './login.css';
import Brand from '../components/Brand.jsx';
import Showcase from './Showcase.jsx';
import AuthCard from './AuthCard.jsx';

export default function LoginPage() {
  return (
    <>
      <div className="glow" aria-hidden="true"><i /><i /><i /></div>
      <header>
        <Brand />
        <a href="/" className="back">&larr; Back to home</a>
      </header>
      <main>
        <Showcase />
        <AuthCard />
      </main>
    </>
  );
}
