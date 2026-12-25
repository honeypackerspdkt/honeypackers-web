/** Catches misspelt mail providers ("gamil.com") before a sign-in code goes to an address that is not the person's. */
const PROVIDERS = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'icloud.com'];
/** Real domains that sit one letter away from a provider. */
const REAL = ['ymail.com', 'mail.com', 'email.com', 'cloud.com'];
/** Gmail has one domain only. */
const ALIASES: Record<string, string> = { 'gmail.in': 'gmail.com', 'gmail.co.in': 'gmail.com' };

/** True when a becomes b with one letter added, dropped, changed or swapped with its neighbour. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

/** The address the person probably meant, or '' when it looks fine. */
export function suggestEmail(email: string): string {
  const m = email.trim().toLowerCase().match(/^([^\s@]+)@([^\s@]+)$/);
  if (!m) return '';
  const [, name, domain] = m;
  if (PROVIDERS.includes(domain) || REAL.includes(domain)) return '';
  const dotCom = domain.replace(/\.(con|cm|om|co|comm|cim|vom|xom)$/, '.com');
  const meant = ALIASES[domain] ?? PROVIDERS.find((p) => p === dotCom) ?? PROVIDERS.find((p) => oneSlip(domain, p)) ?? (REAL.includes(dotCom) ? undefined : PROVIDERS.find((p) => oneSlip(dotCom, p)));
  return meant ? `${name}@${meant}` : '';
}
