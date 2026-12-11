import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  GraduationCap, 
  Settings, 
  Database, 
  UserCircle, 
  LogOut, 
  Shield, 
  MonitorPlay,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  BookMarked,
  ChevronDown
} from 'lucide-react';
import { User, AppSettings } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  currentUser: User | null;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  settings?: AppSettings;
}

export default function SneatSidebar({
  currentTab,
  setCurrentTab,
  currentUser,
  onLogout,
  isOpen,
  setIsOpen,
  settings,
}: SidebarProps) {
  const isSiswa = currentUser?.role === 'siswa';
  const isAdminOrGuru = currentUser?.role === 'admin' || currentUser?.role === 'guru';

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(() => {
    return currentTab === 'manajemen_guru' || currentTab === 'manajemen_siswa';
  });

  const isExamTabActive = currentTab === 'manajemen_ujian' || 
                         currentTab === 'manajemen_ujian_bank' || 
                         currentTab === 'manajemen_ujian_kartu' || 
                         currentTab === 'manajemen_ujian_hadir' || 
                         currentTab === 'manajemen_ujian_berita';

  const [isExamMenuOpen, setIsExamMenuOpen] = useState(() => {
    return isExamTabActive;
  });

  useEffect(() => {
    if (currentTab === 'manajemen_guru' || currentTab === 'manajemen_siswa') {
      setIsUserMenuOpen(true);
    }
  }, [currentTab]);

  useEffect(() => {
    if (isExamTabActive) {
      setIsExamMenuOpen(true);
    }
  }, [currentTab, isExamTabActive]);

  // Navigation Items for Admin/Guru
  const staffMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { 
      id: 'manajemen_user_group', 
      label: 'Manajemen User', 
      icon: Users,
      isGroup: true,
      isOpenState: isUserMenuOpen,
      setOpenState: setIsUserMenuOpen,
      children: [
        { id: 'manajemen_guru', label: 'Data Guru' },
        { id: 'manajemen_siswa', label: 'Data Siswa' },
      ]
    },
    {
      id: 'manajemen_ujian_group',
      label: 'Manajemen Ujian',
      icon: BookOpen,
      isGroup: true,
      isOpenState: isExamMenuOpen,
      setOpenState: setIsExamMenuOpen,
      children: [
        { id: 'manajemen_ujian_bank', label: 'Bank Soal' },
        { id: 'manajemen_ujian_kartu', label: 'Cetak Kartu' },
        { id: 'manajemen_ujian_hadir', label: 'Presensi Siswa' },
        { id: 'manajemen_ujian_berita', label: 'Berita Acara' },
      ]
    },
    { id: 'hasil_ujian', label: 'Hasil Ujian', icon: GraduationCap },
    { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
    { id: 'update_backup', label: 'Update & Backup', icon: Database },
    { id: 'profil_guru', label: 'Profil Saya', icon: UserCircle },
  ];

  // Navigation Items for Siswa (Siswa has active exam & logs)
  const studentMenu = [
    { id: 'dashboard_siswa', label: 'Dashboard Ujian', icon: LayoutDashboard },
    { id: 'profil_siswa', label: 'Profil Siswa', icon: UserCircle },
  ];

  const activeClasses = "bg-[#e7e7ff] text-[#696cff] font-semibold shadow-sm";
  const inactiveClasses = "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800";

  return (
    <div 
      className={`fixed top-0 left-0 h-full bg-white dark:bg-[#232333] border-r border-slate-100 dark:border-slate-800 transition-all duration-300 z-40 flex flex-col ${
        isOpen ? 'w-64' : 'w-20'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3 overflow-hidden">
          {settings?.school_logo_base64 ? (
            <div className="w-9 h-9 min-w-[36px] bg-white rounded-lg flex items-center justify-center p-1 border border-slate-100 shadow-sm">
              <img src={settings.school_logo_base64} alt="Logo" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="w-9 h-9 min-w-[36px] bg-[#696cff] rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-[#696cff]/20">
              <Shield size={20} />
            </div>
          )}
          {isOpen && (
            <div className="leading-tight transition-opacity duration-300">
              <h1 className="text-sm font-bold text-slate-800 dark:text-white truncate max-w-[140px]" title={settings?.school_name || "Ujian Sekolah"}>
                {settings?.school_name || "Ujian Sekolah"}
              </h1>
              <p className="text-[9px] text-[#696cff] font-bold tracking-wide uppercase">CBT PORTAL</p>
            </div>
          )}
        </div>
        
        {/* Toggle Button for mobile/desktop */}
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="hidden md:flex p-1 bg-slate-50 dark:bg-slate-850 hover:bg-[#696cff]/10 text-[#696cff] border border-slate-100 dark:border-slate-800 rounded-lg"
        >
          {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {/* Profile Section inside Sidebar */}
      <div className="p-4 border-b border-dashed border-slate-100 dark:border-slate-800 flex items-center gap-3 overflow-hidden">
        {currentUser?.photo_base64 ? (
          <img src={currentUser.photo_base64} alt="Foto Profil" className="w-10 h-10 min-w-[40px] rounded-full object-cover shadow-sm" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-10 h-10 min-w-[40px] bg-indigo-50 dark:bg-[#1e1e2d] text-[#696cff] font-bold rounded-full flex items-center justify-center">
            {currentUser?.name?.slice(0, 2).toUpperCase() || 'U'}
          </div>
        )}
        {isOpen && (
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-white truncate">
              {currentUser?.name}
            </h4>
            <span className="inline-block px-1.5 py-0.5 mt-1 text-[9px] font-bold tracking-wider uppercase bg-[#e7e7ff] text-[#696cff] rounded">
              {currentUser?.role === 'admin' ? 'SYSTEM ADMIN' : currentUser?.role === 'guru' ? 'GURU PENGAJAR' : 'SISWA / MURID'}
            </span>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {isAdminOrGuru && staffMenu.map((item) => {
          if (item.isGroup) {
            const Icon = item.icon;
            const isChildActive = item.children?.some(child => currentTab === child.id);
            return (
              <div key={item.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!isOpen) {
                      setIsOpen(true);
                      item.setOpenState?.(true);
                    } else {
                      item.setOpenState?.(!item.isOpenState);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all duration-150 cursor-pointer ${
                    isChildActive ? 'bg-[#e7e7ff]/45 text-[#696cff] font-medium' : inactiveClasses
                  }`}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <Icon size={18} className={isChildActive ? 'text-[#696cff]' : 'text-slate-400'} />
                    {isOpen && <span className="truncate">{item.label}</span>}
                  </div>
                  {isOpen && (
                    <ChevronDown 
                      size={14} 
                      className={`text-slate-400 dark:text-slate-500 transition-transform duration-200 ${
                        item.isOpenState ? 'rotate-180' : ''
                      }`} 
                    />
                  )}
                </button>
                {isOpen && item.isOpenState && (
                  <div className="pl-4 space-y-1 border-l border-slate-100 dark:border-slate-800/80 ml-5">
                    {item.children?.map((child) => {
                      const isCurrent = currentTab === child.id;
                      return (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => setCurrentTab(child.id)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all duration-150 cursor-pointer ${
                            isCurrent 
                              ? 'bg-[#e7e7ff] text-[#696cff] font-semibold' 
                              : 'text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isCurrent ? 'bg-[#696cff]' : 'bg-slate-300 dark:bg-slate-600'}`}></span>
                          <span className="truncate">{child.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 cursor-pointer ${
                currentTab === item.id ? activeClasses : inactiveClasses
              }`}
            >
              <Icon size={18} className={currentTab === item.id ? 'text-[#696cff]' : 'text-slate-400'} />
              {isOpen && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}

        {isSiswa && studentMenu.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 cursor-pointer ${
                currentTab === item.id ? activeClasses : inactiveClasses
              }`}
            >
              <Icon size={18} className={currentTab === item.id ? 'text-[#696cff]' : 'text-slate-400'} />
              {isOpen && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Sidebar Footer / Logout */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800">
        <button
          onClick={onLogout}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all duration-150 cursor-pointer`}
        >
          <LogOut size={18} className="text-rose-500" />
          {isOpen && <span className="font-semibold">Keluar Portal</span>}
        </button>
      </div>
    </div>
  );
}
