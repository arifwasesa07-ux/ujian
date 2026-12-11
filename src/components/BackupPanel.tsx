import React, { useState } from 'react';
import { 
  Database, 
  Download, 
  Upload, 
  Terminal, 
  Check, 
  Copy, 
  HelpCircle,
  FileCode,
  Globe,
  Settings,
  ServerCrash,
  RefreshCw,
  Wifi,
  WifiOff,
  Eye,
  EyeOff,
  Server
} from 'lucide-react';
import { db } from '../lib/db';
import { 
  getSupabaseConfig, 
  testSupabaseConnection, 
  resetSupabaseClient, 
  getSupabaseClient 
} from '../lib/supabaseClient';
import { pushToSupabase, pullFromSupabase } from '../lib/supabaseSync';
import {
  getMysqlConfig,
  saveMysqlConfig,
  clearMysqlConfig,
  testMysqlConnection,
  pushToMysql,
  pullFromMysql,
  generateXamppApiPhp,
  generateApacheHtaccess,
  MysqlGeneratorConfig
} from '../lib/mysqlSync';

export default function BackupPanel() {
  const [copied, setCopied] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'idle' | 'success' | 'error'; msg: string }>({ type: 'idle', msg: '' });

  // Supabase states
  const config = getSupabaseConfig();
  const [supabaseUrl, setSupabaseUrl] = useState(config.url);
  const [supabaseKey, setSupabaseKey] = useState(config.key);
  const [showSupabaseKey, setShowSupabaseKey] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success?: boolean; msg: string } | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{ success?: boolean; msg: string; details?: any } | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Get raw SQL
  const sqlSchema = db.getSqlSchema();

  // XAMPP MySQL & Apache states
  const mysqlInit = getMysqlConfig();
  const [mysqlApiUrl, setMysqlApiUrl] = useState(mysqlInit.apiUrl);
  const [mysqlGen, setMysqlGen] = useState<MysqlGeneratorConfig>(mysqlInit.generator);
  const [mysqlTestStatus, setMysqlTestStatus] = useState<{ success?: boolean; msg: string; details?: any } | null>(null);
  const [testingMysql, setTestingMysql] = useState(false);
  const [mysqlSyncStatus, setMysqlSyncStatus] = useState<{ success?: boolean; msg: string; details?: any } | null>(null);
  const [syncingMysql, setSyncingMysql] = useState(false);
  const [confirmMysqlPull, setConfirmMysqlPull] = useState(false);
  const [copiedMysqlSql, setCopiedMysqlSql] = useState(false);
  const [copiedPhpBridge, setCopiedPhpBridge] = useState(false);
  const [xamppCodeTab, setXamppCodeTab] = useState<'sql' | 'php' | 'htaccess'>('sql');

  const mysqlSchemaSql = db.getMysqlSchema(mysqlGen.dbName);
  const generatedPhpCode = generateXamppApiPhp(mysqlGen);
  const generatedHtaccessCode = generateApacheHtaccess(mysqlGen.folderName);

  const [copiedDrop, setCopiedDrop] = useState(false);
  const [copiedPatch, setCopiedPatch] = useState(false);
  const [copiedConstraint, setCopiedConstraint] = useState(false);

  const handleCopyDropSql = () => {
    const dropSql = `DROP TABLE IF EXISTS public.exam_results CASCADE;
DROP TABLE IF EXISTS public.answers CASCADE;
DROP TABLE IF EXISTS public.exam_attempts CASCADE;
DROP TABLE IF EXISTS public.exam_questions CASCADE;
DROP TABLE IF EXISTS public.questions CASCADE;
DROP TABLE IF EXISTS public.exams CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.subjects CASCADE;`;
    navigator.clipboard.writeText(dropSql);
    setCopiedDrop(true);
    setTimeout(() => setCopiedDrop(false), 2000);
  };

  const handleCopyPatchSql = () => {
    const patchSql = `ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS option_e TEXT DEFAULT '-';
NOTIFY pgrst, 'reload schema';`;
    navigator.clipboard.writeText(patchSql);
    setCopiedPatch(true);
    setTimeout(() => setCopiedPatch(false), 2000);
  };

  const handleCopyConstraintSql = () => {
    const constraintSql = `ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_correct_option_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_correct_option_check CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E'));
NOTIFY pgrst, 'reload schema';`;
    navigator.clipboard.writeText(constraintSql);
    setCopiedConstraint(true);
    setTimeout(() => setCopiedConstraint(false), 2000);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveSupabaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('ujian_supabase_url', supabaseUrl.trim());
    localStorage.setItem('ujian_supabase_anon_key', supabaseKey.trim());
    resetSupabaseClient();
    setTestStatus({ success: true, msg: 'Kredensial Supabase berhasil disimpan secara lokal!' });
    setTimeout(() => setTestStatus(null), 3000);
  };

  const handleClearSupabaseConfig = () => {
    localStorage.removeItem('ujian_supabase_url');
    localStorage.removeItem('ujian_supabase_anon_key');
    setSupabaseUrl('');
    setSupabaseKey('');
    resetSupabaseClient();
    setTestStatus({ success: false, msg: 'Konfigurasi lokal dibersihkan. Server akan menggunakan berkas default .env jika tersedia.' });
    setTimeout(() => setTestStatus(null), 3000);
  };

  const handleTestConnection = async () => {
    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      setTestStatus({ success: false, msg: 'Harap masukkan URL Proyek Supabase dan Kunci Anonim (Anon Key)!' });
      return;
    }
    setTestingConnection(true);
    setTestStatus(null);
    const result = await testSupabaseConnection(supabaseUrl.trim(), supabaseKey.trim());
    setTestStatus({ success: result.success, msg: result.message });
    setTestingConnection(false);
  };

  const handlePushData = async () => {
    const client = getSupabaseClient();
    if (!client) {
      setSyncStatus({ success: false, msg: 'Gagal menginisialisasi tautan Supabase. Periksa kembali kredensial Anda.' });
      return;
    }
    setSyncing(true);
    setSyncStatus(null);
    const res = await pushToSupabase();
    setSyncStatus({ success: res.success, msg: res.message, details: res.details });
    setSyncing(false);
  };

  const handlePullData = async () => {
    const client = getSupabaseClient();
    if (!client) {
      setSyncStatus({ success: false, msg: 'Gagal menginisialisasi tautan Supabase. Periksa kembali kredensial Anda.' });
      return;
    }
    const confirmPull = window.confirm('Peringatan: Menarik data dari cloud akan menimpa seluruh database local storage offline Anda. Lanjutkan?');
    if (!confirmPull) return;

    setSyncing(true);
    setSyncStatus(null);
    const res = await pullFromSupabase();
    setSyncStatus({ success: res.success, msg: res.message, details: res.details });
    setSyncing(false);
  };

  // Trigger JSON download

  const handleDownloadBackup = () => {
    const dataStr = db.exportBackup();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `Backup_Ujian_Sekolah_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Restore
  const handleImportBackup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jsonInput.trim()) {
      setImportStatus({ type: 'error', msg: 'Harap masukkan string backup JSON terlebih dahulu!' });
      return;
    }

    const success = db.importBackup(jsonInput.trim());
    if (success) {
      setImportStatus({ type: 'success', msg: 'Restorasi sistem berhasil! Silakan refresh browser untuk mengaplikasikan data cadangan baru.' });
      setJsonInput('');
    } else {
      setImportStatus({ type: 'error', msg: 'Format string JSON tidak valid atau ada data properti yang hilang!' });
    }
  };

  // XAMPP MySQL & Apache Handlers
  const triggerTextFileDownload = (filename: string, content: string, mimeType: string = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveMysqlConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveMysqlConfig(mysqlApiUrl, mysqlGen);
    setMysqlTestStatus({
      success: true,
      msg: 'Konfigurasi koneksi Apache & MySQL XAMPP berhasil disimpan!'
    });
    setTimeout(() => setMysqlTestStatus(null), 3500);
  };

  const handleClearMysqlConfig = () => {
    clearMysqlConfig();
    setMysqlApiUrl('');
    setMysqlTestStatus({
      success: false,
      msg: 'URL API XAMPP dibersihkan. Aplikasi berjalan pada mode penyimpanan lokal.'
    });
    setTimeout(() => setMysqlTestStatus(null), 3500);
  };

  const handleTestMysql = async () => {
    setTestingMysql(true);
    setMysqlTestStatus(null);
    const res = await testMysqlConnection(mysqlApiUrl);
    setMysqlTestStatus({ success: res.success, msg: res.message, details: res.details });
    setTestingMysql(false);
  };

  const handlePushMysql = async () => {
    saveMysqlConfig(mysqlApiUrl, mysqlGen);
    setSyncingMysql(true);
    setMysqlSyncStatus(null);
    const res = await pushToMysql();
    setMysqlSyncStatus({ success: res.success, msg: res.message, details: res.details });
    setSyncingMysql(false);
  };

  const handlePullMysql = async () => {
    saveMysqlConfig(mysqlApiUrl, mysqlGen);
    setConfirmMysqlPull(false);
    setSyncingMysql(true);
    setMysqlSyncStatus(null);
    const res = await pullFromMysql();
    setMysqlSyncStatus({ success: res.success, msg: res.message, details: res.details });
    setSyncingMysql(false);
  };

  const handleDownloadMysqlFullDump = () => {
    const dumpSql = db.exportMysqlDump(mysqlGen.dbName);
    const dbSafe = mysqlGen.dbName.replace(/[^a-zA-Z0-9_]/g, '') || 'db_ujian_sekolah';
    triggerTextFileDownload(`${dbSafe}_xampp_lengkap.sql`, dumpSql, 'application/sql;charset=utf-8');
  };

  const handleDownloadMysqlSchemaOnly = () => {
    const dbSafe = mysqlGen.dbName.replace(/[^a-zA-Z0-9_]/g, '') || 'db_ujian_sekolah';
    triggerTextFileDownload(`schema_${dbSafe}_kosong.sql`, mysqlSchemaSql, 'application/sql;charset=utf-8');
  };

  const handleDownloadApiPhp = () => {
    triggerTextFileDownload('api.php', generatedPhpCode, 'application/x-httpd-php;charset=utf-8');
  };

  const handleDownloadHtaccess = () => {
    triggerTextFileDownload('.htaccess', generatedHtaccessCode, 'text/plain;charset=utf-8');
  };

  const handleCopyMysqlCode = () => {
    const text = xamppCodeTab === 'sql'
      ? mysqlSchemaSql
      : xamppCodeTab === 'php'
        ? generatedPhpCode
        : generatedHtaccessCode;
    navigator.clipboard.writeText(text);
    if (xamppCodeTab === 'php') {
      setCopiedPhpBridge(true);
      setTimeout(() => setCopiedPhpBridge(false), 2000);
    } else {
      setCopiedMysqlSql(true);
      setTimeout(() => setCopiedMysqlSql(false), 2000);
    }
  };

  return (
    <div className="space-y-6 text-xs text-slate-700 dark:text-zinc-300">
      
      {/* Title */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
        <h3 className="font-bold text-slate-800 dark:text-white text-base">Update &amp; Cadangan Sistem (Backup)</h3>
        <p className="text-xs text-slate-400">Panel perbaikan server lokal, ekspor database XAMPP (Apache &amp; MySQL / phpMyAdmin), download cadangan JSON, serta manual instalasi aaPanel VPS dan Supabase.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PANEL A: SYSTEM BACKUP & RESTORE */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-850 dark:text-white text-sm border-b pb-2">📂 Ekspor &amp; Restorasi JSON Cadangan</h4>
          
          <div className="space-y-3 leading-relaxed">
            <p className="text-slate-550 dark:text-slate-400">
              Unduh cadangan seluruh data tabel (Siswa, Guru, Bank Soal, Agenda Ujian, dan Nilai) dalam file tunggal berformat **JSON**. File ini bisa Anda simpan di harddisk offline lalu direstorasi kapan saja.
            </p>
            
            <button
              onClick={handleDownloadBackup}
              className="bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-2.5 px-4 rounded-lg flex items-center gap-2 shadow-sm shadow-[#696cff]/20 cursor-pointer"
            >
              <Download size={15} />
              Unduh Cadangan Sistem Sekarang (.JSON)
            </button>
          </div>

          <form onSubmit={handleImportBackup} className="border-t pt-4 space-y-3">
            <h5 className="font-bold uppercase tracking-wider text-slate-405 text-[10px]">Unggah / Restore Cadangan</h5>
            <p className="text-slate-400 leading-tight">Tempelkan (Paste) teks backup JSON hasil unduhan Anda di form area bawah ini:</p>

            <textarea
              rows={4}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='Tempel skrip JSON disini: {"users": [...], "questions": [...]...}'
              className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border focus:outline-none focus:border-[#696cff] font-mono text-[10px]"
            />

            {importStatus.type !== 'idle' && (
              <div className={`p-3 rounded-lg font-bold text-[10px] ${
                importStatus.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
              }`}>
                {importStatus.msg}
              </div>
            )}

            <button
              type="submit"
              className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-slate-705 dark:text-zinc-200 font-bold px-3 py-2 rounded-lg flex items-center gap-1.5"
            >
              <Upload size={14} />
              Unggah / Restore Data JSON
            </button>
          </form>
        </div>


        {/* PANEL B: VPS AAPANEL INSTALLATION MANUAL */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-855 dark:text-white text-sm border-b pb-2">🌐 Panduan Deploy VPS aaPanel (Nginx)</h4>
          
          <div className="space-y-3 leading-relaxed">
            <p>Untuk meluncurkan modul web "Ujian Sekolah" ini di VPS Linux Anda (menggunakan kontrol panel aaPanel), lakukan langkah berikut:</p>
            
            <ol className="list-decimal list-inside space-y-1.5 font-medium text-slate-650 dark:text-slate-400">
              <li>
                Bangun berkas aset web dengan perintah cmd: <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded font-mono font-bold text-rose-500">npm run build</code>
              </li>
              <li>
                Buka kontrol panel **aaPanel**, masuk ke tab **Website &gt; Add Site**.
              </li>
              <li>
                Domain: masukkan domain ujian Anda (misalnya: <code className="font-mono text-[11px] underline">ujian.sekolah.sch.id</code>).
              </li>
              <li>
                Unggah isi folder hasil kompilasi <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded font-mono font-bold text-[#696cff]">dist/</code> Anda ke root folder web server aaPanel (biasanya di <code className="font-mono bg-slate-50 p-0.5 font-bold">/www/wwwroot/ujian...</code>).
              </li>
              <li>
                Setel file konfigurasi Nginx untuk menangani routing SPA (History Mode Router) agar tidak memicu error 404 ketika siswa merefresh halaman:
              </li>
            </ol>

            {/* Custom Code block */}
            <pre className="bg-slate-50 dark:bg-slate-850 p-3 rounded-lg text-[9px] font-mono text-[#696cff] border overflow-x-auto leading-tight">
{`location / {
    try_files $uri $uri/ /index.html;
    index index.html index.htm;
}`}
            </pre>
          </div>
        </div>

      </div>

      {/* PANEL C: SUPABASE LIVE REALTIME SYNCHRONIZER */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b pb-3 gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-1 px-2.5 rounded-md bg-emerald-500/10 text-emerald-500 font-extrabold flex items-center gap-1.5 text-[10px]">
                <Globe size={13} />
                <span>INTEGRASI SUPABASE CLOUD</span>
              </div>
              {getSupabaseClient() ? (
                <span className="flex items-center gap-1 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider">
                  <Wifi size={10} className="animate-pulse" /> Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider">
                  <WifiOff size={10} /> Local Mode
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">Sinkronisasikan seluruh records ujian Anda secara dua arah (pushed/pulled) dengan platform penyimpanan real-time Supabase Postgres.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
          {/* Form Credentials */}
          <div className="lg:col-span-2 space-y-4">
            <form onSubmit={handleSaveSupabaseConfig} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Supabase Project URL</label>
                <input
                  type="text"
                  placeholder="https://xyzcompany.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border focus:outline-none focus:border-[#696cff] font-mono text-[10px] text-slate-800 dark:text-zinc-250"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Supabase Anon Key (Kunci Pengunjung)</label>
                <div className="relative flex items-center bg-slate-50 dark:bg-slate-850 rounded-lg border focus-within:border-[#696cff]">
                  <input
                    type={showSupabaseKey ? "text" : "password"}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6..."
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    className="w-full bg-transparent p-2.5 pr-10 focus:outline-none font-mono text-[10px] text-slate-800 dark:text-zinc-250"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSupabaseKey(!showSupabaseKey)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none"
                    title={showSupabaseKey ? "Sembunyikan kunci" : "Tampilkan kunci"}
                  >
                    {showSupabaseKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  className="bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold px-3 py-2 rounded-lg cursor-pointer transition-colors"
                >
                  Simpan Kredensial
                </button>
                <button
                  type="button"
                  onClick={handleClearSupabaseConfig}
                  className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-slate-700 dark:text-zinc-200 font-bold px-3 py-2 rounded-lg cursor-pointer transition-colors"
                >
                  Bersihkan
                </button>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testingConnection}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {testingConnection ? <RefreshCw size={13} className="animate-spin" /> : null}
                  Test Ping Koneksi
                </button>
              </div>
            </form>

            {testStatus && (
              <div className={`p-3 rounded-lg font-bold text-[10px] leading-relaxed ${
                testStatus.success ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : 'bg-rose-50 text-rose-500 dark:bg-rose-950/20'
              }`}>
                {testStatus.msg}
              </div>
            )}
          </div>

          {/* Sync Actions & Manual */}
          <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-xl space-y-3 border dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-2">
              <h5 className="font-bold text-slate-800 dark:text-white text-xs">Eksekusi Sinkronisasi Sistem</h5>
              <p className="text-[10px] text-slate-400 leading-normal">
                Pastikan Anda telah menjalankan skrip SQL schema di konsol editor Supabase agar semua tabel tujuan terbentuk sebelum memulai transfer data.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={handlePushData}
                disabled={syncing}
                className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer disabled:opacity-50 transition-colors"
              >
                {syncing ? <RefreshCw size={12} className="animate-spin" /> : <Upload size={12} />}
                UPLOAD: Pindahkan Data Lokal &rarr; Cloud
              </button>

              <button
                onClick={handlePullData}
                disabled={syncing}
                className="w-full bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-850 dark:text-zinc-200 font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer disabled:opacity-50 transition-colors"
              >
                {syncing ? <RefreshCw size={12} className="animate-spin" /> : <Download size={12} />}
                DOWNLOAD: Ambil Seluruh Data Cloud ke Lokal
              </button>
            </div>

            {syncStatus && (
              <div className={`p-3 rounded-lg text-[10px] mt-2 space-y-1.5 ${
                syncStatus.success ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 text-center font-bold' : 'bg-rose-50 text-rose-500 dark:bg-rose-950/20 text-left'
              }`}>
                <div className={syncStatus.success ? '' : 'font-bold text-center'}>
                  {syncStatus.msg}
                </div>
                {!syncStatus.success && syncStatus.details && (
                  <div className="bg-white/50 dark:bg-black/25 p-2 rounded-md font-mono text-[9px] text-rose-600 dark:text-rose-400 break-words leading-relaxed border border-rose-100 dark:border-rose-900/30">
                    <p className="font-sans font-bold uppercase tracking-wider text-[8px] text-rose-500 mb-0.5">Detail Kesalahan Database Supabase:</p>
                    <p className="font-semibold">{syncStatus.details.message || JSON.stringify(syncStatus.details)}</p>
                    {syncStatus.details.hint && (
                      <p className="mt-0.5 text-slate-400 font-sans"><span className="font-bold text-rose-400">Petunjuk:</span> {syncStatus.details.hint}</p>
                    )}
                    {syncStatus.details.details && (
                      <p className="mt-0.5 text-slate-400"><span className="font-bold text-rose-400">Deskripsi:</span> {syncStatus.details.details}</p>
                    )}
                    {syncStatus.details.code && (
                      <p className="mt-0.5 text-slate-500 text-[8px]">Kode Error: PG-{syncStatus.details.code}</p>
                    )}
                  </div>
                )}
                {!syncStatus.success && syncStatus.details && (syncStatus.details.code === '22P02' || String(syncStatus.details.message || '').toLowerCase().includes('uuid')) && (
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 p-4 rounded-xl text-slate-700 dark:text-amber-200 mt-2.5 text-[11px] space-y-2.5 leading-relaxed shadow-sm">
                    <div className="font-bold text-amber-600 dark:text-amber-400 text-xs flex items-center gap-1.5">
                      <span>⚠️</span> SOLUSI MENGATASI ERROR TIPE DATA UUID (KODE: 22P02):
                    </div>
                    <p>
                      Kesalahan ini terjadi karena beberapa tabel (seperti <strong>subjects</strong>) di database Supabase Anda terbuat/memiliki kolom kunci utama dengan tipe data <code>id UUID</code>. Padahal, aplikasi ujian sekolah ini menggunakan format teks kustom (<code>VARCHAR(100)</code> seperti <em>"sbj-01"</em>, <em>"usr-admin"</em>, dll) untuk mendukung fungsionalitas offline secara penuh dan konsisten ganda.
                    </p>
                    <div className="space-y-1">
                      <p className="font-bold text-slate-800 dark:text-white">Langkah Mudah Penyelesaian (Hanya 1 Menit):</p>
                      <ol className="list-decimal pl-4.5 space-y-2 text-slate-600 dark:text-slate-300">
                        <li>
                          Buka Dashboard Console <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-[#696cff] hover:underline font-semibold">Supabase</a> proyek Anda.
                        </li>
                        <li>
                          Pilih menu <strong className="bg-[#696cff]/10 text-[#696cff] px-1 py-0.5 rounded text-[10px]">SQL Editor</strong> di bilah sisi sebelah kiri.
                        </li>
                        <li>
                          Buka kueri baru, lalu tempelkan kode DROP di bawah ini untuk membersihkan sisa tabel lama yang tidak kompatibel:
                          <div className="relative mt-1">
                            <pre className="p-2.5 bg-slate-100 dark:bg-black/40 rounded-lg font-mono text-[9px] text-slate-600 dark:text-slate-200 overflow-x-auto select-all leading-normal border border-slate-200/50 dark:border-slate-800/50">
{`DROP TABLE IF EXISTS public.exam_results CASCADE;
DROP TABLE IF EXISTS public.answers CASCADE;
DROP TABLE IF EXISTS public.exam_attempts CASCADE;
DROP TABLE IF EXISTS public.exam_questions CASCADE;
DROP TABLE IF EXISTS public.questions CASCADE;
DROP TABLE IF EXISTS public.exams CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.subjects CASCADE;`}
                            </pre>
                            <button
                              type="button"
                              onClick={handleCopyDropSql}
                              className="absolute top-1.5 right-1.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-[9px] flex items-center gap-1 transition-all"
                            >
                              {copiedDrop ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                              <span>{copiedDrop ? 'Tersalin!' : 'Salin DROP SQL'}</span>
                            </button>
                          </div>
                        </li>
                        <li>
                          Berikutnya, salin struktur skrip yang benar dengan mengeklik tombol <strong className="text-[#696cff]">Copy SQL Schema</strong> di bagian bawah halaman ini, tempelkan di SQL Editor Supabase tersebut, lalu klik <strong>Run</strong>.
                        </li>
                        <li>
                          Kembali ke aplikasi ini dan klik kembali tombol <strong className="text-[#696cff] underline">SINKRONISASI KE CLOUD</strong>. Data Anda kini akan tersinkronisasi tanpa kendala!
                        </li>
                      </ol>
                    </div>
                  </div>
                )}

                {!syncStatus.success && syncStatus.details && (syncStatus.details.code === 'PGRST204' || String(syncStatus.details.message || '').toLowerCase().includes('option_e') || String(syncStatus.details.message || '').toLowerCase().includes('schema cache')) && (
                  <div className="bg-[#696cff]/10 dark:bg-[#696cff]/5 border border-[#696cff]/30 p-4 rounded-xl text-slate-700 dark:text-[#a3a5ff] mt-2.5 text-[11px] space-y-2.5 leading-relaxed shadow-sm">
                    <div className="font-bold text-[#696cff] dark:text-[#8487ff] text-xs flex items-center gap-1.5">
                      <span>💡</span> SOLUSI ERROR KOLOM 'OPTION_E' (KODE: PG-PGRST204):
                    </div>
                    <p>
                      Kesalahan ini terjadi karena tabel <strong>questions</strong> di database Supabase Anda dibuat dari versi struktur lama yang tidak memiliki kolom <code>option_e</code> (yang berguna untuk mendukung pilihan jawaban ujian pilihan ganda s.d. opsi E).
                    </p>
                    <div className="space-y-1">
                      <p className="font-bold text-slate-800 dark:text-white">Pilih salah satu cara cepat berikut untuk memperbaiki:</p>
                      
                      <div className="mt-2 space-y-3">
                        <div className="p-2.5 bg-white dark:bg-black/20 rounded-lg border border-slate-200/50 dark:border-slate-800/50">
                          <p className="font-bold text-slate-700 dark:text-slate-200 mb-1 text-[11px]">Opsi A: Tambahkan Kolom tanpa Menghapus Data (Sangat Direkomendasikan ⭐)</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2 leading-relaxed">Jalankan patch SQL berikut di SQL Editor Supabase Anda untuk menambahkan kolom <code>option_e</code> secara instan dan menyegarkan cache schema Supabase:</p>
                          <div className="relative mt-1">
                            <pre className="p-2.5 bg-slate-100 dark:bg-black/40 rounded-lg font-mono text-[9px] text-slate-600 dark:text-slate-200 overflow-x-auto select-all leading-normal border border-slate-200/50 dark:border-slate-800/50">
{`ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS option_e TEXT DEFAULT '-';
NOTIFY pgrst, 'reload schema';`}
                            </pre>
                            <button
                              type="button"
                              onClick={handleCopyPatchSql}
                              className="absolute top-1.5 right-1.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-[9px] flex items-center gap-1 transition-all"
                            >
                              {copiedPatch ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                              <span>{copiedPatch ? 'Tersalin!' : 'Salin Patch SQL'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="p-2.5 bg-white dark:bg-black/20 rounded-lg border border-slate-200/50 dark:border-slate-800/50">
                          <p className="font-bold text-slate-700 dark:text-slate-200 mb-1 text-[11px]">Opsi B: Hapus & Reset Database Secara Menyeluruh</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 leading-relaxed">Gunakan skrip di bawah ini untuk membersihkan sisa tabel instansi lama agar diganti dengan skema utuh yang baru:</p>
                          <div className="relative mt-1 mb-2">
                            <pre className="p-2 bg-slate-100 dark:bg-black/40 rounded-lg font-mono text-[9px] text-slate-600 dark:text-slate-250 overflow-x-auto select-all leading-normal border border-slate-200/50 dark:border-slate-800/50">
{`DROP TABLE IF EXISTS public.exam_results CASCADE;
DROP TABLE IF EXISTS public.answers CASCADE;
DROP TABLE IF EXISTS public.exam_attempts CASCADE;
DROP TABLE IF EXISTS public.exam_questions CASCADE;
DROP TABLE IF EXISTS public.questions CASCADE;
DROP TABLE IF EXISTS public.exams CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TABLE IF EXISTS public.subjects CASCADE;`}
                            </pre>
                            <button
                              type="button"
                              onClick={handleCopyDropSql}
                              className="absolute top-1.5 right-1.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-[9px] flex items-center gap-1 transition-all"
                            >
                              {copiedDrop ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                              <span>{copiedDrop ? 'Tersalin!' : 'Salin DROP SQL'}</span>
                            </button>
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal">Setelah menyalin dan mengeksekusi script DROP di atas di Supabase, silakan klik tombol <strong className="text-[#696cff]">Copy SQL Schema</strong> di bagian bawah halaman ini, tempelkan di SQL Editor Supabase, lalu jalankan (klik Run).</p>
                        </div>
                      </div>

                      <p className="mt-3.5 text-[10px] text-slate-500 dark:text-slate-400 text-center font-bold pt-2 border-t border-dashed border-slate-200 dark:border-slate-800/60">
                        Setelah berhasil memodifikasi database Supabase dengan salah satu langkah di atas, silakan klik tombol <span className="text-[#696cff] underline">SINKRONISASI KE CLOUD</span> lagi untuk menyelesaikan pencadangan!
                      </p>
                    </div>
                  </div>
                )}

                {!syncStatus.success && syncStatus.details && (syncStatus.details.code === '23514' || String(syncStatus.details.message || '').toLowerCase().includes('questions_correct_option_check') || String(syncStatus.details.details || '').toLowerCase().includes('questions_correct_option_check')) && (
                  <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/30 p-4 rounded-xl text-slate-700 dark:text-rose-200 mt-2.5 text-[11px] space-y-2.5 leading-relaxed shadow-sm">
                    <div className="font-bold text-rose-600 dark:text-rose-400 text-xs flex items-center gap-1.5">
                      <span>💡</span> SOLUSI ERROR CONSTRAINT PILIHAN JAWABAN (KODE: PG-23514):
                    </div>
                    <p>
                      Kesalahan ini terjadi karena tabel <strong>questions</strong> di database Supabase Anda memiliki batasan (constraint) yang hanya memperbolehkan opsi jawaban hingga <code>A, B, C, D</code>, sedangkan soal Pendidikan Agama Islam yang baru diimpor menggunakan opsi jawaban <code>E</code>.
                    </p>
                    <div className="space-y-1">
                      <p className="font-bold text-slate-850 dark:text-white">Ikuti langkah cepat berikut untuk memperbarui batasan pilihan jawaban:</p>
                      
                      <div className="mt-2 space-y-3">
                        <div className="p-2.5 bg-white dark:bg-black/20 rounded-lg border border-slate-200/50 dark:border-slate-800/50">
                          <p className="font-bold text-slate-700 dark:text-slate-200 mb-1 text-[11px]">Langkah 1: Jalankan Patch SQL Constraint</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2 leading-relaxed">Jalankan perintah SQL berikut di SQL Editor Supabase Anda untuk memperbolehkan pilihan jawaban hingga opsi <code>E</code>:</p>
                          <div className="relative mt-1">
                            <pre className="p-2.5 bg-slate-100 dark:bg-black/40 rounded-lg font-mono text-[9px] text-slate-600 dark:text-slate-250 overflow-x-auto select-all leading-normal border border-slate-200/50 dark:border-slate-800/50">
{`ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_correct_option_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_correct_option_check CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E'));
NOTIFY pgrst, 'reload schema';`}
                            </pre>
                            <button
                              type="button"
                              onClick={handleCopyConstraintSql}
                              className="absolute top-1.5 right-1.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 font-bold text-[9px] flex items-center gap-1 transition-all"
                            >
                              {copiedConstraint ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                              <span>{copiedConstraint ? 'Tersalin!' : 'Salin Patch SQL'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3.5 text-[10px] text-slate-500 dark:text-slate-400 text-center font-bold pt-2 border-t border-dashed border-rose-200 dark:border-rose-900/40">
                        Setelah berhasil mengeksekusi patch di SQL Editor Supabase Anda, klik kembali tombol <span className="text-rose-600 dark:text-rose-400 underline font-bold">SINKRONISASI KE CLOUD</span> untuk mengunggah soal ujian Agama Islam!
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PANEL D: SUPABASE SCHEMA SQL */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b pb-2">
          <div className="flex items-center gap-2">
            <Terminal size={18} className="text-[#696cff]" />
            <h4 className="font-bold text-slate-850 dark:text-white text-sm">Supabase Table Schema (SQL Generator)</h4>
          </div>
          
          <button
            onClick={handleCopySql}
            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[#696cff] border dark:border-slate-700 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            <span>{copied ? 'Copied!' : 'Copy SQL Schema'}</span>
          </button>
        </div>

        <p className="leading-relaxed">
          Gunakan sekumpulan DDL skrip SQL relasional Supabase di bawah ini untuk mengonfigurasi database produksi Supabase Anda. Anda bisa langsung mem-pastenya ke **SQL Editor** pada Dashboard Console Supabase Anda:
        </p>

        {/* Big Code Blocks */}
        <pre className="bg-[#1c1c27] text-slate-300 p-4 rounded-xl text-[10px] font-mono overflow-auto max-h-80 leading-normal border border-slate-800">
          {sqlSchema}
        </pre>
      </div>

      {/* PANEL E: INTEGRASI DATABASE XAMPP (APACHE + MYSQL + PHPMYADMIN) */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-100 dark:border-slate-800 pb-3 gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="p-1 px-2.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-extrabold flex items-center gap-1.5 text-[10px]">
                <Server size={13} />
                <span>DATABASE XAMPP (APACHE &amp; MYSQL)</span>
              </div>
              {mysqlApiUrl.trim() ? (
                <span className="flex items-center gap-1 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider">
                  <Wifi size={10} /> API Aktif
                </span>
              ) : (
                <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider">
                  <WifiOff size={10} /> Belum Terhubung
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Ekspor database MySQL untuk phpMyAdmin XAMPP serta hubungkan aplikasi web di Apache (<code className="font-mono text-[#696cff]">htdocs</code>) secara langsung ke MySQL lokal jaringan sekolah.
            </p>
          </div>
        </div>

        {/* Section 1: Unduh File Siap Pakai XAMPP */}
        <div className="bg-slate-50 dark:bg-[#1a1a26] border border-slate-200/70 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h5 className="font-bold text-slate-800 dark:text-white text-xs flex items-center gap-1.5">
                <Database size={14} className="text-amber-500" />
                Unduh Paket Database &amp; Berkas Server XAMPP (Siap Import)
              </h5>
              <p className="text-[10px] text-slate-400">
                File SQL di bawah otomatis menyertakan seluruh data siswa, guru, bank soal, ujian, dan nilai saat ini untuk langsung diimpor ke <strong>phpMyAdmin</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadMysqlFullDump}
              className="bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer shadow-sm transition-colors"
            >
              <Download size={14} />
              <span>Unduh SQL + Data (.SQL)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadMysqlSchemaOnly}
              className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer transition-colors"
            >
              <FileCode size={14} />
              <span>Unduh Tabel Kosong (.SQL)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadApiPhp}
              className="bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer shadow-sm transition-colors"
            >
              <Download size={14} />
              <span>Unduh api.php (Apache)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadHtaccess}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer shadow-sm transition-colors"
            >
              <Download size={14} />
              <span>Unduh .htaccess (Apache)</span>
            </button>
          </div>
        </div>

        {/* Section 2: Pengaturan Koneksi & Sinkronisasi Apache + MySQL */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <form onSubmit={handleSaveMysqlConfig} className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    URL Endpoint API Apache XAMPP (api.php)
                  </label>
                  <button
                    type="button"
                    onClick={() => setMysqlApiUrl(`http://localhost/${mysqlGen.folderName || 'ujian-sekolah'}/api.php`)}
                    className="text-[10px] font-bold text-[#696cff] hover:underline cursor-pointer"
                  >
                    Gunakan URL Default Localhost
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="http://localhost/ujian-sekolah/api.php"
                  value={mysqlApiUrl}
                  onChange={(e) => setMysqlApiUrl(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#1a1a26] p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-[#696cff] font-mono text-[10px] text-slate-800 dark:text-zinc-200"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Host MySQL</label>
                  <input
                    type="text"
                    value={mysqlGen.host}
                    onChange={(e) => setMysqlGen({ ...mysqlGen, host: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#1a1a26] p-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[10px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Port</label>
                  <input
                    type="text"
                    value={mysqlGen.port}
                    onChange={(e) => setMysqlGen({ ...mysqlGen, port: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#1a1a26] p-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[10px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Nama Database</label>
                  <input
                    type="text"
                    value={mysqlGen.dbName}
                    onChange={(e) => setMysqlGen({ ...mysqlGen, dbName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#1a1a26] p-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[10px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">User MySQL</label>
                  <input
                    type="text"
                    value={mysqlGen.user}
                    onChange={(e) => setMysqlGen({ ...mysqlGen, user: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#1a1a26] p-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[10px]"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Folder htdocs</label>
                  <input
                    type="text"
                    value={mysqlGen.folderName}
                    onChange={(e) => setMysqlGen({ ...mysqlGen, folderName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-[#1a1a26] p-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[10px]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  className="bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold px-3 py-2 rounded-lg cursor-pointer transition-colors"
                >
                  Simpan Konfigurasi XAMPP
                </button>
                <button
                  type="button"
                  onClick={handleClearMysqlConfig}
                  className="bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-slate-700 dark:text-zinc-200 font-bold px-3 py-2 rounded-lg cursor-pointer transition-colors"
                >
                  Bersihkan
                </button>
                <button
                  type="button"
                  onClick={handleTestMysql}
                  disabled={testingMysql}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {testingMysql ? <RefreshCw size={13} className="animate-spin" /> : null}
                  Test Ping Apache &amp; MySQL
                </button>
              </div>
            </form>

            {mysqlTestStatus && (
              <div className={`p-3 rounded-lg font-bold text-[10px] leading-relaxed ${
                mysqlTestStatus.success ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : 'bg-rose-50 text-rose-500 dark:bg-rose-950/20'
              }`}>
                <p>{mysqlTestStatus.msg}</p>
                {mysqlTestStatus.details && typeof mysqlTestStatus.details === 'string' && (
                  <p className="mt-1 font-mono text-[9px] opacity-80">{mysqlTestStatus.details}</p>
                )}
              </div>
            )}

            {/* Panduan Langkah Instalasi XAMPP */}
            <div className="bg-amber-50/70 dark:bg-amber-950/10 border border-amber-200/70 dark:border-amber-900/30 rounded-xl p-4 space-y-2 text-[11px]">
              <h5 className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <HelpCircle size={14} />
                Panduan Menjalankan di XAMPP (Apache &amp; MySQL)
              </h5>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-600 dark:text-slate-300 leading-relaxed">
                <li>
                  Buka <strong>XAMPP Control Panel</strong>, lalu klik <strong>Start</strong> pada modul <strong>Apache</strong> dan <strong>MySQL</strong>.
                </li>
                <li>
                  Buka <code className="bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono text-[#696cff]">http://localhost/phpmyadmin</code>, pilih tab <strong>Import</strong>, lalu unggah file <strong>Unduh SQL + Data (.SQL)</strong> di atas (otomatis membuat database <code className="font-mono font-bold">{mysqlGen.dbName}</code> beserta semua tabel dan datanya).
                </li>
                <li>
                  Jalankan <code className="bg-white dark:bg-slate-800 px-1 py-0.5 rounded font-mono text-rose-500 font-bold">npm run build</code>, lalu salin seluruh isi folder <code className="font-mono font-bold">dist/</code> ke <code className="font-mono font-bold">C:\xampp\htdocs\{mysqlGen.folderName}\</code>.
                </li>
                <li>
                  Unduh dan letakkan file <strong>api.php</strong> dan <strong>.htaccess</strong> ke dalam folder <code className="font-mono font-bold">C:\xampp\htdocs\{mysqlGen.folderName}\</code>, lalu buka aplikasi di browser melalui <code className="font-mono underline text-[#696cff]">http://localhost/{mysqlGen.folderName}</code>.
                </li>
              </ol>
            </div>
          </div>

          {/* Sync Actions Card */}
          <div className="bg-slate-50 dark:bg-[#1a1a26] p-4 rounded-xl space-y-3 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between">
            <div className="space-y-2">
              <h5 className="font-bold text-slate-800 dark:text-white text-xs">Sinkronisasi Data MySQL XAMPP</h5>
              <p className="text-[10px] text-slate-400 leading-normal">
                Kirim data terbaru dari aplikasi ke MySQL XAMPP atau tarik data ujian dari server Apache lokal ke perangkat ini.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handlePushMysql}
                disabled={syncingMysql}
                className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer disabled:opacity-50 transition-colors"
              >
                {syncingMysql ? <RefreshCw size={12} className="animate-spin" /> : <Upload size={12} />}
                UPLOAD: Lokal &rarr; MySQL XAMPP
              </button>

              {!confirmMysqlPull ? (
                <button
                  type="button"
                  onClick={() => setConfirmMysqlPull(true)}
                  disabled={syncingMysql}
                  className="w-full bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-zinc-200 font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 text-[11px] cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {syncingMysql ? <RefreshCw size={12} className="animate-spin" /> : <Download size={12} />}
                  DOWNLOAD: MySQL XAMPP &rarr; Lokal
                </button>
              ) : (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-2">
                  <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    Data lokal akan ditimpa data MySQL XAMPP. Lanjutkan?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handlePullMysql}
                      className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-1.5 rounded text-[10px] cursor-pointer"
                    >
                      Ya, Tarik Data
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmMysqlPull(false)}
                      className="flex-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-1.5 rounded text-[10px] cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>

            {mysqlSyncStatus && (
              <div className={`p-3 rounded-lg text-[10px] mt-2 space-y-1 ${
                mysqlSyncStatus.success ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 font-bold' : 'bg-rose-50 text-rose-500 dark:bg-rose-950/20'
              }`}>
                <p className="font-bold">{mysqlSyncStatus.msg}</p>
                {!mysqlSyncStatus.success && mysqlSyncStatus.details && (
                  <p className="font-mono text-[9px] break-words opacity-85">
                    {typeof mysqlSyncStatus.details === 'string'
                      ? mysqlSyncStatus.details
                      : JSON.stringify(mysqlSyncStatus.details)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Pratinjau Kode SQL / PHP / .htaccess */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div className="flex bg-slate-100 dark:bg-[#1a1a26] p-1 rounded-lg border border-slate-200/60 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setXamppCodeTab('sql')}
                className={`px-3 py-1.5 rounded-md font-bold text-[10px] cursor-pointer transition-colors ${
                  xamppCodeTab === 'sql' ? 'bg-[#696cff] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                SQL MySQL (phpMyAdmin)
              </button>
              <button
                type="button"
                onClick={() => setXamppCodeTab('php')}
                className={`px-3 py-1.5 rounded-md font-bold text-[10px] cursor-pointer transition-colors ${
                  xamppCodeTab === 'php' ? 'bg-[#696cff] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                api.php (Apache Bridge)
              </button>
              <button
                type="button"
                onClick={() => setXamppCodeTab('htaccess')}
                className={`px-3 py-1.5 rounded-md font-bold text-[10px] cursor-pointer transition-colors ${
                  xamppCodeTab === 'htaccess' ? 'bg-[#696cff] text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                .htaccess (Apache)
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyMysqlCode}
              className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[#696cff] border dark:border-slate-700 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer text-[10px]"
            >
              {(xamppCodeTab === 'php' ? copiedPhpBridge : copiedMysqlSql) ? (
                <Check size={13} className="text-emerald-500" />
              ) : (
                <Copy size={13} />
              )}
              <span>{(xamppCodeTab === 'php' ? copiedPhpBridge : copiedMysqlSql) ? 'Tersalin!' : 'Salin Kode'}</span>
            </button>
          </div>

          <pre className="bg-[#1c1c27] text-slate-300 p-4 rounded-xl text-[10px] font-mono overflow-auto max-h-80 leading-normal border border-slate-800">
            {xamppCodeTab === 'sql'
              ? mysqlSchemaSql
              : xamppCodeTab === 'php'
                ? generatedPhpCode
                : generatedHtaccessCode}
          </pre>
        </div>
      </div>

    </div>
  );
}
