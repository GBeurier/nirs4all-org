// Reviewed release links also work when registry requests are rate limited.
// Live badges on the homepage take precedence over this dated snapshot.
(() => {
  const valid = value => /^\d+\.\d+\.\d+$/.test(value);
  function display(el, version, prefix, source) {
    if (!valid(version) || (source === 'snapshot' && el.dataset.releaseSource === 'registry')) return;
    el.textContent = prefix ? 'v' + version : version;
    el.dataset.releaseSource = source;
  }
  function update(owner, version, source) {
    if (owner === 'nirs4all' || owner === 'nirs4all-studio') {
      const key = owner === 'nirs4all' ? 'lib' : 'studio';
      document.querySelectorAll(`[data-${key}-version]`).forEach(el => display(el, version, false, source));
      document.querySelectorAll(`[data-${key}-version-prefix]`).forEach(el => display(el, version, true, source));
    }
  }
  const badges = document.querySelectorAll('.eco-ver[data-ver]');
  fetch('assets/releases.json')
    .then(response => response.json())
    .then(({ owners, as_of }) => {
      document.querySelectorAll('[data-releases-date]').forEach(el => {
        el.dateTime = as_of;
        el.textContent = new Date(as_of).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
      });
      document.querySelectorAll('[data-owner-version]').forEach(el => {
        display(el, owners[el.dataset.ownerVersion]?.version, false, 'snapshot');
      });
      document.querySelectorAll('a[data-owner-link]').forEach(el => {
        const url = owners[el.dataset.ownerLink]?.url;
        if (url) el.href = url;
      });
      Object.entries(owners).forEach(([name, entry]) => update(name, entry.version, 'snapshot'));
      badges.forEach(el => {
        const [registry, pkg] = el.dataset.ver.split(':');
        // An R source tag may precede the R-universe package.
        if (registry !== 'ru') display(el, owners[pkg]?.version, true, 'snapshot');
      });
    }).catch(() => {});

  const json = url => fetch(url).then(response => {
    if (!response.ok) throw new Error('Registry unavailable');
    return response.json();
  });
  const registries = {
    pypi: pkg => json(`https://pypi.org/pypi/${pkg}/json`).then(data => data.info.version),
    ru: pkg => json(`https://gbeurier.r-universe.dev/api/packages/${pkg}`).then(data => data.Version),
    gh: repo => repo === 'nirs4all-ui'
      ? json('https://registry.npmjs.org/nirs4all-ui/latest').then(data => data.version)
      : json(`https://api.github.com/repos/GBeurier/${repo}/releases/latest`).then(data => data.tag_name.replace(/^v/, '')),
  };
  if (document.querySelector('[data-lib-version], [data-lib-version-prefix]')) {
    registries.pypi('nirs4all').then(v => update('nirs4all', v, 'registry')).catch(() => {});
  }
  if (document.querySelector('[data-studio-version], [data-studio-version-prefix]')) {
    registries.gh('nirs4all-studio').then(v => update('nirs4all-studio', v, 'registry')).catch(() => {});
  }
  badges.forEach(el => {
    const [src, pkg] = el.dataset.ver.split(':');
    if (registries[src]) registries[src](pkg).then(v => display(el, v, true, 'registry')).catch(() => {});
  });
})();
