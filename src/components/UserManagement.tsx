import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  UserPlus, 
  Check, 
  X, 
  Filter, 
  Key,
  Database,
  FileSpreadsheet,
  Upload,
  Download,
  Clipboard
} from 'lucide-react';
import { db } from '../lib/db';
import { User } from '../types';

interface UserManagementProps {
  initialSubTab?: 'guru' | 'siswa';
}

export default function UserManagement({ initialSubTab = 'guru' }: UserManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'guru' | 'siswa'>(initialSubTab);
  
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);
  const [users, setUsers] = useState<User[]>([]);
  
  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedJurusan, setSelectedJurusan] = useState<string>('all');

  // Form states (Add & Edit)
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [currentUserData, setCurrentUserData] = useState<Partial<User>>({
    nip_or_nis: '',
    name: '',
    role: 'guru',
    password: '',
    agama: '',
    jurusan: '',
    kelas: '',
    rombel: ''
  });

  // Load and refresh user list
  const refreshUsers = () => {
    setUsers(db.getUsers());
  };

  // Import Massal States & Helper
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [parsedImportData, setParsedImportData] = useState<any[]>([]);
  const [importFeedback, setImportFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const parseRawImport = (text: string, mode: 'guru' | 'siswa') => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return [];

    const results: any[] = [];
    lines.forEach((line, index) => {
      let cols: string[] = [];
      if (line.includes('\t')) {
        cols = line.split('\t');
      } else if (line.includes(';')) {
        cols = line.split(';');
      } else {
        cols = line.split(',');
      }

      cols = cols.map(c => {
        let s = c.trim();
        if (s.startsWith('"') && s.endsWith('"')) s = s.substring(1, s.length - 1);
        if (s.startsWith("'") && s.endsWith("'")) s = s.substring(1, s.length - 1);
        return s;
      });

      const firstColLower = cols[0]?.toLowerCase() || '';
      const secondColLower = cols[1]?.toLowerCase() || '';
      if (index === 0 && (
        firstColLower.includes('nip') || 
        firstColLower.includes('nis') || 
        firstColLower.includes('no') || 
        secondColLower.includes('nama') ||
        secondColLower.includes('lengkap')
      )) {
        return;
      }

      if (mode === 'guru') {
        const nip = cols[0] || '';
        const name = cols[1] || '';
        const password = cols[2] || 'password123';
        if (nip && name) {
          results.push({
            id: 'usr-' + Math.random().toString(36).substring(2, 11),
            nip_or_nis: nip,
            name: name,
            role: 'guru',
            password: password
          });
        }
      } else {
        let nis = '';
        let name = '';
        let agama = 'Islam';
        let jurusan = 'ATP';
        let kelasRaw = 'XII';
        let password = 'password123';

        if (cols.length >= 7) {
          // New format: No, NISN, Nama, Agama, Jurusan, Kelas, Password
          nis = cols[1] || '';
          name = cols[2] || '';
          agama = cols[3] || 'Islam';
          jurusan = cols[4] || 'ATP';
          kelasRaw = cols[5] || 'XII';
          password = cols[6] || 'password123';
        } else {
          // Fallback legacy format
          nis = cols[0] || '';
          name = cols[1] || '';
          kelasRaw = cols[2] || 'XII';
          jurusan = cols[3] || 'ATP';
          agama = cols[5] || 'Islam';
          password = cols[6] || 'password123';
        }

        let kelas = 'XII';
        let rombel = 'ATP';

        if (kelasRaw.includes('-')) {
          const parts = kelasRaw.split('-').map(p => p.trim());
          kelas = parts[0] || 'XII';
          rombel = parts[1] || 'ATP';
        } else if (kelasRaw.includes(' ')) {
          const parts = kelasRaw.split(' ').map(p => p.trim()).filter(Boolean);
          kelas = parts[0] || 'XII';
          rombel = parts.slice(1).join(' ') || 'ATP';
        } else {
          kelas = kelasRaw;
          rombel = jurusan;
        }

        if (nis && name) {
          results.push({
            id: 'usr-' + Math.random().toString(36).substring(2, 11),
            nip_or_nis: nis,
            name: name,
            role: 'siswa',
            kelas,
            jurusan,
            rombel,
            agama,
            password
          });
        }
      }
    });

    return results;
  };

  const handleImportTextChange = (text: string) => {
    setImportText(text);
    const parsed = parseRawImport(text, activeSubTab);
    setParsedImportData(parsed);
  };

  const handleDownloadTemplate = () => {
    let csvContent = "";
    let fileName = "";
    
    if (activeSubTab === 'guru') {
      csvContent = "NIP,Nama Lengkap,Sandi Akses\n" +
                   "198005122005011002,Drs. Budi Santoso M.Pd.,password123\n" +
                   "198503202010022001,Rina Wijayanti S.Pd.,password123\n" +
                   "199201152018012003,Andi Hermawan S.Kom.,admincbt1";
      fileName = "templat_impor_guru.csv";
    } else {
      csvContent = "No,NISN,Nama,Agama,Jurusan,Kelas,Password\n" +
                   "1,21220101,Ahmad Fauzi,Islam,ATP,XII - ATP,password123\n" +
                   "2,21220102,Jessica Clara,Kristen,RPL,XII - RPL 1,password111\n" +
                   "3,21220103,I Dewa Gede,Hindu,AKL,XII - AKL,passcbt99";
      fileName = "templat_impor_siswa.csv";
    }

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setImportText(text);
      const parsed = parseRawImport(text, activeSubTab);
      setParsedImportData(parsed);
      setImportFeedback({
        type: 'success',
        msg: `Berhasil memuat berkas! Terdeteksi ${parsed.length} data siap impor.`
      });
    };
    reader.readAsText(file);
  };

  const handleSaveImport = () => {
    if (parsedImportData.length === 0) {
      setImportFeedback({ type: 'error', msg: 'Tidak ada baris data valid yang terdeteksi.' });
      return;
    }

    const currentUsers = db.getUsers();
    let importedCount = 0;
    let duplicateCount = 0;

    parsedImportData.forEach(item => {
      const isDuplicate = currentUsers.some(u => u.nip_or_nis === item.nip_or_nis);
      if (isDuplicate) {
        duplicateCount++;
      } else {
        db.addUser(item);
        importedCount++;
      }
    });

    setImportFeedback({
      type: 'success',
      msg: `Selesai! Berhasil mengimpor ${importedCount} data. (${duplicateCount} data dilewati karena sudah terdaftar)`
    });

    setTimeout(() => {
      setShowImportModal(false);
      setImportFeedback(null);
      setImportText('');
      setParsedImportData([]);
      refreshUsers();
    }, 2500);
  };

  useEffect(() => {
    refreshUsers();
  }, []);

  const handleOpenAddModal = (role: 'guru' | 'siswa') => {
    setIsEditMode(false);
    setCurrentUserData({
      nip_or_nis: '',
      name: '',
      role: role,
      password: 'password123', // default starting pass
      agama: role === 'siswa' ? 'Islam' : '',
      jurusan: role === 'siswa' ? 'ATP' : '',
      kelas: role === 'siswa' ? 'XII' : '',
      rombel: role === 'siswa' ? 'ATP' : ''
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (user: User) => {
    setIsEditMode(true);
    setCurrentUserData({ ...user });
    setShowModal(true);
  };

  const handleDeleteUser = (user: User) => {
    setUserToDelete(user);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserData.nip_or_nis || !currentUserData.name) {
      alert('NIP/NUPTK/NISN dan Nama Lengkap wajib diisi!');
      return;
    }

    if (isEditMode && currentUserData.id) {
      db.updateUser(currentUserData.id, currentUserData);
    } else {
      // Check duplicate
      const duplicate = users.some(u => u.nip_or_nis === currentUserData.nip_or_nis);
      if (duplicate) {
        alert('NIP/NUPTK/NISN sudah terdaftar dalam sistem!');
        return;
      }
      db.addUser({
        ...currentUserData,
        role: currentUserData.role || 'siswa',
      } as User);
    }

    setShowModal(false);
    refreshUsers();
  };

  // Filter Lists
  const listGuru = users.filter(u => u.role === 'guru' || u.role === 'admin');
  const listSiswa = users.filter(u => u.role === 'siswa');

  // Filter items match query
  const filteredGuru = listGuru.filter(item => {
    const query = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(query) ||
      item.nip_or_nis.toLowerCase().includes(query)
    );
  });

  const filteredSiswa = listSiswa.filter(item => {
    const query = searchQuery.toLowerCase();
    const matchQuery = item.name.toLowerCase().includes(query) || item.nip_or_nis.toLowerCase().includes(query) || (item.rombel?.toLowerCase().includes(query) ?? false);
    const matchClass = selectedClass === 'all' || item.kelas === selectedClass;
    const matchJurusan = selectedJurusan === 'all' || item.jurusan === selectedJurusan;
    return matchQuery && matchClass && matchJurusan;
  });

  // Unique lists for metadata filter dropdowns
  const availableClasses = Array.from(new Set(listSiswa.map(s => s.kelas).filter(Boolean))) as string[];
  const availableJurusans = Array.from(new Set(listSiswa.map(s => s.jurusan).filter(Boolean))) as string[];

  return (
    <div className="space-y-6">
      {/* Tab Banner */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-sm">
        <div className="flex bg-slate-50 dark:bg-[#1a1a26] p-1 rounded-lg w-full sm:w-auto">
          <button 
            onClick={() => { setActiveSubTab('guru'); setSearchQuery(''); }}
            className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'guru' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Guru
          </button>
          <button 
            onClick={() => { setActiveSubTab('siswa'); setSearchQuery(''); }}
            className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'siswa' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Murid
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button
            onClick={handleDownloadTemplate}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
            title="Download Template Excel/CSV"
          >
            <Download size={16} />
            <span>Unduh</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
          >
            <FileSpreadsheet size={16} />
            <span>Impor</span>
          </button>

          <button
            onClick={() => handleOpenAddModal(activeSubTab)}
            className="w-full sm:w-auto bg-[#696cff] hover:bg-[#5f61e6] text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
          >
            <Plus size={16} />
            <span>Tambah {activeSubTab === 'guru' ? 'Guru' : 'Siswa'}</span>
          </button>
        </div>
      </div>

      {/* Main Table Card Area */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        
        {/* Filters Panel */}
        <div className="flex flex-col md:flex-row justify-between gap-3">
          <div className="flex-1 max-w-md relative">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input 
              type="text" 
              placeholder={`Cari nama, ${activeSubTab === 'guru' ? 'NIP/NUPTK' : 'NISN / Rombel'}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#696cff]"
            />
          </div>

          {activeSubTab === 'siswa' && (
            <div className="flex flex-wrap gap-2">
              {/* Kelas Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs">
                <span className="text-slate-400">Kelas:</span>
                <select 
                  value={selectedClass} 
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="bg-transparent border-none text-slate-700 dark:text-slate-250 font-semibold focus:outline-none text-[11px]"
                >
                  <option value="all">Semua</option>
                  {availableClasses.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* Jurusan Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs">
                <span className="text-slate-400">Jurusan:</span>
                <select 
                  value={selectedJurusan} 
                  onChange={(e) => setSelectedJurusan(e.target.value)}
                  className="bg-transparent border-none text-slate-700 dark:text-slate-250 font-semibold focus:outline-none text-[11px]"
                >
                  <option value="all">Semua</option>
                  {availableJurusans.map(j => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* User table lists */}
        <div className="overflow-x-auto rounded-lg">
          {activeSubTab === 'guru' ? (
            /* TEACHER LIST TABLE */
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-150 dark:border-slate-700 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NIP/NUPTK</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Hak Akses (Role)</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredGuru.length > 0 ? (
                  filteredGuru.map((user, idx) => (
                    <tr key={user.id} className="hover:bg-[#e7e7ff]/10 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono font-bold tracking-tight text-slate-800 dark:text-slate-200">
                        {user.nip_or_nis}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {user.name}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 text-[10px] font-bold rounded-full ${
                          user.role === 'admin' 
                            ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/20 dark:text-purple-400' 
                            : 'bg-indigo-50 text-[#696cff] dark:bg-indigo-950/20 dark:text-indigo-400'
                        }`}>
                          {user.role === 'admin' ? 'SYSTEM ADMIN' : 'GURU PENGAJAR'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEditModal(user)}
                            className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg"
                            title="Edit Data Guru"
                          >
                            <Edit size={14} />
                          </button>
                          {user.nip_or_nis !== 'admin' && (
                            <button
                              onClick={() => handleDeleteUser(user)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg"
                              title="Hapus Guru"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Tidak ada data guru yang memenuhi kriteria pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            /* STUDENT LIST TABLE */
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-150 dark:border-slate-700 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NISN</th>
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Agama</th>
                  <th className="py-3 px-4">Jurusan</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Password</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {filteredSiswa.length > 0 ? (
                  filteredSiswa.map((siswa, idx) => (
                    <tr key={siswa.id} className="hover:bg-[#e7e7ff]/5 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono font-bold tracking-tight text-slate-800 dark:text-slate-200">
                        {siswa.nip_or_nis}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#696cff]">
                        {siswa.name}
                      </td>
                      <td className="py-3 px-4">{siswa.agama || 'Islam'}</td>
                      <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                        {siswa.jurusan || 'ATP'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded font-bold text-[10px]">
                          {siswa.kelas} - {siswa.rombel}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-500 dark:text-slate-400">
                        {siswa.password || 'password123'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEditModal(siswa)}
                            className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg"
                            title="Edit Data Siswa"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(siswa)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg"
                            title="Hapus Siswa"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Tidak ada data siswa yang memenuhi kriteria pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* CRUD DIALOG MODAL (Lightweight HTML-CSS dynamic overlay) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl max-w-md w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="bg-[#696cff] p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">
                {isEditMode ? 'Edit Data Pengguna' : `Register ${currentUserData.role === 'guru' ? 'Guru' : 'Siswa'} Baru`}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSaveUser} className="p-5 space-y-4 text-xs">
              
              {/* NIP / NIS input label */}
              <div>
                <label className="block text-slate-500 font-bold mb-1 uppercase tracking-wide">
                  {currentUserData.role === 'guru' ? 'NIP/NUPTK' : 'Nomor Induk Siswa Nasional (NISN)'}
                </label>
                <input 
                  type="text" 
                  required
                  value={currentUserData.nip_or_nis || ''}
                  disabled={isEditMode}
                  placeholder={currentUserData.role === 'guru' ? 'Contoh: 198005122005...' : 'Contoh: 21220101'}
                  onChange={(e) => setCurrentUserData({ ...currentUserData, nip_or_nis: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2.5 focus:outline-none focus:border-[#696cff]"
                />
              </div>

              {/* Name field */}
              <div>
                <label className="block text-slate-500 font-bold mb-1 uppercase tracking-wide">Nama Lengkap</label>
                <input 
                  type="text" 
                  required
                  value={currentUserData.name || ''}
                  placeholder="Contoh: Rina Wijayanti, S.Pd."
                  onChange={(e) => setCurrentUserData({ ...currentUserData, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2.5 focus:outline-none focus:border-[#696cff]"
                />
              </div>

              {/* Student fields logic */}
              {currentUserData.role === 'siswa' && (
                <div className="grid grid-cols-2 gap-3 pb-2">
                  <div>
                    <label className="block text-slate-500 font-bold mb-1 uppercase">Agama</label>
                    <select 
                      value={currentUserData.agama || 'Islam'}
                      onChange={(e) => setCurrentUserData({ ...currentUserData, agama: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2 focus:outline-none focus:border-[#696cff]"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Khonghucu">Khonghucu</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-bold mb-1 uppercase">Jurusan</label>
                    <select 
                      value={currentUserData.jurusan || 'ATP'}
                      onChange={(e) => setCurrentUserData({ ...currentUserData, jurusan: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2 focus:outline-none focus:border-[#696cff]"
                    >
                      <option value="ATP">ATP</option>
                      <option value="RPL">RPL</option>
                      <option value="AKL">AKL</option>
                      <option value="TSM">TSM</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-bold mb-1 uppercase">Kelas</label>
                    <select 
                      value={currentUserData.kelas || 'XII'}
                      onChange={(e) => setCurrentUserData({ ...currentUserData, kelas: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2 focus:outline-none focus:border-[#696cff]"
                    >
                      <option value="X">Kelas X</option>
                      <option value="XI">Kelas XI</option>
                      <option value="XII">Kelas XII</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-bold mb-1 uppercase">Rombel</label>
                    <select 
                      value={currentUserData.rombel || 'ATP'}
                      onChange={(e) => setCurrentUserData({ ...currentUserData, rombel: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2 focus:outline-none focus:border-[#696cff]"
                    >
                      <option value="AKL">AKL</option>
                      <option value="ATP">ATP</option>
                      <option value="RPL 1">RPL 1</option>
                      <option value="RPL 2">RPL 2</option>
                      <option value="TSM 1">TSM 1</option>
                      <option value="TSM 2">TSM 2</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Password field */}
              <div>
                <label className="block text-slate-500 font-bold mb-1 uppercase tracking-wide">
                  Password
                </label>
                <input 
                  type="text" 
                  required
                  value={currentUserData.password || ''}
                  placeholder="Set password login siswa/guru"
                  onChange={(e) => setCurrentUserData({ ...currentUserData, password: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              {/* Action operations buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-bold rounded-lg transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold rounded-lg transition-all"
                >
                  {isEditMode ? 'Simpan Perubahan' : 'Daftarkan Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXCEL / CSV INTERACTIVE MASS IMPORT DIALOG MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl max-w-2xl w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200 my-8">
            {/* Header */}
            <div className="bg-emerald-600 p-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} />
                <h3 className="font-extrabold text-xs sm:text-sm uppercase tracking-wider">
                  Sistem Impor Masal Excel / CSV — Kategori: {activeSubTab === 'guru' ? 'Guru & Staff' : 'Siswa/i Murid'}
                </h3>
              </div>
              <button 
                onClick={() => {
                  setShowImportModal(false);
                  setImportText('');
                  setParsedImportData([]);
                  setImportFeedback(null);
                }}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body Container */}
            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">

              {/* Download Template Alert Banner */}
              <div className="bg-[#696cff]/10 dark:bg-[#696cff]/5 border border-[#696cff]/20 p-3.5 rounded-xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="space-y-0.5">
                  <p className="font-bold text-slate-800 dark:text-white text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                    <Download size={14} className="text-blue-500" />
                    Belum Punya Pola Kolom Excel?
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                    Unduh file template CSV siap pakai yang bisa langsung dibuka dan diedit oleh Microsoft Excel atau spreadsheet lainnya.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-[10px] rounded-lg shadow-sm cursor-pointer transition-all flex items-center gap-1.5 shrink-0 uppercase tracking-wider"
                >
                  <Download size={13} />
                  <span>Unduh</span>
                </button>
              </div>
              
              {/* Step Info Tabs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Method A: File Upload */}
                <div className="border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5 uppercase text-[10px]">
                    <Upload size={14} className="text-emerald-500" />
                    Metode A: Upload Berkas CSV / Text
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Ekspor data Anda dari Excel ke format <b>CSV (Comma Delimited)</b> atau berkas teks tab-separated (.txt), lalu unggah berkasnya di bawah ini:
                  </p>
                  
                  <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 rounded-lg p-4 transition-colors flex flex-col items-center justify-center cursor-pointer text-center group">
                    <input 
                      type="file" 
                      accept=".csv,.txt"
                      onChange={handleFileUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer" 
                    />
                    <FileSpreadsheet size={24} className="text-slate-350 group-hover:text-emerald-500 transition-colors mb-1.5" />
                    <span className="font-semibold text-[10px] text-slate-600 dark:text-zinc-300">Pilih Berkas CSV / Teks</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">Mendukung pemisah koma, titik koma, atau Tab</span>
                  </div>
                </div>

                {/* Method B: Copy Paste Excel */}
                <div className="border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 rounded-xl p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5 uppercase text-[10px]">
                      <Clipboard size={14} className="text-blue-500" />
                      Metode B: Tempel (Paste) Sel Excel
                    </h4>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Cara tercepat! Salin (Copy) tabel langsung dari <b>Microsoft Excel</b> atau <b>Google Sheets</b>, lalu tempel (Paste) di area teks besar di bawah ini.
                    </p>
                  </div>

                  <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg p-2.5 font-bold text-[9px] leading-relaxed">
                    Sistem mendeteksi pemisah kolom secara otomatis (Tab dari Excel, Koma, atau Titik Koma).
                  </div>
                </div>

              </div>

              {/* Format Columns Guide */}
              <div className="bg-slate-50 dark:bg-slate-850 border dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center border-b pb-2 dark:border-slate-800">
                  <span className="font-bold text-slate-800 dark:text-white uppercase text-[10px] tracking-widest">Aturan Struktur Kolom Data</span>
                  <span className="px-2 py-0.5 bg-emerald-500 text-white font-extrabold rounded text-[9px] tracking-wide uppercase">Dianjurkan</span>
                </div>
                
                {activeSubTab === 'guru' ? (
                  <div className="space-y-1 text-[11px]">
                    <p className="font-semibold text-slate-550 dark:text-slate-350">
                      Format kolom (Satu baris untuk satu Guru):
                    </p>
                    <code className="block bg-slate-900 text-slate-100 p-2 rounded-lg font-mono text-[10px] select-all">
                      NIP/NUPTK [tab] Nama Lengkap [tab] Sandi Akses (opsional)
                    </code>
                    <p className="text-[10px] text-slate-400 leading-normal pt-1">
                      *Jika Sandi Akses kosong, otomatis diset ke <b>password123</b>. NIP/NUPTK harus unik.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 text-[11px]">
                    <p className="font-semibold text-slate-550 dark:text-slate-350">
                      Struktur Pola Kolom Excel (Satu baris untuk satu Siswa):
                    </p>
                    
                    {/* Visual Excel/Spreadsheet Grid Representation */}
                    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-900 select-none">
                      {/* Column Letters header row */}
                      <div className="grid grid-cols-[30px_1fr_1.5fr_1.5fr_1.2fr_1.2fr_1.5fr_1.5fr] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono text-[9px] text-center border-b border-slate-200 dark:border-slate-700">
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1"></div>
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1 font-bold">A</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1 font-bold">B</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1 font-bold">C</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1 font-bold">D</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1 font-bold">E</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 py-1 font-bold">F</div>
                        <div className="py-1 font-bold">G</div>
                      </div>
                      {/* Column Headers (Row 1) */}
                      <div className="grid grid-cols-[30px_1fr_1.5fr_1.5fr_1.2fr_1.2fr_1.5fr_1.5fr] dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700 items-center bg-slate-50 dark:bg-slate-850">
                        <div className="bg-slate-100 dark:bg-slate-800 text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center text-[9px] py-1.5 font-mono">1</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">No</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">NISN</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">Nama</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">Agama</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">Jurusan</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">Kelas</div>
                        <div className="px-2 py-1.5 text-slate-800 dark:text-slate-100 font-bold overflow-hidden text-ellipsis">Password</div>
                      </div>
                      {/* Row 2 (Data 1) */}
                      <div className="grid grid-cols-[30px_1fr_1.5fr_1.5fr_1.2fr_1.2fr_1.5fr_1.5fr] text-slate-600 dark:text-slate-400 border-b border-slate-150 dark:border-slate-800 items-center text-[10px]">
                        <div className="bg-slate-100 dark:bg-slate-800 text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center text-[9px] py-1.5 font-mono">2</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">1</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 font-mono overflow-hidden text-ellipsis">21220101</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 font-medium overflow-hidden text-ellipsis text-slate-800 dark:text-slate-200">Ahmad Fauzi</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">Islam</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">ATP</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">XII - ATP</div>
                        <div className="px-2 py-1.5 font-mono overflow-hidden text-ellipsis">password123</div>
                      </div>
                      {/* Row 3 (Data 2) */}
                      <div className="grid grid-cols-[30px_1fr_1.5fr_1.5fr_1.2fr_1.2fr_1.5fr_1.5fr] text-slate-600 dark:text-slate-400 items-center text-[10px]">
                        <div className="bg-slate-100 dark:bg-slate-800 text-slate-400 border-r border-slate-200 dark:border-slate-700 text-center text-[9px] py-1.5 font-mono">3</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">2</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 font-mono overflow-hidden text-ellipsis">21220102</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 font-medium overflow-hidden text-ellipsis text-slate-800 dark:text-slate-200">Jessica Clara</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">Kristen</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">RPL</div>
                        <div className="border-r border-slate-200 dark:border-slate-700 px-2 py-1.5 overflow-hidden text-ellipsis">XII - RPL 1</div>
                        <div className="px-2 py-1.5 font-mono overflow-hidden text-ellipsis">password111</div>
                      </div>
                    </div>

                    <div className="bg-[#696cff]/5 p-2 rounded-lg text-[10px] text-slate-500 dark:text-slate-450 leading-normal border border-[#696cff]/10">
                      <p className="font-bold text-[#696cff] dark:text-indigo-400 mb-0.5">💡 Catatan Pengisian Kolom Kelas &amp; Rombel:</p>
                      Sistem akan memecah <b>Kelas</b> otomatis menjadi tingkat kelas (contoh: XII) dan rombongan belajar (contoh: RPL 1 dari "XII - RPL 1", atau ATP dari "XII - ATP"). Pastikan format kelas menggunakan penulisan tanda hubung (-) atau spasi, contoh: <b>XII - RPL 1</b>, <b>XII - RPL 2</b>, <b>XII - AKL</b>, <b>XII - ATP</b>, <b>XII - TSM 1</b>, atau <b>XII - TSM 2</b>.
                    </div>
                  </div>
                )}
              </div>

              {/* Text Area Input */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-400 uppercase tracking-widest text-[10px] block">
                  Tempel Data / Pratinjau Teks Mentah (Raw Text)
                </label>
                <textarea
                  rows={5}
                  value={importText}
                  onChange={(e) => handleImportTextChange(e.target.value)}
                  placeholder={
                    activeSubTab === 'guru'
                      ? "Salin kolom dari Excel lalu paste di sini...\nContoh:\n198005122005011002\tDrs. Budi Santoso, M.Pd.\tpassword123\n198503202010022001\tRina Wijayanti, S.Pd.\tpassword123"
                      : "Salin kolom dari Excel lalu paste di sini...\nContoh:\n1\t21220101\tAhmad Fauzi\tIslam\tATP\tXII - ATP\tpassword123\n2\t21220102\tJessica Clara\tKristen\tRPL\tXII - RPL 1\tpassword111"
                  }
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-lg font-mono text-[10px] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Data Import Preview Listing */}
              {parsedImportData.length > 0 && (
                <div className="space-y-2 border border-slate-100 dark:border-slate-800 rounded-xl p-4 bg-emerald-500/5">
                  <div className="flex justify-between items-center pb-2 border-b dark:border-slate-800">
                    <span className="font-extrabold text-[#696cff] dark:text-indigo-400 text-[10px] uppercase tracking-wider">
                      Pratinjau Data Terbaca ({parsedImportData.length} baris terdeteksi)
                    </span>
                    <span className="text-[10px] text-slate-400">Menampilkan hingga 5 baris pertama</span>
                  </div>

                  <div className="overflow-x-auto rounded-lg">
                    <table className="w-full text-left border-collapse text-[10px]">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-zinc-300 border-b dark:border-slate-700 uppercase font-bold">
                          <th className="p-2">No</th>
                          <th className="p-2">{activeSubTab === 'guru' ? 'NIP/NUPTK' : 'NISN'}</th>
                          <th className="p-2">Nama Lengkap</th>
                          {activeSubTab === 'siswa' && (
                            <>
                              <th className="p-2">Kelas</th>
                              <th className="p-2">Rombel</th>
                              <th className="p-2">Agama</th>
                            </>
                          )}
                          <th className="p-2">Password</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-350">
                        {parsedImportData.slice(0, 5).map((row, index) => (
                          <tr key={index}>
                            <td className="p-2 text-slate-400">{index + 1}</td>
                            <td className="p-2 font-mono font-bold">{row.nip_or_nis}</td>
                            <td className="p-2 font-semibold text-slate-800 dark:text-white">{row.name}</td>
                            {activeSubTab === 'siswa' && (
                              <>
                                <td className="p-2">{row.kelas}</td>
                                <td className="p-2">{row.rombel}</td>
                                <td className="p-2">{row.agama}</td>
                              </>
                            )}
                            <td className="p-2 font-mono text-slate-400">{row.password}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Feedback State Display */}
              {importFeedback && (
                <div className={`p-3 rounded-lg font-bold text-[10px] leading-relaxed text-center ${
                  importFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : 'bg-rose-50 text-rose-500 dark:bg-rose-950/20'
                }`}>
                  {importFeedback.msg}
                </div>
              )}

              {/* Footer Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportModal(false);
                    setImportText('');
                    setParsedImportData([]);
                    setImportFeedback(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-350 font-bold rounded-lg transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveImport}
                  disabled={parsedImportData.length === 0}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <Check size={14} />
                  Simpan &amp; Impor Sekarang
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {userToDelete && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl max-w-sm w-full overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="bg-rose-600 p-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">Konfirmasi Hapus Pengguna</h3>
              <button 
                onClick={() => setUserToDelete(null)}
                className="text-white/80 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                Apakah Anda benar-benar yakin ingin menghapus pengguna <strong className="text-slate-800 dark:text-white">{userToDelete.name}</strong> ({userToDelete.role === 'siswa' ? 'Siswa' : 'Guru'}) dengan nomor induk <strong className="font-mono">{userToDelete.nip_or_nis}</strong>?
              </p>
              <p className="text-[10px] text-rose-500 font-bold bg-rose-50 dark:bg-rose-950/20 p-2.5 rounded-lg">
                Peringatan: Tindakan ini tidak dapat dibatalkan dan seluruh data login pengguna ini akan dihapus dari sistem secara permanen.
              </p>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-350 font-bold rounded-lg transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    db.deleteUser(userToDelete.id);
                    refreshUsers();
                    setUserToDelete(null);
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Trash2 size={14} />
                  Ya, Hapus Permanen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
