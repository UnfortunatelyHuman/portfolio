// Where the editor reads and saves: the GitHub repository behind this site.
// Saving needs a GitHub key (a fine-grained token for this one repository). It is typed in by the owner, sent only to
// api.github.com, and never stored: every other site at unfortunatelyhuman.github.io shares this site's browser storage
// and could read it there. Closing the editor or the tab forgets it. Without it nobody can change anything.
const repo = 'UnfortunatelyHuman/portfolio', branch = 'main', api = `https://api.github.com/repos/${repo}`;

export const canUpload = true;
export const keyPage = `https://github.com/settings/personal-access-tokens/new?name=Portfolio+editor&description=Lets+me+edit+my+portfolio&target_name=${repo.split('/')[0]}&expires_in=90&contents=write`;
// Another site could show this page inside its own and trick the owner into pressing Save. The editor stays shut there.
export const framed = window.top !== window.self;
let key = null;
export const needsKey = () => !key;
export const forgetKey = () => { key = null; };
export function setKey(value) {
  value = value.trim();
  // The older kind of key (ghp_…) opens every repository, so it is refused.
  if (!/^github_pat_\w{20,}$/.test(value)) throw new Error('That is not the right kind of key. Use the link above to make one. It starts with github_pat_.');
  key = value;
}

async function call(path, body, method = body ? 'POST' : 'GET', raw = false) {
  let r;
  try {
    r = await fetch(api + path, {
      method, cache: 'no-store', body: body && JSON.stringify(body),
      headers: { ...(key && { Authorization: `Bearer ${key}` }), Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
    });
  } catch { throw new Error('GitHub could not be reached. Check your connection and save again.'); }
  if (r.status === 401) { forgetKey(); throw new Error('GitHub no longer accepts this key. Make a new one and paste it below.'); }
  if (r.status === 403 || r.status === 404) { forgetKey(); throw new Error('This key can’t change your portfolio. Make one that includes the portfolio repository, with Contents set to “Read and write”.'); }
  if (!r.ok) throw Object.assign(new Error('GitHub did not accept the change. Your edits are still here, so try saving again.'), { status: r.status });
  return raw ? r.text() : r.json();
}

const head = async () => (await call(`/git/ref/heads/${branch}`)).object.sha;

// The newest saved version, straight from GitHub, because the site itself can lag by a few minutes. The repository is
// public, so reading works without a key too, up to GitHub's hourly limit. After that the site's own copy will do.
export async function read() {
  const hadKey = !!key;
  try { return JSON.parse(await call(`/contents/content.json?ref=${await head()}`, null, 'GET', true)); } catch (e) { if (hadKey) throw e; }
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
