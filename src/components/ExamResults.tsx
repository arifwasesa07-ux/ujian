import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Activity, 
  Trash2, 
  CheckCircle, 
  AlertTriangle, 
  FileSpreadsheet, 
  Search, 
  RefreshCw, 
  ChevronRight, 
  Eye, 
  Inbox,
  UserCheck,
  ShieldAlert,
  Clock,
  X
} from 'lucide-react';
import { db } from '../lib/db';
import { User, Exam, ExamAttempt, ExamResult, Answer, Question, Subject } from '../types';

export default function ExamResults() {
  const [activeTab, setActiveTab] = useState<'monitor' | 'scores'>('monitor');
  
  // Entities
  const [students, setStudents] = useState<User[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  
  // State for inspecting detailed result breakdown
  const [selectedResult, setSelectedResult] = useState<ExamResult | null>(null);
  const [selectedResultAnswers, setSelectedResultAnswers] = useState<Answer[]>([]);
  const [selectedResultQuestions, setSelectedResultQuestions] = useState<Question[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [examSelectFilter, setExamSelectFilter] = useState('all');

  // Confirmation dialog modal custom state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    type: 'force_submit' | 'reset_ongoing' | 'reset_finished';
    attemptId: string;
    studentName: string;
    resultId?: string;
  } | null>(null);

  // Success/Info toast message custom state
  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'info' | 'error';
  }>({ show: false, message: '', type: 'success' });

  // Show a beautiful toast that auto-dismisses after 4 seconds
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ show: true, message, type });
  };

  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        setToast(prev => ({ ...prev, show: false }));
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  const loadData = () => {
    setStudents(db.getUsers().filter(u => u.role === 'siswa'));
    setExams(db.getExams());
    setSubjects(db.getSubjects());
    setAttempts(db.getAttempts());
    setResults(db.getResults());
  };

  useEffect(() => {
    loadData();
    // Auto polling simulated progress updates every 5 seconds for superior supervisor feel!
    const poll = setInterval(() => {
      loadData();
    }, 5000);
    return () => clearInterval(poll);
  }, []);

  // Trigger Force Submit modal
  const handleForceSubmitTrigger = (attemptId: string, name: string) => {
    setConfirmState({
      isOpen: true,
      type: 'force_submit',
      attemptId,
      studentName: name
    });
  };

  // Trigger Reset Ongoing Attempt modal
  const handleResetAttemptTrigger = (attemptId: string, name: string) => {
    setConfirmState({
      isOpen: true,
      type: 'reset_ongoing',
      attemptId,
      studentName: name
    });
  };

  // Trigger Reset Finished Score/Attempt modal
  const handleResetFinishedTrigger = (resultId: string, attemptId: string, name: string) => {
    setConfirmState({
      isOpen: true,
      type: 'reset_finished',
      attemptId,
      studentName: name,
      resultId
    });
  };

  // Execution functions
  const executeForceSubmit = (attemptId: string) => {
    const res = db.calculateAndSaveResult(attemptId);
    loadData();
    setConfirmState(null);
    showToast(`Ujian siswa ${confirmState?.studentName || ''} berhasil diselesaikan paksa dan dikunci dengan skor ${res?.score || 0}!`, 'success');
  };

  const executeResetOngoing = (attemptId: string) => {
    const remaining = db.getAttempts().filter(a => a.id !== attemptId);
    db.saveAttempts(remaining);
    
    const cleanAnswers = db.getAnswers().filter(ans => ans.attempt_id !== attemptId);
    db.saveAnswers(cleanAnswers);
    
    loadData();
    setConfirmState(null);
    showToast(`Aktivitas pengerjaan siswa ${confirmState?.studentName || ''} berhasil di-reset sepenuhnya. Siswa dapat login kembali!`, 'info');
  };

  const executeResetFinished = (resultId: string, attemptId: string) => {
    // 1. Remove from results
    const remainingResults = db.getResults().filter(r => r.id !== resultId && r.attempt_id !== attemptId);
    db.saveResults(remainingResults);

    // 2. Remove from attempts
    const remainingAttempts = db.getAttempts().filter(a => a.id !== attemptId);
    db.saveAttempts(remainingAttempts);

    // 3. Remove from answers
    const cleanAnswers = db.getAnswers().filter(ans => ans.attempt_id !== attemptId);
    db.saveAnswers(cleanAnswers);

    if (selectedResult?.id === resultId) {
      setSelectedResult(null);
    }

    loadData();
    setConfirmState(null);
    showToast(`Nilai dan data ujian siswa ${confirmState?.studentName || ''} berhasil dihapus/reset. Siswa telah diizinkan ujian ulang.`, 'info');
  };

  // Detailed answer visualizer
  const handleInspectResult = (res: ExamResult) => {
    setSelectedResult(res);
    const ans = db.getAnswers().filter(a => a.attempt_id === res.attempt_id);
    setSelectedResultAnswers(ans);
    const qsts = db.getQuestionsForExam(res.exam_id);
    setSelectedResultQuestions(qsts);
  };

  // CSV Grade Report Exporter
  const exportScoresToCSV = () => {
    let csv = "data:text/csv;charset=utf-8,";
    csv += "LAPORAN HASIL NILAI AKHIR UJIAN SEKOLAH\n\n";
    csv += "No,NISN,Nama Siswa,Kelas,Rombel,Ujian,Benar,Salah,Skor Akhir,Kriteria Kelulusan\n";

    results.forEach((res, idx) => {
      const student = students.find(s => s.id === res.student_id);
      const exam = exams.find(e => e.id === res.exam_id);
      csv += `${idx + 1},${student?.nip_or_nis},${student?.name},${student?.kelas || ''},${student?.rombel || ''},${exam?.title},${res.correct_answers},${res.wrong_answers},${res.score},${res.is_passed ? 'LULUS' : 'REMEDIAL'}\n`;
    });

    const encodedUri = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Laporan_Nilai_Ujian_Sekolah.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const ongoingAttempts = attempts.filter(a => a.status === 'ongoing');
  const finishedResults = results;

  // Filter lists based on query
  const filteredOngoing = ongoingAttempts.filter(item => {
    const student = students.find(s => s.id === item.student_id);
    const exam = exams.find(e => e.id === item.exam_id);
    const nameMatch = student?.name.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const nisMatch = student?.nip_or_nis.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const examMatch = examSelectFilter === 'all' || item.exam_id === examSelectFilter;
    return (nameMatch || nisMatch) && examMatch;
  });

  const filteredScores = finishedResults.filter(item => {
    const student = students.find(s => s.id === item.student_id);
    const exam = exams.find(e => e.id === item.exam_id);
    const nameMatch = student?.name.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const nisMatch = student?.nip_or_nis.toLowerCase().includes(searchQuery.toLowerCase()) ?? false;
    const examMatch = examSelectFilter === 'all' || item.exam_id === examSelectFilter;
    return (nameMatch || nisMatch) && examMatch;
  });

  return (
    <div className="space-y-6">
      {/* Top Selector tab banner bar */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
        <div className="flex bg-slate-50 dark:bg-[#1a1a2b] p-1 rounded-lg w-full md:w-auto">
          <button
            onClick={() => { setActiveTab('monitor'); setSearchQuery(''); setSelectedResult(null); }}
            className={`flex-1 md:flex-initial px-5 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
              activeTab === 'monitor' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Activity size={15} />
            <span>Monitor Live Ujian Siswa ({ongoingAttempts.length})</span>
          </button>
          
          <button
            onClick={() => { setActiveTab('scores'); setSearchQuery(''); setSelectedResult(null); }}
            className={`flex-1 md:flex-initial px-5 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${
              activeTab === 'scores' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-650 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <UserCheck size={15} />
            <span>Hasil Akhir & Daftar Nilai ({finishedResults.length})</span>
          </button>
        </div>

        {activeTab === 'scores' && finishedResults.length > 0 && (
          <button
            onClick={exportScoresToCSV}
            className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-lg flex items-center justify-center gap-2"
          >
            <FileSpreadsheet size={16} />
            Eksport Nilai Akhir (Excel)
          </button>
        )}
      </div>

      {/* Grid for filters */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari siswa berdasarkan nama atau NISN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 border border-slate-150 dark:border-slate-700 rounded-lg focus:outline-none"
          />
        </div>

        <select
          value={examSelectFilter}
          onChange={(e) => setExamSelectFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 text-xs p-2.5 border border-slate-150 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#696cff]"
        >
          <option value="all">Semua Agenda Ujian</option>
          {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>

        <button 
          onClick={loadData}
          className="p-2.5 bg-[#e7e7ff] text-[#696cff] hover:bg-[#696cff] hover:text-white transition-all rounded-lg"
          title="Refresh Data"
        >
          <RefreshCw size={15} className="animate-spin-slow" />
        </button>
      </div>

      {/* Primary content area */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* TAB 1: LIVE MONITOR BOARD */}
        {activeTab === 'monitor' && (
          <div className="xl:col-span-3 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Arus Monitor Aktif Siswa Mengerjakan</h3>
              <p className="text-[10px] text-slate-400">Sistem mendeteksi pelanggangan tab-switching / meminimalkan window secara instan.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 border-b border-slate-150 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Nama Peserta Ujian</th>
                    <th className="py-3 px-4">NISN</th>
                    <th className="py-3 px-4">Kelas</th>
                    <th className="py-3 px-4">Agenda Ujian Diambil</th>
                    <th className="py-3 px-4">Progress Soal</th>
                    <th className="py-3 px-4 text-center">Infraksi Keluar Tab</th>
                    <th className="py-3 px-4">Sisa Waktu</th>
                    <th className="py-3 px-4 text-center">Tindakan Khusus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredOngoing.length > 0 ? (
                    filteredOngoing.map((att) => {
                      const student = students.find(s => s.id === att.student_id);
                      const exam = exams.find(e => e.id === att.exam_id);
                      
                      const minRemaining = Math.floor(att.remaining_seconds / 60);
                      const secRemaining = att.remaining_seconds % 60;
                      
                      // Count answered questions by attempt
                      const ansCount = db.getAnswers().filter(a => a.attempt_id === att.id && a.chosen_option !== '').length;
                      const totQuestions = db.getQuestionsForExam(att.exam_id).length || 1;

                      return (
                        <tr key={att.id} className="hover:bg-amber-500/5 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-white flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse block"></span>
                            {student?.name}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-400">{student?.nip_or_nis}</td>
                          <td className="py-3.5 px-4">
                            <span className="bg-slate-100 text-slate-650 font-bold px-1.5 py-0.5 rounded text-[10px]">
                              {student?.kelas} - {student?.rombel}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#696cff]">{exam?.title}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 w-20 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                                <div className="bg-indigo-500 h-full transition-all" style={{ width: `${(ansCount / totQuestions) * 100}%` }}></div>
                              </div>
                              <span className="font-bold text-[10px] whitespace-nowrap">{ansCount} / {totQuestions}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {att.tab_violations > 0 ? (
                              <span className="bg-rose-50 dark:bg-rose-950/20 text-rose-500 font-extrabold px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                                <ShieldAlert size={12} />
                                {att.tab_violations} Kali Keluar
                              </span>
                            ) : (
                              <span className="text-emerald-500 font-bold">Aman (0)</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-600 dark:text-slate-300">
                            {minRemaining}m {secRemaining}s
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-center gap-2">
                              {/* Force lock and submit */}
                              <button
                                onClick={() => handleForceSubmitTrigger(att.id, student?.name || 'Siswa')}
                                className="bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm transition-all flex items-center justify-center"
                                title="Kunci dan Nilai Sekarang"
                              >
                                Selesai Paksa
                              </button>
                              
                              {/* Reset Attempt */}
                              <button
                                onClick={() => handleResetAttemptTrigger(att.id, student?.name || 'Siswa')}
                                className="bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/20 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition-all flex items-center justify-center"
                                title="Hapus Ujian dari Server (Reset)"
                              >
                                Reset
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                        <Inbox size={32} className="mx-auto mb-2 text-slate-350" />
                        Tidak ada aktivitas pengerjaan ujian siswa yang terdeteksi saat ini.
                        <p className="text-[10px] text-slate-300 mt-1">Siswa akan termonitor secara real-time di sini jika sedang aktif menempuh ujian CBT.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: SCORE HISTOGRAM AND SCORE REVIEW DETAILS */}
        {activeTab === 'scores' && (
          <>
            {/* Left list finished results */}
            <div className={`${selectedResult ? 'xl:col-span-2' : 'xl:col-span-3'} bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4`}>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Daftar Nilai Masuk Siswa</h3>
                <p className="text-[10px] text-slate-400">Total ujian terkunci dan berhasil terakumulasi secara otomatis</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-700 text-slate-500 border-b border-slate-150 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Nama Siswa</th>
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Benar/Salah</th>
                      <th className="py-3 px-4 text-center">Kriteria Lulus</th>
                      <th className="py-3 px-4">Skor</th>
                      <th className="py-3 px-4 text-center">Tindakan & Ulasan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredScores.length > 0 ? (
                      filteredScores.map((res) => {
                        const student = students.find(s => s.id === res.student_id);
                        const exam = exams.find(e => e.id === res.exam_id);
                        const isSelected = selectedResult?.id === res.id;

                        return (
                          <tr key={res.id} className={`transition-colors ${isSelected ? 'bg-indigo-50/55 dark:bg-indigo-950/25' : 'hover:bg-slate-50/50'}`}>
                            <td className="py-3 px-4">
                              <p className="font-bold text-slate-800 dark:text-white">{student?.name}</p>
                              <p className="text-[10px] text-slate-400 font-mono font-bold mt-0.5">{student?.nip_or_nis} - Kelas {student?.kelas}</p>
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#696cff]">{exam?.title}</td>
                            <td className="py-3 px-4 font-semibold text-slate-500">
                              B: <span className="text-emerald-500">{res.correct_answers}</span> / S: <span className="text-rose-500">{res.wrong_answers}</span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-2.5 py-1 rounded text-[10px] font-extrabold tracking-wider ${
                                res.is_passed 
                                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/10' 
                                  : 'bg-orange-50 text-orange-500 dark:bg-orange-950/10'
                              }`}>
                                {res.is_passed ? 'LULUS KM' : 'REMEDIAL'}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`text-base font-extrabold ${res.score >= 70 ? 'text-[#696cff]' : 'text-slate-700'}`}>
                                {res.score}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex justify-center gap-1.5">
                                <button
                                  onClick={() => handleInspectResult(res)}
                                  className="bg-indigo-50 hover:bg-[#696cff] dark:bg-indigo-950/30 text-[#696cff] hover:text-white text-[10px] font-bold p-1.5 rounded-lg transition-all flex items-center gap-1"
                                  title="Ulas Hasil Detail"
                                >
                                  <Eye size={12} />
                                  <span>Ulas</span>
                                </button>
                                <button
                                  onClick={() => handleResetFinishedTrigger(res.id, res.attempt_id, student?.name || 'Siswa')}
                                  className="bg-rose-50 hover:bg-rose-600 dark:bg-rose-950/20 text-rose-600 hover:text-white text-[10px] font-bold p-1.5 rounded-lg transition-all flex items-center gap-1"
                                  title="Hapus / Reset Nilai Siswa"
                                >
                                  <Trash2 size={12} />
                                  <span>Reset</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          <Inbox size={30} className="mx-auto mb-2" />
                          Belum ada nilai ujian terkoneksi atau siswa yang menyelesaikan ujian saat ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right side inspect detail panel for answer review sheet */}
            {selectedResult && (
              <div className="bg-white dark:bg-[#232333] border-l-4 border-[#696cff] rounded-xl p-5 shadow-lg space-y-4 text-xs animate-in slide-in-from-right duration-250">
                <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-[9px] bg-indigo-55 bg-indigo-50 text-[#696cff] px-2 py-0.5 rounded font-extrabold uppercase">
                      Kertas Jawaban Ditinjau
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-800 dark:text-zinc-100 mt-1">
                      {students.find(s => s.id === selectedResult.student_id)?.name}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Skor Akhir: <span className="font-bold text-xs text-[#696cff]">{selectedResult.score} / 100</span>
                    </p>
                  </div>
                  <button 
                    onClick={() => setSelectedResult(null)}
                    className="text-slate-400 hover:text-rose-500 font-bold"
                  >
                    Tutup [X]
                  </button>
                </div>

                {/* List review */}
                <div className="space-y-4 max-h-[480px] overflow-y-auto pr-2">
                  {selectedResultQuestions.map((q, idx) => {
                    const studentChoice = selectedResultAnswers.find(ans => ans.question_id === q.id)?.chosen_option;
                    const isCorrect = studentChoice === q.correct_option;

                    return (
                      <div key={q.id} className="p-3 bg-slate-50 dark:bg-[#1a1a2b] border border-slate-100 rounded-lg space-y-2">
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="font-bold text-slate-400">Soal {idx + 1}</span>
                          <span className={`font-extrabold px-2 py-0.5 rounded ${
                            isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                          }`}>
                            {isCorrect ? 'KOREK / BENAR' : 'SALAH / KELIRU'}
                          </span>
                        </div>

                        <p className="font-bold text-slate-700 dark:text-slate-205">{q.question_text}</p>

                        <div className="space-y-1 font-semibold text-slate-500">
                          <p className={q.correct_option === 'A' ? 'text-emerald-500' : ''}>A. {q.option_a}</p>
                          <p className={q.correct_option === 'B' ? 'text-emerald-500' : ''}>B. {q.option_b}</p>
                          <p className={q.correct_option === 'C' ? 'text-emerald-500' : ''}>C. {q.option_c}</p>
                          <p className={q.correct_option === 'D' ? 'text-emerald-500' : ''}>D. {q.option_d}</p>
                          <p className={q.correct_option === 'E' ? 'text-emerald-500' : ''}>E. {q.option_e}</p>
                        </div>

                        <div className="pt-2 text-[10px] border-t border-dashed border-slate-150 grid grid-cols-2 gap-2 text-slate-400 font-mono">
                          <div>Siswa menjawab: <span className={`font-bold ${isCorrect ? 'text-emerald-500' : 'text-rose-500'}`}>{studentChoice || 'KOSONG'}</span></div>
                          <div>Kunci Benar: <span className="text-emerald-500 font-bold">{q.correct_option}</span></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

      </div>

      {/* CUSTOM IN-APP CONFIRMATION MODAL OVERLAY */}
      {confirmState && confirmState.isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1a1a2e] rounded-2xl max-w-md w-full p-6 border border-slate-100 dark:border-slate-800 shadow-2xl relative animate-in zoom-in-95 duration-150">
            <button 
              onClick={() => setConfirmState(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-start gap-4 mb-5">
              <div className={`p-3 rounded-full flex-shrink-0 ${
                confirmState.type === 'force_submit' 
                  ? 'bg-amber-55 bg-amber-50 dark:bg-amber-950/20 text-amber-550 text-amber-500' 
                  : 'bg-rose-50 dark:bg-rose-950/20 text-rose-500'
              }`}>
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-800 dark:text-white">
                  {confirmState.type === 'force_submit' && 'Konfirmasi Selesai Paksa'}
                  {confirmState.type === 'reset_ongoing' && 'Konfirmasi Reset Aktivitas'}
                  {confirmState.type === 'reset_finished' && 'Konfirmasi Hapus & Reset Nilai'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {confirmState.type === 'force_submit' && (
                    <>Apakah Anda yakin ingin menghentikan secara paksa sesi ujian siswa <strong className="text-slate-700 dark:text-slate-250">{confirmState.studentName}</strong>? Semua jawaban yang sudah dikerjakan siswa akan dikunci dan dinilai saat ini juga.</>
                  )}
                  {confirmState.type === 'reset_ongoing' && (
                    <>Apakah Anda yakin ingin me-reset sesi ujian berjalan dari siswa <strong className="text-slate-700 dark:text-slate-250">{confirmState.studentName}</strong>? Seluruh progres lembar jawaban siswa akan dihapus total agar siswa diizinkan login ulang secara bersih.</>
                  )}
                  {confirmState.type === 'reset_finished' && (
                    <>Apakah Anda yakin ingin menghapus & me-reset skor/nilai ujian siswa <strong className="text-slate-700 dark:text-slate-250">{confirmState.studentName}</strong>? Lembar skor beserta jawaban siswa akan dilenyapkan secara permanen agar siswa diperbolehkan mengikuti ujian kembali dari awal.</>
                  )}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 text-xs font-bold text-slate-550 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-750 rounded-lg transition-colors"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmState.type === 'force_submit') {
                    executeForceSubmit(confirmState.attemptId);
                  } else if (confirmState.type === 'reset_ongoing') {
                    executeResetOngoing(confirmState.attemptId);
                  } else if (confirmState.type === 'reset_finished') {
                    executeResetFinished(confirmState.resultId!, confirmState.attemptId);
                  }
                }}
                className={`px-4 py-2 text-xs font-bold text-white rounded-lg shadow-md transition-all ${
                  confirmState.type === 'force_submit'
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-rose-500 hover:bg-rose-600'
                }`}
              >
                Ya, Lanjutkan Tindakan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS / INFO FEEDBACK TOAST */}
      {toast.show && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-slate-900/95 dark:bg-[#1a1a2e]/95 text-white border border-slate-800 p-4 rounded-xl shadow-2xl flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom duration-250">
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-lg ${
              toast.type === 'success' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-blue-500/15 text-blue-400'
            }`}>
              {toast.type === 'success' ? <CheckCircle size={16} className="text-emerald-400" /> : <AlertTriangle size={16} className="text-amber-400" />}
            </div>
            <p className="text-xs font-bold text-slate-200">{toast.message}</p>
          </div>
          <button 
            onClick={() => setToast(prev => ({ ...prev, show: false }))}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

    </div>
  );
}
