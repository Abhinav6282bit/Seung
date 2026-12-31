import React, { useEffect, useState } from 'react';
import { Plus, IndianRupee, Download, Send, PlayCircle, Table2, Receipt } from 'lucide-react';
import { api, downloadBlob, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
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

export function FeeRemindersPage() {
  const toast = useToast();
  const [channelStatus, setChannelStatus] = useState({}); const [fees, setFees] = useState([]); const [logs, setLogs] = useState([]);
  const [fid, setFid] = useState(''); const [msg, setMsg] = useState('');
  const load = async () => {
    const [s, f, l] = await Promise.all([api.get('/reminders/status'), api.get('/fees'), api.get('/reminders')]);
    setChannelStatus(s.data.data?.channels || {}); const unpaid = (f.data.data || []).filter((x) => x.amountDue > 0);
    setFees(unpaid); if (unpaid[0] && !fid) setFid(unpaid[0]._id); setLogs(l.data.data || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);
  useEffect(() => { if (fid) api.post('/reminders/preview', { feeRecordId: fid }).then((r) => setMsg(r.data.data?.preview || '')).catch(() => {}); }, [fid]);
  return (
    <div className="space-y-6">
      <PageHeader title="Fee Alert System" actions={<button onClick={async () => { const r = await api.post('/reminders/run-scheduled'); toast.success(r.data.message); load(); }} className="btn-dark"><PlayCircle className="h-4 w-4" /> Run Scheduled Check</button>} />
      <div className="grid gap-3 sm:grid-cols-4">{['in_app', 'email', 'whatsapp', 'sms'].map((ch) => <div key={ch} className="card flex justify-between py-3"><span className="text-xs font-bold uppercase">{ch}</span><span className={`badge ${channelStatus[ch] ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'}`}>{channelStatus[ch] ? 'Connected' : 'Not configured'}</span></div>)}</div>
      <form onSubmit={async (e) => { e.preventDefault(); await api.post('/reminders/send', { feeRecordId: fid, channels: ['in_app'], customMessage: msg }); toast.success('In-app reminder sent.'); load(); }} className="card space-y-3">
        <select value={fid} onChange={(e) => setFid(e.target.value)} className="input"><option value="">Select unpaid invoice...</option>{fees.map((f) => <option key={f._id} value={f._id}>{f.studentId?.personalDetails?.fullName} — {f.feeMonth} ({formatINR(f.amountDue)})</option>)}</select>
        <textarea rows={5} className="input font-mono text-xs" value={msg} onChange={(e) => setMsg(e.target.value)} />
        <button type="submit" disabled={!fid} className="btn-primary"><Send className="h-4 w-4" /> Send Reminder</button>
      </form>
      <div className="table-wrap"><table className="w-full"><thead><tr><th className="table-th">Student</th><th className="table-th">Channel</th><th className="table-th">Status</th><th className="table-th">Date</th></tr></thead><tbody>{logs.map((l) => <tr key={l._id}><td className="table-td font-semibold">{l.studentId?.personalDetails?.fullName}</td><td className="table-td uppercase text-xs">{l.channel}</td><td className="table-td"><StatusBadge status={l.deliveryStatus} /></td><td className="table-td text-xs">{formatDate(l.createdAt)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
