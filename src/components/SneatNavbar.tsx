import React, { useState, useEffect } from 'react';
import { 
  Sun, 
  Moon, 
  Bell, 
  Search, 
  ChevronDown, 
  User as UserIcon,
  HelpCircle,
  Settings,
  ShieldCheck,
  Clock,
  LogOut
} from 'lucide-react';
import { User, AppSettings } from '../types';

interface NavbarProps {
  currentUser: User | null;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  settings: AppSettings;
  onLogout: () => void;
  setCurrentTab: (tab: string) => void;
}

export default function SneatNavbar({
  currentUser,
  darkMode,
  setDarkMode,
  settings,
  onLogout,
  setCurrentTab
}: NavbarProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatClock = (d: Date) => {
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
  };

  const formatToday = (d: Date) => {
    return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <nav className="sticky top-0 bg-white/80 dark:bg-[#232333]/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 h-16 flex items-center justify-between px-6 z-30 transition-colors duration-250">
      {/* Left Search / Time status */}
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-2 text-slate-400">
          <Clock size={16} />
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {formatToday(currentTime)} - {formatClock(currentTime)}
          </span>
        </div>
        <div className="flex bg-slate-50 dark:bg-slate-800 rounded-lg px-2.5 py-1.5 items-center gap-2 border border-slate-100 dark:border-slate-700">
          <Search size={15} className="text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari siswa, mata pelajaran..." 
            className="bg-transparent border-none text-xs text-slate-600 dark:text-slate-300 focus:outline-none w-36 sm:w-48 placeholder-slate-400" 
          />
        </div>
      </div>

      {/* Right Toolbar Actions */}
      <div className="flex items-center gap-4">
        {/* School Name Label Badge */}
        <div className="hidden lg:flex flex-col items-end">
          <span className="text-xs font-bold text-[#696cff]">{settings.school_name}</span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">Tahun Ajaran {settings.academic_year}</span>
        </div>

        {/* Dark Mode Switcher */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title={darkMode ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
        >
          {darkMode ? <Sun size={18} className="text-amber-500" /> : <Moon size={18} />}
        </button>

        {/* Notifications Icon (Simulated list) */}
        <div className="relative">
          <button className="p-2 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg relative">
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
          </button>
        </div>

        {/* Account Info Splitter */}
        <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-700"></div>

        {/* User Profile Dropdown Button */}
        <div className="relative">
          <button 
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {currentUser?.photo_base64 ? (
              <img src={currentUser.photo_base64} alt="Foto Profil" className="w-8 h-8 rounded-full object-cover shadow-sm" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#696cff]/10 text-[#696cff] font-bold flex items-center justify-center text-sm">
                {currentUser?.name?.slice(0, 1).toUpperCase() || 'U'}
              </div>
            )}
            <div className="hidden sm:block text-left leading-none">
              <p className="text-xs font-bold text-slate-800 dark:text-white">{currentUser?.name}</p>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold block mt-0.5">{currentUser?.role}</span>
            </div>
            <ChevronDown size={14} className="text-slate-400" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2.5 w-56 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl shadow-lg shadow-slate-200/50 dark:shadow-none py-1 z-50">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-400">Masuk sebagai</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{currentUser?.name}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate">{currentUser?.nip_or_nis}</p>
              </div>

              <button 
                onClick={() => {
                  setShowProfileMenu(false);
                  setCurrentTab(currentUser?.role === 'siswa' ? 'profil_siswa' : 'profil_guru');
                }}
                className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-[#696cff]/5 hover:text-[#696cff] flex items-center gap-2.5"
              >
                <UserIcon size={14} />
                <span>Ubah Profil Saya</span>
              </button>

              {currentUser?.role !== 'siswa' && (
                <button 
                  onClick={() => {
                    setShowProfileMenu(false);
                    setCurrentTab('pengaturan');
                  }}
                  className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-[#696cff]/5 hover:text-[#696cff] flex items-center gap-2.5"
                >
                  <Settings size={14} />
                  <span>Pengaturan Sistem</span>
                </button>
              )}

              <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>

              <button 
                onClick={() => {
                  setShowProfileMenu(false);
                  onLogout();
                }}
                className="w-full text-left px-4 py-2.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 flex items-center gap-2.5 font-semibold"
              >
                <LogOut size={14} />
                <span>Keluar Aplikasi</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
