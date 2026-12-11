import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Key, 
  ShieldCheck, 
  BookMarked, 
  Save, 
  Check, 
  UserCheck, 
  Settings,
  UploadCloud,
  Trash2
} from 'lucide-react';
import { db } from '../lib/db';
import { User as UserType } from '../types';

interface ProfilePanelProps {
  currentUser: UserType | null;
  setCurrentUser: (user: UserType | null) => void;
}

export default function ProfilePanel({ currentUser, setCurrentUser }: ProfilePanelProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [appSettings, setAppSettings] = useState<any>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAppSettings(db.getSettings());
  }, []);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Ukuran file terlalu besar! Maksimal 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        if (currentUser?.role === 'siswa') {
          const updated = db.updateUser(currentUser.id, { photo_base64: base64 });
          if (updated) {
            setCurrentUser(updated);
            setStatusMessage('Foto profil murid berhasil diperbarui!');
          }
        } else {
          const currentSettings = db.getSettings();
          const updatedSettings = { ...currentSettings, school_logo_base64: base64 };
          db.saveSettings(updatedSettings);
          setAppSettings(updatedSettings);
          setStatusMessage('Logo sekolah berhasil diperbarui!');
          window.dispatchEvent(new Event('school_logo_updated'));
        }
        setTimeout(() => setStatusMessage(''), 3050);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileChangeEvent = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleDeleteLogo = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (currentUser?.role === 'siswa') {
      const updated = db.updateUser(currentUser.id, { photo_base64: undefined });
      if (updated) {
        setCurrentUser(updated);
        setStatusMessage('Foto profil murid berhasil dihapus.');
      }
    } else {
      const currentSettings = db.getSettings();
      const updatedSettings = { ...currentSettings };
      delete updatedSettings.school_logo_base64;
      db.saveSettings(updatedSettings);
      setAppSettings(updatedSettings);
      setStatusMessage('Logo sekolah dikembalikan ke default.');
      window.dispatchEvent(new Event('school_logo_updated'));
    }
    setShowDeleteConfirm(false);
    setTimeout(() => setStatusMessage(''), 3050);
  };

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setPassword(currentUser.password || 'password123');
    }
  }, [currentUser]);

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!name.trim()) {
      alert('Nama tidak boleh kosong!');
      return;
    }

    const updated = db.updateUser(currentUser.id, { name: name.trim(), password: password });
    if (updated) {
      setCurrentUser(updated);
      
      // Update local storage user pools
      const currUsers = db.getUsers();
      db.saveUsers(currUsers.map(u => u.id === currentUser.id ? updated : u));

      setStatusMessage('Profil Anda berhasil diperbarui!');
      setTimeout(() => setStatusMessage(''), 3050);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm text-xs flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 dark:text-white text-base">Profil Akun Saya</h3>
          <p className="text-slate-400 mt-0.5">Ubah dan kelola data sensitif autentikasi personal Anda di bawah.</p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#e7e7ff] text-[#696cff] flex items-center justify-center">
          <BookMarked size={20} />
        </div>
      </div>

      {statusMessage && (
        <div className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 p-4 rounded-xl font-bold flex items-center gap-2 text-xs border border-emerald-100 animate-in fade-in">
          <Check size={16} />
          <span>{statusMessage}</span>
        </div>
      )}

      <form onSubmit={handleUpdateProfile} className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-6 space-y-5 shadow-sm text-xs">
        
        {/* User Visual Card */}
        <div className="flex items-center gap-4 bg-slate-50 dark:bg-[#1a1a2b] p-4 rounded-xl border border-slate-100/10">
          {currentUser?.photo_base64 ? (
            <img src={currentUser.photo_base64} alt="Foto Profil" className="w-12 h-12 rounded-full object-cover shadow-md shrink-0" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-12 h-12 bg-[#696cff] text-white font-black text-lg flex items-center justify-center rounded-full shadow-md shadow-[#696cff]/20 shrink-0">
              {currentUser?.name?.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h4 className="font-extrabold text-sm text-slate-850 dark:text-white leading-tight">
              {currentUser?.name}
            </h4>
            <p className="text-[10px] text-slate-400 font-mono mt-1">
              {currentUser?.role === 'siswa' ? 'Nomor NISN' : 'Nomor NIP/NUPTK'}: <span className="font-bold text-[#696cff]">{currentUser?.nip_or_nis}</span>
            </p>
            <span className="inline-block mt-2 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-[#1c1c2b] text-[#696cff] rounded">
              Akses Portal: {currentUser?.role}
            </span>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div>
            <label className="block text-slate-400 font-bold mb-1 uppercase">Nama Lengkap</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Drs. Budi Santoso"
              className="w-full bg-slate-50 dark:bg-slate-850 border rounded-lg p-2.5 focus:outline-none focus:border-[#696cff] font-bold text-slate-800 dark:text-zinc-150"
            />
          </div>

          <div>
            <label className="block text-slate-400 font-bold mb-1 uppercase">Hak Nomor Pengenal (NIP/NUPTK/NISN)</label>
            <input 
              type="text" 
              disabled
              value={currentUser?.nip_or_nis || ''}
              className="w-full bg-slate-100 dark:bg-slate-800 text-slate-400 border rounded-lg p-2.5 outline-none cursor-not-allowed font-mono font-bold"
            />
            <p className="text-[10px] text-slate-400 mt-1">Untuk alasan integritas akademik, perubahan nomor NISN/NIP/NUPTK harus diajukan ke operator kurikulum sekolah.</p>
          </div>

          <div>
            <label className="block text-slate-450 dark:text-slate-400 font-bold mb-1 uppercase">Password Baru</label>
            <div className="flex bg-slate-50 dark:bg-slate-850 p-2 border items-center rounded-lg focus-within:border-[#696cff]">
              <Key size={16} className="text-slate-400 mr-2 shrink-0" />
              <input 
                type="text" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ganti password login personal"
                className="bg-transparent border-none w-full focus:outline-none text-slate-800 font-mono font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="submit"
            className="bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-2.5 px-5 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Save size={15} />
            Simpan Perubahan
          </button>
        </div>

      </form>

      {/* School Logo Section (Drag and Drop + Manual Selection) / Student Profile Photo */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-sm text-xs">
        <div>
          <h3 className="font-bold text-slate-800 dark:text-white text-sm">
            {currentUser?.role === 'siswa' ? 'Foto Profil Murid / Siswa' : 'Logo Lembaga / Sekolah'}
          </h3>
          <p className="text-slate-400 mt-0.5">
            {currentUser?.role === 'siswa' 
              ? 'Unggah foto diri resmi Anda sebagai kartu identifikasi peserta Computer Based Test (CBT).' 
              : 'Unggah logo resmi sekolah Anda untuk menggantikan logo di halaman masuk (login) portal CBT.'}
          </p>
        </div>
 
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
          {/* Current Logo / Photo Preview */}
          <div className="flex flex-col items-center justify-center p-4 border border-dashed border-slate-200 dark:border-slate-700/80 rounded-xl bg-slate-50 dark:bg-[#1a1a2b] space-y-2 h-40">
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
              {currentUser?.role === 'siswa' ? 'Foto Saat Ini' : 'Logo Saat Ini'}
            </span>
            {currentUser?.role === 'siswa' ? (
              currentUser.photo_base64 ? (
                showDeleteConfirm ? (
                  <div className="flex flex-col items-center justify-center space-y-1 h-20 w-fit px-3 bg-red-50/50 dark:bg-rose-950/10 border border-red-150 dark:border-rose-900/50 rounded-lg text-center">
                    <span className="text-[9px] font-bold text-red-600 dark:text-red-400">Hapus Foto?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteLogo(e)}
                        className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white text-[8px] font-bold rounded cursor-pointer"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          setShowDeleteConfirm(false);
                        }}
                        className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-350 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-[8px] font-bold rounded cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative group w-20 h-20 bg-white p-2 rounded-lg border border-slate-150 dark:border-slate-800 flex items-center justify-center shadow-sm">
                    <img src={currentUser.photo_base64} alt="Preview Foto Siswa" className="max-w-full max-h-full object-cover rounded-md" referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setShowDeleteConfirm(true);
                      }}
                      className="absolute -top-1.5 -right-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 p-1 rounded-full shadow-sm cursor-pointer border border-red-200 dark:border-red-900 transition-colors"
                      title="Hapus Foto"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )
              ) : (
                <div className="w-16 h-16 bg-[#e7e7ff] text-[#696cff] rounded-2xl flex items-center justify-center shadow-lg shadow-[#696cff]/5">
                  <User size={32} />
                </div>
              )
            ) : (
              appSettings?.school_logo_base64 ? (
                showDeleteConfirm ? (
                  <div className="flex flex-col items-center justify-center space-y-1 h-20 w-fit px-3 bg-red-50/50 dark:bg-rose-950/10 border border-red-150 dark:border-rose-900/50 rounded-lg text-center">
                    <span className="text-[9px] font-bold text-red-600 dark:text-red-400">Hapus Logo?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteLogo(e)}
                        className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white text-[8px] font-bold rounded cursor-pointer"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          setShowDeleteConfirm(false);
                        }}
                        className="px-2 py-0.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-350 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-[8px] font-bold rounded cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative group w-20 h-20 bg-white p-2 rounded-lg border border-slate-150 dark:border-slate-800 flex items-center justify-center shadow-sm">
                    <img src={appSettings.school_logo_base64} alt="Preview Logo Sekolah" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setShowDeleteConfirm(true);
                      }}
                      className="absolute -top-1.5 -right-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 p-1 rounded-full shadow-sm cursor-pointer border border-red-200 dark:border-red-900 transition-colors"
                      title="Hapus Logo"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )
              ) : (
                <div className="w-16 h-16 bg-[#e7e7ff] text-[#696cff] rounded-2xl flex items-center justify-center shadow-lg shadow-[#696cff]/5">
                  <ShieldCheck size={32} />
                </div>
              )
            )}
            <span className="text-[9px] text-slate-400 dark:text-slate-500 text-center font-medium leading-tight">
              {currentUser?.role === 'siswa' 
                ? (currentUser.photo_base64 ? 'Foto Terunggah' : 'Belum mengunggah foto') 
                : (appSettings?.school_logo_base64 ? 'Logo Terunggah' : 'Menggunakan logo default')}
            </span>
          </div>
 
          {/* Drag & Drop Area */}
          <div className="md:col-span-2">
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              className={`h-40 border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-all ${
                isDragging 
                  ? 'border-[#696cff] bg-[#696cff]/5' 
                  : 'border-slate-200 hover:border-slate-350 dark:border-slate-700 dark:hover:border-slate-600 bg-slate-50/50 dark:bg-[#1a1a2b]/30'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChangeEvent}
                accept="image/*"
                className="hidden"
              />
              <UploadCloud size={36} className={`${isDragging ? 'text-[#696cff] scale-110' : 'text-slate-400'} transition-transform mb-2`} />
              <p className="font-bold text-slate-700 dark:text-slate-300">
                {currentUser?.role === 'siswa' 
                  ? 'Tarik & letakkan file foto di sini, atau ' 
                  : 'Tarik & letakkan file logo di sini, atau '}
                <span className="text-[#696cff] hover:underline">pilih file</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1 max-w-[280px]">
                {currentUser?.role === 'siswa' 
                  ? 'Mendukung file PNG, JPG, atau JPEG (Maksimal ukuran file 2 MB)' 
                  : 'Mendukung file PNG, JPG, JPEG atau SVG (Maksimal ukuran file 2 MB)'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
