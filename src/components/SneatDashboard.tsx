import { useState, useEffect } from 'react';
import { 
  Key, 
  Users, 
  BookOpen, 
  Flame, 
  Activity, 
  GraduationCap, 
  TrendingUp, 
  Award,
  AlertTriangle,
  PlayCircle,
  FileSpreadsheet
} from 'lucide-react';
import { db } from '../lib/db';
import { User, Exam, Question, ExamAttempt, Subject } from '../types';

interface DashboardProps {
  setCurrentTab: (tab: string) => void;
  currentUser: User | null;
}

export default function SneatDashboard({ setCurrentTab, currentUser }: DashboardProps) {
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalExams, setTotalExams] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [activeExams, setActiveExams] = useState<Exam[]>([]);
  const [ongoingAttempts, setOngoingAttempts] = useState<ExamAttempt[]>([]);
  const [totalActiveQuestions, setTotalActiveQuestions] = useState(0);
  const [gradesDistribution, setGradesDistribution] = useState({ lulus: 0, remedial: 0 });
  const [subjects, setSubjects] = useState<Subject[]>([]);

  useEffect(() => {
    // Collect stats on mount
    const users = db.getUsers();
    const students = users.filter(u => u.role === 'siswa');
    setTotalStudents(students.length);

    const exams = db.getExams();
    setTotalExams(exams.length);
    
    // Active exams
    const active = exams.filter(e => e.status === 'active');
    setActiveExams(active);

    const questions = db.getQuestions();
    setTotalQuestions(questions.length);

    // Active questions (how many questions in active exams)
    const eqs = db.getExamQuestions();
    const activeExamIds = active.map(e => e.id);
    const activeEqCount = eqs.filter(eq => activeExamIds.includes(eq.exam_id)).length;
    setTotalActiveQuestions(activeEqCount);

    // Ongoing attempts
    const attempts = db.getAttempts();
    const ongoing = attempts.filter(att => att.status === 'ongoing');
    setOngoingAttempts(ongoing);

    // Grades distribution from outcomes
    const results = db.getResults();
    const lulus = results.filter(r => r.is_passed).length;
    const remedial = results.filter(r => !r.is_passed).length;
    setGradesDistribution({ lulus, remedial });

    const loadedSubjects = db.getSubjects();
    setSubjects(loadedSubjects);
  }, []);

  // Quick action to toggle status of an exam directly from dashboard
  const toggleExamStatus = (id: string, current: 'active' | 'inactive') => {
    const nextStatus = current === 'active' ? 'inactive' : 'active';
    db.updateExam(id, { status: nextStatus });
    
    // reload stats
    const exams = db.getExams();
    const active = exams.filter(e => e.status === 'active');
    setActiveExams(active);

    const eqs = db.getExamQuestions();
    const activeExamIds = active.map(e => e.id);
    setTotalActiveQuestions(eqs.filter(eq => activeExamIds.includes(eq.exam_id)).length);
  };

  const activeTokens = activeExams.map(e => e.token).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Welcome Banner Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-6 relative overflow-hidden flex flex-col justify-between shadow-sm">
          <div className="space-y-3 max-w-lg">
            <span className="text-xs font-bold text-[#696cff] bg-[#e7e7ff] px-2.5 py-1 rounded-full uppercase tracking-wider">
              Kembali Bekerja
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white capitalize">
              Halo, {currentUser?.name}! 🎓
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Selamat datang di panel Admin **Ujian Sekolah**. Di sini Anda dapat mengelola seluruh konfigurasi bank soal, mengawasi para siswa secara *real-time*, mengunduh berita acara ujian, serta mengekspor laporan kelulusan.
            </p>
            <div className="pt-2">
              <button 
                onClick={() => setCurrentTab('manajemen_ujian')}
                className="bg-[#696cff] hover:bg-[#5f61e6] text-white text-xs font-bold px-4 py-2.5 rounded-lg shadow-md shadow-[#696cff]/20 transition-all cursor-pointer"
              >
                Ke Manajemen Ujian
              </button>
            </div>
          </div>
          
          {/* Subtle graphic element on right */}
          <div className="absolute right-0 bottom-0 top-0 w-1/3 hidden md:flex items-center justify-center pointer-events-none opacity-10 bg-radial from-[#696cff] to-transparent">
            <Award size={150} className="text-[#696cff]" />
          </div>
        </div>

        {/* Dynamic Token Quick Generator Widget */}
        <div className="bg-[#696cff] dark:bg-[#696cff]/95 text-white rounded-xl p-6 flex flex-col justify-between shadow-lg shadow-[#696cff]/20">
          <div className="space-y-2">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <Key size={18} className="text-white" />
            </div>
            <h3 className="font-bold text-lg">Token Ujian Aktif</h3>
            <p className="text-xs text-white/85">Gunakan token di bawah ini oleh siswa untuk mulai mengerjakan ujian:</p>
          </div>
          
          <div className="my-4">
            {activeTokens.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {activeTokens.map((token, idx) => (
                  <span key={idx} className="bg-white text-[#696cff] font-mono font-bold text-sm px-3 py-1.5 rounded-lg shadow-sm border border-slate-100">
                    {token}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs font-mono font-bold bg-black/20 p-2 rounded text-center text-white/90">
                BELUM ADA EXAM AKTIF
              </p>
            )}
          </div>

          <button 
            onClick={() => setCurrentTab('manajemen_ujian')}
            className="w-full bg-white/25 hover:bg-white/30 text-white font-bold text-xs py-2 rounded-lg text-center transition-all"
          >
            + Kelola Token di Setting Ujian
          </button>
        </div>
      </div>

      {/* Main Stats Bento-Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {/* Token Card */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-orange-50 dark:bg-orange-950/20 text-orange-500 flex items-center justify-center">
            <Key size={18} />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Token Ujian</p>
            <h4 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">
              {activeTokens.length}
            </h4>
          </div>
        </div>

        {/* Siswa Card */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#e7e7ff] text-[#696cff] flex items-center justify-center">
            <Users size={18} />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Siswa</p>
            <h4 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">
              {totalStudents}
            </h4>
          </div>
        </div>

        {/* Bank Soal Card */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 flex items-center justify-center">
            <BookOpen size={18} />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Bank Soal</p>
            <h4 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">
              {totalQuestions}
            </h4>
          </div>
        </div>

        {/* Soal Aktif Card */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-50 dark:bg-cyan-950/20 text-cyan-500 flex items-center justify-center">
            <Flame size={18} />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Soal Aktif</p>
            <h4 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">
              {totalActiveQuestions}
            </h4>
          </div>
        </div>

        {/* Ujian Berlangsung Card (Ongoing exam takers) */}
        <div className="col-span-2 md:col-span-4 lg:col-span-1 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/20 text-rose-500 flex items-center justify-center relative">
            <Activity size={18} />
            {ongoingAttempts.length > 0 && (
              <span className="absolute top-1 right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
              </span>
            )}
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ujian Aktif</p>
            <h4 className="text-lg font-bold text-slate-800 dark:text-white leading-tight flex items-center gap-2">
              {ongoingAttempts.length} Siswa
            </h4>
          </div>
        </div>
      </div>

      {/* Overview Analytics Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SVG Distribution Chart (No external chart libraries required for zero dependency crash resilience) */}
        <div className="lg:col-span-2 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">Distribusi Nilai Kelulusan</h3>
              <p className="text-xs text-slate-400">Statistik hasil kriteria kelulusan siswa terhadap batas nilai (Passing Grade)</p>
            </div>
            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold px-2 py-1 rounded">
              Bimbingan Konseling (BK)
            </span>
          </div>

          {/* Render the clean, beautiful, interactive SVG bar graph */}
          <div className="h-64 flex flex-col justify-between py-2">
            <div className="flex-1 flex items-end justify-center gap-12 sm:gap-20 h-40">
              {/* Lulus Bar */}
              <div className="flex flex-col items-center gap-2 group w-20">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {gradesDistribution.lulus} Siswa
                </div>
                <div 
                  className="w-14 rounded-t-lg bg-[#696cff] bg-gradient-to-t from-[#696cff] to-[#8d8fff] transition-all duration-1000 ease-out flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ height: `${Math.max((gradesDistribution.lulus / (gradesDistribution.lulus + gradesDistribution.remedial || 1)) * 120, 15)}px` }}
                >
                  {gradesDistribution.lulus > 0 ? `${Math.round((gradesDistribution.lulus / (gradesDistribution.lulus + gradesDistribution.remedial || 1)) * 100)}%` : ''}
                </div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block"></span>
                  Lulus KKM
                </div>
              </div>

              {/* Remedial Bar */}
              <div className="flex flex-col items-center gap-2 group w-20">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {gradesDistribution.remedial} Siswa
                </div>
                <div 
                  className="w-14 rounded-t-lg bg-orange-400 bg-gradient-to-t from-orange-400 to-orange-300 transition-all duration-1000 ease-out flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ height: `${Math.max((gradesDistribution.remedial / (gradesDistribution.lulus + gradesDistribution.remedial || 1)) * 120, 15)}px` }}
                >
                  {gradesDistribution.remedial > 0 ? `${Math.round((gradesDistribution.remedial / (gradesDistribution.lulus + gradesDistribution.remedial || 1)) * 100)}%` : ''}
                </div>
                <div className="text-xs font-semibold text-orange-500 dark:text-orange-400 flex items-center gap-1 mt-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-400 block"></span>
                  Remedial
                </div>
              </div>
            </div>

            {/* Scale Helper Info */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-2 text-center text-[10px] text-slate-400">
              *Tingkat kelulusan diolah otomatis berdasarkan setting kelulusan (KKM) mata pelajaran masing-masing ujian.
            </div>
          </div>
        </div>

        {/* Quick List Status Of Exams Panel */}
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Status Server Ujian</h3>
              <p className="text-[10px] text-slate-400">Kontrol cepat status token aktif</p>
            </div>
            <PlayCircle size={18} className="text-[#696cff] animate-pulse" />
          </div>

          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {activeExams.length > 0 ? (
              activeExams.map((ex) => (
                <div key={ex.id} className="p-3 bg-slate-50 dark:bg-[#2b2b40] rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                      {ex.title}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                      Token: <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{ex.token}</span> - Durasi: {ex.duration_minutes} Menit
                    </p>
                  </div>
                  <button
                    onClick={() => toggleExamStatus(ex.id, ex.status)}
                    className="shrink-0 text-[10px] font-bold bg-rose-50 text-rose-500 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer"
                  >
                    Nonaktifkan
                  </button>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-400">
                <AlertTriangle size={24} className="mx-auto mb-2 text-amber-500" />
                <p className="text-xs">Ujian aktif kosong.</p>
                <p className="text-[10px] mt-0.5">Siswa tidak akan bisa mengerjakan sebelum status ujian di-aktifkan.</p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-4">
            <button 
              onClick={() => setCurrentTab('manajemen_ujian')}
              className="w-full text-center text-xs font-bold text-[#696cff] hover:underline"
            >
              Lihat Seluruh Jadwal Ujian &rarr;
            </button>
          </div>
        </div>

      </div>

      {/* Ujian Berlangsung Section */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <h3 className="font-bold text-slate-800 dark:text-white text-sm">Ujian Berlangsung / Aktif</h3>
        </div>
        <p className="text-[11px] text-slate-400 -mt-2">
          Daftar seluruh ujian sekolah dengan status AKTIF yang siap atau sedang dikerjakan oleh siswa saat ini.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#2b2b40] text-slate-550 dark:text-slate-400 border-b border-slate-150 uppercase tracking-wider font-semibold">
                <th className="py-2.5 px-3">Nama Agenda Ujian</th>
                <th className="py-2.5 px-3">Mata Pelajaran</th>
                <th className="py-2.5 px-3">Kelas Sasaran</th>
                <th className="py-2.5 px-3">Jurusan Sasaran</th>
                <th className="py-2.5 px-3">Token Ujian</th>
                <th className="py-2.5 px-3">Durasi</th>
                <th className="py-2.5 px-3">Status Aktifitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {activeExams.length > 0 ? (
                activeExams.map((ex) => {
                  const subject = subjects.find(s => s.id === ex.subject_id);
                  const examTakersCount = ongoingAttempts.filter(att => att.exam_id === ex.id).length;
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">{ex.title}</td>
                      <td className="py-3 px-3 font-semibold text-[#696cff]">{subject?.name || 'Mata Pelajaran'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-md font-semibold">
                          {ex.kelas || 'XII'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-md font-semibold">
                          {ex.jurusan || 'Semua Jurusan'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="bg-amber-100/80 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 font-mono font-bold px-2 py-0.5 rounded text-[11px]">
                          {ex.token}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold">{ex.duration_minutes} Menit</td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center gap-1.5 font-bold ${examTakersCount > 0 ? 'text-emerald-500' : 'text-slate-400'}`}>
                          <span className={`w-2 h-2 rounded-full ${examTakersCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></span>
                          {examTakersCount} Siswa Mengerjakan
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400 font-medium">
                    Tidak ada ujian dengan status aktif saat ini. Aktifkan ujian di menu kelola ujian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
