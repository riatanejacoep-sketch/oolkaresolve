// Deterministic date and regulatory engine. No AI decides anything in this file.
// Dates are 'YYYY-MM-DD' strings, handled in UTC so no time zone can shift a day.
const DAY = 864e5;
const toMs = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const toStr = ms => new Date(ms).toISOString().slice(0, 10);
const addDays = (s, n) => toStr(toMs(s) + n * DAY);
const diff = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmt = s => { if (!s) return '–'; const [y, m, d] = s.split('-').map(Number); return `${d} ${MON[m - 1]} ${y}`; };
const fmtS = s => fmt(s).replace(/ \d{4}$/, '');
const weekday = s => new Date(toMs(s)).getUTCDay();
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function isWorking(s, cal) {
  if (cal.holidays.some(h => h.d === s)) return false;
  const w = weekday(s);
  if (w === 0) return false;
  if (w === 6) {
    if (cal.week === 'five') return false;
    const nth = Math.ceil(Number(s.slice(8)) / 7);
    return nth !== 2 && nth !== 4;
  }
  return true;
}
function addWorking(s, n, cal) {
  let d = s;
  while (n > 0) { d = addDays(d, 1); if (isWorking(d, cal)) n--; }
  return d;
}

const RBI = 'https://www.rbi.org.in/Scripts/';
const DEFAULT_RULES = {
  credit: {
    name: 'Credit information correction', short: 'Credit report', icon: 'FileWarning', days: 30, unit: 'calendar', rate: 100, amber: 7, extra: 0,
    startLabel: 'Complaint filed', startHelp: 'Counts from the day the complaint is first filed with the lender or a bureau.',
    provision: 'Credit Information Reporting Directions, 2025, para 35', url: RBI + 'NotificationUser.aspx?Id=12955',
    note: '₹100 per calendar day per complaint, not per bureau. The lender has 21 days of the 30 to send corrected data.',
  },
  card: {
    name: 'Credit card closure', short: 'Card closure', icon: 'CreditCard', days: 7, unit: 'working', rate: 500, amber: 2, extra: 0,
    startLabel: 'Closure requested', startHelp: 'Counts working days from the closure request. Days taken to clear dues are excluded.',
    provision: 'Credit Cards and Debit Cards Directions, 2025, para 19', url: RBI + 'BS_ViewMasDirections.aspx?id=13155',
    note: 'Deadline is in working days. Compensation is per calendar day, only when nothing is outstanding.',
  },
  property: {
    name: 'Return of property documents', short: 'Property papers', icon: 'Home', days: 30, unit: 'calendar', rate: 5000, amber: 7, extra: 30,
    startLabel: 'Loan fully repaid', startHelp: 'Counts from full repayment or settlement, not from your complaint.',
    provision: 'Responsible Business Conduct Directions, 2025: release of property documents', url: RBI + 'BS_ViewMasDirections.aspx?id=12942',
    note: 'Only for delay caused by the lender. If papers are lost or damaged, the lender gets 30 more days.',
  },
  billing: {
    name: 'Credit card billing dispute', short: 'Billing dispute', icon: 'Receipt', days: 30, unit: 'calendar', rate: 0, amber: 7, extra: 0,
    startLabel: 'Bill disputed', startHelp: 'Counts from the day you complained about the bill.',
    provision: 'Credit Cards and Debit Cards Directions, 2025, para 25', url: RBI + 'BS_ViewMasDirections.aspx?id=13155',
    note: 'The bank must explain the charge and share evidence where applicable. No fixed compensation.',
  },
  default: {
    name: 'Card default status update', short: 'Default status', icon: 'BadgeAlert', days: 30, unit: 'calendar', rate: 0, amber: 7, extra: 0,
    startLabel: 'Dues settled', startHelp: 'Counts from the day the card dues were settled.',
    provision: 'Credit Cards and Debit Cards Directions, 2025, para 36', url: RBI + 'BS_ViewMasDirections.aspx?id=13155',
    note: 'The bank must update the bureaus after settlement. No fixed compensation under this provision.',
  },
  recovery: {
    name: 'Incorrect recovery contact', short: 'Recovery contact', icon: 'PhoneOff', days: 30, unit: 'calendar', rate: 0, amber: 7, extra: 0, notDeadline: true,
    startLabel: 'Grievance filed', startHelp: 'Counts from the grievance filed with the lender.',
    provision: 'Lender grievance process; Ombudsman route after 30 days', url: RBI + 'FS_FAQs.aspx?Id=153',
    note: '30 days is the wait before the Ombudsman route opens, not a fixed deadline to stop calls. No fixed compensation.',
  },
};
const REG_CATS = ['credit', 'card', 'property', 'billing', 'default'];
const DEFAULT_CAL = {
  week: 'bank',
  holidays: [
    { d: '2026-01-26', n: 'Republic Day' }, { d: '2026-03-04', n: 'Holi' }, { d: '2026-04-01', n: 'Annual bank closing' },
    { d: '2026-04-03', n: 'Good Friday' }, { d: '2026-04-14', n: 'Ambedkar Jayanti' }, { d: '2026-05-01', n: 'Maharashtra Day' },
    { d: '2026-08-15', n: 'Independence Day' }, { d: '2026-10-02', n: 'Gandhi Jayanti' }, { d: '2026-12-25', n: 'Christmas' },
  ],
};

// c: {cat,start,resolved,dues:'cleared'|'pending'|'none',duesOn,reason:'lender'|'lost'|'borrower'|'third'}
function assess(c, today, rules, cal) {
  const r = rules[c.cat];
  const end = c.resolved || today;
  const out = { rule: r, end, elapsed: Math.max(0, diff(c.start, end)), rate: r.rate, eligible: 0, estimate: 0, delay: 0, why: '' };
  if (c.dues === 'pending' && (c.cat === 'card' || c.cat === 'property' || c.cat === 'default')) {
    return { ...out, blocked: true, tone: 'grey', deadline: null, remaining: null, allowed: r.days, why: 'Dues are still outstanding, so this deadline has not started.' };
  }
  const base = c.duesOn && c.duesOn > c.start ? c.duesOn : c.start;
  out.deadline = r.unit === 'working' ? addWorking(base, r.days, cal) : addDays(base, r.days + (c.reason === 'lost' ? r.extra : 0));
  out.allowed = Math.max(1, diff(c.start, out.deadline));
  out.remaining = diff(end, out.deadline);
  out.delay = Math.max(0, -out.remaining);
  out.tone = out.remaining < 0 ? 'red' : out.remaining <= r.amber ? 'amber' : 'green';
  const causeOk = c.reason === 'lender' || c.reason === 'lost' || !c.reason;
  if (!r.rate) out.why = 'This provision has no fixed daily compensation.';
  else if (!causeOk) out.why = 'The delay was not caused by the institution, so no daily compensation applies.';
  else if (!out.delay) out.why = 'Within the permitted time, so nothing is due.';
  else { out.eligible = out.delay; out.estimate = out.delay * r.rate; out.why = `${plural(out.delay, 'day')} late × ${inr(r.rate)} per calendar day`; }
  if (c.cat === 'credit' && c.resolved) out.payBy = addWorking(c.resolved, 5, cal);
  return out;
}

// Ombudsman readiness: the borrower must complain to the institution first, then wait or be rejected.
function escalation(c, today, rules, cal) {
  const a = assess(c, today, rules, cal);
  const newScheme = today >= '2026-07-01';
  const since = c.complaint ? diff(c.complaint, today) : null;
  const rejected = c.response && ['rejected', 'unsatisfied'].includes(c.response.claim);
  const paid = c.comp.status === 'received';
  const done = c.stage === 'resolved';
  const waitingPay = c.stage === 'payment' && a.payBy && today <= a.payBy && c.comp.status !== 'disputed';
  const from = rejected ? c.response.d : c.complaint ? addDays(c.complaint, 30) : null;
  const last = from ? addDays(from, newScheme ? 90 : 365) : null;
  const checks = [
    { ok: !!c.complaint, t: 'You complained to the institution first', d: c.complaint ? `Filed ${fmt(c.complaint)}` : 'File a complaint with the institution before escalating' },
    { ok: !!rejected || (since != null && since > 30), t: 'No reply in 30 days, or you are not satisfied with the reply', d: rejected ? `Reply of ${fmt(c.response.d)} did not resolve it` : since == null ? 'No complaint date yet' : since > 30 ? `${since} days since the complaint` : `Day ${since} of 30. Opens ${fmt(addDays(c.complaint, 31))}` },
    { ok: !done && !waitingPay, t: 'Something is still unresolved', d: done ? (paid ? 'Compensation received and case closed' : 'Case closed') : waitingPay ? `Compensation can still arrive on time, until ${fmt(a.payBy)}` : 'Outcome or payment is pending' },
    { ok: !!last && today <= last, t: 'Within the filing window', d: last ? `Until ${fmt(last)} (${newScheme ? '90 days, 2026 scheme' : 'one year, 2021 scheme'})` : 'Starts after the 30-day wait' },
  ];
  return { checks, ready: checks.every(k => k.ok), scheme: newScheme ? 'Reserve Bank – Integrated Ombudsman Scheme, 2026' : 'Reserve Bank – Integrated Ombudsman Scheme, 2021', newScheme };
}

const STATUS = {
  progress: { t: 'In progress', tone: 'violet', icon: 'CircleDashed' }, overdue: { t: 'Overdue', tone: 'red', icon: 'AlertTriangle' },
  verify: { t: 'Awaiting verification', tone: 'amber', icon: 'ScanSearch' }, payment: { t: 'Awaiting payment', tone: 'amber', icon: 'Wallet' },
  resolved: { t: 'Resolved', tone: 'green', icon: 'CheckCircle2' }, escalated: { t: 'Escalated', tone: 'violet', icon: 'Landmark' },
};
function statusOf(c, a) {
  if (c.stage !== 'progress') return c.stage;
  return a.remaining != null && a.remaining < 0 && !a.rule.notDeadline ? 'overdue' : 'progress';
}
const CREDIT_STEPS = [
  { d: 0, t: 'Complaint registered', k: 'stat', n: 'The 30-day clock starts' },
  { d: 7, t: 'Progress reminder', k: 'oolka', n: 'Ask for a status update' },
  { d: 15, t: 'Follow-up reminder', k: 'oolka', n: 'Second written follow-up' },
  { d: 21, t: 'Lender correction checkpoint', k: 'stat', n: 'Runs from the day the lender was told, which can be later than day 0' },
  { d: 27, t: 'Urgent reminder', k: 'oolka', n: 'Three days left' },
  { d: 30, t: 'Overall resolution deadline', k: 'stat', n: 'Lender and bureau together' },
  { d: 31, t: 'Compensation assessment', k: 'oolka', n: 'First day a delay can count' },
];
