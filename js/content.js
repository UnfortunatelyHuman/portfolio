// Loads content.json and writes it into the page. The editor calls render() again after every change.
import { paletteOf } from './palettes.js';

const $ = (q, e = document) => e.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lines = s => String(s ?? '').split('\n').map(x => x.trim()).filter(Boolean);
const link = (url, text, cls = '', label = '') => /^https:\/\//.test(url || '') && text ? `<a class="${cls}" href="${esc(url)}"${label ? ` aria-label="${esc(label)}"` : ''}>${esc(text)}</a>` : '';
const code = url => /^https:\/\/(github|gitlab)\.com\//.test(url || '');
const list = s => `<ul>${lines(s).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;

// A file of this site, like img/chess.png. Never another address.
const own = path => /^[\w-][\w./-]*$/.test(path || '') && !path.includes('..');

// Pictures saved a moment ago are not on the site yet, so the editor lends them here until the next visit.
export const fresh = {};
// Only pictures on this site, or ones just picked in the editor.
export const see = path => fresh[path] || (/^data:image\/(png|jpeg);base64,/.test(path) || own(path) ? path : '');

// An app without an icon gets one with its first letter, in the colours of the theme.
export function iconOf(app) {
  if (app.icon) return see(app.icon);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 256;
  g.fillStyle = palette.accent; g.fillRect(0, 0, 256, 256);
  g.fillStyle = palette.deep; g.font = '900 170px Gabarito, sans-serif'; g.textAlign = 'center'; g.fillText((app.name || app.short || '?')[0].toUpperCase(), 128, 188);
  return c.toDataURL();
}

export let content, palette;

export function render(next) {
  content = next;
  const { intro, featured, apps, contact: c } = content;
  palette = paletteOf(content.theme);
  const style = document.documentElement.style;
  palette.sections.forEach((x, i) => style.setProperty(`--s${i}`, x));
  for (const k of ['sheet', 'ink', 'accent', 'deep']) style.setProperty(`--${k}`, palette[k]);
  try { localStorage.setItem('last-theme', JSON.stringify(content.theme)); } catch {}

  $('#c-hero').innerHTML = `<p class="lead">${esc(intro.text)}</p><div class="btns"><a class="btn" href="#work">See my apps</a><a class="btn line" href="#contact">Contact me</a></div>`;
  $('#c-home').innerHTML = `<h2>${esc(intro.homeTitle)}</h2><p>${esc(intro.homeText)}</p>`;
  featured.forEach((a, i) => {
    const box = $(`#c-app${i}`), still = box.nextElementSibling, go = link(a.link, a.linkText || 'Open', 'btn');
    box.closest('section').dataset.n = a.name;
    box.innerHTML = `<h2>${esc(a.name)}</h2><p class="say">${esc(a.text)}</p>${list(a.points)}${a.tools ? `<p class="with">${esc(a.tools)}</p>` : ''}${go ? `<div class="btns">${go}</div>` : ''}`;
    if (still.getAttribute('src') !== see(a.desktop)) still.src = see(a.desktop);
    still.alt = `${a.name} on a computer`;
  });
  $('#c-more').innerHTML = `<h2>More apps</h2><ul class="rows">${apps.map(a => `<li><span class="slot"><img src="${esc(iconOf(a))}" alt=""></span><div><h3>${esc(a.name)}</h3><p>${esc(a.text)}</p></div>${link(a.link, code(a.link) ? 'Code' : 'Open', '', code(a.link) ? `Code for ${a.name}` : `Open ${a.name}`)}</li>`).join('')}</ul>`;

  const entry = x => `<article><p class="when">${esc(x.dates)}</p><div><h3>${esc(x.title)}</h3><p class="at">${esc(x.place)}</p>${lines(x.text).length > 1 ? list(x.text) : x.text?.trim() ? `<p>${esc(x.text)}</p>` : ''}</div></article>`;
  const part = (id, title, items, each) => items.length ? `<div class="part" id="${id}"><h2>${title}</h2>${items.map(each).join('')}</div>` : '';
  $('#c-about').innerHTML = part('experience', 'Experience', content.experience, entry)
    + (own(c.resume) || /^data:application\/pdf;base64,/.test(c.resume) ? `<div class="btns"><a class="btn" href="${esc(c.resume)}" download>Download my resume</a></div>` : '')
    + part('education', 'Education', content.education, entry)
    + part('awards', 'Awards', content.awards, entry)
    + part('skills', 'What I work with', content.skills, x => `<article><p class="when">${esc(x.title)}</p><p class="big">${esc(x.items)}</p></article>`);

  $('#c-contact').innerHTML = `<h2>${esc(c.title)}</h2><p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p><div class="btns"><button class="btn" type="button" data-write>Send a message</button>${link(c.linkedin, 'LinkedIn', 'btn line')}${link(c.github, 'GitHub', 'btn line')}</div>`;
  document.dispatchEvent(new Event('content'));
}

// The last theme is put on first, so that a return visit doesn't flash another colour.
try { const t = JSON.parse(localStorage.getItem('last-theme')); if (t) paletteOf(t).sections.forEach((x, i) => document.documentElement.style.setProperty(`--s${i}`, x)); } catch {}
export const ready = fetch('content.json', { cache: 'no-cache' }).then(r => r.json()).then(render);

// Older versions of the editor kept the GitHub key in the browser. Clear it wherever it is still found.
for (const box of ['localStorage', 'sessionStorage']) try { window[box].removeItem('portfolio-key'); } catch {}

// ---------- the message box ----------
const box = $('#write'), form = $('form', box), said = $('.said', box);
document.addEventListener('click', e => {
  if (e.target.closest('[data-write]')) { said.textContent = ''; box.showModal(); }
  if (e.target.closest('[data-close]') || e.target === box) box.close();
});
form.addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('[type=submit]', form);
  button.disabled = true; said.textContent = 'Sending your message…';
  try {
    const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    form.reset(); said.textContent = 'Thank you. Your message has been sent.';
  } catch {
    said.textContent = `Your message could not be sent. Please try again, or write to ${content.contact.email}.`;
  }
  button.disabled = false;
});

// ---------- the editor, at #edit ----------
// Anyone can open it, but only someone with the key to the GitHub repository can save.
const known = () => { try { return localStorage.getItem('editor') === 'yes'; } catch { return false; } };
export function showEditLink() {
  if (!$('nav [href="#edit"]')) $('nav').insertAdjacentHTML('beforeend', '<a href="#edit">Edit</a>');
}
if (known()) showEditLink();
const openEditor = async () => { if (location.hash === '#edit') { await ready; (await import('./editor.js')).open(); } };
addEventListener('hashchange', openEditor);
openEditor();
