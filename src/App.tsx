import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Bell,
  FileText,
  History,
  Home,
  LogOut,
  Megaphone,
  Moon,
  ReceiptText,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { BerandaView } from './components/BerandaView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayananSuratView } from './components/LayananSuratView';
import { PbbModal } from './components/PbbModal';
import { PengaduanView } from './components/PengaduanView';
import { PetugasView } from './components/PetugasView';
import { ProfilView } from './components/ProfilView';
import { RiwayatView } from './components/RiwayatView';
import { auth } from './firebase';
import {
  checkIsStaffUser,
  subscribeAllCitizenReports,
  subscribeAllLetterRequests,
  subscribeAnnouncements,
  subscribeCitizenProfile,
  subscribePortalSettings,
  subscribeUserCitizenReports,
  subscribeUserLetterRequests,
} from './services/lanteraRepository';
import {
  DEFAULT_PORTAL_SETTINGS,
  LETTER_TYPE_META,
  LetterStatus,
  LetterType,
  MEKARSARI_DIRECTORY,
  ReportStatus,
  type ActivityNotificationItem,
  type CitizenProfile,
  type CitizenReport,
  type LetterRequest,
  type PortalSettings,
  type VillageAnnouncement,
} from './types/lantera';

type NavTab = 'BERANDA' | 'SURAT' | 'PENGADUAN' | 'RIWAYAT' | 'PROFIL' | 'PETUGAS';

export default function App() {
  return (
    <ErrorBoundary>
      <LanteraRoot />
    </ErrorBoundary>
  );
}

function LanteraRoot() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lantera_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('lantera_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const staffFlag = await checkIsStaffUser(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsStaff(staffFlag);
      } else {
        setIsStaff(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F9F7] dark:bg-[#0E1512] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-[#3F4944] dark:text-[#BFC9C2]">
          <img
            src="/images/logo-kota-banjar.png"
            alt="LANTERA Mekarsari"
            referrerPolicy="no-referrer"
            className="w-8 h-10 object-contain"
          />
          <span>Memuat layanan LANTERA Kelurahan Mekarsari...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <AuthenticatedShell
      key={`${user.uid}_${isStaff}`}
      user={user}
      isStaff={isStaff}
      isDark={isDark}
      onToggleTheme={() => setIsDark((prev) => !prev)}
    />
  );
}

function AuthenticatedShell({
  user,
  isStaff,
  isDark,
  onToggleTheme,
}: {
  user: User;
  isStaff: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
}) {
  const [activeTab, setActiveTab] = useState<NavTab>('BERANDA');
  const [presetLetter, setPresetLetter] = useState<LetterType>(LetterType.DOMISILI);

  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [letters, setLetters] = useState<LetterRequest[]>([]);
  const [reports, setReports] = useState<CitizenReport[]>([]);
  const [allLetters, setAllLetters] = useState<LetterRequest[]>([]);
  const [allReports, setAllReports] = useState<CitizenReport[]>([]);
  const [portalSettings, setPortalSettings] = useState<PortalSettings>(DEFAULT_PORTAL_SETTINGS);
  const [announcements, setAnnouncements] = useState<VillageAnnouncement[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const [showPbbModal, setShowPbbModal] = useState(false);
  const [pbbInitialQuery, setPbbInitialQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<ActivityNotificationItem[]>([]);
  const [toast, setToast] = useState<ActivityNotificationItem | null>(null);

  const pushNotification = useCallback(
    (title: string, message: string, isError = false) => {
      const item: ActivityNotificationItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        message,
        category: isStaff ? 'PETUGAS' : 'SURAT',
        createdAtMs: Date.now(),
        isRead: false,
        isError,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 30));
      setToast(item);
    },
    [isStaff]
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setIsLoadingData(true);
    setFirestoreError(null);

    const handleErr = (err: Error) => {
      console.error(err);
      setFirestoreError(err.message);
      setIsLoadingData(false);
    };

    const unsubProfile = subscribeCitizenProfile(user.uid, setProfile, handleErr);
    const unsubLetters = subscribeUserLetterRequests(
      user.uid,
      (data) => {
        setLetters(data);
        setIsLoadingData(false);
      },
      handleErr
    );
    const unsubReports = subscribeUserCitizenReports(
      user.uid,
      (data) => {
        setReports(data);
        setIsLoadingData(false);
      },
      handleErr
    );

    const unsubSettings = subscribePortalSettings(setPortalSettings, handleErr);
    const unsubAnnouncements = subscribeAnnouncements(isStaff, setAnnouncements, handleErr);

    let unsubAllLetters: (() => void) | undefined;
    let unsubAllReports: (() => void) | undefined;
    if (isStaff) {
      unsubAllLetters = subscribeAllLetterRequests(setAllLetters, handleErr);
      unsubAllReports = subscribeAllCitizenReports(setAllReports, handleErr);
    }

    return () => {
      unsubProfile();
      unsubLetters();
      unsubReports();
      unsubSettings();
      unsubAnnouncements();
      unsubAllLetters?.();
      unsubAllReports?.();
    };
  }, [user.uid, isStaff]);

  const pendingStaffCount = useMemo(() => {
    if (!isStaff) return 0;
    const lPending = allLetters.filter(
      (l) => l.status === LetterStatus.DIAJUKAN || l.status === LetterStatus.DIPROSES
    ).length;
    const rPending = allReports.filter(
      (r) => r.status === ReportStatus.TERKIRIM || r.status === ReportStatus.DITINDAKLANJUTI
    ).length;
    return lPending + rPending;
  }, [isStaff, allLetters, allReports]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'BERANDA', label: 'Beranda', icon: Home },
    { id: 'SURAT', label: 'Layanan Surat', icon: FileText },
    { id: 'PENGADUAN', label: 'Pengaduan', icon: Megaphone },
    { id: 'RIWAYAT', label: 'Riwayat', icon: History },
    { id: 'PROFIL', label: 'Profil', icon: UserIcon },
  ];

  const handleNavigate = (tab: NavTab, letterPreset?: LetterType) => {
    if (letterPreset) setPresetLetter(letterPreset);
    setActiveTab(tab);
  };

  const pageTitle: Record<NavTab, string> = {
    BERANDA: 'Beranda',
    SURAT: 'Layanan Surat',
    PENGADUAN: 'Pengaduan Warga',
    RIWAYAT: 'Riwayat & Pelacakan',
    PROFIL: 'Profil & Arsip',
    PETUGAS: 'Loket Petugas',
  };

  return (
    <div className="min-h-screen bg-[#F6F9F7] dark:bg-[#0E1512] text-[#151E1A] dark:text-[#E0E4E0] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] no-print">
        <div className="p-5 border-b border-[#DCE5DF] dark:border-[#2F3733] flex items-center gap-3">
          <img
            src="/images/logo-kota-banjar.png"
            alt="Kota Banjar"
            referrerPolicy="no-referrer"
            className="w-8 h-10 object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="font-display text-base font-bold leading-tight truncate">LANTERA</p>
            <p className="text-[11px] text-[#3F4944] dark:text-[#BFC9C2] truncate">
              Kelurahan Mekarsari
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0D5C43] text-white'
                    : 'text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#1A221E] hover:text-[#151E1A] dark:hover:text-[#E0E4E0]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {isStaff && (
            <button
              type="button"
              onClick={() => setActiveTab('PETUGAS')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap mt-2 ${
                activeTab === 'PETUGAS'
                  ? 'bg-[#0D5C43] text-white'
                  : 'text-[#0D5C43] dark:text-[#7ED8B5] bg-[#0D5C43]/10 dark:bg-[#7ED8B5]/10 hover:bg-[#0D5C43]/15'
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Loket Petugas
              </span>
              <span className="font-mono-tabular text-xs font-semibold">{pendingStaffCount}</span>
            </button>
          )}

          <div className="pt-4 mt-4 border-t border-[#DCE5DF] dark:border-[#2F3733]">
            <button
              type="button"
              onClick={() => {
                setPbbInitialQuery('');
                setShowPbbModal(true);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#1A221E] whitespace-nowrap"
            >
              <ReceiptText className="w-4 h-4 shrink-0" />
              <span>Piutang PBB 2026</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-[#DCE5DF] dark:border-[#2F3733] space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">
              {profile?.fullName || user.displayName || 'Warga Mekarsari'}
            </p>
            <p className="text-[11px] font-mono-tabular text-[#3F4944] dark:text-[#BFC9C2] truncate">
              {user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium hover:bg-[#F0F5F2] dark:hover:bg-[#1A221E]"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {isDark ? 'Terang' : 'Gelap'}
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#2F3733] text-xs font-medium text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6]/30"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (3 zones) */}
        <header className="sticky top-0 z-30 border-b border-[#DCE5DF] dark:border-[#2F3733] bg-white/95 dark:bg-[#161D1A]/95 backdrop-blur no-print">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
            <div className="flex items-center gap-3 min-w-0">
              <span className="lg:hidden font-display text-base font-bold whitespace-nowrap shrink-0">
                LANTERA
              </span>
              <span className="hidden lg:inline font-display text-sm font-semibold text-[#151E1A] dark:text-[#E0E4E0] whitespace-nowrap">
                {pageTitle[activeTab]}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications(true);
                  setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                }}
                aria-label="Aktivitas & Notifikasi"
                className="relative p-2 rounded-lg text-[#3F4944] dark:text-[#BFC9C2] hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 text-[10px] font-mono-tabular font-bold bg-[#C87D0A] text-white rounded px-1">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  isStaff ? setActiveTab('PETUGAS') : setActiveTab('SURAT')
                }
                className="px-4 py-2 rounded-lg bg-[#0D5C43] hover:bg-[#094733] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {isStaff ? `Loket Petugas (${pendingStaffCount})` : 'Ajukan Surat'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
          {firestoreError && (
            <div className="mb-6 p-4 rounded-xl border border-[#BA1A1A]/30 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 text-xs text-[#410002] dark:text-[#FFDAD6] font-mono-tabular break-words">
              Kendala sinkronisasi Firestore: {firestoreError}
            </div>
          )}

          {activeTab === 'BERANDA' && (
            <BerandaView
              userName={profile?.fullName || user.displayName || 'Warga Mekarsari'}
              isStaff={isStaff}
              letters={letters}
              reports={reports}
              pendingStaffCount={pendingStaffCount}
              portalSettings={portalSettings}
              announcements={announcements}
              onNavigateTab={(tab, preset) => handleNavigate(tab, preset)}
              onOpenPbb={(q) => {
                setPbbInitialQuery(q ?? '');
                setShowPbbModal(true);
              }}
            />
          )}

          {activeTab === 'SURAT' && (
            <LayananSuratView
              initialLetterType={presetLetter}
              profile={profile}
              onSubmitted={(code, type) => {
                pushNotification(
                  `Permohonan ${LETTER_TYPE_META[type].shortCode} Terkirim`,
                  `Kode pelacakan ${code} telah masuk antrean Kelurahan Mekarsari.`
                );
              }}
              onNotify={pushNotification}
            />
          )}

          {activeTab === 'PENGADUAN' && (
            <PengaduanView
              onSubmitted={(code) => {
                pushNotification(
                  'Pengaduan Warga Terkirim',
                  `Tiket ${code} telah tercatat dan diteruskan ke petugas.`
                );
              }}
              onNotify={pushNotification}
            />
          )}

          {activeTab === 'RIWAYAT' && (
            <RiwayatView
              letters={letters}
              reports={reports}
              isLoading={isLoadingData}
              portalSettings={portalSettings}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onNotify={pushNotification}
            />
          )}

          {activeTab === 'PROFIL' && (
            <ProfilView
              userDisplayName={user.displayName || ''}
              userEmail={user.email || ''}
              isStaff={isStaff}
              profile={profile}
              letters={isStaff ? allLetters : letters}
              reports={isStaff ? allReports : reports}
              isDark={isDark}
              onToggleTheme={onToggleTheme}
              onOpenPbb={() => {
                setPbbInitialQuery('');
                setShowPbbModal(true);
              }}
              onSignOut={() => signOut(auth)}
              onNotify={pushNotification}
            />
          )}

          {activeTab === 'PETUGAS' && isStaff && (
            <PetugasView
              staffEmail={user.email || MEKARSARI_DIRECTORY.OFFICE_EMAIL}
              allLetters={allLetters}
              allReports={allReports}
              portalSettings={portalSettings}
              announcements={announcements}
              isLoading={isLoadingData}
              onNotify={pushNotification}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#DCE5DF] dark:border-[#2F3733] bg-white dark:bg-[#161D1A] grid grid-cols-5 no-print">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  active
                    ? 'text-[#0D5C43] dark:text-[#7ED8B5] font-semibold'
                    : 'text-[#3F4944] dark:text-[#BFC9C2]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-1">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-full bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] shadow-lg rounded-xl p-4 flex items-start justify-between gap-3 no-print">
          <div className="min-w-0">
            <p
              className={`text-xs font-semibold ${
                toast.isError
                  ? 'text-[#BA1A1A] dark:text-[#FFB4AB]'
                  : 'text-[#0D5C43] dark:text-[#7ED8B5]'
              }`}
            >
              {toast.title}
            </p>
            <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] mt-0.5">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Notification History Modal */}
      {showNotifications && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat Aktivitas Notifikasi"
        >
          <div className="bg-white dark:bg-[#161D1A] border border-[#DCE5DF] dark:border-[#2F3733] rounded-xl max-w-md w-full max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE5DF] dark:border-[#2F3733] flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Aktivitas Layanan</h3>
              <button
                type="button"
                onClick={() => setShowNotifications(false)}
                className="p-1.5 rounded-lg hover:bg-[#F0F5F2] dark:hover:bg-[#252C28]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 divide-y divide-[#DCE5DF] dark:divide-[#2F3733]">
              {notifications.length === 0 ? (
                <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2] text-center py-6">
                  Belum ada aktivitas baru pada sesi ini.
                </p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <p className="text-xs font-semibold text-[#151E1A] dark:text-[#E0E4E0]">
                      {n.title}
                    </p>
                    <p className="text-xs text-[#3F4944] dark:text-[#BFC9C2]">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PBB Modal */}
      {showPbbModal && (
        <PbbModal
          initialQuery={pbbInitialQuery}
          isStaff={isStaff}
          onNotify={pushNotification}
          onClose={() => setShowPbbModal(false)}
        />
      )}
    </div>
  );
}
