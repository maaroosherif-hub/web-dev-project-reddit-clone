import { Modal } from '../ui/Modal/Modal.jsx';
import { LoginForm } from './LoginForm.jsx';
import { SignupForm } from './SignupForm.jsx';
import { ForgotPasswordForm } from './ForgotPasswordForm.jsx';
import './AuthModal.css';

const TITLES = { login: 'Log In', signup: 'Sign Up', forgot: 'Reset your password' };

// The Log In / Sign Up popup. AuthProvider shows it; any component opens it with
// useAuth().openAuthModal('login'), openAuthModal('signup') or openAuthModal('forgot').
// view: null (closed) | 'login' | 'signup' | 'forgot'
// notice: a note at the top of Log In (e.g. "Your session expired")
// onSwitch(view): change between the views
export function AuthModal({ view, notice, onClose, onSwitch }) {
  return (
    <Modal isOpen={Boolean(view)} onClose={onClose} title={TITLES[view] ?? 'Log In'}>
      {/* Each form is only on the page while it's shown, so closing the popup
          clears what was typed (its state is thrown away). */}
      {view === 'login' && (
        <LoginForm notice={notice} onSwitch={() => onSwitch('signup')} onForgot={() => onSwitch('forgot')} />
      )}
      {view === 'signup' && <SignupForm onSwitch={() => onSwitch('login')} />}
      {view === 'forgot' && <ForgotPasswordForm onBack={() => onSwitch('login')} />}
    </Modal>
  );
}
