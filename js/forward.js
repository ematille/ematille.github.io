/* Forwards an old address to its new home, keeping the query and hash.
   <script src="/js/forward.js" defer data-target="/scheme/app/" data-param="moved=1"></script> */
(function (root) {
'use strict';

function forwardUrl(loc, target, extraParam) {
  if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//')) return '/';
  const hashAt = target.indexOf('#');
  const path = hashAt >= 0 ? target.slice(0, hashAt) : target;
  const targetHash = hashAt >= 0 ? target.slice(hashAt) : '';
  const params = (loc.search || '').replace(/^\?/, '').split('&').filter(Boolean);
  if (extraParam && !params.includes(extraParam)) params.push(extraParam);
  return path + (params.length ? '?' + params.join('&') : '') + (loc.hash || targetHash);
}

const api = { forwardUrl };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else {
  root.EmatilleForward = api;
  const s = root.document.currentScript;
  if (s && s.dataset.target) root.location.replace(forwardUrl(root.location, s.dataset.target, s.dataset.param));
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
