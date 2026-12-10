const manifestURL = new URL('./model-release.json', import.meta.url);
const repositoryURL = new URL('../', import.meta.url);
const start = document.getElementById('start');
const status = document.getElementById('status');
const startWasDisabled = start.disabled;
start.disabled = true;

try {
  const response = await fetch(manifestURL, {
    cache: 'no-cache',
    credentials: 'same-origin',
    redirect: 'error',
  });
  if (!response.ok) throw Error('The preview model manifest could not load.');
  const release = await response.json();
  if (release.schemaVersion !== 1 || typeof release.engine !== 'string' ||
      !Number.isSafeInteger(release.model?.bytes) || release.model.bytes <= 0) {
    throw Error('Unexpected preview model manifest.');
  }

  const engineURL = new URL(release.engine, manifestURL);
  if (engineURL.origin !== repositoryURL.origin || engineURL.username || engineURL.password ||
      !engineURL.pathname.startsWith(repositoryURL.pathname) ||
      !engineURL.pathname.endsWith('/preview.mjs') || engineURL.pathname === new URL(import.meta.url).pathname) {
    throw Error('Unexpected preview model engine.');
  }

  await import(engineURL.href);
  const versionLabel = typeof release.displayName === 'string' && /^R[0-9]+$/.test(release.displayName)
    ? release.displayName
    : '';
  if (versionLabel) document.title = `${document.title} | ${versionLabel}`;
  if (/^Initial download: [0-9.]+ MB\.$/.test(status.textContent.trim())) {
    const prefix = versionLabel ? `${versionLabel} · ` : '';
    status.textContent = `${prefix}Initial download: ${(release.model.bytes / 1e6).toFixed(1)} MB.`;
  }
  start.disabled = startWasDisabled;
} catch (error) {
  status.textContent = 'The 3D model could not load. Reload the page to try again.';
  console.error(error);
}
