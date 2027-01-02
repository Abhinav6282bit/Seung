import React, { useRef, useState } from 'react';
import { Camera, ClipboardPaste, Copy, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { FIELD_LABELS, WHATSAPP_ADMISSION_TEMPLATE, parseStudentText } from '../../utils/studentFormParser';
import { useToast } from '../../context/ToastContext';

export function QuickFillPanel({ belts, onApply }) {
  const toast = useToast();
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanLabel, setScanLabel] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [lastFilled, setLastFilled] = useState([]);

  const applyParsedText = (textToParse) => {
    const { fields, filledKeys } = parseStudentText(textToParse, belts);
    if (filledKeys.length === 0) {
      toast.error('Could not detect any student details. Try using "Name: ...", "DOB: ...", "Phone: ..." format.');
      return;
    }
    onApply(fields);
    setLastFilled(filledKeys);
    toast.success(`Auto-filled ${filledKeys.length} field(s) — please review & save.`);
  };

  const handleScanFile = async (file) => {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setScanning(true);
    setProgress(5);
    setScanLabel('Loading text scanner...');
    setOpen(true);

    try {
      // Lazy-load tesseract.js only when user actually scans a photo
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setScanLabel('Reading form photo...');
            setProgress(Math.max(10, Math.round((m.progress || 0) * 100)));
          } else if (m.status === 'loading language traineddata') {
            setScanLabel('Preparing OCR engine (first time only)...');
          }
        },
      });
      const result = await worker.recognize(file);
      await worker.terminate();

      const extracted = (result?.data?.text || '').trim();
      setRawText(extracted);
      if (!extracted) {
        toast.error('No readable text found in photo. Try clearer lighting or paste text manually.');
        return;
      }
      applyParsedText(extracted);
    } catch (err) {
      console.error('OCR scan error:', err);
      toast.error('Could not scan the photo. You can still paste the text directly below.');
    } finally {
      setScanning(false);
      setProgress(0);
      setScanLabel('');
      if (cameraRef.current) cameraRef.current.value = '';
      if (galleryRef.current) galleryRef.current.value = '';
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        toast.error('Clipboard is empty.');
        return;
      }
      setRawText(clip);
      setOpen(true);
      applyParsedText(clip);
    } catch {
      setOpen(true);
      toast.info('Paste the WhatsApp message into the box below, then tap Auto-Fill.');
    }
  };

  const copyTemplate = () => {
    navigator.clipboard?.writeText(WHATSAPP_ADMISSION_TEMPLATE);
    toast.success('WhatsApp admission template copied! Send it to parents.');
  };

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setRawText('');
    setLastFilled([]);
  };

  return (
    <div className="rounded-xl border border-brand-gold/40 bg-brand-gold/5 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-brand-gold" />
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-black">Quick Auto-Fill</h4>
            <p className="text-[11px] text-neutral-500">Snap a paper form photo or paste a WhatsApp message to fill fields automatically.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-[11px] font-semibold text-brand-red hover:underline"
        >
          {open ? 'Hide' : 'Paste Text'}
        </button>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleScanFile(e.target.files?.[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleScanFile(e.target.files?.[0])}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={scanning}
          onClick={() => cameraRef.current?.click()}
          className="btn-primary py-2 px-3 text-xs"
        >
          {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
          Scan Form Photo
        </button>
        <button
          type="button"
          disabled={scanning}
          onClick={() => galleryRef.current?.click()}
          className="btn-secondary py-2 px-3 text-xs"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Photo
        </button>
        <button
          type="button"
          disabled={scanning}
          onClick={handlePasteFromClipboard}
          className="btn-gold py-2 px-3 text-xs"
        >
          <ClipboardPaste className="h-3.5 w-3.5" />
          Paste WhatsApp Msg
        </button>
        <button
          type="button"
          onClick={copyTemplate}
          className="btn-secondary py-2 px-3 text-xs"
          title="Copy a blank message template to share with parents on WhatsApp"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Template
        </button>
      </div>

      {scanning && (
        <div className="space-y-1.5 rounded-lg bg-white/80 p-3 dark:bg-neutral-900/70">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-700 dark:text-neutral-200">
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-red" />
              {scanLabel || 'Scanning...'}
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div className="h-full rounded-full bg-brand-red transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {open && (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-col gap-2 sm:flex-row">
            {previewUrl && (
              <div className="relative shrink-0">
                <img src={previewUrl} alt="Scanned form" className="h-24 w-24 rounded-lg border border-neutral-300 object-cover" />
                <button
                  type="button"
                  onClick={clearPreview}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-black text-white shadow"
                  title="Clear"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            <textarea
              rows={5}
              className="input flex-1 font-mono text-xs leading-relaxed"
              placeholder={`Paste WhatsApp message or scanned text here, e.g.:\nName: Rahul Nair\nDOB: 12/05/2014\nPhone: 9876543210\nAadhaar: 1234 5678 9012\nAddress: Chullimanoor, Trivandrum\nPIN: 695541`}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {lastFilled.map((k) => (
                <span key={k} className="badge bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px]">
                  {FIELD_LABELS[k] || k}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              {rawText && (
                <button type="button" onClick={clearPreview} className="btn-secondary py-1.5 px-3 text-xs">
                  Clear
                </button>
              )}
              <button
                type="button"
                disabled={!rawText.trim() || scanning}
                onClick={() => applyParsedText(rawText)}
                className="btn-primary py-1.5 px-3 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Fill Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
