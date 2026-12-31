import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, IndianRupee, Search, Check, Clock, AlertCircle, Zap } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatINR } from '../../utils/formatters';
import { EmptyState, LoadingState, Modal, PageHeader, StatCard } from '../../components/common/CommonUI';

const MONTHS = [
  { key: '01', label: 'Jan' },
  { key: '02', label: 'Feb' },
  { key: '03', label: 'Mar' },
  { key: '04', label: 'Apr' },
  { key: '05', label: 'May' },
  { key: '06', label: 'Jun' },
  { key: '07', label: 'Jul' },
  { key: '08', label: 'Aug' },
  { key: '09', label: 'Sep' },
  { key: '10', label: 'Oct' },
  { key: '11', label: 'Nov' },
  { key: '12', label: 'Dec' },
];

export function FeesSheetPage({ embedded = false }) {
  const toast = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [quickToggle, setQuickToggle] = useState(false);
  const [sheet, setSheet] = useState({ defaultFee: 1000, monthTotals: {}, overall: { totalStudents: 0, totalCollected: 0, totalPending: 0, totalPaidCells: 0 }, rows: [] });
  const [activeCell, setActiveCell] = useState(null);
  const [cellForm, setCellForm] = useState({ paymentStatus: 'paid', amount: '', amountPaid: '', notes: '' });
  const [savingCell, setSavingCell] = useState(false);
  const [busyKey, setBusyKey] = useState(null);

  const loadSheet = async (targetYear = year) => {
    setLoading(true);
    try {
      const res = await api.get('/fees/sheet', { params: { year: targetYear } });
      setSheet(res.data?.data || { defaultFee: 1000, monthTotals: {}, overall: { totalStudents: 0, totalCollected: 0, totalPending: 0, totalPaidCells: 0 }, rows: [] });
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSheet(year); }, [year]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sheet.rows || [];
    return (sheet.rows || []).filter((r) => (
      String(r.student?.fullName || '').toLowerCase().includes(q)
      || String(r.student?.studentId || '').toLowerCase().includes(q)
      || `#${r.student?.serialNumber}`.includes(q)
      || String(r.student?.serialNumber) === q
    ));
  }, [sheet.rows, search]);

  const handleCellClick = async (row, month) => {
    const feeMonth = `${year}-${month.key}`;
    const existing = row.months?.[month.key] || null;

    if (quickToggle) {
      const nextStatus = existing?.paymentStatus === 'paid' ? 'pending' : 'paid';
      const key = `${row.student._id}_${feeMonth}`;
      setBusyKey(key);
      try {
        await api.put('/fees/sheet/cell', {
          studentId: row.student._id,
          feeMonth,
          paymentStatus: nextStatus,
          amount: existing?.amount ?? row.student.monthlyFee ?? sheet.defaultFee,
        });
        toast.success(`${row.student.fullName} — ${month.label} ${year}: ${nextStatus === 'paid' ? 'Paid' : 'Due'}`);
        await loadSheet(year);
      } catch (e) {
        toast.error(getErrorMessage(e));
      } finally {
        setBusyKey(null);
      }
      return;
    }

    const defaultAmount = existing?.amount ?? row.student.monthlyFee ?? sheet.defaultFee;
    setActiveCell({ student: row.student, month, feeMonth, existing });
    setCellForm({
      paymentStatus: existing?.paymentStatus === 'overdue' ? 'pending' : (existing?.paymentStatus || 'paid'),
      amount: String(defaultAmount),
      amountPaid: String(existing?.amountPaid ?? defaultAmount),
      notes: existing?.notes || '',
    });
  };

  const saveCellModal = async (e) => {
    e.preventDefault();
    if (!activeCell) return;
    setSavingCell(true);
    try {
      await api.put('/fees/sheet/cell', {
        studentId: activeCell.student._id,
        feeMonth: activeCell.feeMonth,
        paymentStatus: cellForm.paymentStatus,
        amount: Number(cellForm.amount || 0),
        amountPaid: cellForm.paymentStatus === 'partial' ? Number(cellForm.amountPaid || 0) : undefined,
        notes: cellForm.notes,
      });
      toast.success(`${activeCell.student.fullName} — ${activeCell.month.label} ${year} updated.`);
      setActiveCell(null);
      await loadSheet(year);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingCell(false);
    }
  };

  const clearCell = async () => {
    if (!activeCell) return;
    setSavingCell(true);
    try {
      await api.put('/fees/sheet/cell', {
        studentId: activeCell.student._id,
        feeMonth: activeCell.feeMonth,
        paymentStatus: 'clear',
      });
      toast.success(`Cleared ${activeCell.month.label} ${year} entry.`);
      setActiveCell(null);
      await loadSheet(year);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingCell(false);
    }
  };

  const exportCsv = () => {
    const header = ['Att No', 'Student ID', 'Student Name', ...MONTHS.map((m) => `${m.label} ${year}`), 'Paid Months', 'Total Paid (INR)', 'Total Due (INR)'];
    const lines = filteredRows.map((r) => {
      const monthCols = MONTHS.map((m) => {
        const c = r.months?.[m.key];
        if (!c) return '';
        if (c.paymentStatus === 'paid') return `Paid (${c.amountPaid})`;
        if (c.paymentStatus === 'partial') return `Partial (${c.amountPaid}/${c.amount})`;
        return `Due (${c.amountDue})`;
      });
      return [
        `#${r.student.serialNumber}`,
        r.student.studentId || '',
        `"${String(r.student.fullName || '').replace(/"/g, '""')}"`,
        ...monthCols.map((v) => `"${v}"`),
        `${r.paidMonthsCount}/12`,
        r.totalPaid,
        r.totalDue,
      ].join(',');
    });
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fees_sheet_${year}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const renderCellContent = (cell, isBusy) => {
    if (isBusy) return <span className="text-[10px] text-neutral-400">...</span>;
    if (!cell) return <span className="text-[11px] text-neutral-400/70">—</span>;
    if (cell.paymentStatus === 'paid') {
      return (
        <div className="flex flex-col items-center leading-tight">
          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <Check className="h-3 w-3" /> Paid
          </span>
          <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80">₹{cell.amountPaid}</span>
        </div>
      );
    }
    if (cell.paymentStatus === 'partial') {
      return (
        <div className="flex flex-col items-center leading-tight">
          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            <Clock className="h-3 w-3" /> Part
          </span>
          <span className="text-[10px] text-amber-600/90 dark:text-amber-400/90">₹{cell.amountPaid}</span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center leading-tight">
        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-red dark:text-red-300">
          <AlertCircle className="h-3 w-3" /> Due
        </span>
        <span className="text-[10px] text-red-600/80 dark:text-red-400/80">₹{cell.amountDue}</span>
      </div>
    );
  };

  const getCellClasses = (cell) => {
    if (!cell) return 'hover:bg-neutral-100 dark:hover:bg-neutral-800/80';
    if (cell.paymentStatus === 'paid') return 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/25 dark:hover:bg-emerald-900/40';
    if (cell.paymentStatus === 'partial') return 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/25 dark:hover:bg-amber-900/40';
    return 'bg-red-50 hover:bg-red-100 dark:bg-red-900/25 dark:hover:bg-red-900/40';
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          title="Fees Sheet"
          description="12-month Excel-style fee tracker. Click any month cell to update Paid / Partial / Due status live."
          actions={
            <button type="button" onClick={exportCsv} disabled={filteredRows.length === 0} className="btn-secondary">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          }
        />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={`${year} Collected`} value={formatINR(sheet.overall?.totalCollected || 0)} icon={IndianRupee} accent="emerald" />
        <StatCard label={`${year} Pending / Due`} value={formatINR(sheet.overall?.totalPending || 0)} icon={IndianRupee} accent="red" />
        <StatCard label="Months Marked Paid" value={sheet.overall?.totalPaidCells || 0} icon={Check} accent="dark" />
      </div>

      <div className="card flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-neutral-300 dark:border-neutral-700 overflow-hidden">
            <button type="button" onClick={() => setYear((y) => y - 1)} className="px-2.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" title="Previous year">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-4 py-1.5 text-sm font-bold">{year}</span>
            <button type="button" onClick={() => setYear((y) => y + 1)} className="px-2.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" title="Next year">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setQuickToggle((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              quickToggle
                ? 'border-brand-red bg-brand-red text-white'
                : 'border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {quickToggle ? 'Quick Toggle: ON (Click = Paid ↔ Due)' : 'Quick Toggle: OFF'}
          </button>

          {embedded && (
            <button type="button" onClick={exportCsv} disabled={filteredRows.length === 0} className="btn-secondary py-2 px-3 text-xs">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            className="input pl-9"
            placeholder="Search name or #Att No..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : filteredRows.length === 0 ? (
        <EmptyState icon={IndianRupee} title="No active students found" />
      ) : (
        <div className="table-wrap shadow-sm">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="table-th sticky left-0 z-20 w-16 border-r border-neutral-200 dark:border-neutral-800 text-center">No</th>
                <th className="table-th sticky left-16 z-20 min-w-[180px] border-r border-neutral-200 dark:border-neutral-800">Student Name</th>
                {MONTHS.map((m) => (
                  <th key={m.key} className="table-th min-w-[78px] border-r border-neutral-200 dark:border-neutral-800 text-center">
                    {m.label}
                  </th>
                ))}
                <th className="table-th min-w-[76px] border-r border-neutral-200 dark:border-neutral-800 text-center">Paid</th>
                <th className="table-th min-w-[96px] text-right">Total ₹</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.student._id} className="border-t border-neutral-200 dark:border-neutral-800">
                  <td className="sticky left-0 z-10 border-r border-neutral-200 bg-white px-2 py-2.5 text-center dark:border-neutral-800">
                    <span className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded bg-brand-black px-1.5 font-mono text-[11px] font-bold text-brand-gold">
                      #{row.student.serialNumber}
                    </span>
                  </td>
                  <td className="sticky left-16 z-10 border-r border-neutral-200 bg-white px-3 py-2.5 dark:border-neutral-800">
                    <div className="max-w-[190px] truncate text-sm font-semibold text-brand-black">{row.student.fullName}</div>
                    <div className="text-[10px] text-neutral-500">Default: ₹{row.student.monthlyFee}</div>
                  </td>
                  {MONTHS.map((m) => {
                    const cell = row.months?.[m.key] || null;
                    const key = `${row.student._id}_${year}-${m.key}`;
                    const isBusy = busyKey === key;
                    return (
                      <td
                        key={m.key}
                        className="border-r border-neutral-200 p-0 text-center dark:border-neutral-800"
                      >
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCellClick(row, m)}
                          title={`${row.student.fullName} • ${m.label} ${year} — Click to update`}
                          className={`flex h-12 w-full items-center justify-center px-1 transition focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-red/50 ${getCellClasses(cell)}`}
                        >
                          {renderCellContent(cell, isBusy)}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-r border-neutral-200 px-2 py-2.5 text-center text-xs font-bold dark:border-neutral-800">
                    {row.paidMonthsCount}/12
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {formatINR(row.totalPaid)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-neutral-300 bg-brand-surface font-semibold dark:border-neutral-700">
                <td className="sticky left-0 z-10 border-r border-neutral-200 bg-brand-surface px-2 py-2.5 text-center text-[11px] uppercase dark:border-neutral-800" colSpan={2}>
                  Monthly Total Paid
                </td>
                {MONTHS.map((m) => {
                  const mt = sheet.monthTotals?.[m.key] || { paidCount: 0, collected: 0 };
                  return (
                    <td key={m.key} className="border-r border-neutral-200 px-1 py-2 text-center dark:border-neutral-800">
                      <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">{mt.paidCount}</div>
                      <div className="text-[10px] text-neutral-500">₹{mt.collected}</div>
                    </td>
                  );
                })}
                <td className="border-r border-neutral-200 px-2 py-2.5 text-center text-xs font-bold dark:border-neutral-800">
                  {sheet.overall?.totalPaidCells || 0}
                </td>
                <td className="px-3 py-2.5 text-right text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {formatINR(sheet.overall?.totalCollected || 0)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(activeCell)}
        onClose={() => setActiveCell(null)}
        title={activeCell ? `${activeCell.student.fullName} — ${activeCell.month.label} ${year}` : 'Update Fee'}
        size="sm"
      >
        {activeCell && (
          <form onSubmit={saveCellModal} className="space-y-4">
            <div>
              <label className="label">Payment Status</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'paid', label: 'Paid', cls: 'border-emerald-600 bg-emerald-600 text-white' },
                  { id: 'pending', label: 'Due', cls: 'border-brand-red bg-brand-red text-white' },
                  { id: 'partial', label: 'Partial', cls: 'border-amber-500 bg-amber-500 text-white' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCellForm((f) => ({
                      ...f,
                      paymentStatus: opt.id,
                      amountPaid: opt.id === 'paid' ? f.amount : (opt.id === 'pending' ? '0' : f.amountPaid),
                    }))}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                      cellForm.paymentStatus === opt.id
                        ? opt.cls
                        : 'border-neutral-300 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Monthly Fee Amount (₹)</label>
              <input
                type="number"
                min="0"
                required
                className="input"
                value={cellForm.amount}
                onChange={(e) => setCellForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>

            {cellForm.paymentStatus === 'partial' && (
              <div>
                <label className="label">Amount Paid (₹)</label>
                <input
                  type="number"
                  min="0"
                  max={Number(cellForm.amount || 0)}
                  required
                  className="input"
                  value={cellForm.amountPaid}
                  onChange={(e) => setCellForm((f) => ({ ...f, amountPaid: e.target.value }))}
                />
              </div>
            )}

            <div>
              <label className="label">Notes (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Paid cash to coach / GPay"
                value={cellForm.notes}
                onChange={(e) => setCellForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {activeCell.existing ? (
                <button
                  type="button"
                  disabled={savingCell}
                  onClick={clearCell}
                  className="btn-secondary text-xs text-brand-red"
                >
                  Clear Cell
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => setActiveCell(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={savingCell} className="btn-primary">
                  {savingCell ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
