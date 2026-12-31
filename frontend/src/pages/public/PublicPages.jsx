import React from 'react';
import { Target, Eye, Compass, ShieldCheck, CalendarClock, MapPin, Phone, Mail, MessageCircle, ExternalLink, UserCheck, Image as ImageIcon } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { EmptyState } from '../../components/common/CommonUI';

function PublicBanner({ eyebrow, title, subtitle }) {
  return (
    <section className="border-b-4 border-brand-red bg-brand-black px-4 py-14 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-sm text-neutral-300 sm:text-base">{subtitle}</p>}
      </div>
    </section>
  );
}

export function AboutPage() {
  const { academy } = useAcademy();
  return (
    <div>
      <PublicBanner eyebrow="Who We Are" title="About SEUNG Taekwondo Academy" subtitle={academy.location} />
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-14 sm:px-6 lg:px-8">
        <div className="card">
          <h2 className="font-display text-2xl font-bold uppercase text-brand-black">Academy Introduction</h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-700 sm:text-base">{academy.about?.intro}</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <div className="card border-t-4 border-t-brand-red"><Target className="h-7 w-7 text-brand-red" /><h3 className="mt-3 font-display text-xl font-bold uppercase">Mission</h3><p className="mt-2 text-sm text-neutral-600">{academy.about?.mission}</p></div>
          <div className="card border-t-4 border-t-brand-gold"><Eye className="h-7 w-7 text-brand-gold" /><h3 className="mt-3 font-display text-xl font-bold uppercase">Vision</h3><p className="mt-2 text-sm text-neutral-600">{academy.about?.vision}</p></div>
          <div className="card border-t-4 border-t-brand-black"><Compass className="h-7 w-7 text-brand-black" /><h3 className="mt-3 font-display text-xl font-bold uppercase">Training Philosophy</h3><p className="mt-2 text-sm text-neutral-600">{academy.about?.philosophy}</p></div>
        </div>
        <div className="rounded-2xl bg-brand-surface p-8">
          <h2 className="font-display text-2xl font-bold uppercase text-brand-black">Core Values</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-5">
            {(academy.about?.values || []).map((v) => (
              <div key={v} className="flex items-center gap-2 rounded-xl bg-white p-4 shadow-card"><ShieldCheck className="h-5 w-5 text-brand-red" /><span className="font-semibold text-brand-black">{v}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProgramsPage() {
  const { academy } = useAcademy();
  return (
    <div>
      <PublicBanner eyebrow="Curriculum" title="Training Programs" subtitle="Structured programs managed by the academy administrator." />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(academy.programs || []).map((prog) => (
            <div key={prog.slug} className="card border-l-4 border-l-brand-red">
              {prog.ageGroup && <span className="badge bg-brand-gold/20 text-brand-black">{prog.ageGroup}</span>}
              <h2 className="mt-3 font-display text-2xl font-bold uppercase text-brand-black">{prog.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{prog.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InstructorsPage() {
  const { academy } = useAcademy();
  return (
    <div>
      <PublicBanner eyebrow="Coaching Team" title="Our Instructors" subtitle="Only verified instructor profiles entered by the academy administrator are displayed here." />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {academy.instructors?.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {academy.instructors.map((inst) => (
              <div key={inst._id} className="card space-y-3 border-t-4 border-t-brand-black">
                <div className="flex items-center gap-4">
                  {inst.photoUrl ? (
                    <img src={inst.photoUrl} alt={inst.name} className="h-16 w-16 rounded-xl object-cover border border-neutral-200" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-brand-black font-display text-xl font-bold text-brand-gold">{inst.name?.charAt(0)}</div>
                  )}
                  <div>
                    <h3 className="font-display text-xl font-bold text-brand-black">{inst.name}</h3>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-red">{inst.position || 'Instructor'}{inst.danLevel ? ` • ${inst.danLevel}` : ''}</p>
                    {inst.currentBelt?.name && <p className="text-xs text-neutral-600">{inst.currentBelt.name}</p>}
                  </div>
                </div>
                {inst.qualifications && <p className="text-xs text-neutral-600"><strong>Qualifications:</strong> {inst.qualifications}</p>}
                {inst.experience && <p className="text-xs text-neutral-600"><strong>Experience:</strong> {inst.experience}</p>}
                {inst.specialization && <p className="text-xs text-neutral-600"><strong>Specialization:</strong> {inst.specialization}</p>}
                {inst.bio && <p className="text-sm text-neutral-700">{inst.bio}</p>}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={UserCheck} title="Instructor profiles coming soon" description="Verified instructor profiles entered in Admin Settings will appear here." />
        )}
      </div>
    </div>
  );
}

export function TimetablePage() {
  const { academy } = useAcademy();
  return (
    <div>
      <PublicBanner eyebrow="Class Schedule" title="Training Timetable" subtitle="Active training batches synchronized live from the academy database." />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {academy.timetable?.length > 0 ? (
          <div className="table-wrap">
            <table className="w-full">
              <thead><tr><th className="table-th">Batch</th><th className="table-th">Program</th><th className="table-th">Days</th><th className="table-th">Timings</th></tr></thead>
              <tbody>
                {academy.timetable.map((b) => (
                  <tr key={b._id}><td className="table-td font-semibold">{b.batchName}</td><td className="table-td">{b.programType}</td><td className="table-td">{(b.trainingDays || []).join(', ')}</td><td className="table-td text-brand-red font-medium">{b.startTime} – {b.endTime}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={CalendarClock} title="Schedule will be published shortly" description="Active batch timings created in the Admin portal will automatically appear here." />
        )}
      </div>
    </div>
  );
}

export function GalleryPage() {
  const { academy } = useAcademy();
  return (
    <div>
      <PublicBanner eyebrow="Moments" title="Academy Gallery" subtitle="Training sessions, belt examinations, competitions, and academy events." />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {academy.gallery?.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {academy.gallery.map((item) => (
              <div key={item._id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-card">
                <img src={item.imageUrl} alt={item.title || 'Academy photo'} className="h-56 w-full object-cover" />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={ImageIcon} title="Gallery is currently empty" description="Administrators can upload training, belt exam, and competition photographs from Academy Settings." />
        )}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { academy } = useAcademy();
  const c = academy.contactDetails || {};
  return (
    <div>
      <PublicBanner eyebrow="Get In Touch" title="Contact Us" subtitle="Visit SEUNG Taekwondo Academy in Chullimanoor, Nedumangad, Trivandrum, Kerala." />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="card space-y-5">
          <h2 className="font-display text-2xl font-bold uppercase text-brand-black">{academy.academyName}</h2>
          <div className="space-y-4 text-sm text-neutral-700">
            <div className="flex items-start gap-3"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" /><div><p className="font-semibold text-brand-black">Address</p><p>{c.addressLine || academy.location}</p></div></div>
            <div className="flex items-start gap-3"><Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" /><div><p className="font-semibold text-brand-black">Phone</p><p>{c.phone || 'Not configured yet (update in Admin Settings)'}</p></div></div>
            <div className="flex items-start gap-3"><Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" /><div><p className="font-semibold text-brand-black">Email</p><p>{c.email || 'Not configured yet (update in Admin Settings)'}</p></div></div>
            <div className="flex items-start gap-3"><MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" /><div><p className="font-semibold text-brand-black">WhatsApp</p><p>{c.whatsapp || 'Not configured yet (update in Admin Settings)'}</p></div></div>
          </div>
          {c.googleMapsLink && <a href={c.googleMapsLink} target="_blank" rel="noreferrer" className="btn-dark">Open in Google Maps <ExternalLink className="h-4 w-4" /></a>}
        </div>
        <div className="card bg-brand-black text-white">
          <h3 className="font-display text-2xl font-bold uppercase text-brand-gold">Admissions Note</h3>
          <p className="mt-3 text-sm leading-relaxed text-neutral-300">Student admissions and account provisioning are handled manually by the academy administrator to protect student privacy and verify batch availability.</p>
        </div>
      </div>
    </div>
  );
}
