import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  School, 
  MapPin, 
  User, 
  Calendar, 
  FileText, 
  PenTool, 
  Image as ImageIcon,
  Save,
  CheckCircle2,
  Upload,
  Trash2
} from 'lucide-react';
import { db } from '../lib/db';
import { AppSettings } from '../types';

export default function SettingsPanel() {
  const [settings, setSettings] = useState<AppSettings>({
    school_name: '',
    city_or_regency: '',
    address: '',
    principal_name: '',
    principal_nip: '',
    academic_year: '',
    cop_school_name: ''
  });

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setSettings(db.getSettings());
  }, []);

  const handleFile = (file: File) => {
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Ukuran file terlalu besar! Maksimal 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setSettings(prev => ({ ...prev, school_logo_base64: base64 }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDeleteLogo = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setSettings(prev => {
      const updated = { ...prev };
      delete updated.school_logo_base64;
      return updated;
    });
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    db.saveSettings(settings);
    setSaveSuccess(true);
    // Dispatch event to update the sidebar/navbar logo instantly
    window.dispatchEvent(new Event('school_logo_updated'));
    setTimeout(() => {
      setSaveSuccess(false);
    }, 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Settings Title Header */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
        <h3 className="font-bold text-slate-800 dark:text-white text-base">Pengaturan Profil Sekolah</h3>
        <p className="text-xs text-slate-400">Konfigurasi di bawah dipakai otomatis pada kop surat berita acara, kartu peserta ujian, dan laporan kelulusan.</p>
      </div>

      {showFeedSuccess()}

      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-sans text-slate-700 dark:text-slate-300">
        
        {/* Left column general inputs */}
        <div className="md:col-span-2 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-6 space-y-5 shadow-sm">
          <h4 className="font-bold text-slate-850 dark:text-zinc-200 text-xs uppercase tracking-wide border-b border-slate-100 dark:border-slate-855 pb-2">
            Identitas Sekolah
          </h4>

          <div className="space-y-4">
            <div>
              <label className="block text-slate-400 font-bold mb-1">Nama Satuan Pendidikan (Sekolah)</label>
              <div className="flex bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border focus-within:border-[#696cff] items-center gap-2">
                <School size={16} className="text-slate-400" />
                <input 
                  type="text" 
                  value={settings.school_name}
                  onChange={(e) => setSettings({ ...settings, school_name: e.target.value })}
                  placeholder="Contoh: SMK Negeri 1 Way Kenanga"
                  className="bg-transparent border-none w-full focus:outline-none text-slate-800 dark:text-zinc-150 font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Kota atau Kabupaten</label>
                <div className="flex bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border focus-within:border-[#696cff] items-center gap-2">
                  <MapPin size={16} className="text-slate-400" />
                  <input 
                    type="text" 
                    value={settings.city_or_regency}
                    onChange={(e) => setSettings({ ...settings, city_or_regency: e.target.value })}
                    placeholder="Contoh: Kota Jakarta Selatan"
                    className="bg-transparent border-none w-full focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Tahun Ajaran Aktif</label>
                <div className="flex bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border focus-within:border-[#696cff] items-center gap-2">
                  <Calendar size={16} className="text-slate-400" />
                  <input 
                    type="text" 
                    value={settings.academic_year}
                    onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })}
                    placeholder="Contoh: 2026/2027"
                    className="bg-transparent border-none w-full focus:outline-none font-bold text-[#696cff]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Alamat Lengkap Sekolah</label>
              <input 
                type="text" 
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                placeholder="Jl. Merdeka Belajar No. 45, Kebayoran Baru"
                className="w-full bg-slate-50 dark:bg-slate-850 border rounded-lg p-2.5 focus:outline-none focus:border-[#696cff]"
              />
            </div>

            <h4 className="font-bold text-slate-850 dark:text-zinc-200 text-xs uppercase tracking-wide border-b border-slate-100 dark:border-slate-855 pt-4 pb-2">
              Pimpinan / Penanggung Jawab
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Nama Kepala Sekolah (Lengkap)</label>
                <div className="flex bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border focus-within:border-[#696cff] items-center gap-2">
                  <User size={16} className="text-slate-400" />
                  <input 
                    type="text" 
                    value={settings.principal_name}
                    onChange={(e) => setSettings({ ...settings, principal_name: e.target.value })}
                    placeholder="Contoh: Dr. H. Ahmad Fauzan, M.Pd."
                    className="bg-transparent border-none w-full focus:outline-none font-semibold text-slate-850 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">NIP Kepala Sekolah</label>
                <input 
                  type="text" 
                  value={settings.principal_nip}
                  onChange={(e) => setSettings({ ...settings, principal_nip: e.target.value })}
                  placeholder="Contoh: 19720815 199803 1 003"
                  className="w-full bg-slate-50 dark:bg-slate-850 border rounded-lg p-2.5 focus:outline-none focus:border-[#696cff]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right column branding and layout elements */}
        <div className="space-y-6">
          
          {/* Logo Stadt & Cop layout */}
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold border-b border-slate-100 dark:border-slate-800 pb-2 uppercase text-[10px] tracking-wider text-slate-450">
              Kop & Atribut Cetakan
            </h4>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Judul Sub-Kop Sekolah</label>
              <textarea 
                rows={2}
                value={settings.cop_school_name}
                onChange={(e) => setSettings({ ...settings, cop_school_name: e.target.value })}
                placeholder="SURAT KEPUTUSAN KELULUSAN & KARTU CBT"
                className="w-full bg-slate-50 dark:bg-slate-850 border rounded-lg p-2.5 focus:outline-none text-[10px]"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-2">Upload Logo Kop Surat Sekolah</label>
              {settings.school_logo_base64 ? (
                <div className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-850 border border-slate-150 dark:border-slate-800 rounded-xl relative">
                  <div className="w-14 h-14 bg-white p-1 rounded-lg border border-slate-150 flex items-center justify-center shrink-0 shadow-xs">
                    <img src={settings.school_logo_base64} alt="Logo Sekolah" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 dark:text-zinc-100 text-[11px] truncate">Logo_Sekolah.png</p>
                    <p className="text-[10px] text-slate-400">Siap ditampilkan pada kop surat</p>
                    <button
                      type="button"
                      onClick={handleDeleteLogo}
                      className="mt-1 text-red-500 hover:text-red-600 font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 size={12} /> Hapus Logo
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-4 text-center transition-all cursor-pointer relative ${
                    isDragging 
                      ? 'border-[#696cff] bg-[#696cff]/5' 
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-350 dark:hover:border-slate-750 bg-slate-50/50 dark:bg-slate-850/30'
                  }`}
                >
                  <input
                    type="file"
                    id="school-logo-input"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="school-logo-input" className="cursor-pointer block">
                    <Upload size={20} className="mx-auto text-slate-400 mb-1.5" />
                    <span className="block font-bold text-slate-700 dark:text-slate-300 text-[10.5px]">
                      Tarik &amp; Lepaskan Logo ke Sini
                    </span>
                    <span className="block text-slate-450 text-[10px] mt-0.5">
                      atau <span className="text-[#696cff] font-bold underline">pilih gambar</span>
                    </span>
                    <span className="block text-slate-400 text-[9px] mt-0.5 italic">
                      Maksimal 2MB
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="p-3 bg-[#e7e7ff]/30 text-[#696cff] rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-[10px]">
                <ImageIcon size={14} />
                <span>Simulasi Tanda Tangan &amp; Logo</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-tight">
                Sistem Ujian Sekolah telah melengkapi algoritma auto-generate tanda tangan Kepala Sekolah digital untuk mempercepat cetak kartu massal.
              </p>
            </div>
          </div>

          {/* Submit action panel button */}
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm">
            <button
              type="submit"
              className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#696cff]/20"
            >
              <Save size={16} />
              Simpan Pengaturan
            </button>
          </div>

        </div>

      </form>
    </div>
  );

  function showFeedSuccess() {
    if (!saveSuccess) return null;
    return (
      <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl flex items-center gap-2.5 text-xs font-bold border border-emerald-100 animate-in fade-in duration-200">
        <CheckCircle2 size={16} className="text-emerald-500" />
        <span>Pengaturan profil sekolah berhasil diperbarui dan disimpan dalam local storage database!</span>
      </div>
    );
  }
}
