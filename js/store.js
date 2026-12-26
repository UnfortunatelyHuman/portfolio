// Where the editor reads and saves: the GitHub repository behind this site.
// Saving needs a GitHub key (a fine-grained token for this one repository). It is typed in by the owner, kept only
// in their own browser, and sent only to api.github.com. Without it nobody can change anything.
const repo = 'UnfortunatelyHuman/portfolio', branch = 'main', api = `https://api.github.com/repos/${repo}`;
const NAME = 'portfolio-key';

export const canUpload = true;
export const keyPage = `https://github.com/settings/personal-access-tokens/new?name=Portfolio+editor&description=Lets+me+edit+my+portfolio&target_name=${repo.split('/')[0]}&expires_in=366&contents=write`;
const from = box => { try { return window[box].getItem(NAME); } catch { return null; } };      // some browsers block storage
let key = from('sessionStorage') || from('localStorage');
export const needsKey = () => !key;
export function setKey(value, remember) {
  key = value.trim();
  try { (remember ? localStorage : sessionStorage).setItem(NAME, key); } catch {}
}
export function forgetKey() {
  key = null;
  for (const box of ['localStorage', 'sessionStorage']) try { window[box].removeItem(NAME); } catch {}
}

async function call(path, body, method = body ? 'POST' : 'GET', raw = false) {
  let r;
  try {
    r = await fetch(api + path, {
      method, cache: 'no-store', body: body && JSON.stringify(body),
      headers: { Authorization: `Bearer ${key}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
    });
  } catch { throw new Error('GitHub could not be reached. Check your connection and save again.'); }
  if (r.status === 401) { forgetKey(); throw new Error('GitHub no longer accepts this key. Make a new one and paste it below.'); }
  if (r.status === 403 || r.status === 404) { forgetKey(); throw new Error('This key can’t change your portfolio. Make one that includes the portfolio repository, with Contents set to “Read and write”.'); }
  if (!r.ok) throw Object.assign(new Error('GitHub did not accept the change. Your edits are still here, so try saving again.'), { status: r.status });
  return raw ? r.text() : r.json();
}

const head = async () => (await call(`/git/ref/heads/${branch}`)).object.sha;

// The newest saved version. With a key it comes straight from GitHub, because the site itself can lag by a few minutes.
export async function read() {
  if (key) return JSON.parse(await call(`/contents/content.json?ref=${await head()}`, null, 'GET', true));
  return (await fetch('content.json', { cache: 'no-cache' })).json();
}

// Everything goes in as one commit: the words and any new files ({ path, base64 }). Replaced pictures stay in the
// repository, so going back to an older version always works.
export async function write(content, files) {
  const parent = await head(), base = (await call(`/git/commits/${parent}`)).tree.sha;
  const tree = [{ path: 'content.json', mode: '100644', type: 'blob', content: JSON.stringify(content, null, 2) + '\n' }];
  for (const f of files) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: (await call('/git/blobs', { content: f.base64, encoding: 'base64' })).sha });
  const next = await call('/git/trees', { base_tree: base, tree });
  const commit = await call('/git/commits', { message: 'Update portfolio details', tree: next.sha, parents: [parent] });
  await call(`/git/refs/heads/${branch}`, { sha: commit.sha, force: false }, 'PATCH');
  return 'Saved. Your site shows it in a minute or two.';
}
