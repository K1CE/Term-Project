(() => {
  const toggle = document.getElementById('site-nav-toggle');
  const nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  const isExpanded = () => toggle.getAttribute('aria-expanded') === 'true';
  const setExpanded = (expanded) => toggle.setAttribute('aria-expanded', String(expanded));

  toggle.addEventListener('click', () => setExpanded(!isExpanded()));

  const closeOnEscape = (event) => {
    if (event.key !== 'Escape' || !isExpanded() || toggle.offsetWidth === 0) return;
    setExpanded(false);
    toggle.focus();
  };

  toggle.addEventListener('keydown', closeOnEscape);
  nav.addEventListener('keydown', closeOnEscape);
  toggle.hidden = false;
})();
