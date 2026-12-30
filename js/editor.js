// The editor. It draws a form from the list below, shows every change on the page at once, and saves through store.js.
import { content as shown, fresh, render, see, showEditLink } from './content.js';
import { palettes, paletteOf } from './palettes.js';
import * as store from './store.js';

const F = (key, label, more = {}) => ({ key, label, ...more });
const entry = (title, place) => [F('title', title), F('place', place), F('dates', 'Dates', { hint: 'Like May 2024 to June 2025' }), F('text', 'Details', { long: true, hint: 'Put each point on its own line' })];
const parts = [
  { name: 'Work experience', at: '#experience', list: 'experience', one: 'job', fields: entry('Job title', 'Company and place') },
  { name: 'Theme', at: '#top', theme: true },
  { name: 'Education', at: '#education', list: 'education', one: 'course', fields: entry('Course', 'School and place') },
  { name: 'Awards', at: '#awards', list: 'awards', one: 'award', fields: entry('Award', 'Given by') },
  { name: 'Skills', at: '#skills', list: 'skills', one: 'group', fields: [F('title', 'Group name'), F('items', 'Skills', { long: true, hint: 'Separate them with commas' })] },
  { name: 'First screens', at: '#top', object: 'intro', fields: [F('text', 'Text under your name', { long: true, most: 160 }), F('homeTitle', 'Heading of the second screen', { most: 60 }), F('homeText', 'Text of the second screen', { long: true, most: 180 }), F('tagline', 'Line under your name on the phone', { most: 40 })] },
  { name: 'Three main apps', at: '#work', list: 'featured', fixed: true, fields: [F('name', 'App name', { most: 24 }), F('short', 'Short name under its icon', { most: 9 }), F('text', 'What it does', { long: true, most: 130 }), F('points', 'Points', { long: true, most: 200, hint: 'Up to three, each on its own line' }), F('tools', 'Made with'), F('link', 'Link', { url: true }), F('linkText', 'Words on the link button'), F('phone', 'Phone picture', { pic: [780, 1688] }), F('desktop', 'Computer picture', { pic: [1600, 1000] }), F('icon', 'Icon', { pic: [256, 256] })] },
  { name: 'More apps', at: '.more', list: 'apps', one: 'app', min: 1, max: 5, fields: [F('name', 'App name', { most: 24 }), F('short', 'Short name under its icon', { most: 9 }), F('text', 'What it does', { most: 70 }), F('link', 'Link', { url: true, hint: 'Its code or the app itself. Leave it empty for no link.' }), F('icon', 'Icon', { pic: [256, 256] })] },
  { name: 'Contact and resume', at: '#contact', object: 'contact', fields: [F('title', 'Heading', { most: 70 }), F('email', 'Email'), F('linkedin', 'LinkedIn link', { url: true }), F('github', 'GitHub link', { url: true }), F('resume', 'Resume', { pdf: true })] }
];

const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const copy = x => structuredClone(x), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const DRAFT = 'portfolio-draft';
const keep = () => { try { same(draft, saved) ? localStorage.removeItem(DRAFT) : localStorage.setItem(DRAFT, JSON.stringify({ saved, draft })); } catch {} };

let panel, body, say, saveButton, keyBox, saved, draft, ids = 0, later, busy = false, openPart = 0;

function changed(at) {
  clearTimeout(later);
  later = setTimeout(() => { render(copy(draft)); keep(); if (at) show(at); }, 180);
  if (busy) return;
  const clean = same(draft, saved);
  saveButton.disabled = clean; say.textContent = clean ? 'Nothing to save.' : 'Not saved yet.';
}
const jump = at => document.querySelector(at)?.scrollIntoView({ block: 'start', behavior: 'instant' });
// Beside the form there is room for the page, so keep the part being edited in view.
const show = at => { if (innerWidth > 900) jump(at); };

// ---------- pictures and files ----------
const dataUrl = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
async function shrink(file, [w, h]) {
  const img = await createImageBitmap(file), c = make('canvas', { width: w, height: h }), k = Math.max(w / img.width, h / img.height);
  // Fills the frame. Screenshots keep their top, which is where the title is.
  c.getContext('2d').drawImage(img, (w - img.width * k) / 2, w === h ? (h - img.height * k) / 2 : 0, img.width * k, img.height * k);
  return c.toDataURL(w === h ? 'image/png' : 'image/jpeg', .88);
}

function field(f, item, at) {
  const id = `e${ids++}`, box = make('div');
  if (f.pic || f.pdf) {
    if (!store.canUpload) return make('p', { className: 'hint', textContent: `${f.label}: you can change this on your real site.` });
    const file = make('input', { type: 'file', id, accept: f.pdf ? 'application/pdf' : 'image/*' }), now = f.pic ? make('img', { src: see(item[f.key]) || '', alt: '' }) : '';
    if (now && !item[f.key]) now.hidden = true;
    file.onchange = async () => {
      if (!file.files[0]) return;
      try {
        if (f.pic && file.files[0].size > 25e6) { say.textContent = 'That picture is over 25 MB. Choose a smaller one.'; return; }
        if (f.pdf && await file.files[0].slice(0, 5).text() !== '%PDF-') { say.textContent = 'That file is not a PDF.'; return; }
        if (f.pdf && file.files[0].size > 8e6) { say.textContent = 'That PDF is over 8 MB. Choose a smaller one.'; return; }
        item[f.key] = f.pdf ? await dataUrl(file.files[0]) : await shrink(file.files[0], f.pic);
        if (now) { now.src = item[f.key]; now.hidden = false; }
        changed(at);
      } catch { say.textContent = 'That file could not be opened. Try a JPG or PNG picture.'; }
    };
    box.append(make('label', { htmlFor: id, textContent: f.label }), make('div', { className: 'file' }, now, file));
    return box;
  }
  const input = make(f.long ? 'textarea' : 'input', { id, value: item[f.key] ?? '' });
  if (f.most) input.maxLength = f.most;         // these sit beside the phone, where room is short
  if (f.url) { input.type = 'url'; input.placeholder = 'https://'; }
  input.oninput = () => {
    item[f.key] = input.value;
    input.setCustomValidity(f.url && input.value && !/^https:\/\/\S+$/.test(input.value) ? 'Start the link with https://' : '');
    changed(at);
  };
  box.append(make('label', { htmlFor: id, textContent: f.label }));
  if (f.hint) { box.append(make('p', { className: 'hint', id: id + 'h', textContent: f.hint })); input.setAttribute('aria-describedby', id + 'h'); }
  box.append(input);
  return box;
}

function drawList(part, box, openAt = -1) {
  const items = draft[part.list], redraw = i => { drawList(part, box, i); changed(part.at); };
  box.replaceChildren();
  const add = make('button', { type: 'button', className: 'btn', textContent: `Add ${/^[aeiou]/.test(part.one) ? 'an' : 'a'} ${part.one}` });
  add.onclick = () => { items.unshift(Object.fromEntries(part.fields.map(f => [f.key, '']))); redraw(0); box.querySelector('input')?.focus(); };
  if (!part.fixed) {
    if (items.length < (part.max ?? 99)) box.append(add);
    else box.append(make('p', { className: 'hint', textContent: `There is room for ${part.max}. Remove one to add another.` }));
  }
  items.forEach((item, i) => {
    const name = () => item.title || item.name || `New ${part.one}`, title = make('summary', { textContent: name() });
    const card = make('details', { className: 'card', open: i === openAt }, title, ...part.fields.map(f => field(f, item, part.at)));
    card.addEventListener('input', () => { title.textContent = name(); });
    const tool = (label, off, go) => { const b = make('button', { type: 'button', className: 'small', textContent: label, disabled: off }); b.onclick = go; return b; };
    const move = d => () => { items.splice(i + d, 0, ...items.splice(i, 1)); redraw(i + d); };
    const tools = make('div', { className: 'tools' }, tool('Move up', !i, move(-1)), tool('Move down', i === items.length - 1, move(1)));
    if (!part.fixed) tools.append(tool('Remove', items.length <= (part.min ?? 0), () => {
      items.splice(i, 1); redraw(-1);
      const undo = make('button', { type: 'button', className: 'small', textContent: 'Put it back' });
      undo.onclick = () => { items.splice(i, 0, item); redraw(i); };
      box.prepend(make('p', { className: 'gone' }, `Removed ${name()}. `, undo));
    }));
    card.append(tools); box.append(card);
  });
}

function drawTheme(box) {
  const own = typeof draft.theme === 'object' ? draft.theme : null, set = theme => { draft.theme = theme; drawTheme(box); changed(); };
  const stripes = (b, p) => { b.firstChild.style.background = `linear-gradient(120deg, ${p.sections[0]} 34%, ${p.sections[3]} 34% 67%, ${p.accent} 67%)`; };
  const swatch = (name, p, on, go) => {
    const b = make('button', { type: 'button', className: 'swatch' }, make('i'), name);
    stripes(b, p);
    b.setAttribute('aria-pressed', on); b.onclick = go; return b;
  };
  const base = own || { main: paletteOf(draft.theme).sections[1], accent: paletteOf(draft.theme).accent };
  const names = Object.entries(palettes).map(([n, p]) => swatch(n, p, draft.theme === n, () => set(n)));
  names.push(swatch('My own colours', paletteOf(base), !!own, () => set({ ...base })));
  box.replaceChildren(make('div', { className: 'swatches' }, ...names));
  if (own) for (const [k, label] of [['main', 'Background colour'], ['accent', 'Colour of your name and buttons']]) {
    const id = `e${ids++}`, input = make('input', { type: 'color', id, value: own[k] });
    input.oninput = () => { draft.theme = { ...draft.theme, [k]: input.value }; stripes(names.at(-1), paletteOf(draft.theme)); changed(); };
    box.append(make('label', { htmlFor: id, textContent: label }), input);
  }
  if (own) box.append(make('p', { className: 'hint', textContent: 'The page makes lighter and darker shades from these two, and keeps the text easy to read.' }));
}

function draw() {
  body.replaceChildren(...parts.map((part, i) => {
    const box = make('div');
    if (part.theme) drawTheme(box); else if (part.list) drawList(part, box); else box.append(...part.fields.map(f => field(f, draft[part.object], part.at)));
    const d = make('details', { className: 'part-form', open: i === openPart, name: 'part' }, make('summary', { textContent: part.name }), box);
    d.ontoggle = () => { if (d.open) { openPart = i; show(part.at); } };
    return d;
  }));
}

// ---------- saving ----------
const fileSlots = c => [...c.featured.flatMap((a, i) => ['phone', 'desktop', 'icon'].map(k => [a, k, `app-${i + 1}-${k}`])), ...c.apps.map((a, i) => [a, 'icon', `more-${i + 1}-icon`]), [c.contact, 'resume', 'Dhruv_Resume']];

async function save(anyway) {
  const bad = body.querySelector('input:invalid');
  if (bad) { for (let d = bad.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; bad.reportValidity(); return; }
  if (store.needsKey()) {
    keyBox.hidden = false; say.textContent = 'Paste your GitHub key to save.'; keyBox.scrollIntoView({ block: 'nearest' }); return;
  }
  busy = true; saveButton.disabled = true; say.textContent = 'Saving…';
  try {
    const newest = await store.read();
    if (!anyway && !same(newest, saved)) {
      const mine = make('button', { type: 'button', className: 'small', textContent: 'Save mine' }), theirs = make('button', { type: 'button', className: 'small', textContent: 'Load the newest' });
      mine.onclick = () => save(true); theirs.onclick = () => begin(newest, newest);
      say.replaceChildren('Your site was changed somewhere else since you opened this. ', mine, ' ', theirs);
      busy = false; saveButton.disabled = false; return;
    }
    const files = [], stamp = Date.now().toString(36), slots = fileSlots(draft).map(([o, k, name]) => [o, k, name, o[k]]), next = copy(draft);
    fileSlots(next).forEach(([o, k, name]) => {
      const [, type, base64] = o[k]?.match(/^data:([^;]+);base64,(.+)$/s) || [];
      if (!base64) return;
      const path = type === 'application/pdf' ? 'Dhruv_Resume.pdf' : `img/${name}-${stamp}.${type === 'image/png' ? 'png' : 'jpg'}`;
      files.push({ path, base64 }); fresh[path] = o[k]; o[k] = path;
    });
    const done = await store.write(next, files);
    // The form stays as it is, with anything typed while this was saving.
    const now = fileSlots(next);
    slots.forEach(([o, k, , was], i) => { if (o[k] === was) o[k] = now[i][0][k]; });
    saved = next; keep(); render(copy(draft)); say.textContent = done;
  } catch (e) {
    say.textContent = e.message;
    if (store.needsKey()) keyBox.hidden = false;
  }
  busy = false; saveButton.disabled = same(draft, saved);
}

function begin(from, now) {
  saved = copy(from); draft = copy(now);
  draw(); render(copy(draft)); keep();
  const dirty = !same(saved, draft);
  saveButton.disabled = !dirty; say.textContent = dirty ? 'Your unsaved changes are back.' : 'Change anything, then save.';
  if (dirty) { const b = make('button', { type: 'button', className: 'small', textContent: 'Discard them' }); b.onclick = () => begin(saved, saved); say.append(' ', b); }
}

function build() {
  document.head.append(make('link', { rel: 'stylesheet', href: 'editor.css' }));
  body = make('div', { className: 'parts' }); say = make('p', { className: 'said' }); say.setAttribute('role', 'status');
  saveButton = make('button', { type: 'button', className: 'btn', textContent: 'Save', disabled: true, onclick: () => save() });
  keyBox = make('form', { className: 'key', hidden: true });
  if (store.keyPage) {
    keyBox.innerHTML = `<h3>Connect your GitHub</h3><ol><li><a href="${store.keyPage}" target="_blank" rel="noopener">Make a key on GitHub</a>. Under “Repository access”, choose “Only select repositories” and pick <b>portfolio</b>. Then press “Generate token” and copy it.</li><li>Paste it here.</li></ol><input class="trap" type="text" autocomplete="username" value="portfolio-editor" tabindex="-1" aria-hidden="true" readonly><label for="e-key">GitHub key</label><input id="e-key" type="password" autocomplete="current-password" spellcheck="false" required><p class="hint">This site doesn’t keep the key, so it is asked for each time you open the editor. Save it in your phone’s or browser’s password manager, and nowhere else. It stops working after 90 days.</p><button class="btn" type="submit">Connect and save</button>`;
    keyBox.onsubmit = e => {
      e.preventDefault(); const input = keyBox.querySelector('#e-key');
      try { store.setKey(input.value); } catch (x) { say.textContent = x.message; return; } finally { input.value = ''; }
      keyBox.hidden = true; save();
    };
  }
  const look = make('button', { type: 'button', className: 'small look', textContent: 'See the page' });
  look.onclick = () => { panel.classList.toggle('aside'); const aside = panel.classList.contains('aside'); look.textContent = aside ? 'Back to editing' : 'See the page'; if (aside) jump(parts[openPart].at); dispatchEvent(new Event('resize')); };
  const close = make('button', { type: 'button', className: 'small', textContent: 'Close', onclick: () => { store.forgetKey?.(); history.replaceState(null, '', location.pathname + location.search); panel.hidden = true; document.documentElement.classList.remove('editing'); jump(parts[openPart].at); dispatchEvent(new Event('resize')); } });
  panel = make('section', { className: 'editor' }, make('div', { className: 'top' }, make('h2', { textContent: 'Edit your portfolio' }), look, close), body, keyBox, make('div', { className: 'bottom' }, say, saveButton));
  panel.setAttribute('aria-label', 'Editor');
  document.body.append(panel);
}

export async function open() {
  if (store.framed) return;
  if (!panel) build();
  panel.hidden = false; panel.classList.remove('aside'); panel.querySelector('.look').textContent = 'See the page';
  document.documentElement.classList.add('editing');
  try { localStorage.setItem('editor', 'yes'); } catch {}
  showEditLink();
  dispatchEvent(new Event('resize'));
  if (draft) return;
  let newest = shown, mine = null, problem = '';
  try { newest = await store.read(); } catch (e) { problem = e.message; }
  try { mine = JSON.parse(localStorage.getItem(DRAFT)); } catch {}
  // Unsaved work keeps the version it started from, so that saving notices a change made on another device.
  if (mine?.draft) begin(mine.saved, mine.draft); else begin(newest, newest);
  if (problem) { say.textContent = problem; keyBox.hidden = !store.needsKey(); }
}
