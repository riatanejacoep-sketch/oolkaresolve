// Every dialog in the product. Nothing here contacts a lender, a bureau or the RBI.
const hist = (c, d, t, by) => c.history.push([d, t, by]);
const pushEv = (d, k, t, id) => d.events.unshift(ev(d.today, k, t, id));
const findCase = (d, id) => d.cases.find(c => c.id === id);
const isBad = b => b.out > 0 || b.st !== 'Closed';
const abcOpen = s => s.cases.find(c => c.abc && c.stage !== 'resolved');
function addCase(d, o) {
  const id = 'ORS-' + d.seq++;
  const c = { id, stage: 'progress', dues: 'none', reason: 'lender', resolved: null, response: null, comp: { status: 'estimated', confirmed: null, received: 0, on: null }, history: [], acct: '–', ref: `DEMO/${id.slice(4)}/26`, ...o };
  d.cases.unshift(c); return c;
}
function addDoc(d, o) { const id = 'D-' + d.docSeq++; d.docs.unshift({ id, d: d.today, ok: 'Verified', caseId: null, f: [], ...o }); return id; }

const VERIFY_Q = {
  credit: ['Does your fresh credit report show the correction?', 'Yes, it is corrected', 'No, it is still wrong'],
  card: ['Has the card account actually been closed?', 'Yes, it is closed', 'No, it is still open'],
  property: ['Have you received all your original documents?', 'Yes, all of them', 'No, something is missing'],
  billing: ['Did the bank explain or reverse the charge?', 'Yes, I am satisfied', 'No, I am not satisfied'],
  default: ['Does your fresh credit report show the dues as settled?', 'Yes, it is updated', 'No, it still shows default'],
  recovery: ['Have the calls and messages stopped?', 'Yes, they stopped', 'No, they continue'],
};

function letterText(c, a, s, kind) {
  const r = a.rule, sign = `\n\nRegards,\n${s.user.name}\nCase ${c.id}`;
  const head = `To: Grievance Redressal Officer, ${c.inst}\nDate: ${fmt(s.today)}\nReference: ${c.ref}\n`;
  if (kind === 'comp') return `${head}Subject: Compensation for delayed resolution\n\nMy complaint about ${c.title.toLowerCase()} was filed on ${fmt(c.start)} and resolved on ${fmt(c.resolved || s.today)}.\n\nThe permitted time ended on ${fmt(a.deadline)}. By my calculation the delay is ${plural(a.eligible, 'day')}, which is ${inr(a.estimate)} at ${inr(r.rate)} per calendar day under ${r.provision}.${a.payBy ? `\n\nThe amount should be credited within five working days of resolution, by ${fmt(a.payBy)}.` : ''}\n\nPlease confirm the amount and the payment date, or write to me with your reasons if you disagree.${sign}`;
  if (kind === 'recovery') return `${head}Subject: Payment reminders for a loan that is already paid\n\nLoan account ${c.acct} is fully paid. I am still being asked to pay ${inr(c.amt || 5000)}.\n\nThe payment receipt is attached. Please:\n1. Reconcile your repayment records.\n2. Stop recovery calls and messages for this account, including those sent by your agents.\n3. Confirm both in writing.${sign}`;
  return `${head}Subject: Follow-up on complaint ${c.ref}\n\nI complained about ${c.title.toLowerCase()}. ${r.startLabel} on ${fmt(c.start)}.\n\n${a.blocked ? '' : a.remaining < 0 ? `The time allowed under ${r.provision} ended on ${fmt(a.deadline)}, ${plural(-a.remaining, 'day')} ago.` : `The matter is due by ${fmt(a.deadline)}.`} Please share the current status, the reason for any delay and the date by which this will be resolved.${sign}`;
}

/* ---------- Upload + simulated OCR ---------- */
const SAMPLE = {
  NOC: { f: NOC_FIELDS, name: 'ABC Finance NOC' }, 'EMI receipt': { f: RECEIPT_FIELDS, name: 'ABC Finance final EMI receipt' },
};
const sampleFor = t => SAMPLE[t] || { name: t + ' (sample)', f: [['Borrower name', 'Rahul Sharma'], ['Institution', 'ABC Finance'], ['Loan account number', 'XXXX4582'], ['Document date', '18 Apr 2026'], ['Document type', t]] };
function UploadModal({ type, lock, caseId = '', rcId, then, close }) {
  const { s, act, open } = useApp();
  const [t, setT] = useState(type || 'NOC'), [link, setLink] = useState(caseId), [stage, setStage] = useState('pick'), [file, setFile] = useState(''), [line, setLine] = useState(0), [f, setF] = useState([]), [ok, setOk] = useState(false), [err, setErr] = useState('');
  const lines = ['Reading the page', 'Finding names, dates and amounts', 'Matching the loan account'];
  useEffect(() => {
    if (stage !== 'read') return;
    if (line < lines.length) { const id = setTimeout(() => setLine(line + 1), 650); return () => clearTimeout(id); }
    const rc = s.rcs.find(x => x.id === rcId), own = rc ? { 'Loan account number': rc.acct, 'Lender name': rc.inst, 'Amount paid': inr(rc.amt) } : {};
    setF(sampleFor(t).f.map(([k, v]) => [k, own[k] || v])); setStage('review');
  }, [stage, line]);
  const start = name => { setFile(name); setLine(0); setStage('read'); };
  const confirm = () => {
    if (f.some(x => !x[1].trim())) return setErr('Fill in every field, or type “Unclear”.');
    act(d => {
      addDoc(d, { type: t, name: file || sampleFor(t).name, caseId: link || null, f, ok: f.some(x => /unclear/i.test(x[1])) ? 'Needs review' : 'Verified' });
      const abc = f.some(x => x[1].trim() === LOAN.acct);
      if (t === 'NOC' && abc) d.nocDone = true;
      const rc = d.rcs.find(x => x.id === rcId);
      if (rc) { rc.proof = f; if (rc.step < 1) rc.step = 1; }
      const c = link && findCase(d, link); if (c) hist(c, d.today, `${t} added as evidence`, 'You');
      pushEv(d, 'doc', `${t} uploaded: ${file || sampleFor(t).name}`, link || null);
    }, `${t} saved to your vault. No complaint has been filed.`);
    then ? then() : close();
  };
  return html`<${Modal} title=${'Upload ' + (lock ? (t === 'NOC' ? 'NOC' : t) : 'a document')} sub="Uploading only adds evidence. It never files a complaint." onClose=${close}
    footer=${stage === 'review' && html`<${Btn} v="line" onClick=${() => setStage('pick')}>Start again<//><${Btn} icon="Check" disabled=${!ok} onClick=${confirm}>Confirm details<//>`}>
    <${Stepper} steps=${['Choose', 'Extract', 'Review']} at=${{ pick: 0, read: 1, review: 2 }[stage]} />
    ${stage === 'pick' && html`<div class="space-y-4">
      ${!lock && html`<div class="grid gap-4 sm:grid-cols-2"><${Field} label="Document type"><${Select} value=${t} onChange=${e => setT(e.target.value)} opts=${DOC_TYPES} /><//><${Field} label="Linked complaint"><${Select} value=${link} onChange=${e => setLink(e.target.value)} opts=${[['', 'Not linked'], ...s.cases.map(c => [c.id, `${c.id}, ${c.inst}`])]} /><//></div>`}
      <div class="rounded-2xl border-2 border-dashed p-6 text-center"><span class="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><${Icon} n="FileUp" s=${22} /></span>
        <p class="mt-3 font-semibold">Try it with a sample ${t === 'NOC' ? 'NOC' : t.toLowerCase()}</p><p class="mt-1 text-sm text-mute">Please don’t use real PAN, Aadhaar or bank details in this demo.</p>
        <div class="mt-4 flex flex-wrap justify-center gap-2"><${Btn} icon="Sparkles" onClick=${() => start(sampleFor(t).name)}>Use sample document<//>
        <label class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-semibold hover:bg-brand-50 focus-within:outline-2 focus-within:outline-brand-600">Choose a file<input type="file" class="sr-only" accept=".pdf,image/*" onChange=${e => e.target.files[0] && start(e.target.files[0].name)} /></label></div></div>
      <p class="text-[13px] text-mute">A chosen file is not read or sent. The demo shows fictional extracted data either way.</p></div>`}
    ${stage === 'read' && html`<div class="py-4" aria-live="polite"><p class="mb-4 flex items-center gap-3 font-semibold"><${Spinner} />Extracting details from ${file}</p><ul class="space-y-3">${lines.map((x, i) => html`<li key=${x} class=${`flex items-center gap-3 text-sm ${i > line ? 'text-mute' : ''}`}><${Icon} n=${i < line ? 'CheckCircle2' : 'Circle'} cx=${i < line ? 'text-emerald-600' : 'text-zinc-300'} />${x}</li>`)}</ul></div>`}
    ${stage === 'review' && html`<div class="space-y-4"><${Note} icon="Sparkles">Simulated extraction. Check each value and correct anything that looks wrong.<//>
      <div class="grid gap-4 sm:grid-cols-2">${f.map(([k, v], i) => html`<${Field} key=${k} label=${k}><${Input} value=${v} onChange=${e => { setErr(''); setF(f.map((x, j) => j === i ? [x[0], e.target.value] : x)); }} /><//>`)}</div>
      ${err && html`<${Note} tone="red" icon="AlertTriangle">${err}<//>`}
      <${Check} checked=${ok} onChange=${setOk}>I have checked these details and they match my document.<//></div>`}
  <//>`;
}

/* ---------- BureauSync dispute: five steps ---------- */
function DisputeModal({ close, startAt = 0 }) {
  const { s, act, open, go } = useApp();
  const bad = s.bureaus.filter(isBad);
  const [at, setAt] = useState(startAt), [pick, setPick] = useState(bad.map(b => b.id)), [text, setText] = useState(''), [draft, setDraft] = useState(false), [c1, setC1] = useState(false), [c2, setC2] = useState(false), [sending, setSending] = useState(false), [made, setMade] = useState(null);
  const names = s.bureaus.filter(b => pick.includes(b.id)).map(b => b.s).join(' and ');
  const make = () => `To: Grievance Redressal Officer, ${LOAN.lender}\nCopy: ${names}\nDate: ${fmt(s.today)}\nSubject: Wrong credit information for loan ${LOAN.acct}\n\nMy two-wheeler loan of ${inr(LOAN.amount)} was closed on ${fmt(LOAN.closed)}. Your No Objection Certificate confirms ₹0 outstanding.\n\n${s.bureaus.filter(b => pick.includes(b.id)).map(b => `${b.s} still shows the loan as ${b.st} with ${inr(b.out)} outstanding (last reported ${fmt(b.last)}).`).join('\n')}\n\nPlease send corrected data to ${names} and confirm once the record shows Closed with ₹0 outstanding. The time allowed is 30 calendar days from the date this complaint is filed.\n\nRegards,\n${s.user.name}`;
  useEffect(() => { if (at === 2 && !text) { setDraft(true); const id = setTimeout(() => { setText(make()); setDraft(false); }, 1100); return () => clearTimeout(id); } }, [at]);
  const submit = () => {
    setSending(true);
    setTimeout(() => {
      let c;
      act(d => {
        c = addCase(d, { cat: 'credit', abc: true, inst: LOAN.lender, via: names, title: 'Closed two-wheeler loan still shown as unpaid', acct: LOAN.acct, start: d.today, complaint: d.today, letter: text, picked: pick, history: [[d.today, 'Complaint registered', 'You']] });
        pushEv(d, 'filed', `Complaint registered: ABC Finance, ${names}`, c.id);
        const doc = d.docs.find(x => x.type === 'NOC' && x.f.some(y => y[1] === LOAN.acct)); if (doc) doc.caseId = c.id;
        addDoc(d, { type: 'Complaint acknowledgement', name: 'ABC Finance acknowledgement', caseId: c.id, f: [['Reference', c.ref], ['Filed', fmt(d.today)]] });
        setMade({ id: c.id, ref: c.ref });
      }, 'Simulated complaint registered');
      setSending(false); setAt(4);
    }, 1200);
  };
  const foot = at === 4 ? html`<${Btn} v="line" onClick=${close}>Done<//><${Btn} onClick=${() => { close(); go('case-' + made.id); }}>Open case<//>`
    : html`${at > 0 && html`<${Btn} v="line" onClick=${() => setAt(at - 1)} disabled=${sending}>Back<//>`}
      ${at < 3 ? html`<${Btn} onClick=${() => { if (at === 0) setText(''); setAt(at + 1); }} disabled=${(at === 0 && !pick.length) || (at === 1 && !s.nocDone) || (at === 2 && (draft || !text.trim()))}>Continue<//>`
        : html`<${Btn} icon=${sending ? null : 'Send'} disabled=${!c1 || !c2 || sending} onClick=${submit}>${sending ? html`<${Spinner} />Submitting` : 'Submit complaint (simulated)'}<//>`}`;
  return html`<${Modal} title="Raise a dispute" sub=${`${LOAN.lender}, ${LOAN.type} ${LOAN.acct}`} onClose=${close} footer=${foot} wide>
    <${Stepper} steps=${['Records', 'Evidence', 'Letter', 'Consent', 'Done']} at=${at} />
    ${at === 0 && html`<div class="space-y-3"><p class="font-semibold">Which records are wrong?</p>${bad.map(b => html`<${Check} key=${b.id} checked=${pick.includes(b.id)} onChange=${v => setPick(v ? [...pick, b.id] : pick.filter(x => x !== b.id))}><b class="block font-semibold">${b.n}</b><span class="text-mute">Shows ${b.st}, ${inr(b.out)} outstanding. Should be Closed, ₹0.</span><//>`)}
      <${Note}>Both bureaus describe one loan, so this is one complaint about ${inr(5000)}, not two.<//></div>`}
    ${at === 1 && html`<div class="space-y-3"><p class="font-semibold">What supports your claim?</p>${s.nocDone ? s.docs.filter(x => x.type === 'NOC' && x.f.some(y => y[1] === LOAN.acct)).slice(0, 1).map(x => html`<div key=${x.id} class="flex items-center gap-3 rounded-xl border p-4"><${Icon} n="FileCheck2" cx="text-emerald-600" s=${22} /><div class="flex-1"><p class="font-semibold">${x.name}</p><p class="text-sm text-mute">Closure 12 Mar 2026, ₹0 outstanding</p></div><${Badge} tone="green">Confirmed<//></div>`)
      : html`<${Empty} icon="FileUp" title="Add your NOC to continue" text="The lender needs proof that the loan is closed." action=${html`<${Btn} icon="Upload" onClick=${() => open('upload', { type: 'NOC', lock: true, then: () => open('dispute', { startAt: 1 }) })}>Upload NOC<//>`} />`}</div>`}
    ${at === 2 && (draft ? html`<div class="flex items-center gap-3 py-12 font-semibold"><${Spinner} />Drafting your letter</div>` : html`<${Field} label="AI-drafted complaint letter" help="Edit anything before you approve it."><textarea rows="15" class=${FC + ' py-3 leading-relaxed'} value=${text} onChange=${e => setText(e.target.value)}></textarea><//>`)}
    ${at === 3 && html`<div class="space-y-3"><p class="font-semibold">Your approval</p><${Check} id="d-share" checked=${c1} onChange=${setC1}>Share my letter and NOC with ${LOAN.lender}, ${names}.<//><${Check} id="d-true" checked=${c2} onChange=${setC2}>I have read the letter and approve filing it in my name.<//><${Note} tone="grey">In this demo nothing leaves your browser. A live product would file through a lender integration or its grievance channel.<//></div>`}
    ${at === 4 && made && html`<div class="py-4 text-center"><span class="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-700"><${Icon} n="Check" s=${28} /></span><p class="mt-3 text-xl font-bold">Complaint registered</p><p class="text-mute">Simulated acknowledgement</p>
      <dl class="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3 text-left text-sm">${[['Case ID', made.id], ['Reference', made.ref], ['Filed', fmt(s.today)], ['Resolution deadline', fmt(addDays(s.today, s.rules.credit.days))]].map(([k, v]) => html`<div key=${k} class="rounded-xl bg-ground p-3"><dt class="text-mute">${k}</dt><dd class="num font-semibold">${v}</dd></div>`)}</dl></div>`}
  <//>`;
}

/* ---------- Raise any dispute ---------- */
function RaiseModal({ close, cat: preset }) {
  const { s, act, open, go, say } = useApp();
  const bad = s.bureaus.filter(isBad), mism = bad.length > 0 && !abcOpen(s);
  const [f, setF] = useState({ cat: preset || 'card', inst: 'Meridian Bank', title: '', start: s.today, dues: 'cleared' }), [ok, setOk] = useState(false), [err, setErr] = useState('');
  const set = (k, v) => { setErr(''); setF({ ...f, [k]: v }); };
  const r = s.rules[f.cat], valid = f.start && f.start <= s.today;
  const a = valid ? assess({ ...f, reason: 'lender' }, s.today, s.rules, s.cal) : null;
  const submit = () => {
    if (f.title.trim().length < 6) return setErr('Describe the problem in a few words.');
    if (!valid) return setErr('The start date cannot be after the demo date.');
    let id;
    act(d => { const c = addCase(d, { ...f, title: f.title.trim(), complaint: d.today, history: [[d.today, 'Complaint registered', 'You']] }); id = c.id; pushEv(d, 'filed', `Complaint registered with ${f.inst}`, id); }, 'Simulated complaint registered');
    close(); setTimeout(() => go('case-' + id), 0);
  };
  return html`<${Modal} title="Raise a new dispute" sub="Each type has its own starting date and time limit." onClose=${close} wide footer=${html`<${Btn} v="line" onClick=${close}>Cancel<//><${Btn} icon="Send" disabled=${!ok} onClick=${submit}>Register complaint (simulated)<//>`}>
    ${mism && html`<div class="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4"><${Icon} n="AlertTriangle" cx="text-red-600" /><p class="flex-1 basis-56 text-sm text-red-900"><b>Already found:</b> ABC Finance loan is wrong at ${bad.map(b => b.s).join(' and ')}.</p><${Btn} sm onClick=${() => open('dispute')}>Dispute this<//></div>`}
    <div class="grid gap-4 sm:grid-cols-2">
      <${Field} label="Complaint type"><${Select} id="r-cat" value=${f.cat} onChange=${e => set('cat', e.target.value)} opts=${REG_CATS.map(k => [k, s.rules[k].name])} /><//>
      <${Field} label="Bank or lender"><${Select} id="r-inst" value=${f.inst} onChange=${e => set('inst', e.target.value)} opts=${INSTS} /><//>
      <div class="sm:col-span-2"><${Field} label="What went wrong?"><${Input} id="r-title" value=${f.title} onChange=${e => set('title', e.target.value)} placeholder="Example: card still open after I asked to close it" /><//></div>
      <${Field} label=${r.startLabel} help=${r.startHelp}><${Input} id="r-start" type="date" max=${s.today} value=${f.start} onChange=${e => set('start', e.target.value)} /><//>
      ${['card', 'property', 'default'].includes(f.cat) && html`<${Field} label="Outstanding dues"><${Select} id="r-dues" value=${f.dues} onChange=${e => set('dues', e.target.value)} opts=${[['cleared', 'Fully cleared'], ['pending', 'Still outstanding']]} /><//>`}
    </div>
    <div class="my-4 rounded-xl bg-ground p-4 text-sm">${a ? html`<p class="font-semibold">${a.blocked ? a.why : html`Deadline: ${fmt(a.deadline)}, ${remainText(a).toLowerCase()}`}</p><p class="mt-1 text-mute">${r.note}</p>` : 'Pick a start date on or before the demo date.'}</div>
    ${err && html`<div class="mb-4"><${Note} tone="red" icon="AlertTriangle">${err}<//></div>`}
    <${Check} id="r-ok" checked=${ok} onChange=${setOk}>I approve filing this complaint in my name.<//>
  <//>`;
}
const INSTS = ['ABC Finance', 'Meridian Bank', 'Northway Bank', 'Kaveri Consumer Credit', 'Nilgiri Home Finance'];

/* ---------- Demo control: play the lender ---------- */
function RespondModal({ id, close }) {
  const { s, act } = useApp(); const c = findCase(s, id);
  const opts = c.abc ? [['both', 'Says fixed, and every disputed bureau is corrected'], ['one', 'Says fixed, but only the first bureau is corrected'], ['time', 'Asks for more time'], ['rejected', 'Rejects the complaint']] : [['fixed', 'Says the issue is fixed'], ['time', 'Asks for more time'], ['rejected', 'Rejects the complaint']];
  const [v, setV] = useState(opts[0][0]);
  const go = () => {
    act(d => {
      const x = findCase(d, id), fixed = ['both', 'one', 'fixed'].includes(v);
      const t = fixed ? 'We have completed the action requested in your complaint.' : v === 'time' ? 'We need more time to check our records.' : 'Our records are correct. No change will be made.';
      x.response = { d: d.today, claim: fixed ? 'fixed' : v, t };
      if (fixed) x.stage = 'verify';
      if (x.abc && fixed) d.bureaus.filter(b => x.picked.includes(b.id) && isBad(b)).forEach((b, i) => { b.next = v === 'both' || i === 0; });
      if (x.rcId && fixed) d.rcs.find(r => r.id === x.rcId).step = 5;
      hist(x, d.today, fixed ? 'Lender said the issue is fixed' : v === 'time' ? 'Lender asked for more time' : 'Lender rejected the complaint', x.inst);
      addDoc(d, { type: 'Lender response', name: `${x.inst} reply`, caseId: id, f: [['Institution', x.inst], ['Statement', t]] });
      pushEv(d, 'reply', `Lender responded: ${x.inst}`, id);
    }, 'Lender reply received (simulated)'); close();
  };
  return html`<${Modal} title="Play the lender’s side" sub="Demo control. Choose how the lender replies." onClose=${close} footer=${html`<${Btn} onClick=${go}>Send reply<//>`}>
    <div class="space-y-2" role="radiogroup">${opts.map(([k, t]) => html`<label key=${k} class=${`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${v === k ? 'border-brand-500 bg-brand-50' : ''}`}><input type="radio" name="resp" checked=${v === k} onChange=${() => setV(k)} class="size-5 accent-[#6230cf]" />${t}</label>`)}</div>
    <p class="mt-4 text-sm text-mute">A lender saying “fixed” never closes a case. The borrower still checks the outcome.</p><//>`;
}

/* ---------- Verify the real outcome ---------- */
function closeAfter(d, c, on) {
  c.resolved = on;
  const a = assess(c, d.today, d.rules, d.cal);
  hist(c, d.today, 'Outcome verified by borrower', 'Verified');
  if (a.estimate > 0) { c.stage = 'payment'; pushEv(d, 'comp', `Compensation estimated: ${inr(a.estimate)} from ${c.inst}`, c.id); } else c.stage = 'resolved';
  if (c.rcId) d.rcs.find(r => r.id === c.rcId).step = 6;
  pushEv(d, 'fixed', c.cat === 'credit' ? `Credit correction verified: ${c.inst}` : `Outcome verified: ${c.inst}`, c.id);
}
function VerifyModal({ id, close }) {
  const { s, act } = useApp(); const c = findCase(s, id);
  const [on, setOn] = useState(s.today); const [q, yes, no] = VERIFY_Q[c.cat];
  const bad = !on || on > s.today || on < c.start;
  const answer = ok => {
    act(d => {
      const x = findCase(d, id);
      if (ok) return closeAfter(d, x, on);
      x.stage = 'progress'; x.response = { ...x.response, claim: 'unsatisfied' };
      hist(x, d.today, 'Borrower says the problem continues', 'You');
      if (x.rcId) { const r = d.rcs.find(y => y.id === x.rcId); r.step = 4; r.again = true; }
      pushEv(d, 'flag', `Problem not fixed: ${x.inst}`, id);
    }, ok ? 'Outcome verified' : 'Case stays open. You can follow up or prepare an escalation.', ok ? 'green' : 'amber'); close();
  };
  return html`<${Modal} title=${q} sub=${`${c.id}, ${c.inst}`} onClose=${close} footer=${html`<${Btn} v="line" onClick=${() => answer(false)}>${no}<//><${Btn} icon="Check" disabled=${bad} onClick=${() => answer(true)}>${yes}<//>`}>
    <div class="space-y-4">${c.response && html`<div class="rounded-xl bg-ground p-4 text-sm"><p class="text-mute">${c.inst} said on ${fmt(c.response.d)}</p><p class="mt-1 font-medium">“${c.response.t}”</p></div>`}
    <${Field} label="Date it was actually completed" help="Compensation stops counting on this date."><${Input} type="date" value=${on} min=${c.start} max=${s.today} onChange=${e => setOn(e.target.value)} /><//>
    ${bad && html`<${Note} tone="red" icon="AlertTriangle">Pick a date between ${fmt(c.start)} and ${fmt(s.today)}.<//>`}
    <p class="text-sm text-mute">The case closes only on your answer, not on the lender’s reply.</p></div><//>`;
}
function CompareModal({ close }) {
  const { s, act } = useApp(); const c = abcOpen(s);
  const [busy, setBusy] = useState(true);
  useEffect(() => { const t = setTimeout(() => setBusy(false), 1300); return () => clearTimeout(t); }, []);
  const rows = s.bureaus.map(b => ({ ...b, nOut: b.next ? 0 : b.out, nSt: b.next ? 'Closed' : b.st }));
  const still = rows.filter(b => b.nOut > 0 || b.nSt !== 'Closed'), fixed = rows.filter(b => b.next);
  const save = () => {
    act(d => {
      d.bureaus.forEach(b => { b.gen = d.today; if (b.next) { b.out = 0; b.over = 0; b.st = 'Closed'; b.last = c.response?.d || d.today; delete b.next; } });
      const x = findCase(d, c.id);
      addDoc(d, { type: 'Credit report', name: 'Updated bureau reports', caseId: x.id, f: [['Generated', fmt(d.today)], ['Still incorrect', still.map(b => b.s).join(', ') || 'None']] });
      if (!still.length) return closeAfter(d, x, d.today);
      x.stage = 'progress'; if (x.response) x.response.claim = x.response.claim === 'fixed' ? 'unsatisfied' : x.response.claim;
      hist(x, d.today, `Still incorrect at ${still.map(b => b.s).join(' and ')}`, 'Verified'); pushEv(d, 'flag', `Correction incomplete at ${still.map(b => b.s).join(' and ')}`, x.id);
    }, still.length ? 'Reports saved. The case stays open.' : 'Correction verified at all four bureaus', still.length ? 'amber' : 'green'); close();
  };
  if (!c) return html`<${Modal} title="Verify correction" onClose=${close}><${Empty} icon="ScanSearch" title="No open dispute to verify" text="Raise a dispute first. You can then compare your reports before and after." /><//>`;
  return html`<${Modal} title="Verify correction" sub="Previous reports against freshly uploaded sample reports" onClose=${close} wide footer=${!busy && html`<${Btn} onClick=${save}>${still.length ? 'Save and keep case open' : 'Confirm correction'}<//>`}>
    ${busy ? html`<div class="flex items-center gap-3 py-12 font-semibold"><${Spinner} />Comparing old and new reports</div>` : html`<div class="space-y-4">
      <div class="-mx-5"><${Table} heads=${['Bureau', 'Before', 'Now', 'Result']}>${rows.map(b => { const ok = !b.nOut && b.nSt === 'Closed'; return html`<tr key=${b.id} class=${ok ? '' : 'bg-red-50/60'}><${Td} l="Bureau" cx="font-semibold">${b.n}<//><${Td} l="Before" cx="num">${b.st}, ${inr(b.out)}<//><${Td} l="Now" cx="num font-medium">${b.nSt}, ${inr(b.nOut)}<//><${Td} l="Result"><${Badge} tone=${ok ? 'green' : 'red'} icon=${ok ? 'Check' : 'X'}>${b.next ? 'Corrected' : ok ? 'Already correct' : 'Still incorrect'}<//><//></tr>`; })}<//></div>
      ${still.length ? html`<${Note} tone="amber" icon="AlertTriangle">${fixed.length ? `${fixed.map(b => b.s).join(', ')} is fixed, but ` : 'Nothing has changed yet. '}${still.map(b => b.s).join(' and ')} still ${still.length > 1 ? 'show' : 'shows'} ₹5,000. The case stays open.${!c.response ? ' Use the demo control on the case page to simulate the lender’s reply first.' : ''}<//>` : html`<${Note} tone="green" icon="CheckCircle2">All four bureaus now show Closed with ₹0. This confirms the record, not a change in credit score.<//>`}</div>`}
  <//>`;
}

/* ---------- Letters ---------- */
function LetterModal({ id, kind = 'follow', then, close }) {
  const { s, act, say } = useApp(); const c = findCase(s, id), a = assess(c, s.today, s.rules, s.cal);
  const [busy, setBusy] = useState(true), [t, setT] = useState('');
  useEffect(() => { const k = setTimeout(() => { setT(letterText(c, a, s, kind)); setBusy(false); }, 800); return () => clearTimeout(k); }, []);
  const send = () => { act(d => { const x = findCase(d, id); x.lastFollow = d.today; hist(x, d.today, kind === 'comp' ? 'Compensation letter sent' : 'Follow-up sent', 'You'); pushEv(d, 'filed', `Follow-up recorded: ${x.inst}`, id); }, 'Follow-up recorded. No email was sent.'); close(); };
  return html`<${Modal} title=${kind === 'comp' ? 'Compensation letter' : 'Follow-up letter'} sub=${`${c.id}, ${c.inst}`} onClose=${close} wide footer=${!busy && html`<${Btn} v="line" icon="Copy" onClick=${() => copyText(t, say)}>Copy<//><${Btn} icon="Send" onClick=${send}>Approve and record (simulated)<//>`}>
    ${busy ? html`<div class="flex items-center gap-3 py-12 font-semibold"><${Spinner} />Drafting your letter</div>` : html`<${Field} label="AI-drafted letter" help="Dates and amounts come from the rules engine, not from the AI."><textarea rows="15" class=${FC + ' py-3 leading-relaxed'} value=${t} onChange=${e => setT(e.target.value)}></textarea><//>`}<//>`;
}

/* ---------- Escalation package ---------- */
function EscalateModal({ id, close }) {
  const { s, act, say } = useApp(); const c = findCase(s, id), a = assess(c, s.today, s.rules, s.cal), e = escalation(c, s.today, s.rules, s.cal);
  const docs = s.docs.filter(d => d.caseId === id);
  const [f1, setF1] = useState(false), [f2, setF2] = useState(false);
  const pack = `ESCALATION PACKAGE (DEMO)\nCase ${c.id} | Reference ${c.ref}\nInstitution: ${c.inst}\nIssue: ${c.title}\nProvision: ${a.rule.provision}\n${a.rule.startLabel}: ${fmt(c.start)} | Complaint: ${fmt(c.complaint)} | Deadline: ${fmt(a.deadline)}\n\nHISTORY\n${c.history.map(h => `${fmt(h[0])}: ${h[1]} (${h[2]})`).join('\n')}\n\nLENDER RESPONSE\n${c.response ? `${fmt(c.response.d)}: ${c.response.t}` : 'No response received'}\n\nEVIDENCE\n${docs.map(d => `${d.type}: ${d.name}`).join('\n') || 'None linked'}\n\nCOMPENSATION (ESTIMATE)\n${a.why}${a.estimate ? ` = ${inr(a.estimate)}` : ''}\n\nORIGINAL COMPLAINT\n${c.letter || letterText(c, a, s)}`;
  const parts = [['Original complaint', c.letter ? 'Letter as filed' : 'Complaint summary and letter'], ['Reference number', c.ref], ['Supporting evidence', docs.length ? docs.map(d => d.name).join(', ') : 'None linked yet'], ['Response history', c.response ? `Reply of ${fmt(c.response.d)}` : 'No reply on record'], ['Compensation calculation', a.estimate ? `${inr(a.estimate)}: ${a.why}` : a.why]];
  const filed = () => { act(d => { const x = findCase(d, id); if (x.rcId) d.rcs.find(r => r.id === x.rcId).escalated = true; x.stage = 'escalated'; hist(x, d.today, 'Escalation marked as filed on CMS', 'You'); pushEv(d, 'up', `Escalated to RBI Ombudsman: ${x.inst}`, id); }, 'Case marked as escalated (simulated)'); close(); };
  return html`<${Modal} title="Escalation package" sub=${`${c.id}, ${c.inst}`} onClose=${close} wide footer=${html`<${Btn} v="line" icon="Copy" onClick=${() => copyText(pack, say)}>Copy package<//><${Btn} icon="Landmark" disabled=${!e.ready || !f1 || !f2} onClick=${filed}>Mark as filed (simulated)<//>`}>
    <div class="grid gap-6 md:grid-cols-2"><div><h3 class="font-semibold">Can this go to the Ombudsman?</h3><ul class="mt-3 space-y-3">${e.checks.map(k => html`<li key=${k.t} class="flex gap-3 text-sm"><${Icon} n=${k.ok ? 'CheckCircle2' : 'Clock3'} cx=${k.ok ? 'text-emerald-600' : 'text-amber-600'} /><div><p class="font-medium">${k.t}</p><p class="num text-[13px] text-mute">${k.d}</p></div></li>`)}</ul></div>
    <div><h3 class="font-semibold">What’s inside</h3><ul class="mt-3 space-y-3">${parts.map(([k, v]) => html`<li key=${k} class="flex gap-3 text-sm"><${Icon} n="FileText" cx="text-brand-600" /><div><p class="font-medium">${k}</p><p class="text-[13px] text-mute">${v}</p></div></li>`)}</ul></div></div>
    <div class="mt-5 space-y-3">${e.ready ? html`<${Note} tone="green" icon="CheckCircle2">The basic conditions look met. The Ombudsman decides whether to accept a complaint.<//>` : html`<${Note} tone="amber" icon="Clock3">Not ready to file yet. You can still copy the package and keep following up.<//>`}
      <${Check} checked=${f1} onChange=${setF1}>This matter is not before a court, tribunal or other forum.<//><${Check} checked=${f2} onChange=${setF2}>I have reviewed the package and I approve escalating.<//>
      <a class="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-700 hover:underline" href="https://cms.rbi.org.in/" target="_blank" rel="noopener">Open RBI Complaint Management System<${Icon} n="ExternalLink" s=${16} /></a>
      <p class="text-[13px] text-mute">Applies: ${e.scheme}. You file it yourself; Oolka Resolve does not submit it for you.</p></div><//>`;
}

/* ---------- Compensation payment ---------- */
function PayModal({ id, close }) {
  const { s, act, open } = useApp(); const c = findCase(s, id), a = assess(c, s.today, s.rules, s.cal), m = c.comp;
  const steps = [['Estimated', a.estimate ? inr(a.estimate) : inr(m.received), true], ['Confirmed by institution', m.confirmed != null ? inr(m.confirmed) : 'Waiting', m.confirmed != null], ['Received', m.received ? `${inr(m.received)} on ${fmt(m.on)}` : 'Not yet', m.received > 0]];
  const conf = () => act(d => { const x = findCase(d, id); x.comp.confirmed = a.estimate; if (x.comp.status === 'estimated') x.comp.status = 'confirmed'; hist(x, d.today, `Institution confirmed ${inr(a.estimate)}`, x.inst); }, 'Institution confirmed the amount (simulated)');
  return html`<${Modal} title="Track payment" sub=${`${c.id}, ${c.inst}`} onClose=${close} footer=${html`${c.stage === 'payment' && m.confirmed == null && html`<${Btn} v="line" icon="FlaskConical" onClick=${conf}>Demo: institution confirms<//>`}${c.stage === 'payment' && html`<${Btn} onClick=${() => open('receive', { id })}>Confirm payment received<//>`}`}>
    <ol class="space-y-4">${steps.map(([t, v, ok]) => html`<li key=${t} class="flex items-center gap-3"><${Icon} n=${ok ? 'CheckCircle2' : 'Circle'} s=${22} cx=${ok ? 'text-emerald-600' : 'text-zinc-300'} /><span class="flex-1 font-medium">${t}</span><span class="num text-sm text-mute">${v}</span></li>`)}</ol>
    ${a.payBy && c.stage === 'payment' && html`<div class="mt-5"><${Note} tone=${s.today > a.payBy ? 'red' : 'amber'} icon="CalendarClock">Payment is due within five working days of resolution, by <b>${fmt(a.payBy)}</b>. A late payment does not add another ₹100 per day; it is a reason to follow up.<//></div>`}
    ${!c.resolved && html`<div class="mt-5"><${Note} tone="grey">The amount is final only once the underlying problem is resolved.<//></div>`}<//>`;
}
function ReceiveModal({ id, close }) {
  const { s, act } = useApp(); const c = findCase(s, id), a = assess(c, s.today, s.rules, s.cal), due = Math.max(0, (c.comp.confirmed ?? a.estimate) - c.comp.received);
  const [amt, setAmt] = useState(String(due)), [full, setFull] = useState(false); const n = Number(amt), bad = !(n > 0), short = !bad && n < due;
  const save = () => {
    act(d => { const x = findCase(d, id), done = !short || full; Object.assign(x.comp, { received: x.comp.received + n, on: d.today, status: done ? 'received' : 'disputed' }); if (done) x.stage = 'resolved';
      hist(x, d.today, `${inr(n)} compensation received${done ? '' : `, ${inr(due - n)} disputed`}`, 'You'); addDoc(d, { type: 'Compensation receipt', name: `${x.inst} credit of ${inr(n)}`, caseId: id, f: [['Amount', inr(n)], ['Credited', fmt(d.today)]] }); pushEv(d, 'comp', `Compensation received: ${inr(n)} from ${x.inst}`, id); },
      short && !full ? 'Payment recorded. The shortfall is marked as disputed.' : 'Payment recorded and case closed', short && !full ? 'amber' : 'green'); close();
  };
  return html`<${Modal} title="Confirm payment received" sub=${`${c.id}, ${c.inst}`} onClose=${close} footer=${html`<${Btn} disabled=${bad} icon="Check" onClick=${save}>Record payment<//>`}><div class="space-y-4">
    <${Field} label="Amount credited to your account (₹)" help=${`${c.comp.received ? 'Still expected' : 'Expected'}: ${inr(due)}`}><${Input} type="number" min="1" inputMode="numeric" value=${amt} onChange=${e => setAmt(e.target.value)} /><//>
    ${bad && html`<${Note} tone="red" icon="AlertTriangle">Enter an amount above ₹0.<//>`}
    ${short && html`<${Note} tone="amber" icon="AlertTriangle">This is ${inr(due - n)} less than expected. It will be marked as disputed unless you accept it.<//><${Check} checked=${full} onChange=${setFull}>I accept this as full settlement.<//>`}</div><//>`;
}

/* ---------- Recovery ---------- */
function ReportModal({ close }) {
  const { s, act, go } = useApp();
  const [f, setF] = useState({ inst: 'ABC Finance', ch: 'WhatsApp', d: s.today, amt: '5000' }); const set = (k, v) => setF({ ...f, [k]: v });
  const bad = !(Number(f.amt) > 0) || !f.d || f.d > s.today;
  const save = () => { let id; act(d => {
    let rc = d.rcs.find(r => r.inst === f.inst && r.step < 6);
    if (!rc) { rc = { id: 'RS-' + d.rcSeq++, inst: f.inst, acct: 'XXXX' + (3000 + d.rcSeq), amt: Number(f.amt), step: 0, title: `${f.ch} reminder after repayment`, caseId: null, paid: null }; d.rcs.unshift(rc); }
    d.comms.push({ d: f.d, rc: rc.id, ch: f.ch, amt: Number(f.amt) }); d.comms.sort((a, b) => a.d < b.d ? 1 : -1); d.rcSel = rc.id; pushEv(d, 'phone', `${f.ch} reminder reported: ${f.inst} asked for ${inr(Number(f.amt))}`, null);
  }, 'Communication added to your case'); close(); go('recovery-shield'); };
  return html`<${Modal} title="Report a recovery communication" sub="Log a call or message for a loan you have repaid." onClose=${close} footer=${html`<${Btn} disabled=${bad} onClick=${save}>Add report<//>`}><div class="grid gap-4 sm:grid-cols-2">
    <${Field} label="Who contacted you?"><${Select} value=${f.inst} onChange=${e => set('inst', e.target.value)} opts=${INSTS} /><//><${Field} label="How?"><${Select} value=${f.ch} onChange=${e => set('ch', e.target.value)} opts=${['WhatsApp', 'SMS', 'Phone call', 'Email', 'Home visit']} /><//>
    <${Field} label="When?"><${Input} type="date" max=${s.today} value=${f.d} onChange=${e => set('d', e.target.value)} /><//><${Field} label="Amount demanded (₹)"><${Input} type="number" min="1" value=${f.amt} onChange=${e => set('amt', e.target.value)} /><//></div>
    ${bad && html`<div class="mt-4"><${Note} tone="red" icon="AlertTriangle">Enter an amount above ₹0 and a date up to ${fmt(s.today)}.<//></div>`}
    <p class="mt-4 text-sm text-mute">Threats or abuse? Keep recordings and screenshots, and tell the lender’s grievance officer in writing.</p><//>`;
}
function VerifyPayModal({ rcId, close }) {
  const { s, act, open } = useApp(); const rc = s.rcs.find(r => r.id === rcId); const [n, setN] = useState(0);
  const get = k => (rc.proof || []).find(x => x[0] === k)?.[1] || '';
  const paid = Number(get('Amount paid').replace(/[^\d.]/g, '')), acct = get('Loan account number').trim();
  const checks = [['Amount on receipt covers the demand', paid >= rc.amt, `${inr(paid)} paid, ${inr(rc.amt)} demanded`], ['Loan account matches', acct === rc.acct, `${acct || 'Missing'} against ${rc.acct}`], ['Payment reference present', !!get('Payment reference').trim(), get('Payment reference') || 'Missing']];
  const ok = checks.every(c => c[1]);
  useEffect(() => { if (n < 3) { const t = setTimeout(() => setN(n + 1), 600); return () => clearTimeout(t); } }, [n]);
  const save = () => { if (ok) act(d => { const r = d.rcs.find(x => x.id === rcId); r.step = Math.max(2, r.step); r.paid = paid; pushEv(d, 'fixed', `Repayment confirmed: ${inr(paid)} to ${r.inst}`, null); }, 'Repayment confirmed'); close(); };
  return html`<${Modal} title="Verify payment" sub=${`${rc.id}, ${rc.inst}`} onClose=${close} footer=${n >= 3 && html`${!ok && html`<${Btn} v="line" onClick=${() => open('upload', { type: 'EMI receipt', lock: true, rcId, then: () => open('verifyPay', { rcId }) })}>Upload another receipt<//>`}<${Btn} onClick=${save}>${ok ? 'Confirm repayment' : 'Close'}<//>`}>
    <ul class="space-y-4" aria-live="polite">${checks.map(([t, good, d], i) => html`<li key=${t} class="flex gap-3">${i >= n ? html`<${Spinner} s=${20} />` : html`<${Icon} s=${20} n=${good ? 'CheckCircle2' : 'XCircle'} cx=${good ? 'text-emerald-600' : 'text-red-600'} />`}<div><p class="font-medium">${t}</p>${i < n && html`<p class="num text-sm text-mute">${d}</p>`}</div></li>`)}</ul>
    ${n >= 3 && html`<div class="mt-5"><${Note} tone=${ok ? 'green' : 'red'} icon=${ok ? 'CheckCircle2' : 'AlertTriangle'}>${ok ? 'Your records support full repayment. The lender still has to match this with its own ledger.' : 'Repayment is not confirmed. The lender cannot be notified until the proof matches.'}<//></div>`}<//>`;
}
function NotifyModal({ rcId, close }) {
  const { s, act } = useApp(); const rc = s.rcs.find(r => r.id === rcId); const [ok, setOk] = useState(false);
  const [t, setT] = useState(() => letterText({ inst: rc.inst, ref: rc.id, acct: rc.acct, amt: rc.amt, cat: 'recovery', start: s.today, id: rc.id, title: rc.title }, { rule: s.rules.recovery }, s, 'recovery'));
  const send = () => { act(d => { const r = d.rcs.find(x => x.id === rcId); const c = addCase(d, { cat: 'recovery', inst: r.inst, title: rc.title, acct: r.acct, start: d.today, complaint: d.today, rcId, letter: t, history: [[d.today, 'Lender asked to reconcile records', 'You']] }); r.caseId = c.id; r.step = 3; d.docs.filter(x => x.type === 'EMI receipt' && x.f.some(y => y[1] === r.acct)).forEach(x => { x.caseId = c.id; }); pushEv(d, 'filed', `Lender notified: ${r.inst}`, c.id); }, 'Lender notified (simulated)'); close(); };
  return html`<${Modal} title="Notify lender" sub="Ask the lender to match its records with your payment" onClose=${close} wide footer=${html`<${Btn} icon="Send" disabled=${!ok} onClick=${send}>Send request (simulated)<//>`}><div class="space-y-4"><${Field} label="Request letter"><textarea rows="13" class=${FC + ' py-3 leading-relaxed'} value=${t} onChange=${e => setT(e.target.value)}></textarea><//><${Check} checked=${ok} onChange=${setOk}>Share this letter and my payment receipt with ${rc.inst}.<//></div><//>`;
}

/* ---------- Vault, reset ---------- */
function PreviewModal({ id, close }) {
  const { s } = useApp(); const d = s.docs.find(x => x.id === id);
  return html`<${Modal} title=${d.name} sub=${`${d.type}, added ${fmt(d.d)}`} onClose=${close}><div class="relative overflow-hidden rounded-xl border bg-ground p-4 sm:p-8"><div class="relative mx-auto max-w-sm bg-white p-6 shadow-md"><p class="absolute right-4 top-4 rotate-6 rounded border-2 border-brand-300 px-2 py-0.5 text-[13px] font-bold text-brand-500">Sample</p><p class="pr-16 text-lg font-bold">${d.type}</p><div class="my-4 h-px bg-line"></div><dl class="space-y-3 text-sm">${d.f.map(([k, v]) => html`<div key=${k}><dt class="text-[13px] text-mute">${k}</dt><dd class="font-semibold">${v}</dd></div>`)}</dl><div class="mt-6 space-y-2"><div class="h-2 rounded bg-zinc-100"></div><div class="h-2 w-4/5 rounded bg-zinc-100"></div><div class="h-2 w-3/5 rounded bg-zinc-100"></div></div></div></div><//>`;
}
function DeleteModal({ id, close }) {
  const { s, act } = useApp(); const d = s.docs.find(x => x.id === id);
  const abc = d.type === 'NOC' && d.f.some(y => y[1] === LOAN.acct);
  return html`<${Modal} title="Delete this document?" onClose=${close} footer=${html`<${Btn} v="line" onClick=${close}>Keep<//><${Btn} v="danger" icon="Trash2" onClick=${() => { act(x => { x.docs = x.docs.filter(y => y.id !== id); if (abc && !x.docs.some(z => z.type === 'NOC' && z.f.some(y => y[1] === LOAN.acct))) x.nocDone = false; }, 'Document deleted'); close(); }}>Delete<//>`}><p><b>${d.name}</b> will be removed from your vault.${d.caseId ? ` It is evidence for ${d.caseId}.` : ''}</p><//>`;
}
function ResetModal({ close }) {
  const { reset } = useApp();
  return html`<${Modal} title="Reset the demo?" onClose=${close} footer=${html`<${Btn} v="line" onClick=${close}>Cancel<//><${Btn} icon="RotateCcw" onClick=${() => { close(); reset(); }}>Reset demo<//>`}><p>All cases, documents and settings go back to the starting sample data, and the demo date returns to ${fmt(DEMO_DATE)}.</p><//>`;
}
const MODALS = { upload: UploadModal, dispute: DisputeModal, raise: RaiseModal, respond: RespondModal, verify: VerifyModal, compare: CompareModal, letter: LetterModal, escalate: EscalateModal, pay: PayModal, receive: ReceiveModal, report: ReportModal, verifyPay: VerifyPayModal, notify: NotifyModal, preview: PreviewModal, remove: DeleteModal, reset: ResetModal };
