import { describe, expect, it } from 'vitest';
import { SITE_THEMES, cleanTheme, contrast, themeCss, themeVars, type SiteTheme } from './site-theme';

const readable = (th: SiteTheme) => {
  const v = themeVars(th);
  for (const [a, b] of [
    [v['--brand'], '#ffffff'], [v['--brand'], v['--tint-2']], [v['--brand'], v['--tint-1']], [v['--orange-ink'], v['--orange-50']], [v['--cta-ink'], v['--cta']],
    [v['--badge-ink'], v['--badge-bg']],
    ...(th.soft ? [[v['--bar-ink'], v['--bar']], [v['--block-ink'], v['--block']]] : []),
  ])
    expect(contrast(a, b), `${th.id}: ${a} on ${b}`).toBeGreaterThanOrEqual(4.5);
};

describe('website colours', () => {
  it('every ready-made set reads well', () => SITE_THEMES.forEach(readable));
  it('any colours the owner picks read well, light or dark', () => {
    const c = ['#ffffff', '#000000', '#ffff00', '#ff0000', '#777777', '#0000ff', '#ffc0cb'];
    for (const main of c) for (const button of c) for (const tint of c) for (const soft of [true, false]) readable({ id: 'custom', main, button, tint, soft });
  });
  it('accepts only known sets or real colours', () => {
    expect(cleanTheme({ id: 'mint', main: 'url(x)' })?.main).toBe('#2c5f52');
    expect(cleanTheme({ id: 'custom', main: '#abc', button: '#ffffff', tint: '#EEEEEE', soft: 'yes' })).toEqual({ id: 'custom', main: '#aabbcc', button: '#ffffff', tint: '#eeeeee', soft: false });
    expect(cleanTheme({ id: 'custom', main: '#fff}body{display:none', button: '#fff', tint: '#fff' })).toBeNull();
    expect(cleanTheme(null)).toBeNull();
  });
  it('the original colours add no styles', () => {
    expect(themeCss(cleanTheme({ id: 'original' }))).toBe('');
    expect(themeCss(null)).toBe('');
    expect(themeCss(cleanTheme({ id: 'sky' }))).toContain('--brand:#2f4f6f');
  });
});
