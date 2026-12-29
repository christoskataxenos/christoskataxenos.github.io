const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../public/ck-stats.js'), 'utf8');

function simulate(enabled = true) {
  const handlers = {};
  const requests = [];
  const controls = [{focus() {}}, {focus() {}}];
  const location = {origin:'https://christoskataxenos.com', pathname:'/Eap-online-compiler/editor.html',
    search:'?text=SECRET',hash:'#z=SECRET'};
  let choice, frame;
  const document = {
    title:'SECRET',referrer:'https://example.org/SECRET',
    getElementById() {}, addEventListener() {},
    body:{append(node) { if (node.contentWindow) frame = node; }},
    createElement(tag) {
      if (tag === 'iframe') return {
        remove(){frame = null;},
        contentWindow:{ location:{pathname:'/ck-measure.html'}, document:{
          createElement(){return {};}, head:{append(script){ requests.push(script); }}
        }}
      };
      return {setAttribute(){},append(){},focus(){},attachShadow(){return this;},querySelectorAll(){return controls;}};
    }
  };
  const window = {addEventListener(key, fn){ handlers[key] = fn; }};
  window.top = window;
  const localStorage = {getItem(){return choice;},setItem(k,v){choice=v;}};
  const code = source.replace(/const id = '[^']*'/, enabled ? "const id = 'G-TEST123456'" : "const id = ''");
  vm.runInNewContext(code,{document,window,location,localStorage});
  return {controls,requests,handlers,location,get frame(){return frame;}};
}

test('disabled, undecided and rejected do not load Google', () => {
  assert.equal(simulate(false).controls[0].onclick, undefined);
  const s = simulate();
  assert.ok(!s.frame);
  s.controls[0].onclick();
  assert.ok(!s.frame);
  assert.equal(s.requests.length,0);
});

test('allowlisted events, clean SPA routes and withdrawal', () => {
  const s = simulate();
  const act = detail => s.handlers['ck-action']({detail});
  act('eap_import');
  s.controls[1].onclick();
  assert.equal(s.frame.referrerPolicy,'no-referrer');
  s.frame.onload();
  assert.equal(s.requests.length,1);
  act('SECRET');
  act('eap_run');
  s.location.pathname = '/prompt-engineering';
  s.handlers['ck-route']();
  s.handlers['ck-route']();
  act('prompt_copied');
  act('eap_run');
  const data = s.frame.contentWindow.dataLayer;
  assert.equal(data[2][2].send_page_view,false);
  assert.equal(data[0][2].ad_storage,'denied');
  assert.doesNotMatch(JSON.stringify(data), /SECRET/);
  assert.equal(data.slice(3).map(x=>x[1]).join(','),'page_view,eap_run,page_view,prompt_copied');
  s.controls[0].onclick();
  act('prompt_copied');
  assert.equal(data.length,7);
  assert.ok(!s.frame);
});

test('revocation while the frame is loading cancels the queued page view', () => {
  const s = simulate();
  s.controls[1].onclick();
  const node = s.frame;
  s.controls[0].onclick();
  node.onload();
  assert.equal(s.requests.length,0);
});
