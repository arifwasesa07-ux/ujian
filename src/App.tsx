import React, { useState, useEffect } from 'react';
import { 
  Key, 
  Users, 
  BookOpen, 
  GraduationCap, 
  Settings as SettingsIcon, 
  Database, 
  UserCircle, 
  LogOut, 
  ShieldCheck, 
  Lock, 
  User as UserIcon,
  HelpCircle,
  Clock,
  Sun,
  Moon,
  Volume2,
  AlertTriangle,
  Eye,
  EyeOff
} from 'lucide-react';
import { db } from './lib/db';
import { User, AppSettings } from './types';

// Component imports
import SneatSidebar from './components/SneatSidebar';
import SneatNavbar from './components/SneatNavbar';
import SneatDashboard from './components/SneatDashboard';
import UserManagement from './components/UserManagement';
import ExamManagement from './components/ExamManagement';
import ExamResults from './components/ExamResults';
import StudentExamPortal from './components/StudentExamPortal';
import SettingsPanel from './components/SettingsPanel';
import BackupPanel from './components/BackupPanel';
import ProfilePanel from './components/ProfilePanel';

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginRole, setLoginRole] = useState<'siswa' | 'guru'>(() => {
    const saved = sessionStorage.getItem('preferred_login_role');
    return (saved === 'siswa' || saved === 'guru') ? saved : 'siswa';
  });
  const [inputUsername, setInputUsername] = useState('');
  const [inputPassword, setInputPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [hasOngoingCbt, setHasOngoingCbt] = useState(false);

  // Layout states
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    school_name: 'SMK Negeri 1 Way Kenanga',
    city_or_regency: 'Kota Jakarta Selatan',
    address: 'Jl. Merdeka Belajar No. 45',
    principal_name: 'Dr. Ahmad Fauzan',
    principal_nip: '1970000000',
    academic_year: '2026/2027',
    cop_school_name: ''
  });

  // 1. Initialize and Seed Local Database on mount
  useEffect(() => {
    db.init();
    setSettings(db.getSettings());

    // Check remember session in storage
    const remembered = localStorage.getItem('ujian_remember_user');
    if (remembered) {
      try {
        const u = JSON.parse(remembered) as User;
        setCurrentUser(u);
        setCurrentTab(u.role === 'siswa' ? 'dashboard_siswa' : 'dashboard');
      } catch {}
    }

    // Check Theme
    const isDark = localStorage.getItem('ujian_theme') === 'dark';
    setDarkMode(isDark);

    // Reactive setting change listener
    const handleSettingsUpdate = () => {
      setSettings(db.getSettings());
    };
    window.addEventListener('school_logo_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('school_logo_updated', handleSettingsUpdate);
    };
  }, []);

  // Update theme class on body
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('ujian_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('ujian_theme', 'light');
    }
  }, [darkMode]);

  // 2. Login Submit Handler
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUsername.trim() || !inputPassword.trim()) {
      alert('Isi ID No. Induk dan Password Anda!');
      return;
    }

    const allUsers = db.getUsers();
    // find user
    const matched = allUsers.find(
      u => u.nip_or_nis === inputUsername.trim() && u.password === inputPassword.trim()
    );

    if (matched) {
      // check role restrictions
      if (loginRole === 'siswa' && matched.role !== 'siswa') {
        alert('Data akun Anda terdaftar sebagai Staff/Guru. Silakan login pada Portal Guru & Admin!');
        return;
      }
      if (loginRole === 'guru' && matched.role === 'siswa') {
        alert('Data akun Anda adalah Murid. Silakan pilih portal Murid!');
        return;
      }

      setCurrentUser(matched);
      setCurrentTab(matched.role === 'siswa' ? 'dashboard_siswa' : 'dashboard');

      // if remember checked
      if (rememberMe) {
        localStorage.setItem('ujian_remember_user', JSON.stringify(matched));
      }

      // blank state fields
      setInputUsername('');
      setInputPassword('');
    } else {
      alert('Nama pengenal (NISN/NIP) atau Password salah! Mohon verifikasi kembali data Anda.');
    }
  };

  const handleLogout = () => {
    // Check if student has an ongoing CBT attempt before logging out
    if (currentUser && currentUser.role === 'siswa') {
      const attempts = db.getAttempts();
      const ongoing = attempts.find(a => a.student_id === currentUser.id && a.status === 'ongoing');
      if (ongoing) {
        setHasOngoingCbt(true);
        setShowLogoutConfirm(true);
        return;
      }
    }
    setHasOngoingCbt(false);
    setShowLogoutConfirm(true);
  };

  const executeLogout = () => {
    if (currentUser) {
      sessionStorage.setItem('preferred_login_role', currentUser.role === 'siswa' ? 'siswa' : 'guru');
    }
    localStorage.removeItem('ujian_remember_user');
    setCurrentUser(null);
    setShowLogoutConfirm(false);
    window.location.reload();
  };

  const handleResetPasswordDemo = () => {
    alert('Simulasi reset link dikirim! Pada Supabase asli, ini akan mengirimkan token konfirmasi ke email sekolah siswa yang terdaftar.');
  };

  // Helper preset triggers for testing out of the box in iframe review
  const handleQuickDemoSession = (role: 'admin' | 'siswa') => {
    if (role === 'admin') {
      setLoginRole('guru');
      setInputUsername('admin');
      setInputPassword('admin');
    } else {
      setLoginRole('siswa');
      setInputUsername('21220101');
      setInputPassword('password123');
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-250 ${
      darkMode ? 'bg-[#1c1c27] text-zinc-100' : 'bg-[#f5f5f9] text-slate-800'
    }`}>
      
      {/* CASE A: USER IS NOT LOGGED IN - SHOW GORGEOUS SNEAT AUTHENTICATION */}
      {!currentUser ? (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden font-sans">
          {/* Ambient decorative elements */}
          <div className="absolute -top-10 -right-10 w-48 h-48 bg-[#696cff]/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-[#696cff]/5 rounded-full blur-2xl"></div>

          <div className="w-full max-w-md bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800/85 rounded-2xl shadow-xl shadow-slate-200/50 dark:shadow-none p-6 sm:p-8 space-y-6">
            
            {/* Logo and Brand */}
            <div className="text-center space-y-2">
              {settings?.school_logo_base64 ? (
                <div className="w-20 h-20 bg-white p-2 border border-slate-100 rounded-2xl flex items-center justify-center mx-auto shadow-md scale-100 hover:scale-105 transition-all">
                  <img src={settings.school_logo_base64} alt="Logo Sekolah" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="w-14 h-14 bg-[#696cff] rounded-2xl flex items-center justify-center text-white font-extrabold mx-auto shadow-lg shadow-[#696cff]/20 scale-100 hover:scale-105 transition-transform">
                  <ShieldCheck size={32} />
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white uppercase">
                  {settings?.school_name || "Ujian Sekolah"}
                </h1>
                <p className="text-xs text-slate-400 font-medium tracking-wider">PORTAL COMPUTER BASED TEST (CBT)</p>
              </div>
            </div>

            {/* Split Portal tabs (Murid vs Admin/Guru) corresponding to user requests */}
            <div className="grid grid-cols-2 p-1 bg-slate-50 dark:bg-[#1a1a2b] rounded-xl text-xs font-bold leading-normal">
              <button
                type="button"
                onClick={() => { setLoginRole('siswa'); setInputUsername(''); }}
                className={`py-2.5 rounded-lg text-center transition-all cursor-pointer ${
                  loginRole === 'siswa' 
                    ? 'bg-[#696cff] text-white shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                👶 Portal Murid
              </button>
              <button
                type="button"
                onClick={() => { setLoginRole('guru'); setInputUsername(''); }}
                className={`py-2.5 rounded-lg text-center transition-all cursor-pointer ${
                  loginRole === 'guru' 
                    ? 'bg-[#696cff] text-white shadow-sm' 
                    : 'text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                🏫 Admin / Guru Proktor
              </button>
            </div>

            {/* Main Submit Login fields Form */}
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-slate-450 dark:text-slate-400 font-semibold mb-1 uppercase tracking-wider">
                  {loginRole === 'siswa' ? 'Nomor NISN Siswa' : 'Nomor NIP / Admin ID'}
                </label>
                <div className="flex bg-slate-50 dark:bg-slate-850 border border-slate-150 dark:border-slate-800 p-2.5 rounded-xl focus-within:border-[#696cff] items-center gap-2 transition-all">
                  <UserIcon size={16} className="text-slate-430 text-slate-400 shrink-0" />
                  <input 
                    type="text" 
                    required
                    value={inputUsername}
                    placeholder={loginRole === 'siswa' ? 'Contoh: 21220101' : 'Contoh: admin atau 1980...'} 
                    onChange={(e) => setInputUsername(e.target.value)}
                    className="bg-transparent border-none w-full focus:outline-none text-slate-700 dark:text-zinc-200" 
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-450 dark:text-slate-400 font-semibold uppercase tracking-wider">Password</label>
                  <button 
                    type="button" 
                    onClick={handleResetPasswordDemo} 
                    className="text-[10px] text-[#696cff] hover:underline"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="flex bg-slate-50 dark:bg-slate-850 border border-slate-150 dark:border-slate-800 p-2.5 rounded-xl focus-within:border-[#696cff] items-center gap-2 transition-all">
                  <Lock size={16} className="text-slate-430 text-slate-400 shrink-0" />
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    value={inputPassword}
                    placeholder="Masukkan Password akses Anda..." 
                    onChange={(e) => setInputPassword(e.target.value)}
                    className="bg-transparent border-none w-full focus:outline-none text-slate-705 dark:text-zinc-200" 
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none shrink-0"
                    title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Remember checkbox option */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 cursor-pointer text-[11px] font-semibold">
                  <input 
                    type="checkbox" 
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-[#696cff] focus:ring-[#696cff] w-3.5 h-3.5 cursor-pointer" 
                  />
                  <span>Ingat Saya (Keep Session)</span>
                </label>
                
                {/* Visual Dark Mode inside login card */}
                <button
                  type="button"
                  onClick={() => setDarkMode(!darkMode)}
                  className="flex items-center gap-1 text-slate-405 dark:text-slate-400 hover:text-slate-600 border dark:border-slate-800 px-2 py-0.5 rounded-full"
                >
                  {darkMode ? <Sun size={12} className="text-amber-500" /> : <Moon size={12} />}
                  <span className="text-[10px]">Theme</span>
                </button>
              </div>

              {/* Login submit button */}
              <button
                type="submit"
                className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white font-extrabold text-xs py-3 rounded-xl transition-all shadow-md shadow-[#696cff]/20 cursor-pointer"
              >
                Log Masuk Portal &rarr;
              </button>
            </form>

            <div className="pt-3 border-t border-slate-150 dark:border-slate-800/80 space-y-2">
              <p className="text-[10px] text-slate-400 text-center font-bold uppercase tracking-wider">Presensi Penguji Demo Akses:</p>
              
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <button
                  onClick={() => handleQuickDemoSession('admin')}
                  className="bg-indigo-50 hover:bg-[#696cff]/10 dark:bg-indigo-950/20 text-[#696cff] p-2 rounded-xl text-center font-bold tracking-wide"
                >
                  🔑 Demo Admin (NIP)
                </button>
                <button
                  onClick={() => handleQuickDemoSession('siswa')}
                  className="bg-emerald-50 hover:bg-emerald-500/10 dark:bg-emerald-950/20 text-emerald-600 p-2 rounded-xl text-center font-bold tracking-wide"
                >
                  🏫 Demo Siswa (NISN)
                </button>
              </div>
            </div>

          </div>
        </div>
      ) : (
        /* CASE B: USER LOGGED IN - RENDER INTEGRATED SNEAT APP LAYOUT */
        <div className="min-h-screen flex relative font-sans text-xs">
          
          {/* Left Sidebar */}
          <SneatSidebar 
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
            currentUser={currentUser}
            onLogout={handleLogout}
            isOpen={isSidebarOpen}
            setIsOpen={setIsSidebarOpen}
            settings={settings}
          />

          {/* Right Main Panel */}
          <div className={`flex-1 flex flex-col transition-all duration-300 ${
            isSidebarOpen ? 'pl-0 md:pl-64' : 'pl-0 md:pl-20'
          }`}>
            
            {/* Top Navigation */}
            <SneatNavbar 
              currentUser={currentUser}
              darkMode={darkMode}
              setDarkMode={setDarkMode}
              settings={settings}
              onLogout={handleLogout}
              setCurrentTab={setCurrentTab}
            />

            {/* Middle Frame Main Content */}
            <main className="flex-1 p-6 overflow-y-auto max-w-7xl w-full mx-auto pb-16">
              {renderActiveTabContent()}
            </main>

            {/* Custom Footer */}
            <footer className="h-12 bg-white dark:bg-[#232333] border-t border-slate-100 dark:border-slate-800 flex items-center justify-between px-6 text-[10px] text-slate-400 font-semibold">
              <p>&copy; 2026 {settings.school_name}. Powered by Sneat Design &amp; aaPanel.</p>
              <div>
                <span className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/15 py-1 px-2.5 rounded-full uppercase tracking-wider text-[9px] font-black">
                  ● Server connected
                </span>
              </div>
            </footer>

          </div>
        </div>
      )}

      {/* GORGEOUS CUSTOM LOGOUT CONFIRM MODAL (NO IFRAME BLOCKED NATIVE CONFIRMS) */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/75 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative animate-in zoom-in-95 duration-150">
            {/* Modal Icon Header */}
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                hasOngoingCbt 
                  ? 'bg-rose-500/10 text-rose-500' 
                  : 'bg-[#696cff]/10 text-[#696cff]'
              }`}>
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">
                  {hasOngoingCbt ? 'PERINGATAN UJIAN AKTIF!' : 'Konfirmasi Keluar'}
                </h3>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                  Portal CBT {settings.school_name}
                </p>
              </div>
            </div>

            {/* Modal Content Message */}
            <p className="text-xs text-slate-500 dark:text-zinc-300 leading-relaxed font-medium">
              {hasOngoingCbt ? (
                <span>
                  Anda sedang berada dalam <strong>sesi ujian aktif yang sedang berjalan</strong>. 
                  Jika Anda keluar sekarang, waktu pengerjaan ujian akan tetap berjalan di latar belakang.
                  <br /><br />
                  Apakah Anda sangat yakin ingin tetap keluar dari portal?
                </span>
              ) : (
                'Apakah Anda yakin ingin keluar dari portal aplikasi? Sesi pengerjaan offline Anda akan tetap tersimpan aman di peranti ini.'
              )}
            </p>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-zinc-300 font-bold rounded-xl cursor-pointer text-xs transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeLogout}
                className={`px-4 py-2 font-bold rounded-xl cursor-pointer text-xs text-white transition-colors ${
                  hasOngoingCbt 
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20' 
                    : 'bg-[#696cff] hover:bg-[#5f61e6] shadow-md shadow-[#696cff]/20'
                }`}
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );

  // Selector Router for displaying tabs correspondently
  function renderActiveTabContent() {
    switch (currentTab) {
      // Guru/Admin tabs
      case 'dashboard':
        return <SneatDashboard setCurrentTab={setCurrentTab} currentUser={currentUser} />;
      
      case 'manajemen_guru':
        return <UserManagement initialSubTab="guru" />;
      
      case 'manajemen_siswa':
        return <UserManagement initialSubTab="siswa" />;
      
      case 'manajemen_ujian':
      case 'manajemen_ujian_bank':
        return <ExamManagement initialSubTab="bank_soal" />;
      
      case 'manajemen_ujian_kartu':
        return <ExamManagement initialSubTab="kartu" />;
      
      case 'manajemen_ujian_hadir':
        return <ExamManagement initialSubTab="hadir" />;
      
      case 'manajemen_ujian_berita':
        return <ExamManagement initialSubTab="berita" />;
      
      case 'hasil_ujian':
        return <ExamResults />;
      
      case 'pengaturan':
        return <SettingsPanel />;
      
      case 'update_backup':
        return <BackupPanel />;
      
      case 'profil_guru':
        return <ProfilePanel currentUser={currentUser} setCurrentUser={setCurrentUser} />;

      // Siswa tabs
      case 'dashboard_siswa':
        return <StudentExamPortal currentUser={currentUser} setCurrentTab={setCurrentTab} />;
      
      case 'hasil_siswa':
        return (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#232333] border border-slate-100 rounded-xl p-5 shadow-xs">
              <h3 className="font-extrabold text-sm text-slate-800 dark:text-white">Riwayat Pelaksanaan Ujian</h3>
              <p className="text-xs text-slate-400 mt-1">Laporan transkip akumulasi pengerjaan nilai CBT mandiri oleh siswa.</p>
            </div>
            {/* Render finished scores for student */}
            <div className="bg-white dark:bg-[#232333] border rounded-xl p-5 shadow-xs">
              <ExamResults />
            </div>
          </div>
        );

      case 'profil_siswa':
        return <ProfilePanel currentUser={currentUser} setCurrentUser={setCurrentUser} />;

      default:
        return <SneatDashboard setCurrentTab={setCurrentTab} currentUser={currentUser} />;
    }
  }
}

