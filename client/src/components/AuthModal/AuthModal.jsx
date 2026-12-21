import { Modal } from '../ui/Modal/Modal.jsx';
import { LoginForm } from './LoginForm.jsx';
import { SignupForm } from './SignupForm.jsx';
import './AuthModal.css';

// The Log In / Sign Up popup. AuthProvider shows it; any component opens it with
// useAuth().openAuthModal('login') or openAuthModal('signup').
// view: null (closed) | 'login' | 'signup'
// notice: a note at the top of Log In (e.g. "Your session expired")
// onSwitch(view): change between Log In and Sign Up
export function AuthModal({ view, notice, onClose, onSwitch }) {
  return (
    <Modal isOpen={Boolean(view)} onClose={onClose} title={view === 'signup' ? 'Sign Up' : 'Log In'}>
      {/* Each form is only on the page while it's shown, so closing the popup
          clears what was typed (its state is thrown away). */}
      {view === 'login' && <LoginForm notice={notice} onSwitch={() => onSwitch('signup')} />}
      {view === 'signup' && <SignupForm onSwitch={() => onSwitch('login')} />}
    </Modal>
  );
}
