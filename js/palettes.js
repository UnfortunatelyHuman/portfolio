// Every colour on the page. sections: first screen, home, Chess Analyzer, PhonéFr, PR Language Prep, more apps, contact.
export const palettes = {
  Midnight: {
    sections: ['#0b1730', '#14306b', '#0f4257', '#1b3d9e', '#2c2f78', '#1a3a66', '#0a1226'],
    sheet: '#070e1f', ink: '#f2f6ff', accent: '#a9ccff', deep: '#0b1730',
    wall: ['#0d1f4d', '#1d46a8', '#7fb2ff', '#0a1738'], tiles: ['#a9ccff', '#dfeaff', '#6f9dff', '#ffffff', '#8fd3e8'], back: '#2b57c9'
  },
  Forest: {
    sections: ['#0c211b', '#14463a', '#1f5a33', '#0f4a52', '#38502a', '#2c5a45', '#081712'],
    sheet: '#06120e', ink: '#f0faf4', accent: '#a5e6c4', deep: '#0c211b',
    wall: ['#0d2f26', '#1c6b52', '#8fdcb4', '#092019'], tiles: ['#a5e6c4', '#dff5e8', '#6fc79c', '#ffffff', '#a9d8cf'], back: '#2f7d60'
  },
  Graphite: {
    sections: ['#1b1d21', '#2d3138', '#38424e', '#2a3a4a', '#40434a', '#2f3a3b', '#131417'],
    sheet: '#0f1012', ink: '#f5f6f8', accent: '#e4e7ec', deep: '#1b1d21',
    wall: ['#24272d', '#3f4650', '#a9b2bf', '#1a1c20'], tiles: ['#e4e7ec', '#b9c1cc', '#8f9aa8', '#ffffff', '#cfd5dd'], back: '#4a515c'
  },
  Violet: {
    sections: ['#17122e', '#2d1f63', '#23306f', '#3f2aa0', '#3a1f5c', '#2c2c66', '#0f0b20'],
    sheet: '#0b0818', ink: '#f6f3ff', accent: '#c5b8ff', deep: '#17122e',
    wall: ['#20164f', '#4a32b0', '#b4a3ff', '#160f36'], tiles: ['#c5b8ff', '#e9e4ff', '#9a87f5', '#ffffff', '#a9c0ff'], back: '#5a3fd0'
  },
  Ocean: {
    sections: ['#06252b', '#0b4650', '#0d5a52', '#0f5673', '#1b4a5e', '#12524f', '#041a1f'],
    sheet: '#031418', ink: '#effcfb', accent: '#9fe6e2', deep: '#06252b',
    wall: ['#083740', '#0f7280', '#86dcd8', '#062a31'], tiles: ['#9fe6e2', '#dcf7f5', '#5fc3c4', '#ffffff', '#9fd0ea'], back: '#17808c'
  }
};

// ---------- your own colours ----------
const toHsl = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2;
  const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
};
const toHex = (h, s, l) => {
  const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };
// Two colours make a whole theme. Every shade is made here and darkened until the text on it reads well, whatever is picked.
export function mixTheme(main, accent) {
  const [h, s] = toHsl(main), [ah, as] = toHsl(accent), sat = Math.min(s, .72), at = (turn, l) => toHex((h + turn + 360) % 360, sat, l);
  const tone = l => toHex(ah, as, l), ink = tone(.97), bright = tone(.82);
  const dark = (turn, l) => { while (contrast(bright, at(turn, l)) < 4.6) l -= .01; return at(turn, l); };
  return {
    sections: [dark(0, .11), dark(0, .22), dark(-16, .19), dark(6, .33), dark(18, .24), dark(-6, .27), dark(0, .07)],
    sheet: dark(0, .05), ink, accent: bright, deep: dark(0, .11),
    wall: [dark(0, .17), dark(0, .37), tone(.74), dark(0, .1)], tiles: [bright, tone(.93), tone(.7), '#ffffff', toHex((ah + 22) % 360, as, .8)], back: at(0, .4)
  };
}
const hex = x => /^#[0-9a-f]{6}$/i.test(x);
export const paletteOf = theme => hex(theme?.main) && hex(theme?.accent) ? mixTheme(theme.main, theme.accent) : palettes[theme] || palettes.Midnight;
