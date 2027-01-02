import React, { useEffect, useState } from 'react';
import { Plus, IndianRupee, Download, Send, PlayCircle, Table2, Receipt, BellRing, MessageCircle, CheckCircle2, Search, Copy } from 'lucide-react';
import { api, downloadBlob, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { currentMonthKey, formatDate, formatINR, todayIsoDate } from '../../utils/formatters';
import { EmptyState, LoadingState, Modal, PageHeader, StatCard, StatusBadge } from '../../components/common/CommonUI';
import { FeesSheetPage } from './FeesSheetPage';

export function FeesPaymentsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('sheet');
  const [fees, setFees] = useState([]); const [payments, setPayments] = useState([]); const [totals, setTotals] = useState({ totalBilled: 0, totalCollected: 0, totalDue: 0 });
  const [loading, setLoading] = useState(true); const [genOpen, setGenOpen] = useState(false); const [payFee, setPayFee] = useState(null);
  const [genForm, setGenForm] = useState({ feeMonth: currentMonthKey(), dueDate: todayIsoDate(), amount: '' });
  const [payForm, setPayForm] = useState({ amount: '', paymentMethod: 'cash', transactionReference: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [f, p] = await Promise.all([api.get('/fees'), api.get('/payments')]);
      setFees(f.data.data || []); setTotals(f.data.meta?.totals || { totalBilled: 0, totalCollected: 0, totalDue: 0 }); setPayments(p.data.data || []);
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setLoading(false); }
  };
  useEffect(() => { if (tab === 'invoices') load(); }, [tab]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees & Payments (INR)"
        description="Update monthly fees in the 12-month Excel sheet or manage formal invoices and PDF receipts."
        actions={tab === 'invoices' && <button onClick={() => setGenOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> Generate Monthly Fees</button>}
      />
      <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => setTab('sheet')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === 'sheet' ? 'bg-brand-red text-white' : 'text-neutral-600 hover:text-brand-black dark:text-neutral-400'}`}
        >
          <Table2 className="h-4 w-4" /> 12-Month Sheet
        </button>
        <button
          type="button"
          onClick={() => setTab('invoices')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === 'invoices' ? 'bg-brand-red text-white' : 'text-neutral-600 hover:text-brand-black dark:text-neutral-400'}`}
        >
          <Receipt className="h-4 w-4" /> Invoices & Receipts
        </button>
      </div>
      {tab === 'sheet' ? (
        <FeesSheetPage embedded />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Billed" value={formatINR(totals.totalBilled)} icon={IndianRupee} accent="dark" />
            <StatCard label="Collected" value={formatINR(totals.totalCollected)} icon={IndianRupee} accent="emerald" />
            <StatCard label="Outstanding" value={formatINR(totals.totalDue)} icon={IndianRupee} accent="red" />
          </div>
          {loading ? <LoadingState /> : fees.length === 0 ? <EmptyState icon={IndianRupee} title="No fee records" /> : (
            <div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Student</th><th className="table-th">Month</th><th className="table-th">Paid</th><th className="table-th">Due</th><th className="table-th">Status</th><th className="table-th text-right">Action</th></tr></thead><tbody>
              {fees.map((f) => <tr key={f._id}><td className="table-td font-semibold">{f.studentId?.personalDetails?.fullName}</td><td className="table-td">{f.feeMonth}</td><td className="table-td text-emerald-700">{formatINR(f.amountPaid)}</td><td className="table-td text-brand-red font-semibold">{formatINR(f.amountDue)}</td><td className="table-td"><StatusBadge status={f.paymentStatus} /></td><td className="table-td text-right">{f.amountDue > 0 && <button onClick={() => { setPayFee(f); setPayForm({ amount: f.amountDue, paymentMethod: 'cash', transactionReference: '' }); }} className="btn-primary py-1 px-2.5 text-xs">Record Payment</button>}</td></tr>)}
            </tbody></table></div>
          )}
          <div className="card space-y-2"><h3 className="font-display text-lg font-bold uppercase">Receipts</h3>{payments.map((p) => <div key={p._id} className="flex items-center justify-between bg-brand-surface p-3 rounded-lg text-sm"><span><strong>{p.receiptNumber}</strong> — {p.studentId?.personalDetails?.fullName} ({formatINR(p.amount)} • {String(p.paymentMethod).toUpperCase()})</span><button onClick={() => downloadBlob(`/payments/${p._id}/receipt`, `${p.receiptNumber}.pdf`)} className="btn-secondary py-1 px-2.5 text-xs"><Download className="h-3.5 w-3.5" /> PDF</button></div>)}</div>
        </>
      )}
      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="Generate Monthly Fees" size="sm">
        <form onSubmit={async (e) => { e.preventDefault(); try { await api.post('/fees', { feeMonth: genForm.feeMonth, dueDate: genForm.dueDate, generateForAllActive: true, amount: genForm.amount ? Number(genForm.amount) : undefined }); setGenOpen(false); load(); } catch (err) { toast.error(getErrorMessage(err)); } }} className="space-y-3">
          <input required type="month" className="input" value={genForm.feeMonth} onChange={(e) => setGenForm({ ...genForm, feeMonth: e.target.value })} />
          <input required type="date" className="input" value={genForm.dueDate} onChange={(e) => setGenForm({ ...genForm, dueDate: e.target.value })} />
          <input type="number" className="input" placeholder="Amount override (optional)" value={genForm.amount} onChange={(e) => setGenForm({ ...genForm, amount: e.target.value })} />
          <button type="submit" className="btn-primary w-full">Generate Invoices</button>
        </form>
      </Modal>
      <Modal open={Boolean(payFee)} onClose={() => setPayFee(null)} title="Record Payment" size="sm">
        {payFee && <form onSubmit={async (e) => { e.preventDefault(); try { await api.post('/payments', { feeRecordId: payFee._id, amount: Number(payForm.amount), paymentMethod: payForm.paymentMethod, transactionReference: payForm.transactionReference }); setPayFee(null); toast.success('Payment confirmed.'); load(); } catch (err) { toast.error(getErrorMessage(err)); } }} className="space-y-3">
          <input required type="number" min="1" max={payFee.amountDue} className="input" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
          <select className="input" value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}><option value="cash">Cash</option><option value="upi">UPI</option></select>
          {payForm.paymentMethod === 'upi' && <input required className="input" placeholder="UPI UTR Reference" value={payForm.transactionReference} onChange={(e) => setPayForm({ ...payForm, transactionReference: e.target.value })} />}
          <button type="submit" className="btn-primary w-full">Confirm & Generate Receipt</button>
        </form>}
      </Modal>
    </div>
  );
}

function buildFeeWhatsAppUrl(student, feeMonthLabel) {
  const digits = String(student.phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const intl = digits.length === 10 ? `91${digits}` : digits;
  const message =
    `Dear Parent,\n\nThis is a friendly reminder from SEUNG Taekwondo Academy regarding the monthly training fee.\n\n` +
    `Student Name: ${student.fullName}\n` +
    `Fee Month: ${feeMonthLabel}\n` +
    `Amount Due: ₹${student.amountDue}\n\n` +
    `Kindly complete the payment at your convenience.\n\nThank you,\nSEUNG Taekwondo Academy.`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

const DEFAULT_BULK_TEMPLATE =
  `Dear Parent,\n\nThis is a friendly reminder from SEUNG Taekwondo Academy regarding the monthly training fee.\n\n` +
  `Student Name: [Student Name]\n` +
  `Fee Month: [Month]\n` +
  `Amount Due: ₹[Amount]\n\n` +
  `Kindly complete the payment at your convenience.\n\nThank you,\nSEUNG Taekwondo Academy.`;

export function FeeRemindersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const toast = useToast();
  const [feeMonth, setFeeMonth] = useState(currentMonthKey());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTargets, setBulkTargets] = useState([]);
  const [bulkMsg, setBulkMsg] = useState(DEFAULT_BULK_TEMPLATE);
  const [data, setData] = useState({ feeMonthLabel: '', totalActive: 0, unpaidCount: 0, paidCount: 0, totalPendingAmount: 0, students: [] });
  const [logs, setLogs] = useState([]);
  const [customStudent, setCustomStudent] = useState(null);
  const [customMsg, setCustomMsg] = useState('');

  const load = async (targetMonth = feeMonth) => {
    setLoading(true);
    try {
      const [u, l] = await Promise.all([
        api.get('/reminders/unpaid', { params: { feeMonth: targetMonth } }),
        api.get('/reminders'),
      ]);
      setData(u.data?.data || { feeMonthLabel: targetMonth, totalActive: 0, unpaidCount: 0, paidCount: 0, totalPendingAmount: 0, students: [] });
      setLogs(l.data?.data || []);
      setSelectedIds([]);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(feeMonth); }, [feeMonth]);

  const filteredStudents = (data.students || []).filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.fullName || '').toLowerCase().includes(q)
      || String(s.studentCode || '').toLowerCase().includes(q)
      || `#${s.serialNumber}`.includes(q)
    );
  });

  const allFilteredSelected = filteredStudents.length > 0 && filteredStudents.every((s) => selectedIds.includes(s.studentId));
  const toggleSelect = (sid) => {
    setSelectedIds((prev) => (prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]));
  };
  const toggleSelectAll = () => {
    if (allFilteredSelected) setSelectedIds([]);
    else setSelectedIds(filteredStudents.map((s) => s.studentId));
  };

  const openCustomAlert = (student) => {
    setCustomStudent(student);
    setCustomMsg(
      `Dear Parent,\n\nThis is a friendly reminder from SEUNG Taekwondo Academy regarding the monthly training fee.\n\n` +
      `Student Name: ${student.fullName}\n` +
      `Fee Month: ${student.feeMonthLabel}\n` +
      `Amount Due: ₹${student.amountDue}\n\n` +
      `Kindly complete the payment at your convenience.\n\nThank you,\nSEUNG Taekwondo Academy.`
    );
  };

  const openBulkAlert = (targets) => {
    if (!targets.length) return toast.info('Select at least one unpaid student.');
    setBulkTargets(targets);
    setBulkMsg(DEFAULT_BULK_TEMPLATE);
    setBulkOpen(true);
  };

  const sendSingleAlert = async (student, overrideMsg = null) => {
    setSendingId(student.studentId);
    try {
      const payload = student.feeRecordId
        ? { feeRecordId: student.feeRecordId, channels: ['in_app'], reminderType: 'manual', customMessage: overrideMsg }
        : { studentId: student.studentId, feeMonth, channels: ['in_app'], reminderType: 'manual', customMessage: overrideMsg };
      await api.post('/reminders/send', payload);
      toast.success(`Fee alert sent to ${student.fullName}!`);
      setCustomStudent(null);
      await load(feeMonth);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSendingId(null);
    }
  };

  const sendBulkAlert = async (e) => {
    e.preventDefault();
    if (!bulkTargets.length) return;
    setSendingAll(true);
    try {
      await api.post('/reminders/send', {
        studentIds: bulkTargets.map((s) => s.studentId),
        feeMonth,
        channels: ['in_app'],
        reminderType: 'manual',
        customMessage: bulkMsg,
      });
      toast.success(`Fee alerts sent to all ${bulkTargets.length} student(s)!`);
      setBulkOpen(false);
      await load(feeMonth);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingAll(false);
    }
  };

  const copyUnpaidList = async () => {
    const targets = selectedIds.length > 0
      ? data.students.filter((s) => selectedIds.includes(s.studentId))
      : data.students;
    if (!targets.length) return toast.info('No unpaid students to copy.');
    const lines = [
      `SEUNG Taekwondo Academy — Pending Fees (${data.feeMonthLabel || feeMonth})`,
      '',
      ...targets.map((s) => `#${s.serialNumber} ${s.fullName} — ₹${s.amountDue}${s.phone ? ` (${s.phone})` : ''}`),
      '',
      'Kindly complete the monthly training fee payment at your convenience. Thank you!',
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast.success(`Copied ${targets.length} unpaid student(s) for WhatsApp group / broadcast!`);
    } catch {
      toast.error('Could not copy to clipboard.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fee Alerts"
        description="Send personalized fee alerts to all unpaid students together (or individually via in-app & WhatsApp)."
        actions={
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const r = await api.post('/reminders/run-scheduled');
                    toast.success(r.data.message);
                    load(feeMonth);
                  } catch (e) { toast.error(getErrorMessage(e)); }
                }}
                className="btn-secondary text-xs sm:text-sm"
              >
                <PlayCircle className="h-4 w-4" /> Auto Check
              </button>
            )}
            <button
              type="button"
              disabled={data.unpaidCount === 0}
              onClick={copyUnpaidList}
              className="btn-secondary text-xs sm:text-sm"
            >
              <Copy className="h-4 w-4" /> Copy List
            </button>
            <button
              type="button"
              disabled={sendingAll || data.unpaidCount === 0}
              onClick={() => openBulkAlert(data.students || [])}
              className="btn-primary text-xs sm:text-sm"
            >
              <BellRing className="h-4 w-4" />
              {sendingAll ? 'Sending...' : `Send All (${data.unpaidCount})`}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="card p-3 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Unpaid</p>
          <p className="mt-0.5 font-display text-xl font-bold text-brand-red sm:text-2xl">{data.unpaidCount}</p>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Paid</p>
          <p className="mt-0.5 font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 sm:text-2xl">{data.paidCount}</p>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Pending ₹</p>
          <p className="mt-0.5 font-display text-lg font-bold text-brand-black sm:text-2xl">{formatINR(data.totalPendingAmount)}</p>
        </div>
      </div>

      <div className="card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-end sm:p-5">
        <div>
          <label className="label mb-1">Fee Month</label>
          <input type="month" className="input w-full sm:w-48" value={feeMonth} onChange={(e) => setFeeMonth(e.target.value)} />
        </div>
        <div className="relative flex-1">
          <label className="label mb-1">Search Unpaid Student</label>
          <Search className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-neutral-400" />
          <input type="text" className="input pl-9" placeholder="Name, ID, or #Att No..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {filteredStudents.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-brand-surface px-3.5 py-2.5 text-xs font-semibold dark:border-neutral-800">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 accent-brand-red"
            />
            <span>Select All ({filteredStudents.length})</span>
          </label>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => openBulkAlert(data.students.filter((s) => selectedIds.includes(s.studentId)))}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              <Send className="h-3.5 w-3.5" /> Send to Selected ({selectedIds.length})
            </button>
          )}
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : filteredStudents.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={data.unpaidCount === 0 ? `All students paid for ${data.feeMonthLabel || feeMonth}!` : 'No matching unpaid students'}
          description="Great job! You can pick another month above to check previous or upcoming fees."
        />
      ) : (
        <div className="space-y-2.5">
          {filteredStudents.map((s) => {
            const waUrl = buildFeeWhatsAppUrl(s, data.feeMonthLabel || feeMonth);
            const busy = sendingId === s.studentId;
            const isSelected = selectedIds.includes(s.studentId);
            return (
              <div
                key={s.studentId}
                className={`card flex flex-col gap-3 p-3.5 transition sm:flex-row sm:items-center sm:justify-between sm:p-4 ${isSelected ? 'border-brand-red/60 ring-1 ring-brand-red/30' : ''}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(s.studentId)}
                    className="h-4 w-4 shrink-0 accent-brand-red"
                  />
                  <span className="inline-flex h-8 min-w-[2.25rem] shrink-0 items-center justify-center rounded-lg bg-brand-black px-1.5 font-mono text-xs font-bold text-brand-gold">
                    #{s.serialNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-brand-black">{s.fullName}</p>
                      <StatusBadge status={s.paymentStatus} />
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      Due: <strong className="text-brand-red">{formatINR(s.amountDue)}</strong>
                      {s.lastAlertAt && <span className="ml-2">&bull; Last alert: {formatDate(s.lastAlertAt)}</span>}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openCustomAlert(s)}
                    className="btn-primary px-3 py-2 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" /> {busy ? 'Sending...' : 'Send Alert'}
                  </button>
                  {waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition active:scale-95 hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  ) : (
                    <span className="inline-flex items-center justify-center rounded-xl border border-neutral-300 px-3 py-2 text-xs text-neutral-400 dark:border-neutral-700">
                      No phone
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {logs.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="font-display text-lg font-bold uppercase">Recent Alert History</h3>
          <div className="table-wrap">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th">Student</th>
                  <th className="table-th">Recipient</th>
                  <th className="table-th">Channel</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Date</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 20).map((l) => (
                  <tr key={l._id}>
                    <td className="table-td font-semibold">{l.studentId?.personalDetails?.fullName || 'Student'}</td>
                    <td className="table-td text-xs text-neutral-500">{l.recipient || 'Student'}</td>
                    <td className="table-td uppercase text-xs">{l.channel}</td>
                    <td className="table-td"><StatusBadge status={l.deliveryStatus} /></td>
                    <td className="table-td text-xs">{formatDate(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title={`Send Fee Alert to ${bulkTargets.length} Student(s)`}
        size="sm"
      >
        <form onSubmit={sendBulkAlert} className="space-y-3">
          <p className="text-xs text-neutral-500">
            Sends an instant <strong>in-app notification</strong> to all <strong>{bulkTargets.length}</strong> selected unpaid student(s) for <strong>{data.feeMonthLabel || feeMonth}</strong>. Placeholders like <code className="font-mono">[Student Name]</code>, <code className="font-mono">[Month]</code>, and <code className="font-mono">[Amount]</code> fill in automatically for each student!
          </p>
          <textarea
            rows={7}
            required
            className="input font-mono text-xs"
            value={bulkMsg}
            onChange={(e) => setBulkMsg(e.target.value)}
          />
          <p className="text-[11px] text-neutral-400">
            Note: Automatic bulk WhatsApp blasting requires connecting a paid WhatsApp Business API. Use <strong>Copy List</strong> to paste all pending students into a WhatsApp group in 1 tap.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBulkOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={sendingAll} className="btn-primary">
              <Send className="h-3.5 w-3.5" /> {sendingAll ? 'Sending...' : `Send to All (${bulkTargets.length})`}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(customStudent)}
        onClose={() => setCustomStudent(null)}
        title={customStudent ? `Send Fee Alert — ${customStudent.fullName}` : 'Send Fee Alert'}
        size="sm"
      >
        {customStudent && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendSingleAlert(customStudent, customMsg);
            }}
            className="space-y-3"
          >
            <p className="text-xs text-neutral-500">
              This sends an instant in-app alert directly to <strong>{customStudent.fullName}</strong> (and linked parents, if any) for <strong>{customStudent.feeMonthLabel}</strong> — Due: <strong className="text-brand-red">{formatINR(customStudent.amountDue)}</strong>.
            </p>
            <textarea
              rows={7}
              required
              className="input font-mono text-xs"
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCustomStudent(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={sendingId === customStudent.studentId} className="btn-primary">
                <Send className="h-3.5 w-3.5" /> {sendingId === customStudent.studentId ? 'Sending...' : 'Send In-App Alert'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
