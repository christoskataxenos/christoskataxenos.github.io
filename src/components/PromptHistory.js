'use client';

import { useEffect, useState, useImperativeHandle, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { PROMPT_CATEGORIES } from '../data/journalistPrompts';

const templates = PROMPT_CATEGORIES.flatMap(c => c.prompts);
const title = id => templates.find(t => t.id === id)?.shortTitle || id;
const ratings = { ok: 'Επιτυχημένο', edit: 'Χρειάστηκε διορθώσεις', fail: 'Αποτυχημένο' };
const issues = ['Ανεπαρκή περιθώρια', 'Ελληνικό κείμενο', 'Αλλοίωση φωτογραφίας', 'Λάθος διαστάσεις', 'Κακή εμφάνιση', 'Διπλή εικόνα', 'Τεχνικό σφάλμα AI', 'Άλλο'];
const button = 'pe-secondary-btn';
let client;
function db() {
  return client ??= createClient('https://mnjgkwxdlydpdjoyqmgy.supabase.co', 'sb_publishable_t6Plaf2HC5SmW2a8WO7Ymg_UBPv4TJp', {
    auth: { storageKey: 'pe-history-auth', flowType: 'pkce' },
  });
}

function Review({ row, onSave }) {
  const [rating, rate] = useState(row.rating || '');
  const [issue, choose] = useState(row.issue || '');
  const [note, comment] = useState(row.note || '');
  const [platform, setPlatform] = useState(row.platform || '');
  return <form className="space-y-3" onSubmit={e => {
    e.preventDefault();
    onSave({ rating, issue: rating === 'ok' ? null : issue || null, note: note.trim() || null, platform: platform || null });
  }}>
    <strong>Πώς ήταν το αποτέλεσμα;</strong>
    <div className="flex flex-wrap gap-2">
      {Object.entries(ratings).map(([id,label]) => <button key={id} type="button" className={button}
        aria-pressed={rating === id} onClick={() => rate(id)}>{rating === id && '✓ '}{label}</button>)}
    </div>
    {rating && <>
      <select aria-label="Εφαρμογή AI" className="pe-input" value={platform} onChange={e => setPlatform(e.target.value)}>
        <option value="">Εφαρμογή AI (προαιρετικά)</option>
        {['Copilot','ChatGPT','Gemini','Άλλη'].map(x => <option key={x}>{x}</option>)}
      </select>
      {rating !== 'ok' && <select aria-label="Πρόβλημα" className="pe-input" value={issue} onChange={e => choose(e.target.value)}>
        <option value="">Πρόβλημα (προαιρετικά)</option>
        {issues.map(x => <option key={x}>{x}</option>)}
      </select>}
      <input className="pe-input" aria-label="Σχόλιο" placeholder="Σχόλιο (προαιρετικά)" maxLength={500} value={note} onChange={e => comment(e.target.value)} />
      <button className={button}>Αποθήκευση αξιολόγησης</button>
    </>}
  </form>;
}

export default function PromptHistory({ ref, reuse }) {
  const [user, setUser] = useState(null);
  const [open, toggle] = useState(false);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState([]);
  const [message, tell] = useState('');
  const [latest, setLatest] = useState(null);
  const [pending, setPending] = useState([]);
  const current = useRef(null);
  const sequence = useRef(0);

  async function refresh(account) {
    const n = ++sequence.current;
    const { data, error } = await db().from('pe_history').select('*').eq('owner_id', account.id)
      .order('created_at', { ascending: false }).limit(50);
    if (n !== sequence.current) return;
    if (error) return tell('Δεν φορτώθηκε το ιστορικό. Δοκίμασε ξανά.');
    setRows(data);
    if (account.app_metadata?.pe_admin) {
      const result = await db().rpc('pe_summary');
      if (n === sequence.current) setStats(result.data || []);
    }
  }

  useEffect(() => {
    const { data } = db().auth.onAuthStateChange((event, session) => {
      const account = session?.user ?? null;
      if (current.current?.id === account?.id) return;
      current.current = account;
      sequence.current++;
      setUser(account);
      setRows([]); setStats([]); setLatest(null); setPending([]); tell('');
      if (account) setTimeout(() => {
        if (current.current === account) refresh(account);
      }, 0);
    });
    return () => { data.subscription.unsubscribe(); current.current = null; };
  }, []);

  async function save(row) {
    if (!user || current.current?.id !== user.id) return;
    const { error } = await db().from('pe_history').insert(row);
    if (current.current?.id !== user.id) return;
    if (error && error.code !== '23505') {
      tell('Η αποθήκευση απέτυχε. Δοκίμασε ξανά πριν κλείσεις τη σελίδα.');
      setPending(list => list.some(x => x.id === row.id) ? list : [...list, row]);
      return;
    }
    setPending(list => list.filter(x => x.id !== row.id));
    tell('');
    setLatest(row.id);
    refresh(user);
  }

  useImperativeHandle(ref, () => ({
    record(entry) {
      if (!user) return;
      toggle(true);
      tell('Αποθήκευση…');
      setLatest(null);
      save({ ...entry, id: crypto.randomUUID() });
    },
  }));

  async function change(row, values) {
    const table = db().from('pe_history');
    const { error } = await (values ? table.update(values) : table.delete()).eq('id',row.id).select('id').single();
    if (current.current?.id !== user.id) return;
    if (error) return tell('Η αλλαγή δεν αποθηκεύτηκε. Δοκίμασε ξανά.');
    tell(values ? 'Η αξιολόγηση αποθηκεύτηκε.' : 'Η εγγραφή διαγράφηκε.');
    setLatest(null);
    refresh(user);
  }

  async function login(e) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email').trim();
    tell('Αποστολή…');
    const { error } = await db().auth.signInWithOtp({ email, options: {
      emailRedirectTo: window.location.origin + '/prompt-engineering',
    }});
    tell(error ? 'Η αποστολή απέτυχε. Έλεγξε το email ή δοκίμασε αργότερα.' : 'Άνοιξε τον σύνδεσμο του email στον ίδιο browser.');
  }

  const rated = rows.filter(r => r.rating);
  const groups = new Map();
  for (const row of stats) {
    const key = [title(row.template), row.template_version, row.platform || 'Χωρίς πλατφόρμα'].join(' · ');
    const group = groups.get(key) || { rated: 0, successes: 0, total: 0, reasons: [] };
    group.rated += row.rated;
    group.successes += row.successes;
    group.total += row.total;
    if (row.issue) group.reasons.push(row.issue + ' (' + row.total + ')');
    groups.set(key, group);
  }
  const latestRow = rows.find(r => r.id === latest);
  return <section className="mb-5 space-y-3">
    <button className={button} type="button" aria-expanded={open} onClick={() => {
      if (!open && user) refresh(user);
      toggle(!open);
    }}>{open ? 'Κλείσιμο ιστορικού' : 'Ιστορικό & αξιολογήσεις'}{user && ' · Ενεργό'}</button>
    {pending.length > 0 && <button className={button} onClick={() => pending.forEach(save)}>
      Εκκρεμούν {pending.length} εγγραφές μόνο σε αυτή την καρτέλα · Επανάληψη
    </button>}
    {open && <div className="rounded-xl border p-4 space-y-4">
      {!user ? <form onSubmit={login} className="space-y-3">
        <p>Η σύνδεση είναι προαιρετική. Όσο είσαι συνδεδεμένος, κάθε αντιγραφή αποθηκεύει ιδιωτικά στο Supabase τα πεδία και το prompt, χωρίς φωτογραφίες. Ο διαχειριστής βλέπει συγκεντρωτικά στατιστικά.</p>
        <input aria-label="Email" type="email" name="email" placeholder="Email" required className="pe-input" />
        <button className={button}>Σύνδεση με email και ενεργοποίηση ιστορικού</button>
      </form> : <>
        <div className="flex flex-wrap items-center gap-3">
          <span className="break-all">{user.email}</span>
          <button className={button} onClick={async () => {
            const { error } = await db().auth.signOut({ scope: 'local' });
            if (error) tell('Η αποσύνδεση απέτυχε.');
          }}>Αποσύνδεση</button>
        </div>
        {latestRow && <Review key={latestRow.id} row={latestRow} onSave={v => change(latestRow,v)} />}
        <p>Πρόσφατες αντιγραφές (έως 50) · {rows.length} συνολικά · {rows.length-rated.length} χωρίς αξιολόγηση
          {rated.length > 0 && ' · Επιτυχία ' + Math.round(100*rated.filter(r=>r.rating==='ok').length/rated.length) + '%'}
        </p>
        <div className="max-h-80 overflow-y-auto space-y-2">
          {rows.map(row => <details className="border-t py-2" key={row.id}>
            <summary className="cursor-pointer break-words">{title(row.template)} · {new Date(row.created_at).toLocaleString('el-GR')} · {ratings[row.rating] || 'Αξιολόγηση'}<br/>
              {String(Object.values(row.fields)[0] || '').slice(0,80)}</summary>
            <p className="text-sm">{row.template_version} · {row.ratio}</p>
            <pre className="pe-mono pe-raw-pre">{row.prompt}</pre>
            {latest !== row.id && <Review row={row} onSave={v=>change(row,v)} />}
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={button} onClick={() => { reuse(row); toggle(false); }}>Επαναχρησιμοποίηση</button>
              <button className={button} onClick={() => { if (window.confirm('Να διαγραφεί οριστικά η εγγραφή;')) change(row,null); }}>Διαγραφή</button>
            </div>
          </details>)}
        </div>
        {user.app_metadata?.pe_admin && <details>
          <summary>Στατιστικά διαχειριστή</summary>
          {[...groups].map(([key,s]) => <p key={key}>{key} · {s.total} χρήσεις · {s.rated} αξιολογήσεις
            {s.rated > 0 && ' · Επιτυχία ' + Math.round(100*s.successes/s.rated) + '%'}
            {s.reasons.length > 0 && ' · ' + s.reasons.join(', ')}</p>)}
        </details>}
      </>}
      <p role="status">{message}</p>
    </div>}
  </section>;
}
