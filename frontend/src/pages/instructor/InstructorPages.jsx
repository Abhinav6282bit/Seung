import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Users, Award, TrendingUp, Lock, Mail, CalendarClock, Dumbbell, Clock, ArrowRight, Plus } from 'lucide-react';
import { api, getErrorMessage, setAccessToken } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ThemeToggle } from '../../context/ThemeContext';
import { formatDate, maskAadhaar } from '../../utils/formatters';
import { BeltBadge } from '../../components/common/BeltBadge';
import { EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/common/CommonUI';

export function InstructorDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/dashboard/instructor').then((r) => setData(r.data.data)).catch(() => {}); }, []);
  if (!data) return <LoadingState />;
  const plans = data.dailyWorkoutPlans || [];
  return (
    <div className="space-y-6">
      <PageHeader title="Instructor Dashboard" actions={<><Link to="/instructor/attendance" className="btn-primary"><ClipboardCheck className="h-4 w-4" /> Mark Attendance</Link><Link to="/instructor/workout-plans" className="btn-dark"><Dumbbell className="h-4 w-4" /> Workout Plan</Link><Link to="/instructor/practice" className="btn-secondary"><TrendingUp className="h-4 w-4" /> Log Practice</Link></>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active Students" value={data.stats?.assignedStudents || 0} icon={Users} accent="red" />
        <StatCard label="Marked Today" value={data.stats?.todayAttendanceMarked || 0} icon={ClipboardCheck} accent="emerald" />
        <StatCard label="Upcoming Exams" value={data.stats?.upcomingExams || 0} icon={Award} accent="gold" />
      </div>
      <div className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold uppercase flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-brand-red" /> Today's Daily Workout Plans
          </h3>
          <Link to="/instructor/workout-plans" className="text-xs font-semibold text-brand-red hover:underline flex items-center gap-1">
            Manage Plans <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {plans.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {plans.map((plan) => (
              <div key={plan._id} className="rounded-lg border border-neutral-200 bg-brand-surface/50 p-3.5 dark:border-neutral-800">
                <div className="flex items-start justify-between gap-2">
                  <p className={`font-semibold text-brand-black ${plan.status === 'completed' ? 'line-through opacity-60' : ''}`}>{plan.title}</p>
                  <span className="badge shrink-0 bg-brand-black text-brand-gold dark:bg-brand-gold/20">{plan.focusArea}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {plan.durationMinutes} min</span>
                  {plan.exercises?.length > 0 && <span>&bull; {plan.exercises.length} drill(s)</span>}
                </div>
                {plan.exercises?.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-neutral-200/70 pt-2 text-xs dark:border-neutral-800">
                    {plan.exercises.slice(0, 4).map((ex, i) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span className="truncate font-medium">{ex.name}</span>
                        {ex.setsOrDuration && <span className="shrink-0 font-bold text-brand-red">{ex.setsOrDuration}</span>}
                      </li>
                    ))}
                    {plan.exercises.length > 4 && <li className="text-[11px] text-neutral-400">+{plan.exercises.length - 4} more drill(s)</li>}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2 py-2">
            <p className="text-sm text-neutral-400">No workout plan posted for today yet.</p>
            <Link to="/instructor/workout-plans" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-red hover:underline">
              <Plus className="h-3.5 w-3.5" /> Add today's workout plan
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function InstructorBatchesPage() {
  const [batches, setBatches] = useState([]);
  useEffect(() => { api.get('/batches').then((r) => setBatches(r.data.data || [])).catch(() => {}); }, []);
  return <div className="space-y-5"><PageHeader title="My Assigned Batches" />{batches.length === 0 ? <EmptyState icon={CalendarClock} title="No assigned batches" /> : <div className="grid gap-4 md:grid-cols-2">{batches.map((b) => <div key={b._id} className="card"><div className="flex justify-between"><strong>{b.batchName}</strong><StatusBadge status={b.status} /></div><p className="text-xs text-brand-red font-bold">{b.startTime}–{b.endTime}</p></div>)}</div>}</div>;
}

function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex flex-col border-b border-neutral-100 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{label}</span>
      <span className={`text-sm font-medium text-brand-black ${mono ? 'font-mono' : ''}`}>{value || '—'}</span>
    </div>
  );
}

export function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [emailForm, setEmailForm] = useState({ newEmail: '', currentPassword: '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    setProfile({ name: user?.name || '', phone: user?.phone || '' });
  }, [user?.name, user?.phone]);

  const inst = user?.instructorProfile;
  const stu = user?.studentProfile;

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/profile', profile);
      await refreshUser();
      toast.success('Profile details updated in MongoDB.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const changeLoginEmail = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/change-email', emailForm);
      if (res.data?.data?.accessToken) setAccessToken(res.data.data.accessToken);
      await refreshUser();
      setEmailForm({ newEmail: '', currentPassword: '' });
      toast.success('Login email updated in database!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    try {
      await api.post('/auth/change-password', { currentPassword: pwd.currentPassword, newPassword: pwd.newPassword });
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password securely updated (bcrypt hashed) in MongoDB.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="My Profile & Settings" description={`Login email: ${user?.email} • Role: ${String(user?.role || '').toUpperCase()}`} />

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold uppercase">Appearance Theme</h3>
          <p className="text-xs text-neutral-500">Default follows your phone/device setting.</p>
        </div>
        <ThemeToggle />
      </div>

      {/* Full Instructor / Coach Profile */}
      {inst && (
        <div className="card space-y-5 border-t-4 border-t-brand-red">
          <div className="flex flex-wrap items-center gap-4">
            {inst.photoUrl ? (
              <img src={inst.photoUrl} alt={user?.name} className="h-20 w-20 rounded-xl border border-neutral-200 object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-brand-black font-display text-3xl font-bold text-brand-gold">
                {user?.name?.charAt(0) || 'C'}
              </div>
            )}
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-black">{user?.name}</h2>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-red">
                {inst.position || 'Instructor'}{inst.danLevel ? ` • ${inst.danLevel}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {inst.currentBeltId && <BeltBadge belt={inst.currentBeltId} />}
                <StatusBadge status={inst.status} />
              </div>
            </div>
          </div>

          <div className="grid gap-x-8 sm:grid-cols-2">
            <div>
              <DetailRow label="Taekwondo UID" value={inst.taekwondoUid} mono />
              <DetailRow label="Email" value={user?.email} />
              <DetailRow label="Phone" value={user?.phone} />
              <DetailRow label="WhatsApp" value={inst.whatsappNumber} />
              <DetailRow label="Date of Birth" value={formatDate(inst.dateOfBirth)} />
              <DetailRow label="Gender" value={String(inst.gender || '').replace(/_/g, ' ')} />
              <DetailRow label="Blood Group" value={inst.bloodGroup} />
              <DetailRow label="Nationality" value={inst.nationality} />
            </div>
            <div>
              <DetailRow label="Aadhaar Number" value={inst.aadhaarNumber ? maskAadhaar(inst.aadhaarNumber) : '—'} mono />
              <DetailRow label="Height / Weight" value={`${inst.heightCm ? `${inst.heightCm} cm` : '—'} / ${inst.weightKg ? `${inst.weightKg} kg` : '—'}`} />
              <DetailRow label="Qualifications" value={inst.qualifications} />
              <DetailRow label="Experience" value={inst.experience} />
              <DetailRow label="Specialization" value={inst.specialization} />
              <DetailRow label="Address" value={[inst.address, inst.city, inst.state, inst.pinCode].filter(Boolean).join(', ')} />
              <DetailRow label="Medical Notes" value={inst.medicalConditions} />
            </div>
          </div>
          {inst.bio && (
            <div className="rounded-lg bg-brand-surface p-3 text-sm text-neutral-700">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">Bio</p>
              <p>{inst.bio}</p>
            </div>
          )}
        </div>
      )}

      {/* Full Student Profile */}
      {stu && (
        <div className="card space-y-5 border-t-4 border-t-brand-red">
          <div className="flex flex-wrap items-center gap-4">
            {stu.personalDetails?.profilePhotoUrl ? (
              <img src={stu.personalDetails.profilePhotoUrl} alt={user?.name} className="h-20 w-20 rounded-xl border border-neutral-200 object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-brand-black font-display text-3xl font-bold text-brand-gold">
                {user?.name?.charAt(0) || 'S'}
              </div>
            )}
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold uppercase text-brand-black">{stu.personalDetails?.fullName || user?.name}</h2>
              <p className="font-mono text-xs font-bold text-brand-red">
                Attendance No: #{stu.serialNumber ?? '—'} • ID: {stu.studentId}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {stu.currentBeltId && <BeltBadge belt={stu.currentBeltId} />}
                <StatusBadge status={stu.status} />
              </div>
            </div>
          </div>
          <div className="grid gap-x-8 sm:grid-cols-2">
            <div>
              <DetailRow label="Email" value={stu.personalDetails?.email || user?.email} />
              <DetailRow label="Phone" value={stu.personalDetails?.contactNumber} />
              <DetailRow label="WhatsApp" value={stu.personalDetails?.whatsappNumber} />
              <DetailRow label="Date of Birth" value={formatDate(stu.personalDetails?.dateOfBirth)} />
              <DetailRow label="Gender" value={String(stu.personalDetails?.gender || '').replace(/_/g, ' ')} />
              <DetailRow label="Blood Group" value={stu.personalDetails?.bloodGroup} />
              <DetailRow label="Nationality" value={stu.personalDetails?.nationality} />
            </div>
            <div>
              <DetailRow label="Aadhaar Number" value={stu.personalDetails?.aadhaarNumber ? maskAadhaar(stu.personalDetails.aadhaarNumber) : '—'} mono />
              <DetailRow label="Height / Weight" value={`${stu.personalDetails?.heightCm ? `${stu.personalDetails.heightCm} cm` : '—'} / ${stu.personalDetails?.weightKg ? `${stu.personalDetails.weightKg} kg` : '—'}`} />
              <DetailRow label="Dobok Size" value={stu.personalDetails?.dobokSize ? `${stu.personalDetails.dobokSize} cm` : '—'} />
              <DetailRow label="School / Occupation" value={stu.personalDetails?.schoolOrOccupation} />
              <DetailRow label="Medical Notes" value={stu.personalDetails?.medicalConditions} />
              <DetailRow label="Guardian" value={stu.guardianDetails?.name ? `${stu.guardianDetails.name} (${stu.guardianDetails.contactNumber || '—'})` : '—'} />
              <DetailRow label="Address" value={[stu.personalDetails?.address, stu.personalDetails?.city, stu.personalDetails?.state, stu.personalDetails?.pinCode].filter(Boolean).join(', ')} />
            </div>
          </div>
        </div>
      )}

      <form onSubmit={saveProfile} className="card space-y-4">
        <h3 className="font-display text-lg font-bold uppercase">Quick Contact Update</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Display Name</label><input required className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" placeholder="Phone number" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
        </div>
        <button type="submit" className="btn-primary">Save Profile</button>
      </form>

      {user?.role === 'admin' ? (
        <>
          <form onSubmit={changeLoginEmail} className="card space-y-4">
            <h3 className="font-display text-lg font-bold uppercase flex items-center gap-2"><Mail className="h-4 w-4 text-brand-red" /> Change Login Email / Username</h3>
            <div><label className="label">New Email Address</label><input required type="email" className="input" placeholder="new-admin@yourdomain.com" value={emailForm.newEmail} onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })} /></div>
            <div><label className="label">Confirm Current Password</label><input required type="password" className="input" placeholder="Enter current password" value={emailForm.currentPassword} onChange={(e) => setEmailForm({ ...emailForm, currentPassword: e.target.value })} /></div>
            <button type="submit" className="btn-dark">Update Login Email</button>
          </form>

          <form onSubmit={changePassword} className="card space-y-4">
            <h3 className="font-display text-lg font-bold uppercase flex items-center gap-2"><Lock className="h-4 w-4 text-brand-red" /> Change Password</h3>
            <div><label className="label">Current Password</label><input required type="password" className="input" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} /></div>
            <div><label className="label">New Password (min 8 chars)</label><input required minLength={8} type="password" className="input" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} /></div>
            <div><label className="label">Confirm New Password</label><input required minLength={8} type="password" className="input" value={pwd.confirmPassword} onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })} /></div>
            <button type="submit" className="btn-primary">Update Password</button>
          </form>
        </>
      ) : (
        <div className="card flex items-start gap-3 border-l-4 border-l-brand-gold bg-brand-surface/70 text-sm text-neutral-700">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
          <div>
            <p className="font-semibold text-brand-black">Account Credentials Managed by Admin</p>
            <p className="mt-0.5 text-xs text-neutral-600">To change your login email or password, please contact the SEUNG Taekwondo Academy Administrator.</p>
          </div>
        </div>
      )}
    </div>
  );
}
