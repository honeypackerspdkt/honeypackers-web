import { suggestEmail } from '@honeypackers/box-core/email-typo';
import { mobile10 } from './account';
import type { SignInTarget } from './account-api';

const NOTE = {
  wa: "We'll send a 6-digit code on WhatsApp. No password needed.",
  email: "We'll e-mail you a sign-in link and code. No password needed.",
};

/** Wires the WhatsApp / e-mail switch in a form that contains components/SignInFields.astro. */
export function bindSignInForm(form: HTMLFormElement) {
  const via = () => (form.querySelector<HTMLInputElement>('input[name=via]:checked')?.value === 'email' ? 'email' : 'wa');
  const sync = () => {
    const v = via();
    form.querySelectorAll<HTMLElement>('[data-via-field]').forEach((el) => (el.hidden = el.dataset.viaField !== v));
    const note = form.querySelector<HTMLElement>('[data-via-note]');
    if (note) note.textContent = NOTE[v];
    hint();
  };
  // "gamil.com": offer the right address, and let the same address through on the second press
  const emailInput = form.querySelector<HTMLInputElement>('[name=signin_email]')!;
  const hintBox = form.querySelector<HTMLElement>('[data-email-hint]')!;
  const fix = form.querySelector<HTMLButtonElement>('[data-email-fix]')!;
  let warned = '';
  const hint = (meant = '') => {
    fix.textContent = meant;
    hintBox.hidden = !meant;
  };
  emailInput.addEventListener('input', () => hint());
  fix.addEventListener('click', () => {
    emailInput.value = fix.textContent!;
    hint();
    emailInput.focus();
  });
  form.querySelectorAll('input[name=via]').forEach((r) => r.addEventListener('change', () => (sync(), form.querySelector<HTMLInputElement>(via() === 'wa' ? '[name=mobile]' : '[name=signin_email]')?.focus())));
  sync();
  return {
    /** The target from the form, an error message to show, or '' when the form itself asks about the e-mail address. */
    read(): SignInTarget | string {
      if (via() === 'wa') {
        const mobile = mobile10(form.querySelector<HTMLInputElement>('[name=mobile]')!.value);
        return mobile ? { via: 'wa', mobile } : 'Enter a 10-digit Indian mobile number.';
      }
      const email = emailInput.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Enter your e-mail address.';
      const meant = suggestEmail(email);
      if (meant && warned !== email) {
        warned = email;
        hint(meant);
        return '';
      }
      hint();
      return { via: 'email', email };
    },
  };
}

/** "+91 98765 43210 on WhatsApp" / "you@x.com" for the code step. */
export const targetLabel = (t: SignInTarget) => (t.via === 'wa' ? `+91 ${t.mobile.slice(0, 5)} ${t.mobile.slice(5)} on WhatsApp` : t.email);

/** Hint under the code box. */
export const codeHint = (t: SignInTarget) => (t.via === 'wa' ? 'Enter the 6-digit code from WhatsApp.' : 'Enter the 6-digit code from the e-mail, or just click the link in it.');
