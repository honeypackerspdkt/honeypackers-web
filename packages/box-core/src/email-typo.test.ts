import { describe, expect, it } from 'vitest';
import { suggestEmail } from './email-typo';

describe('suggestEmail', () => {
  it.each(['gamil.com', 'gmial.com', 'gmai.com', 'gmaill.com', 'gnail.com', 'gmail.con', 'gmail.co', 'gamil.con', 'gmail.in'])('%s → gmail.com', (d) => {
    expect(suggestEmail(`shop@${d}`)).toBe('shop@gmail.com');
  });
  it('knows the other common providers', () => {
    expect(suggestEmail('a@yaho.com')).toBe('a@yahoo.com');
    expect(suggestEmail('a@hotmial.com')).toBe('a@hotmail.com');
    expect(suggestEmail('a@outlok.com')).toBe('a@outlook.com');
    expect(suggestEmail('a@redifmail.com')).toBe('a@rediffmail.com');
  });
  it('ignores capitals and spaces around the address', () => {
    expect(suggestEmail(' Shop@Gamil.com ')).toBe('shop@gmail.com');
  });
  it.each(['a@gmail.com', 'a@ymail.com', 'a@mail.com', 'a@yahoo.co.in', 'a@yahoo.in', 'a@honeypackers.in', 'a@company.co', 'a@hotmail.co.uk', 'not an e-mail', ''])('leaves "%s" alone', (e) => {
    expect(suggestEmail(e)).toBe('');
  });
});
