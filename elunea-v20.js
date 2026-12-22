/* Elunea V20 — progressive enhancement marker. */
(() => {
  const activate = () => document.documentElement.classList.add('elunea-v20');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', activate, {once:true});
  else activate();
})();
