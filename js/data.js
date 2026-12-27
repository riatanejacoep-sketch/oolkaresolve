// Fictional demo data. No real person, lender, account or complaint appears here.
const DEMO_DATE = '2026-04-21';
const STORE_KEY = 'oolka-resolve-demo-v1';
const DOC_TYPES = ['NOC', 'Loan closure certificate', 'Credit report', 'EMI receipt', 'Loan statement', 'Complaint acknowledgement', 'Lender response', 'Compensation receipt'];
const LOAN = { borrower: 'Rahul Sharma', lender: 'ABC Finance', type: 'Two-wheeler loan', amount: 100000, acct: 'XXXX4582', closed: '2026-03-12', lastEmi: '2026-03-05' };
const NOC_FIELDS = [['Borrower name', 'Rahul Sharma'], ['Loan account number', 'XXXX4582'], ['Lender name', 'ABC Finance'], ['Closure date', '12 Mar 2026'], ['Outstanding balance', '₹0'], ['Document type', 'No Objection Certificate']];
const RECEIPT_FIELDS = [['Paid by', 'Rahul Sharma'], ['Loan account number', 'XXXX4582'], ['Lender name', 'ABC Finance'], ['Payment date', '5 Mar 2026'], ['Amount paid', '₹5,000'], ['Payment reference', 'DEMO-UPI-77120']];
const ev = (d, k, t, id) => ({ d, k, t, id });
const EVK = {
  doc: ['FileCheck2', 'violet'], flag: ['AlertTriangle', 'red'], filed: ['Send', 'violet'], reply: ['MessageSquareReply', 'amber'],
  comp: ['IndianRupee', 'amber'], fixed: ['CheckCircle2', 'green'], phone: ['PhoneOff', 'red'], up: ['Landmark', 'violet'], note: ['Bell', 'grey'],
};

function seed() {
  const comp = (o = {}) => ({ status: 'estimated', confirmed: null, received: 0, on: null, ...o });
  return {
    today: DEMO_DATE, user: { name: 'Rahul Sharma', city: 'Pune', email: 'rahul@example.com' },
    rules: structuredClone(DEFAULT_RULES), cal: structuredClone(DEFAULT_CAL),
    prefs: { deadline: true, lender: true, payment: true, whatsapp: false },
    nocDone: false, seq: 1031, docSeq: 20, rcSeq: 202, seen: 0, calcs: [], lastMsg: null,
    bureaus: [
      { id: 'cibil', n: 'TransUnion CIBIL', s: 'CIBIL', gen: '2026-04-18', last: '2026-03-31', out: 0, over: 0, st: 'Closed', score: 742 },
      { id: 'experian', n: 'Experian', s: 'Experian', gen: '2026-04-18', last: '2026-03-31', out: 0, over: 0, st: 'Closed', score: 768 },
      { id: 'equifax', n: 'Equifax', s: 'Equifax', gen: '2026-04-18', last: '2026-02-28', out: 5000, over: 5000, st: 'Overdue', score: 711 },
      { id: 'crif', n: 'CRIF High Mark', s: 'CRIF High Mark', gen: '2026-04-18', last: '2026-02-28', out: 5000, over: 0, st: 'Active', score: 726 },
    ],
    cases: [
      { id: 'ORS-1021', cat: 'credit', inst: 'Northway Bank', via: 'Experian', title: 'Closed personal loan reported as written off', acct: 'XXXX9034', start: '2026-03-01', complaint: '2026-03-01', resolved: '2026-04-15', stage: 'payment', dues: 'none', reason: 'lender', comp: comp(), ref: 'NWB/CIR/26/30114',
        response: { d: '2026-04-13', claim: 'fixed', t: 'We have sent corrected closure data to the credit information company.' },
        history: [['2026-03-01', 'Complaint registered', 'You'], ['2026-03-16', 'Follow-up sent', 'You'], ['2026-04-13', 'Bank said the record was corrected', 'Northway Bank'], ['2026-04-15', 'Fresh Experian report showed the loan as Closed', 'Verified'], ['2026-04-15', 'Compensation estimated at ₹1,500', 'Oolka']] },
      { id: 'ORS-1019', cat: 'property', inst: 'Nilgiri Home Finance', title: 'Original sale deed not returned', acct: 'XXXX7718', start: '2026-03-10', complaint: '2026-04-11', resolved: null, stage: 'progress', dues: 'cleared', reason: 'lender', comp: comp(), ref: 'NHF/GR/8842', response: { d: '2026-04-14', claim: 'time', t: 'Documents are being retrieved from our central storage. We regret the delay.' },
        history: [['2026-03-10', 'Loan fully repaid', 'You'], ['2026-04-11', 'Complaint registered', 'You'], ['2026-04-14', 'Lender said papers are being retrieved from storage', 'Nilgiri Home Finance']] },
      { id: 'ORS-1024', cat: 'card', inst: 'Meridian Bank', title: 'Credit card not closed after request', acct: 'Card ending 6610', start: '2026-04-04', complaint: '2026-04-16', resolved: null, stage: 'progress', dues: 'cleared', reason: 'lender', comp: comp(), ref: 'MB/CC/55201', response: null,
        history: [['2026-04-04', 'Closure requested with ₹0 outstanding', 'You'], ['2026-04-16', 'Complaint registered', 'You']] },
      { id: 'ORS-1027', cat: 'billing', inst: 'Meridian Bank', title: '₹2,360 annual fee charged on a lifetime-free card', acct: 'Card ending 6610', start: '2026-03-25', complaint: '2026-03-25', resolved: null, stage: 'progress', dues: 'none', reason: 'lender', comp: comp(), ref: 'MB/CC/54417', response: null,
        history: [['2026-03-25', 'Billing dispute registered', 'You'], ['2026-04-09', 'Follow-up sent', 'You']] },
      { id: 'ORS-1026', cat: 'credit', inst: 'Kaveri Consumer Credit', via: 'TransUnion CIBIL', title: 'Late payment shown for an EMI paid on time', acct: 'XXXX2206', start: '2026-03-28', complaint: '2026-03-28', resolved: null, stage: 'verify', dues: 'none', reason: 'lender', comp: comp(), ref: 'KCC/26/0917', response: { d: '2026-04-18', claim: 'fixed', t: 'The payment record has been rectified and shared with the bureau.' },
        history: [['2026-03-28', 'Complaint registered', 'You'], ['2026-04-18', 'Lender said the record was corrected', 'Kaveri Consumer Credit']] },
      { id: 'ORS-1029', cat: 'default', inst: 'Northway Bank', title: 'Card still shown as default after settlement', acct: 'Card ending 3127', start: '2026-04-08', complaint: '2026-04-10', resolved: null, stage: 'progress', dues: 'cleared', reason: 'lender', comp: comp(), ref: 'NWB/CC/26/1182', response: null,
        history: [['2026-04-08', 'Dues settled in full', 'You'], ['2026-04-10', 'Complaint registered', 'You']] },
      { id: 'ORS-1022', cat: 'recovery', inst: 'Kaveri Consumer Credit', title: 'Recovery calls after the loan was closed', acct: 'XXXX2206', start: '2026-04-07', complaint: '2026-04-07', resolved: null, stage: 'progress', dues: 'none', reason: 'lender', comp: comp(), ref: 'KCC/26/1041', response: null, rcId: 'RS-196',
        history: [['2026-04-06', 'Recovery call reported', 'You'], ['2026-04-07', 'Lender asked to reconcile records', 'You'], ['2026-04-08', 'Request to stop communication sent', 'You']] },
      { id: 'ORS-1012', cat: 'credit', inst: 'Kaveri Consumer Credit', via: 'Equifax', title: 'Duplicate loan account on credit report', acct: 'XXXX2206', start: '2026-01-05', complaint: '2026-01-05', resolved: '2026-02-10', stage: 'resolved', dues: 'none', reason: 'lender', comp: comp({ status: 'received', confirmed: 600, received: 600, on: '2026-02-16' }), ref: 'KCC/26/0042', response: { d: '2026-02-09', claim: 'fixed', t: 'Duplicate entry removed.' },
        history: [['2026-01-05', 'Complaint registered', 'You'], ['2026-02-09', 'Lender said the duplicate was removed', 'Kaveri Consumer Credit'], ['2026-02-10', 'Fresh Equifax report confirmed it', 'Verified'], ['2026-02-16', '₹600 compensation received', 'You']] },
    ],
    // step: 0 reported, 1 proof uploaded, 2 payment verified, 3 lender notified, 4 stop requested, 5 lender responded, 6 closed
    rcs: [
      { id: 'RS-201', inst: 'ABC Finance', acct: 'XXXX4582', amt: 5000, step: 0, title: 'Reminders for a final EMI already paid', caseId: null, paid: null },
      { id: 'RS-196', inst: 'Kaveri Consumer Credit', acct: 'XXXX2206', amt: 1850, step: 4, title: 'Calls after the loan was closed', caseId: 'ORS-1022', paid: 1850 },
      { id: 'RS-188', inst: 'Northway Bank', acct: 'XXXX9034', amt: 3200, step: 6, title: 'SMS reminders after foreclosure', caseId: null, paid: 3200 },
    ],
    comms: [
      { d: '2026-04-20', rc: 'RS-201', ch: 'WhatsApp', amt: 5000 }, { d: '2026-04-16', rc: 'RS-201', ch: 'WhatsApp', amt: 5000 }, { d: '2026-04-09', rc: 'RS-201', ch: 'WhatsApp', amt: 5000 },
      { d: '2026-04-06', rc: 'RS-196', ch: 'Phone call', amt: 1850 }, { d: '2026-04-02', rc: 'RS-196', ch: 'SMS', amt: 1850 }, { d: '2026-02-11', rc: 'RS-188', ch: 'SMS', amt: 3200 },
    ],
    docs: [
      { id: 'D-12', type: 'Credit report', name: 'Four bureau reports, April', d: '2026-04-18', ok: 'Verified', caseId: null, f: [['Borrower name', 'Rahul Sharma'], ['Reports', 'CIBIL, Experian, Equifax, CRIF High Mark'], ['Generated', '18 Apr 2026']] },
      { id: 'D-11', type: 'Lender response', name: 'Northway Bank correction letter', d: '2026-04-13', ok: 'Verified', caseId: 'ORS-1021', f: [['Lender name', 'Northway Bank'], ['Reference', 'NWB/CIR/26/30114'], ['Statement', 'Corrected closure data sent']] },
      { id: 'D-10', type: 'Loan statement', name: 'Kaveri loan statement FY26', d: '2026-03-28', ok: 'Verified', caseId: 'ORS-1026', f: [['Lender name', 'Kaveri Consumer Credit'], ['Loan account number', 'XXXX2206'], ['Missed EMIs', 'None']] },
      { id: 'D-09', type: 'Loan closure certificate', name: 'Nilgiri closure certificate', d: '2026-03-12', ok: 'Verified', caseId: 'ORS-1019', f: [['Lender name', 'Nilgiri Home Finance'], ['Full repayment', '10 Mar 2026'], ['Outstanding balance', '₹0']] },
      { id: 'D-08', type: 'Complaint acknowledgement', name: 'Northway acknowledgement', d: '2026-03-01', ok: 'Verified', caseId: 'ORS-1021', f: [['Reference', 'NWB/CIR/26/30114'], ['Filed', '1 Mar 2026']] },
      { id: 'D-07', type: 'NOC', name: 'Northway personal loan NOC', d: '2026-02-27', ok: 'Verified', caseId: 'ORS-1021', f: [['Lender name', 'Northway Bank'], ['Loan account number', 'XXXX9034'], ['Closure date', '20 Feb 2026'], ['Outstanding balance', '₹0']] },
      { id: 'D-06', type: 'Compensation receipt', name: 'Kaveri credit of ₹600', d: '2026-02-16', ok: 'Verified', caseId: 'ORS-1012', f: [['Amount', '₹600'], ['Credited', '16 Feb 2026']] },
      { id: 'D-05', type: 'EMI receipt', name: 'Kaveri final EMI receipt', d: '2026-03-30', ok: 'Needs review', caseId: null, f: [['Lender name', 'Kaveri Consumer Credit'], ['Amount paid', '₹1,850'], ['Payment date', 'Unclear, please confirm']] },
    ],
    consents: [
      { id: 'reports', t: 'Read credit reports I upload', d: 'Used to compare what each bureau says about my loans.', on: true, till: '2026-10-18' },
      { id: 'bureau', t: 'Fetch reports through authorised partners', d: 'Needs a live bureau integration. Uploading an NOC never turns this on.', on: false, till: null },
      { id: 'share', t: 'Share evidence with my lender', d: 'Asked again before every complaint.', on: true, till: '2026-10-18' },
      { id: 'contact', t: 'Contact lenders about recovery messages for me', d: 'Uses lender integrations or their grievance channel.', on: true, till: '2026-10-18' },
    ],
    events: [
      ev('2026-04-20', 'phone', 'WhatsApp reminder reported: ABC Finance asked for ₹5,000', null),
      ev('2026-04-18', 'flag', 'Credit discrepancy detected: ABC Finance loan at 2 bureaus', null),
      ev('2026-04-18', 'reply', 'Lender responded: Kaveri says the record is corrected', 'ORS-1026'),
      ev('2026-04-15', 'comp', 'Compensation estimated: ₹1,500 from Northway Bank', 'ORS-1021'),
      ev('2026-04-15', 'fixed', 'Credit correction verified on Experian', 'ORS-1021'),
      ev('2026-04-10', 'filed', 'Complaint registered with Northway Bank', 'ORS-1029'),
      ev('2026-02-27', 'doc', 'NOC uploaded: Northway personal loan', 'ORS-1021'),
    ],
    lender: seedLender(),
  };
}

const STAFF = ['Unassigned', 'Priya Nair', 'Arjun Mehta', 'Sana Khan', 'Vikram Rao'];
const L_STATUS = ['New', 'Investigating', 'Correction requested', 'Awaiting borrower check', 'Resolved'];
function seedLender() {
  const k = (id, who, cat, bureau, start, cause, owner, status, extra = {}) => ({ id, who, cat, bureau, start, cause, owner, status, dues: 'cleared', reason: 'lender', resolved: null, audit: [[start, 'Case opened from borrower complaint', 'System']], ...extra });
  return {
    queue: [
      k('ABC-7781', 'M. Iyer', 'property', '–', '2026-03-14', 'Papers held at central storage', 'Priya Nair', 'Investigating'),
      k('ABC-7802', 'S. Kulkarni', 'credit', 'Equifax', '2026-03-12', 'Closure file not submitted', 'Unassigned', 'New'),
      k('ABC-7815', 'A. Verma', 'credit', 'CRIF High Mark', '2026-03-17', 'Rejected record not resubmitted', 'Arjun Mehta', 'Correction requested'),
      k('ABC-7826', 'N. Joshi', 'credit', 'Experian', '2026-03-24', 'Account number mismatch', 'Unassigned', 'New'),
      k('ABC-7833', 'F. Shaikh', 'credit', 'Equifax', '2026-03-26', 'Final EMI posted late', 'Sana Khan', 'Investigating'),
      k('ABC-7840', 'R. Pillai', 'property', '–', '2026-03-27', 'Papers held at central storage', 'Unassigned', 'New'),
      k('ABC-7851', 'D. Menon', 'credit', 'TransUnion CIBIL', '2026-04-06', 'Settled loan tagged incorrectly', 'Vikram Rao', 'Investigating'),
      k('ABC-7859', 'K. Bose', 'credit', 'CRIF High Mark', '2026-04-13', 'Closure file not submitted', 'Unassigned', 'New'),
    ],
    // Complaints outside the priority queue, held as fixed totals.
    base: { closures: 12480, ageing: [16, 11, 7, 4], overdue: 4, soon: 6, exposure: { credit: 2600, card: 4500, property: 70000 }, repeat: 17, avg: 19.4 },
    bureaus: [['TransUnion CIBIL', 58], ['Experian', 71], ['Equifax', 97], ['CRIF High Mark', 86]],
    causes: [['Closure file not submitted', 104], ['Rejected record not resubmitted', 78], ['Account number mismatch', 52], ['Settled loan tagged incorrectly', 41], ['Final EMI posted late', 37]],
    months: [['May', 31, 28], ['Jun', 34, 30], ['Jul', 38, 33], ['Aug', 36, 37], ['Sep', 41, 36], ['Oct', 47, 40], ['Nov', 52, 45], ['Dec', 49, 50], ['Jan', 55, 48], ['Feb', 58, 54], ['Mar', 63, 57], ['Apr', 44, 46]],
  };
}
