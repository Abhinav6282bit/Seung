import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X, Home, LayoutDashboard, Users, UserCheck, CalendarClock, CalendarRange, ClipboardCheck, Award, TrendingUp, IndianRupee, BellRing, FileBadge2, Trophy, Megaphone, FileBarChart2, Settings, UserCircle, UsersRound, Dumbbell } from 'lucide-react';
import { AcademyLogo } from '../components/common/Logo';
import { InstallPWAButton, NetworkBanner } from '../components/common/CommonUI';
import { PushPromptBanner } from '../components/common/PushNotificationControl';
import { ThemeToggle } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { formatDateTime } from '../utils/formatters';
import { playNotificationChime } from '../utils/pushNotifications';

const NAV_BY_ROLE = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/instructors', label: 'Instructors', icon: UserCheck },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/admin/view-attendance', label: 'View Attendance', icon: CalendarRange },
    { to: '/admin/belts', label: 'Belts & Exams', icon: Award },
    { to: '/admin/practice', label: 'Practice Progress', icon: TrendingUp },
    { to: '/admin/workout-plans', label: 'Daily Workout Plan', icon: Dumbbell },
    { to: '/admin/fees', label: 'Fees & Payments', icon: IndianRupee },
    { to: '/admin/reminders', label: 'Fee Alerts', icon: BellRing },
    { to: '/admin/certificates', label: 'Certificates & Medals', icon: FileBadge2 },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/admin/reports', label: 'Reports & Export', icon: FileBarChart2 },
    { to: '/admin/settings', label: 'Academy Settings', icon: Settings },
    { to: '/admin/profile', label: 'My Account', icon: UserCircle },
  ],
  instructor: [
    { to: '/instructor', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/instructor/students', label: 'Student Details', icon: Users },
    { to: '/instructor/attendance', label: 'Mark Attendance', icon: ClipboardCheck },
    { to: '/instructor/view-attendance', label: 'View Attendance', icon: CalendarRange },
    { to: '/instructor/practice', label: 'Practice Progress', icon: TrendingUp },
    { to: '/instructor/workout-plans', label: 'Daily Workout Plan', icon: Dumbbell },
    { to: '/instructor/fees', label: 'Fees', icon: IndianRupee },
    { to: '/instructor/reminders', label: 'Fee Alerts', icon: BellRing },
    { to: '/instructor/examinations', label: 'Belt Exams', icon: Award },
    { to: '/instructor/profile', label: 'My Profile', icon: UserCircle },
  ],
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/student/belts', label: 'Belt Progression', icon: Award },
    { to: '/student/practice', label: 'Practice Progress', icon: TrendingUp },
    { to: '/student/fees', label: 'Fees & Receipts', icon: IndianRupee },
    { to: '/student/timetable', label: 'Timetable', icon: CalendarClock },
    { to: '/student/achievements', label: 'Medals & Certs', icon: FileBadge2 },
    { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle },
  ],
  parent: [
    { to: '/parent', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/parent/children', label: 'My Children', icon: UsersRound },
    { to: '/parent/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/parent/belts', label: 'Belt Progress', icon: Award },
    { to: '/parent/practice', label: 'Practice Progress', icon: TrendingUp },
    { to: '/parent/fees', label: 'Fees & Receipts', icon: IndianRupee },
    { to: '/parent/timetable', label: 'Schedules', icon: CalendarClock },
    { to: '/parent/achievements', label: 'Achievements', icon: Trophy },
    { to: '/parent/notifications', label: 'Notifications', icon: Bell },
  ],
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [popupQueue, setPopupQueue] = useState([]);
  const lastUnreadRef = React.useRef(null);
  const shownPopupIdsRef = React.useRef(new Set());
  const items = NAV_BY_ROLE[user?.role] || [];

  const loadNotifications = async (mode = 'silent') => {
    try {
      const res = await api.get('/notifications');
      const list = res.data?.data?.notifications || [];
      const count = res.data?.data?.unreadCount || 0;
      const unreadItems = list.filter((n) => !n.isRead);

      if (mode === 'initial' && unreadItems.length > 0) {
        unreadItems.forEach((n) => shownPopupIdsRef.current.add(n._id));
        setPopupQueue(unreadItems);
      } else if (mode === 'poll' && lastUnreadRef.current !== null && count > lastUnreadRef.current) {
        const fresh = unreadItems.filter((n) => !shownPopupIdsRef.current.has(n._id));
        if (fresh.length > 0) {
          fresh.forEach((n) => shownPopupIdsRef.current.add(n._id));
          playNotificationChime();
          setPopupQueue((prev) => [...fresh, ...prev]);
        }
      } else if (mode === 'force_popup' && unreadItems.length > 0) {
        setPopupQueue(unreadItems);
      }

      lastUnreadRef.current = count;
      setNotifications(list);
      setUnreadCount(count);
    } catch {}
  };

  const dismissActivePopup = async () => {
    const active = popupQueue[0];
    setPopupQueue((prev) => prev.slice(1));
    if (active?._id) {
      try {
        await api.patch(`/notifications/${active._id}/read`);
        setNotifications((prev) => prev.map((n) => (n._id === active._id ? { ...n, isRead: true } : n)));
        setUnreadCount((c) => Math.max(0, c - (active.isRead ? 0 : 1)));
      } catch {}
    }
  };

  const dismissAllPopups = async () => {
    setPopupQueue([]);
    try {
      await api.patch('/notifications/all/read');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {}
  };

  const openNotificationPopup = (notif) => {
    setNotifOpen(false);
    setPopupQueue([notif]);
  };

  useEffect(() => {
    lastUnreadRef.current = null;
    shownPopupIdsRef.current = new Set();
    loadNotifications('initial');
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') loadNotifications('poll');
    }, 30000);
    const onSwMsg = (e) => {
      if (e.data?.type === 'SEUNG_PUSH_RECEIVED') {
        playNotificationChime();
        loadNotifications('poll');
      } else if (e.data?.type === 'SEUNG_PUSH_CLICKED') {
        loadNotifications('force_popup');
      }
    };
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', onSwMsg);
    return () => {
      clearInterval(id);
      if ('serviceWorker' in navigator) navigator.serviceWorker.removeEventListener('message', onSwMsg);
    };
  }, [user?._id]);

  return (
    <div className="flex min-h-screen bg-brand-surface">
      <aside className="hidden w-64 shrink-0 flex-col bg-brand-black text-white lg:flex no-print">
        <div className="border-b border-neutral-800 px-5 py-4"><Link to="/"><AcademyLogo dark size="sm" /></Link></div>
        <div className="px-4 py-3"><span className="inline-flex rounded-full bg-brand-gold/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-gold">{user?.role} Portal</span></div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-red text-white shadow' : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'}`}>
                <Icon className="h-4 w-4 shrink-0" /><span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="border-t border-neutral-800 p-4">
          <Link to="/" className="mb-2 flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-white"><Home className="h-4 w-4" /> Public Website</Link>
          <button onClick={async () => { await logout(); navigate('/login'); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-300 hover:bg-red-900/40 hover:text-red-200"><LogOut className="h-4 w-4" /> Sign Out</button>
        </div>
      </aside>
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-brand-black text-white">
            <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
              <AcademyLogo dark size="sm" />
              <button onClick={() => setSidebarOpen(false)} className="text-neutral-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand-red text-white' : 'text-neutral-300 hover:bg-neutral-800'}`}>
                    <Icon className="h-4 w-4" /><span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-neutral-800 p-4"><button onClick={async () => { await logout(); navigate('/login'); }} className="btn-primary w-full"><LogOut className="h-4 w-4" /> Sign Out</button></div>
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <NetworkBanner />
        <header className="pt-safe sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-3 py-2.5 backdrop-blur-md select-none sm:px-6 sm:py-3 no-print">
          <div className="flex min-w-0 items-center gap-2.5">
            <button onClick={() => setSidebarOpen(true)} className="rounded-xl p-2 text-brand-black active:scale-95 hover:bg-brand-surface lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold uppercase tracking-widest text-brand-red sm:text-xs sm:text-neutral-500">SEUNG TKD &bull; {user?.role}</p>
              <p className="truncate text-sm font-bold text-brand-black">Hi, {user?.name?.split(' ')[0] || user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            <InstallPWAButton compact />
            <div className="relative">
              <button onClick={() => { setNotifOpen((o) => !o); if (!notifOpen) loadNotifications(); }} className="relative rounded-lg p-2 text-neutral-700 hover:bg-brand-surface">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-red px-1 text-[10px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-neutral-200 bg-white shadow-elevated overflow-hidden">
                  <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                    <span className="text-sm font-semibold">Notifications</span>
                    {unreadCount > 0 && <button onClick={async () => { await api.patch('/notifications/all/read'); loadNotifications(); }} className="text-xs font-semibold text-brand-red hover:underline">Mark all read</button>}
                  </div>
                  <div className="max-h-72 divide-y divide-neutral-100 overflow-y-auto">
                    {notifications.length === 0 ? <p className="p-4 text-center text-xs text-neutral-500">No notifications in the last 7 days.</p> : notifications.slice(0, 12).map((n) => (
                      <button
                        key={n._id}
                        type="button"
                        onClick={() => openNotificationPopup(n)}
                        className={`block w-full p-3 text-left text-xs transition hover:bg-brand-surface ${n.isRead ? 'bg-white' : 'bg-red-50/40 dark:bg-red-900/20'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-brand-black">{n.title}</p>
                          {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-red" />}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-neutral-600">{n.message}</p>
                        <p className="mt-1 text-[10px] text-neutral-400">{formatDateTime(n.createdAt)}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1 p-3.5 pb-24 sm:p-6 lg:pb-8">
          <PushPromptBanner />
          <Outlet />
        </main>
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-md select-none lg:hidden no-print">
          <div className="grid grid-cols-5 px-1 py-1.5">
            {items.slice(0, 4).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition active:scale-95 ${
                      isActive ? 'text-brand-red' : 'text-neutral-500'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`flex h-7 w-11 items-center justify-center rounded-full transition ${isActive ? 'bg-brand-red/15 text-brand-red' : ''}`}>
                        <Icon className="h-[19px] w-[19px]" />
                      </span>
                      <span className="max-w-[62px] truncate leading-none">{item.label.split(' ')[0]}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-neutral-500 transition active:scale-95"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-full">
                <Menu className="h-[19px] w-[19px]" />
              </span>
              <span className="leading-none">More</span>
            </button>
          </div>
        </nav>
      </div>
      {/* Auto-Popup Modal for Unread / Clicked Notifications */}
      {popupQueue.length > 0 && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm no-print">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-brand-gold/40 bg-white shadow-2xl animate-fade-in dark:bg-[#161b22]">
            <div className="flex items-center justify-between gap-3 bg-[#12161D] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-red text-white">
                  <BellRing className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold uppercase tracking-wide text-brand-gold">
                    {popupQueue[0].title || 'Notification'}
                  </p>
                  {popupQueue.length > 1 && (
                    <p className="text-[10px] text-neutral-400">{popupQueue.length} unread alerts</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={dismissActivePopup}
                aria-label="Close notification"
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
                {popupQueue[0].message}
              </p>
              <p className="text-[11px] text-neutral-400">
                {formatDateTime(popupQueue[0].createdAt)} &bull; Auto-deletes after 7 days
              </p>
              <div className="flex items-center justify-between gap-2 pt-1">
                {popupQueue.length > 1 ? (
                  <button type="button" onClick={dismissAllPopups} className="btn-secondary px-3 py-2 text-xs">
                    Close All ({popupQueue.length})
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" onClick={dismissActivePopup} className="btn-primary px-5 py-2 text-xs">
                  {popupQueue.length > 1 ? 'Cancel & Next' : 'Cancel / Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
