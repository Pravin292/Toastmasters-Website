import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Container } from '../../components/ui/Layout';
import { DASHBOARD_URL } from '../../lib/site';
import { usePageMeta } from '../../lib/seo';

/**
 * Member Login: the way into the club's existing member platform. Sign-in itself happens there, with the accounts,
 * roles and Pathways records members already have; the public website never handles passwords.
 */
export function LoginPage() {
  usePageMeta('Member login', 'Sign in to the Rathinam Toastmasters member platform.');
  return (
    <main id="main" className="login-page" tabIndex={-1}>
      <Container narrow className="login-page__inner">
        <img src="/assets/brand/toastmasters-logo.png" alt="" width={72} height={63} />
        <h1 className="login-page__title">Member login</h1>
        <p className="login-page__text">
          Members sign in to the club platform for meeting roles, speech projects, Pathways progress and club records.
        </p>
        <Button href={`${DASHBOARD_URL}/login`} size="lg">
          <LogIn aria-hidden="true" />
          Continue to sign in
        </Button>
        <p className="login-page__note">
          Not a member yet? Your account is created when you join the club. <Link to={{ pathname: '/', hash: '#join' }}>See how to join</Link>.
        </p>
      </Container>
    </main>
  );
}
