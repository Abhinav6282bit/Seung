import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Flame, Award, Users, CalendarClock, MapPin, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { BeltBadge } from '../../components/common/BeltBadge';

const HIGHLIGHTS = [
  { icon: Shield, title: 'Discipline & Respect', text: 'Traditional Taekwondo etiquette built into every class.' },
  { icon: Flame, title: 'Fitness & Conditioning', text: 'Agility, flexibility, stamina, and safe progressive drills.' },
  { icon: Award, title: 'Structured Belt System', text: 'Clear progression from White Belt through Black Belt.' },
  { icon: Users, title: 'All Age Programs', text: 'Dedicated training pathways for kids, youth, and adults.' },
];

const DEFAULT_BELTS = [
  { name: 'White Belt', colour: '#F8FAFC' },
  { name: 'White-1 Belt', colour: '#F8FAFC', stripe: '#FACC15' },
  { name: 'Yellow Belt', colour: '#FACC15' },
  { name: 'Yellow-1 Belt', colour: '#FACC15', stripe: '#16A34A' },
  { name: 'Green Belt', colour: '#16A34A' },
  { name: 'Green-1 Belt', colour: '#16A34A', stripe: '#2563EB' },
  { name: 'Blue Belt', colour: '#2563EB' },
  { name: 'Blue-1 Belt', colour: '#2563EB', stripe: '#DC2626' },
  { name: 'Red Belt', colour: '#DC2626' },
  { name: 'Red-1 Belt', colour: '#DC2626', stripe: '#101010' },
  { name: 'Black Belt', colour: '#101010' },
];

export function HomePage() {
  const { academy } = useAcademy();
  return (
    <div>
      <section className="relative flex min-h-[78svh] items-center overflow-hidden bg-[#0c0e12] text-white sm:min-h-[620px]">
        {/* Cinematic Taekwondo Hero Background */}
        <img
          src="/hero-taekwondo.jpg"
          alt="Taekwondo martial artist executing a high side kick"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right select-none"
        />
        {/* Layered readability & brand lighting overlays */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(10,12,16,0.95) 0%, rgba(10,12,16,0.82) 42%, rgba(10,12,16,0.28) 72%, rgba(10,12,16,0.18) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,12,16,0.45) 0%, rgba(10,12,16,0) 25%, rgba(10,12,16,0) 72%, rgba(10,12,16,0.72) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-gold/50 bg-black/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-gold backdrop-blur-sm sm:px-3.5 sm:text-xs sm:tracking-[0.2em]">
              <MapPin className="h-3.5 w-3.5" /> Chullimanoor • Nedumangad • Trivandrum
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold uppercase leading-[1.05] tracking-wide drop-shadow-lg sm:mt-6 sm:text-6xl lg:text-7xl">
              Discipline. Strength. <span className="text-brand-red">Excellence.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-200 drop-shadow sm:mt-5 sm:text-lg">
              Welcome to <strong className="text-white">{academy.academyName}</strong>. Structured Taekwondo training focused on respect, confidence, technical mastery, and steady personal growth in Kerala.
            </p>
            <div className="mt-7 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-3">
              <Link to="/programs" className="btn-primary w-full px-6 py-3 text-sm shadow-elevated sm:w-auto">Explore Programs <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/timetable" className="btn-secondary w-full border-white/25 bg-black/40 px-6 py-3 text-sm text-white backdrop-blur-sm hover:bg-white/15 sm:w-auto"><CalendarClock className="h-4 w-4" /> View Timetable</Link>
              <Link to="/login" className="btn-gold w-full px-6 py-3 text-sm shadow-elevated sm:w-auto">Member Portal</Link>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-brand-red via-brand-gold to-brand-red" />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.title} className="card border-t-4 border-t-brand-red">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-black text-brand-gold"><Icon className="h-5 w-5" /></div>
                <h3 className="mt-4 font-display text-lg font-bold uppercase text-brand-black">{h.title}</h3>
                <p className="mt-1.5 text-sm text-neutral-600">{h.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-brand-surface py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-red">About The Academy</p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase text-brand-black sm:text-4xl">Traditional Martial Arts, Modern Academy Management</h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-700 sm:text-base">{academy.about?.intro}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(academy.about?.values || ['Discipline', 'Strength', 'Respect', 'Confidence', 'Excellence']).map((v) => (
                <span key={v} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-black shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-red" /> {v}
                </span>
              ))}
            </div>
            <Link to="/about" className="btn-dark mt-6">Learn More About Us <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="rounded-2xl bg-brand-black p-8 text-white shadow-elevated">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">Belt Progression Pathway</p>
            <h3 className="mt-2 font-display text-2xl font-bold uppercase">White Belt To Black Belt</h3>
            <p className="mt-2 text-sm text-neutral-400">Configurable rank progression supporting intermediate striped belts and examiner-confirmed promotions.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(academy.beltLevels?.length ? academy.beltLevels : DEFAULT_BELTS).map((belt) => <BeltBadge key={belt.name} belt={belt} />)}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-red">Training Programs</p>
            <h2 className="mt-1 font-display text-3xl font-bold uppercase text-brand-black">Structured Classes</h2>
          </div>
          <Link to="/programs" className="text-sm font-semibold text-brand-red hover:underline">View all programs →</Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(academy.programs || []).slice(0, 6).map((p) => (
            <div key={p.slug} className="card flex flex-col justify-between transition hover:border-brand-red/40">
              <div>
                {p.ageGroup && <span className="badge bg-brand-gold/20 text-brand-black">{p.ageGroup}</span>}
                <h3 className="mt-3 font-display text-xl font-bold uppercase text-brand-black">{p.title}</h3>
                <p className="mt-2 text-sm text-neutral-600">{p.description}</p>
              </div>
              <Link to="/contact" className="mt-5 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand-red hover:underline">Enquire Now <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-brand-red text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase">Begin Your Taekwondo Journey</h2>
            <p className="mt-2 max-w-xl text-sm text-red-100">Admissions are handled directly at the academy in Chullimanoor, Nedumangad. Reach out to learn about batch timings and trial visits.</p>
          </div>
          <Link to="/contact" className="btn-dark shrink-0 px-6 py-3">Contact Academy <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
