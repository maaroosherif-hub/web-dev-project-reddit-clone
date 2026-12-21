import { passwordRules } from '../../utils/validateAuth.js';
import './PasswordChecklist.css';

// The password rules under a password field, ticked live as you type.
// Used in Sign Up and in Settings → Change password.
export function PasswordChecklist({ password }) {
  return (
    <ul className="password-checklist" aria-label="Password rules">
      {passwordRules.map((rule) => {
        const isMet = rule.test(password);
        return (
          <li
            key={rule.label}
            className={isMet ? 'password-checklist-item password-checklist-item-met' : 'password-checklist-item'}
          >
            <span aria-hidden="true">{isMet ? '✓' : '○'}</span> {rule.label}
          </li>
        );
      })}
    </ul>
  );
}
