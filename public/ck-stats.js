(() => {
  'use strict';
  const id = ''; // Set only after configuring the GA4 web stream.
  if (!/^G-[A-Z0-9]+$/.test(id) || location.origin !== 'https://christoskataxenos.com' ||
      window !== window.top || document.getElementById('ck-stats')) return;

  const key = 'ck.analytics.v1.' + id;
  const pages = new Map([
    ['/', 'Home'], ['/prompt-engineering', 'Prompts'], ['/blog', 'Blog'],
    ['/projects', 'Projects'], ['/portfolio', 'Portfolio'], ['/bio', 'Bio'],
    ['/Eap-online-compiler', 'EAP'], ['/Eap-online-compiler/editor', 'PLH10'],
    ['/Eap-online-compiler/pli11', 'PLH11'], ['/Eap-online-compiler/pli11-classes', 'Classes']
  ]);
  const actions = {
    Prompts: ['prompt_generated', 'prompt_copied'],
    PLH10: ['eap_run', 'eap_debug', 'eap_import'],
    PLH11: ['eap_diagrams_compiled', 'eap_ddp_view', 'eap_dfd_view'],
    Classes: ['eap_classes_compiled'],
    Portfolio: ['github_click'], Projects: ['github_click'], Home: ['github_click']
  };
  function route() {
    const path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/$/, '') || '/';
    if (pages.has(path)) return path;
    if (path.startsWith('/blog/')) return '/blog/article';
    if (path.startsWith('/projects/')) return '/projects';
    return '';
  }
  const read = () => {
    try { return localStorage.getItem(key); } catch { return 'no'; }
  };
  const host = document.createElement('div');
  host.id = 'ck-stats';
  const root = host.attachShadow({mode:'open'});
  const el = (name, text) => {
    const node = document.createElement(name);
    node.textContent = text;
    root.append(node);
    return node;
  };
  el('style', `
    :host {position:fixed;bottom:max(8px,env(safe-area-inset-bottom));left:8px;z-index:2147483646;
      font:14px/1.45 system-ui;color:#e7edf5;max-width:calc(100vw - 16px)}
    section {width:380px;max-width:100%;box-sizing:border-box;padding:16px;background:#172131;
      border:1px solid #53677d;border-radius:14px;max-height:70vh;overflow:auto}
    p {margin:8px 0} a {color:#98dafa} footer {display:flex;gap:8px;margin-top:12px}
    button {flex:1;background:#27384b;border:1px solid #758ca2;color:#edf4fc;border-radius:9px;
      padding:9px;font:inherit;cursor:pointer} button:hover,button:focus-visible {border-color:#9ce3ff}
    button.small {font-size:12px;padding:4px 8px}
  `);
  const settings = el('button', 'Cookies');
  settings.className = 'small';
  const box = el('section', '');
  box.setAttribute('aria-label','Στατιστικά / Analytics');
  box.innerHTML = `<strong>Προαιρετικά στατιστικά · Optional analytics</strong>
    <p>Με την άδειά σου το Google Analytics χρησιμοποιεί cookies για επισκέψεις και ενέργειες σε αυτόν τον ιστότοπο. Η Google λαμβάνει στοιχεία συσκευής και σύνδεσης. Μπορείς να αλλάξεις γνώμη από το Cookies.</p>
    <p>With permission, Google Analytics uses cookies for visits and actions across this site. Google receives device and connection data. Change your choice under Cookies.</p>
    <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">Google · Απόρρητο / Privacy</a>
    <footer><button>Απόρριψη / Reject</button><button>Αποδοχή / Accept</button></footer>`;
  const [reject, accept] = box.querySelectorAll('button');
  let frame, last = '', ready = false, queue = [];
  function panel(open) {
    box.hidden = !open;
    settings.hidden = open;
  }
  function stop() {
    frame?.remove();
    frame = null;
    ready = false;
    queue = [];
    last = '';
  }
  function send(name, path) {
    if (!frame || read() !== 'yes') return;
    if (!ready) {
      if (queue.length < 20) queue.push([name,path]);
      return;
    }
    const w = frame.contentWindow;
    if (!w?.dataLayer) return;
    w.dataLayer.push((function(){ return arguments; })('event', name, {
      page_location: location.origin + path, page_title: pages.get(path) || 'Article',
      page_referrer: '', send_to: id
    }));
  }
  function start() {
    // The tag runs in a blank document with no referrer, forms, editor or history changes.
    const node = document.createElement('iframe');
    node.hidden = true;
    node.title = 'Analytics';
    node.referrerPolicy = 'no-referrer';
    node.src = '/ck-measure.html';
    frame = node;
    node.onload = () => {
      if (frame !== node || read() !== 'yes') return;
      const w = node.contentWindow;
      if (w.location.pathname !== '/ck-measure.html') return;
      w.dataLayer = [];
      function tag() { w.dataLayer.push(arguments); }
      tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',
        ad_user_data:'denied',ad_personalization:'denied'});
      tag('js', new Date());
      tag('config', id, {send_page_view:false, allow_google_signals:false,
        allow_ad_personalization_signals:false, cookie_domain:'none',
        cookie_expires:15552000, cookie_update:false, page_referrer:'',
        page_location:location.origin + last, page_title:pages.get(last) || 'Article'});
      const script = w.document.createElement('script');
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      w.document.head.append(script);
      ready = true;
      queue.splice(0).forEach(args => send(...args));
    };
    document.body.append(node);
  }
  function sync() {
    const path = route();
    host.hidden = !path;
    if (!path || read() !== 'yes') return stop();
    if (!frame) start();
    if (last !== path) {
      last = path;
      send('page_view',path);
    }
  }
  function choose(value) {
    try { localStorage.setItem(key,value); } catch { stop(); panel(false); return; }
    if (value === 'no') {
      stop();
      for (const name of ['_ga','_ga_' + id.slice(2)]) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      }
    }
    panel(false);
    sync();
    settings.focus();
  }
  settings.onclick = () => { panel(true); reject.focus(); };
  reject.onclick = () => choose('no');
  accept.onclick = () => choose('yes');
  document.body.append(host);
  panel(!read());
  window.addEventListener('storage', e => {
    if (!e.key || e.key === key) { panel(!read()); sync(); }
  });
  window.addEventListener('pageshow', sync);
  window.addEventListener('pagehide', stop);
  window.addEventListener('ck-route', sync);
  window.addEventListener('ck-action', e => {
    const path = route();
    if (path && path === last && actions[pages.get(path)]?.includes(e.detail)) send(e.detail,path);
  });
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (a && /^https:\/\/github\.com\//.test(a.href) && actions[pages.get(route())]?.includes('github_click'))
      send('github_click',route());
  });
  sync();
})();
