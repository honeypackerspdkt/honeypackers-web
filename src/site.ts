import { BOX_KINDS, TAPE_KIND } from '@honeypackers/box-core/product-groups';

// Business details for the site. Set them in .env (see .env.example) / Netlify environment variables.
// Empty values are simply not shown. Later they come from BoxBook's Company profile (Supabase public_business).
const env = import.meta.env;
const clean = (v: string | undefined) => (v ?? '').trim();

export const site = {
  name: clean(env.PUBLIC_BUSINESS_NAME) || 'Honey Packers',
  tagline: clean(env.PUBLIC_BUSINESS_TAGLINE) || 'Corrugated boxes made to your size',
  phone: clean(env.PUBLIC_BUSINESS_PHONE),
  whatsapp: clean(env.PUBLIC_WHATSAPP_NUMBER).replace(/\D/g, ''),
  email: clean(env.PUBLIC_BUSINESS_EMAIL),
  address: clean(env.PUBLIC_BUSINESS_ADDRESS),
  city: clean(env.PUBLIC_BUSINESS_CITY),
  gstin: clean(env.PUBLIC_BUSINESS_GSTIN),
  grievanceOfficer: clean(env.PUBLIC_GRIEVANCE_OFFICER),
  url: 'https://honeypackers.in',
};

export const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`;
export const waHref = (number: string, text?: string) => `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/**
 * Main menu (every page): Home · Products (dropdown) · the main categories (barLinks, owner's choice 30 Dec 2026; hidden
 * on narrow screens, where the dropdown has them) · Custom size · Bulk & enquiries.
 * The Products dropdown lists every box type, then the shop's product categories and tape (30 Dec 2026), each with a photo (public/images/boxes: free Pexels /
 * Unsplash photos, Printed boxes a rendered carton; replace them with own photos when available).
 */
export const nav: { href: string; label: string; short?: string }[] = [
  { href: '/', label: 'Home' },
  { href: '/custom-box/', label: 'Custom size' },
  { href: '/contact/', label: 'Bulk & enquiries', short: 'Enquiries' }, // short: phone menu bar
];

/** Printed boxes: the custom size price page with 1-colour printing chosen. Die-cut mailers are priced by quote: the
 *  enquiry form, filled in. (The home page box builder was removed, owner's choice 18 Dec 2026.) */
export const PRINTED_HREF = '/custom-box/?p=one';
export const DIECUT_HREF = `/contact/?details=${encodeURIComponent('Die-cut mailer boxes. Inside size (L × W × H in inch or mm): …  Quantity: …  Printing: plain / 1 colour / multicolour')}`;

/** Tape: products are added in the admin (Products → Tape). Until a kind has any, the shop's Tape category offers this
 *  enquiry form, filled in. */
export const tapeHref = (what = 'Tape') => `/contact/?details=${encodeURIComponent(`${what}. Width and length: …  Quantity: …`)}`;

export interface ProductLink {
  href: string;
  label: string;
  note?: string;
  /** Picture name in public/images/boxes (box-<img>.webp and box-<img>-thumb.webp). */
  img: string;
}
export const productMenu: { title: string; items: ProductLink[] }[] = [
  {
    title: 'By strength',
    items: [
      { href: '/shop/?ply=3', label: '3 ply boxes', note: 'Light goods and e-commerce parcels', img: '3ply' },
      { href: '/shop/?ply=5', label: '5 ply boxes', note: 'Heavier goods and warehouse stacking', img: '5ply' },
      { href: '/shop/?ply=7', label: '7 ply & export boxes', note: 'Very heavy and export loads', img: '7ply' },
    ],
  },
  {
    title: 'By type',
    items: [
      { href: DIECUT_HREF, label: 'Die-cut mailer boxes', note: 'Neat mailers for products you ship', img: 'diecut' },
      { href: PRINTED_HREF, label: 'Printed boxes', note: '1 colour or multicolour, your logo', img: 'printed' },
      { href: '/custom-box/', label: 'Custom size boxes', note: 'Any inside size, priced instantly', img: 'custom' },
    ],
  },
  {
    title: 'By product',
    items: [
      ...BOX_KINDS.map((k) => ({ href: `/shop/?kind=${k.id}`, label: `${k.label} boxes`, img: `kind-${k.id}` })),
      { href: `/shop/?kind=${TAPE_KIND.id}`, label: TAPE_KIND.label, note: 'Packing, paper, printed and dispensers', img: 'tape' },
    ],
  },
];
/** The first two groups: the big slides on the home page (strength and type only). */
export const slideMenu = productMenu.slice(0, 2);
/** Category links straight in the menu bar. */
export const barLinks = [
  { href: '/shop/?kind=ecommerce', label: 'Shipping boxes' },
  { href: '/shop/?kind=mailer', label: 'Mailer boxes' },
  { href: '/shop/?kind=produce', label: 'Export boxes' },
  { href: `/shop/?kind=${TAPE_KIND.id}`, label: TAPE_KIND.label },
  { href: PRINTED_HREF, label: 'Printing' },
];
export const boxImg = (name: string, thumb = false) => `/images/boxes/box-${name}${thumb ? '-thumb' : ''}.webp`;

/** The strip above the header. Facts only: things the site really does. */
export const promises = ['GST invoice with every order', 'Secure online payment', 'Any size made to order'];
