// Shell, state and routing. State lives in memory and is mirrored to this browser only.
const NAV = [['overview', 'Overview', 'LayoutDashboard'], ['bureausync', 'BureauSync', 'GitCompareArrows'], ['recovery-shield', 'Recovery Shield', 'ShieldCheck'], ['rights', 'RBI Rights Tracker', 'Scale'], ['disputes', 'My Disputes', 'Files'], ['compensation', 'Compensation Tracker', 'IndianRupee'], ['vault', 'Document Vault', 'FolderLock'], ['assistant', 'AI Assistant', 'Sparkles'], ['preferences', 'Settings', 'Settings']];
const readHash = () => { const x = location.hash.slice(1); return x === 'lender' || /^case-/.test(x) || NAV.some(n => n[0] === x) ? x : 'overview'; };

function useOutside(on, close) {
  const ref = useRef();
  useEffect(() => { if (!on) return; const f = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) close(); }; document.addEventListener('mousedown', f); document.addEventListener('keydown', f); return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', f); }; }, [on]);
  return ref;
}
function Bell({ list }) {
  const { s, go, act } = useApp(); const [on, setOn] = useState(false), ref = useOutside(on, () => setOn(false));
  const items = [];
  for (const x of list) {
    if (s.prefs.deadline && x.st === 'overdue') items.push(['red', `${x.c.inst} is ${plural(-x.a.remaining, 'day')} past the deadline`, x.c.id]);
    if (s.prefs.deadline && x.st === 'progress' && x.a.tone === 'amber' && !x.a.rule.notDeadline) items.push(['amber', `${x.c.inst}: ${remainText(x.a).toLowerCase()}`, x.c.id]);
    if (s.prefs.lender && x.st === 'verify') items.push(['amber', `${x.c.inst} replied. Check the outcome`, x.c.id]);
    if (s.prefs.payment && x.st === 'payment') items.push(['amber', `${inr(x.a.estimate)} expected from ${x.c.inst}`, x.c.id]);
  }
  const unread = s.seen !== items.map(i => i[1]).join('|');
  return html`<div class="relative" ref=${ref}><button type="button" aria-label=${`Notifications, ${items.length}`} aria-expanded=${on} onClick=${() => { setOn(!on); act(d => { d.seen = items.map(i => i[1]).join('|'); }); }} class="relative grid size-11 place-items-center rounded-xl border bg-white hover:bg-brand-50"><${Icon} n="Bell" />${items.length > 0 && unread && html`<span class="num absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[12px] font-bold text-white">${items.length}</span>`}</button>
    ${on && html`<div class="rise fixed inset-x-4 top-16 z-40 rounded-2xl border bg-white p-2 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-13 sm:w-80"><p class="px-3 py-2 font-semibold">Notifications</p>${items.length ? items.map(([t, x, id]) => html`<button key=${id + x} type="button" onClick=${() => { setOn(false); go('case-' + id); }} class="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-ground"><span class=${`size-2.5 shrink-0 rounded-full ${t === 'red' ? 'bg-red-600' : 'bg-amber-500'}`}></span>${x}</button>`) : html`<p class="px-3 pb-3 text-sm text-mute">Nothing needs your attention.</p>`}</div>`}</div>`;
}
function DateCtl() {
  const { s, act, open } = useApp(); const [on, setOn] = useState(false), ref = useOutside(on, () => setOn(false));
  const mv = n => act(d => { d.today = addDays(d.today, n); });
  return html`<div class="relative" ref=${ref}><button type="button" onClick=${() => setOn(!on)} aria-expanded=${on} class="num flex min-h-11 items-center gap-2 rounded-xl border bg-white px-3 text-sm font-medium hover:bg-brand-50"><${Icon} n="CalendarDays" s=${16} cx="text-brand-600" /><span class="hidden text-mute xl:inline">Demo date</span>${fmt(s.today)}<${Icon} n="ChevronDown" s=${14} /></button>
    ${on && html`<div class="rise fixed inset-x-4 top-16 z-40 rounded-2xl border bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-13 sm:w-72"><p class="font-semibold">Move time forward</p><p class="mt-1 text-sm text-mute">Deadlines and estimates recalculate everywhere.</p><div class="mt-3 grid grid-cols-3 gap-2"><${Btn} v="soft" sm onClick=${() => mv(1)}>+1 day<//><${Btn} v="soft" sm onClick=${() => mv(7)}>+7 days<//><${Btn} v="soft" sm onClick=${() => mv(30)}>+30 days<//></div><${Btn} v="line" sm icon="RotateCcw" cx="mt-3 w-full" onClick=${() => { setOn(false); open('reset'); }}>Reset Demo<//></div>`}</div>`;
}
const Logo = () => html`<span class="flex items-center gap-2.5"><span class="grid size-9 place-items-center rounded-xl bg-brand-700 text-white"><${Icon} n="FileCheck2" s=${20} /></span><span class="leading-tight"><b class="block text-base font-bold tracking-tight">Oolka Resolve</b><span class="block text-[13px] text-mute">Product concept</span></span></span>`;

function Root({ initial }) {
  const [s, setS] = useState(initial), ref = useRef(initial);
  const [route, setRoute] = useState(readHash), [filter, setFilter] = useState('all'), [modal, setModal] = useState(null), [toast, setToast] = useState(null), [menu, setMenu] = useState(false), [prof, setProf] = useState(false);
  const profRef = useOutside(prof, () => setProf(false));
  const main = useRef();
  const say = (t, tone = 'green') => setToast({ t, tone, k: Math.random() });
  const put = n => { ref.current = n; setS(n); try { localStorage.setItem(STORE_KEY, JSON.stringify(n)); } catch { /* private mode: keep in memory only */ } };
  const act = (f, msg, tone) => { const d = structuredClone(ref.current); f(d); put(d); if (msg) say(msg, tone); };
  const go = (v, f) => { if (v === 'disputes') setFilter(FILTERS.some(x => x[0] === f) ? f : 'all'); setModal(null); setMenu(false); if (location.hash.slice(1) !== v) location.hash = v; setRoute(v); main.current?.scrollTo(0, 0); };
  const open = (type, props = {}) => setModal({ type, props, k: Math.random() }), close = () => setModal(null);
  const reset = () => { put(seed()); go('overview'); say('Demo reset to sample data'); };
  useEffect(() => { const f = () => { setRoute(readHash()); main.current?.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3800); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { window.claude?.hot?.snapshot?.(() => ref.current); }, []);
  const list = useMemo(() => s.cases.map(c => { const a = assess(c, s.today, s.rules, s.cal); return { c, a, st: statusOf(c, a) }; }), [s]);
  const app = { s, act, say, go, open, close, reset, list };
  const lender = route === 'lender', M = modal && MODALS[modal.type];
  const view = lender ? html`<${Lender} />` : /^case-/.test(route) ? html`<${CasePage} id=${route.slice(5)} key=${route} />` : { overview: Overview, bureausync: BureauSync, 'recovery-shield': Recovery, rights: Rights, compensation: Compensation, vault: Vault, assistant: Assistant, preferences: Settings }[route] ? h({ overview: Overview, bureausync: BureauSync, 'recovery-shield': Recovery, rights: Rights, compensation: Compensation, vault: Vault, assistant: Assistant, preferences: Settings }[route]) : html`<${Disputes} filter=${filter} setFilter=${setFilter} />`;
  const act2 = /^case-/.test(route) ? 'disputes' : route, warn = list.filter(x => x.st === 'overdue').length;
  const side = html`<div class="flex h-full flex-col"><div class="px-5 py-5"><${Logo} /></div>
    <div class="px-4"><${Btn} icon="Plus" cx="w-full" onClick=${() => { setMenu(false); if (lender) go('disputes'); open('raise'); }}>Raise New Dispute<//></div>
    <nav aria-label="Main" class="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3">${NAV.map(([k, t, i]) => html`<a key=${k} href=${'#' + k} onClick=${e => { e.preventDefault(); go(k); }} aria-current=${act2 === k ? 'page' : undefined} class=${`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${act2 === k ? 'bg-brand-50 text-brand-700' : 'text-mute hover:bg-ground hover:text-ink'}`}><${Icon} n=${i} />${t}${k === 'disputes' && warn > 0 && html`<span class="num ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-red-50 px-1.5 text-[13px] font-semibold text-red-700" title="Overdue">${warn}</span>`}</a>`)}</nav>
    <p class="border-t px-5 py-4 text-[13px] leading-snug text-mute">Your loan is paid. Let’s make sure it’s closed.</p></div>`;
  return html`<${App$.Provider} value=${app}><div class="flex h-full">
    <aside class="hidden w-64 shrink-0 border-r bg-white lg:block">${side}</aside>
    ${menu && html`<div class="fixed inset-0 z-40 bg-[#1b1726]/45 lg:hidden" onClick=${() => setMenu(false)}><aside class="h-full w-72 max-w-[85%] bg-white" onClick=${e => e.stopPropagation()}>${side}</aside></div>`}
    <div class="flex flex-1 flex-col">
      <header class="z-30 flex flex-wrap items-center gap-2 border-b bg-white px-4 py-2.5 sm:px-6"><button type="button" aria-label="Open menu" onClick=${() => setMenu(true)} class="grid size-11 place-items-center rounded-xl hover:bg-ground lg:hidden"><${Icon} n="Menu" s=${20} /></button>
        <div role="group" aria-label="View" class="order-last flex w-full rounded-xl bg-zinc-100 p-1 sm:order-none sm:w-auto">${[['Borrower View', 'overview', !lender], ['Lender View', 'lender', lender]].map(([t, r, on]) => html`<button key=${r} type="button" aria-pressed=${on} onClick=${() => !on && go(r)} class=${`min-h-9 flex-1 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition ${on ? 'bg-white text-brand-700 shadow-sm' : 'text-mute hover:text-ink'}`}>${t}</button>`)}</div>
        <div class="ml-auto flex items-center gap-2"><${DateCtl} /><${Bell} list=${list} />
          <div class="relative" ref=${profRef}><button type="button" aria-label="Profile" aria-expanded=${prof} onClick=${() => setProf(!prof)} class="flex min-h-11 items-center gap-2.5 rounded-xl px-1 hover:bg-ground xl:px-2"><span class="grid size-9 place-items-center rounded-full bg-brand-700 text-sm font-bold text-white">RS</span><span class="hidden text-sm font-semibold xl:block">${s.user.name}</span></button>
            ${prof && html`<div class="rise absolute right-0 top-13 z-40 w-64 rounded-2xl border bg-white p-2 shadow-xl"><div class="px-3 py-2"><p class="font-semibold">${s.user.name}</p><p class="text-[13px] text-mute">Fictional user, ${s.user.city}</p></div>${[['Settings', 'Settings', () => go('preferences')], ['Consent', 'ShieldCheck', () => go('vault')], ['Reset Demo', 'RotateCcw', () => open('reset')]].map(([t, i, on]) => html`<button key=${t} type="button" onClick=${() => { setProf(false); on(); }} class="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm hover:bg-ground"><${Icon} n=${i} cx="text-mute" />${t}</button>`)}</div>`}</div></div></header>
      <main ref=${main} class="relative flex-1 overflow-y-auto"><p class="bg-brand-50 px-4 py-1.5 text-center text-[13px] text-brand-800">Simulated demo. All people, lenders and amounts are fictional, and nothing is sent.</p><div class="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">${view}</div></main></div></div>
    ${M && html`<${M} key=${modal.k} ...${modal.props} close=${close} />`}
    <div aria-live="polite" class="pointer-events-none fixed inset-x-4 bottom-5 z-[60] flex justify-center">${toast && html`<div key=${toast.k} class="rise flex max-w-md items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-xl"><${Icon} n=${toast.tone === 'red' ? 'AlertTriangle' : toast.tone === 'amber' ? 'Info' : 'CheckCircle2'} cx=${toast.tone === 'red' ? 'text-red-400' : toast.tone === 'amber' ? 'text-amber-400' : 'text-emerald-400'} />${toast.t}</div>`}</div><//>`;
}

function start(data) {
  let init = data && data.cases ? data : null;
  if (!init) try { const x = JSON.parse(localStorage.getItem(STORE_KEY)); if (x?.cases && x.lender) init = x; } catch { /* no saved demo */ }
  ReactDOM.createRoot(document.getElementById('root')).render(h(Root, { initial: init || seed() }));
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
