// Shared React pieces. Markup uses htm, which is JSX-like syntax with no build step.
const { useState, useEffect, useMemo, useRef, useContext, createContext } = React;
const h = (type, props, ...kids) => {
  if (props && props.class != null) { const { class: k, ...rest } = props; props = { ...rest, className: k }; }
  return React.createElement(type, props, ...kids);
};
const html = htm.bind(h);
const R = Recharts;
const App$ = createContext(null);
const useApp = () => useContext(App$);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

const Icon = ({ n, s = 18, cx = '' }) => { const C = LucideReact[n] || LucideReact.Circle; return html`<${C} size=${s} strokeWidth=${1.9} className=${'shrink-0 ' + cx} aria-hidden="true" />`; };
const TONES = {
  green: 'bg-emerald-50 text-emerald-800', amber: 'bg-amber-50 text-amber-900', red: 'bg-red-50 text-red-800',
  violet: 'bg-brand-50 text-brand-700', grey: 'bg-zinc-100 text-zinc-700',
};
const TICON = { green: 'text-emerald-600', amber: 'text-amber-600', red: 'text-red-600', violet: 'text-brand-600', grey: 'text-zinc-500' };
const Badge = ({ tone = 'grey', icon, children }) => html`<span class=${`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium leading-none whitespace-nowrap ${TONES[tone]}`}>${icon && html`<${Icon} n=${icon} s=${14} />`}${children}</span>`;
const Status = ({ s }) => html`<${Badge} tone=${STATUS[s].tone} icon=${STATUS[s].icon}>${STATUS[s].t}<//>`;

const BTN = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-zinc-200 disabled:text-zinc-500',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:bg-zinc-100 disabled:text-zinc-400',
  line: 'bg-white text-ink border hover:border-brand-300 hover:bg-brand-50 disabled:text-zinc-400 disabled:hover:bg-white disabled:hover:border-line',
  danger: 'bg-red-600 text-white hover:bg-red-700', ghost: 'text-brand-700 hover:bg-brand-50',
  white: 'bg-white text-brand-800 hover:bg-brand-50',
};
const Btn = ({ v = 'primary', icon, children, cx = '', sm, ...p }) => html`<button type="button" class=${`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors ${sm ? 'min-h-10 px-3 text-[13px]' : 'min-h-11 px-4 text-sm'} ${BTN[v]} ${cx}`} ...${p}>${icon && html`<${Icon} n=${icon} s=${sm ? 15 : 17} />`}${children}</button>`;
const Card = ({ title, sub, right, children, cx = '', pad = true }) => html`<section class=${`rounded-2xl border bg-white shadow-card ${cx}`}>
  ${title && html`<header class="flex flex-wrap items-start justify-between gap-3 px-5 pt-5"><div><h2 class="text-base font-semibold">${title}</h2>${sub && html`<p class="mt-0.5 text-[13px] text-mute">${sub}</p>`}</div>${right}</header>`}
  <div class=${pad ? 'p-5' : ''}>${children}</div></section>`;
const Kpi = ({ icon, label, value, note, tone = 'violet', onClick }) => html`<button type="button" onClick=${onClick} disabled=${!onClick} class="group flex flex-col items-start rounded-2xl border bg-white p-4 text-left [&_*]:text-left shadow-card transition enabled:hover:-translate-y-0.5 enabled:hover:border-brand-300">
  <span class=${`grid size-9 place-items-center rounded-xl ${TONES[tone]}`}><${Icon} n=${icon} /></span>
  <span class="num mt-3 text-2xl font-bold tracking-tight">${value}</span><span class="text-sm font-medium">${label}</span><span class="mt-0.5 text-[13px] text-mute">${note}</span></button>`;
const Page = ({ title, sub, right, children }) => html`<div class="rise space-y-5"><div class="flex flex-wrap items-end justify-between gap-4"><div class="max-w-3xl"><h1 class="text-[28px] font-bold leading-tight tracking-tight">${title}</h1>${sub && html`<p class="mt-1 text-mute">${sub}</p>`}</div>${right && html`<div class="flex flex-wrap gap-2">${right}</div>`}</div>${children}</div>`;
const Note = ({ tone = 'violet', icon = 'Info', children }) => html`<div class=${`flex gap-3 rounded-xl p-3.5 text-sm ${TONES[tone]}`}><${Icon} n=${icon} cx="mt-0.5" /><div>${children}</div></div>`;
const Empty = ({ icon = 'Inbox', title, text, action }) => html`<div class="flex flex-col items-center px-6 py-12 text-center"><span class="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><${Icon} n=${icon} s=${22} /></span><p class="mt-3 font-semibold">${title}</p><p class="mt-1 max-w-sm text-sm text-mute">${text}</p>${action && html`<div class="mt-4">${action}</div>`}</div>`;
const Spinner = ({ s = 18 }) => html`<${Icon} n="LoaderCircle" s=${s} cx="spin text-brand-600" />`;

const FC = 'w-full min-h-11 rounded-xl border bg-white px-3 text-base transition focus:border-brand-500 disabled:bg-zinc-100 disabled:text-zinc-500';
const Field = ({ label, help, children }) => html`<label class="block"><span class="mb-1.5 block text-sm font-medium">${label}</span>${children}${help && html`<span class="mt-1 block text-[13px] text-mute">${help}</span>`}</label>`;
const Input = ({ cx = '', ...p }) => html`<input class=${`${FC} ${cx}`} ...${p} />`;
const Select = ({ opts, cx = '', ...p }) => html`<select class=${`${FC} ${cx}`} ...${p}>${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return html`<option key=${v} value=${v}>${t}</option>`; })}</select>`;
const Check = ({ checked, onChange, children, id }) => html`<label class="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 transition hover:border-brand-300"><input id=${id} type="checkbox" checked=${checked} onChange=${e => onChange(e.target.checked)} class="mt-0.5 size-5 shrink-0 accent-[#6230cf]" /><span class="text-sm">${children}</span></label>`;
const Toggle = ({ on, onChange, label }) => html`<button type="button" role="switch" aria-checked=${on} aria-label=${label} onClick=${() => onChange(!on)} class="grid h-11 w-12 shrink-0 place-items-center"><span class=${`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-brand-600' : 'bg-zinc-300'}`}><span class=${`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`}></span></span></button>`;
const Seg = ({ value, onChange, opts, label }) => html`<div role="group" aria-label=${label} class="flex flex-wrap gap-1.5">${opts.map(([v, t, n]) => html`<button key=${v} type="button" aria-pressed=${value === v} onClick=${() => onChange(v)} class=${`min-h-10 rounded-full px-3.5 text-sm font-medium transition-colors ${value === v ? 'bg-brand-700 text-white' : 'border bg-white text-mute hover:border-brand-300 hover:text-ink'}`}>${t}${n != null && html`<span class="num ml-1.5 opacity-75">${n}</span>`}</button>`)}</div>`;

const Table = ({ heads, children }) => html`<div class="tw"><table class="stack text-sm"><thead><tr class="border-b text-left text-[13px] text-mute">${heads.map((x, i) => html`<th key=${i} class="px-3 py-3 font-medium first:pl-5 last:pr-5" aria-sort=${x.sort}>${x.t ? html`<button type="button" onClick=${x.on} class="inline-flex items-center gap-1 text-left hover:text-ink">${x.t}<${Icon} n=${x.sort === 'ascending' ? 'ArrowUp' : x.sort === 'descending' ? 'ArrowDown' : 'ChevronsUpDown'} s=${13} /></button>` : x}</th>`)}</tr></thead><tbody class="divide-y">${children}</tbody></table></div>`;
const Td = ({ l, cx = '', children }) => html`<td data-l=${l} class=${`px-3 py-3 align-middle first:pl-5 last:pr-5 ${cx}`}>${children}</td>`;
const RowBtn = ({ children, ...p }) => html`<button type="button" class="text-left font-semibold text-brand-700 hover:underline" ...${p}>${children}</button>`;

// One bar language everywhere: solid = permitted time used, hatched red = days past the deadline.
const DeadlineBar = ({ a, big }) => {
  if (a.blocked) return html`<div class="h-2.5 rounded-full bg-zinc-200"></div>`;
  const total = Math.max(a.allowed, a.elapsed, 1), used = Math.min(a.elapsed, a.allowed), over = Math.max(0, a.elapsed - a.allowed);
  const col = { green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-300' }[a.tone];
  return html`<div class=${`relative flex overflow-hidden rounded-full bg-zinc-200 ${big ? 'h-4' : 'h-2.5'}`} role="img" aria-label=${`${a.elapsed} days elapsed of ${a.allowed}`}>
    <span class=${`h-full transition-all duration-500 ${col}`} style=${{ width: used / total * 100 + '%' }}></span>
    ${over > 0 && html`<span class="over h-full border-l-2 border-white transition-all duration-500" style=${{ width: over / total * 100 + '%' }}></span>`}</div>`;
};
const remainText = a => a.blocked ? 'Not started' : a.remaining < 0 ? `${plural(-a.remaining, 'day')} late` : a.remaining === 0 ? 'Due today' : `${plural(a.remaining, 'day')} left`;
const toneText = { green: 'text-emerald-700', amber: 'text-amber-800', red: 'text-red-700', grey: 'text-mute' };

const Tip = ({ active, payload, label, money, suffix = '' }) => !active || !payload?.length ? null : html`<div class="rounded-xl border bg-white px-3 py-2 text-[13px] shadow-lg">${label != null && html`<p class="mb-0.5 font-semibold">${label}</p>`}${payload.map((p, i) => html`<p key=${i} class="num flex items-center gap-2"><span class="size-2 rounded-full" style=${{ background: p.payload.fill || p.color }}></span>${p.name}: <b>${money ? inr(p.value) : p.value + suffix}</b></p>`)}</div>`;

function Modal({ title, sub, onClose, children, footer, wide }) {
  const ref = useRef();
  useEffect(() => {
    const was = document.activeElement; ref.current?.focus();
    const key = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const f = [...ref.current.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select,textarea')].filter(x => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === ref.current)) { e.preventDefault(); f.at(-1).focus(); }
        else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; was?.focus?.(); };
  }, []);
  return html`<div class="fixed inset-0 z-50 flex items-end justify-center bg-[#1b1726]/45 sm:items-center sm:p-6" onMouseDown=${e => e.target === e.currentTarget && onClose()}>
    <div ref=${ref} tabIndex="-1" role="dialog" aria-modal="true" aria-label=${title} class=${`rise flex max-h-[92%] w-full flex-col rounded-t-2xl bg-white shadow-2xl outline-none sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'}`}>
      <header class="flex items-start justify-between gap-4 border-b px-5 py-4"><div><h2 class="text-lg font-semibold leading-snug">${title}</h2>${sub && html`<p class="text-sm text-mute">${sub}</p>`}</div><button type="button" onClick=${onClose} aria-label="Close" class="-mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-mute hover:bg-zinc-100"><${Icon} n="X" /></button></header>
      <div class="flex-1 overflow-y-auto p-5">${children}</div>
      ${footer && html`<footer class="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3.5">${footer}</footer>`}
    </div></div>`;
}
const Stepper = ({ steps, at }) => html`<ol class="mb-5 flex gap-1.5">${steps.map((s, i) => html`<li key=${s} class="flex-1" aria-current=${i === at ? 'step' : undefined}><span class=${`block h-1.5 rounded-full transition-colors ${i <= at ? 'bg-brand-600' : 'bg-zinc-200'}`}></span><span class=${`mt-1.5 hidden text-[13px] sm:block ${i === at ? 'font-semibold' : 'text-mute'}`}>${s}</span></li>`)}</ol>`;
const copyText = async (t, say) => { try { await navigator.clipboard.writeText(t); say('Copied to clipboard'); } catch { say('Copy was blocked. Select the text and copy it.', 'red'); } };
const Bureaus4 = ({ list }) => html`${list.map(b => { const bad = b.out > 0 || b.st !== 'Closed'; return html`<div key=${b.id} class="flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-3"><span class=${`grid size-8 shrink-0 place-items-center rounded-full ${bad ? 'bg-red-500' : 'bg-emerald-500'} text-white`}><${Icon} n=${bad ? 'X' : 'Check'} s=${16} /></span><span><span class="block text-sm font-semibold leading-tight">${b.s}</span><span class="num text-[13px] text-brand-200">${b.st}, ${inr(b.out)}</span></span></div>`; })}`;
