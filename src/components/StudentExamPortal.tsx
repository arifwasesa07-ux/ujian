import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, 
  Key, 
  BookOpen, 
  AlertTriangle, 
  ShieldAlert, 
  Clock, 
  CheckCircle, 
  ArrowRight, 
  ArrowLeft,
  Tv,
  Eye,
  Settings,
  HelpCircle,
  RefreshCw
} from 'lucide-react';
import { db } from '../lib/db';
import { pushToSupabase } from '../lib/supabaseSync';
import { saveAttemptToMysql, isMysqlConfigured } from '../lib/mysqlSync';
import { User, Exam, Question, ExamAttempt, Answer, ExamResult } from '../types';

interface StudentPortalProps {
  currentUser: User | null;
  setCurrentTab: (tab: string) => void;
}

export default function StudentExamPortal({ currentUser, setCurrentTab }: StudentPortalProps) {
  const [tokenInput, setTokenInput] = useState('');
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentAttempt, setCurrentAttempt] = useState<ExamAttempt | null>(null);
  
  // Quiz progress states
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D' | 'E' | ''>>({});
  const [markedFlag, setMarkedFlag] = useState<Record<string, boolean>>({});

  // Anticheat tab block modal state
  const [showInfractionAlert, setShowInfractionAlert] = useState(false);
  const [violationCount, setViolationCount] = useState(0);

  // Selesai paksa confirmation states
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [unansweredCountState, setUnansweredCountState] = useState(0);

  // General Status triggers
  const [isExamCompleted, setIsExamCompleted] = useState(false);
  const [latestResult, setLatestResult] = useState<ExamResult | null>(null);

  // Syncing states for network refresh & database save
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [syncMessage, setSyncMessage] = useState('');

  const handleSyncAndRefresh = async () => {
    if (!currentAttempt) return;
    setSyncing(true);
    setSyncStatus('idle');
    setSyncMessage('');

    try {
      // 1. Update the database attempt's current progress and remaining time
      db.updateAttempt(currentAttempt.id, { 
        current_question_index: currentQIndex,
        remaining_seconds: currentAttempt.remaining_seconds 
      });

      // 2. Save all local answers to database explicitly to guarantee persistence
      Object.entries(selectedAnswers).forEach(([qId, val]) => {
        if (val) {
          db.saveAnswer(currentAttempt.id, qId, val as any);
        }
      });

      // 3. Attempt database synchronization (MySQL XAMPP and/or Supabase Cloud)
      const mysqlActive = isMysqlConfigured();
      const mysqlRes = mysqlActive ? await saveAttemptToMysql(currentAttempt.id) : null;
      const syncRes = await pushToSupabase();
      
      // 4. Re-fetch from DB to reload state (refresh)
      const refreshedAttempts = db.getAttempts();
      const latestAttempt = refreshedAttempts.find(a => a.id === currentAttempt.id);
      if (latestAttempt) {
        setCurrentAttempt(latestAttempt);
        setViolationCount(latestAttempt.tab_violations);
      }

      const ansPool = db.getAnswers().filter(a => a.attempt_id === currentAttempt.id);
      const ansMap: Record<string, 'A' | 'B' | 'C' | 'D' | 'E' | ''> = {};
      ansPool.forEach(ans => {
        ansMap[ans.question_id] = ans.chosen_option as any;
      });
      setSelectedAnswers(ansMap);

      if (mysqlRes?.success && syncRes?.success) {
        setSyncStatus('success');
        setSyncMessage('Koneksi berhasil! Jawaban diamankan di MySQL XAMPP & server cloud.');
      } else if (mysqlRes?.success) {
        setSyncStatus('success');
        setSyncMessage('Koneksi berhasil! Jawaban disinkronkan & diamankan di database MySQL XAMPP.');
      } else if (syncRes && syncRes.success) {
        setSyncStatus('success');
        setSyncMessage('Koneksi berhasil! Jawaban disinkronkan & diamankan di database server cloud.');
      } else {
        setSyncStatus('success');
        setSyncMessage('Jawaban Anda berhasil diamankan di database lokal (Offline Safe).');
      }
    } catch (err: any) {
      console.error(err);
      setSyncStatus('error');
      setSyncMessage('Koneksi bermasalah, namun jawaban Anda tetap tersimpan aman secara lokal.');
    } finally {
      setSyncing(false);
      setTimeout(() => {
        setSyncStatus('idle');
        setSyncMessage('');
      }, 5000);
    }
  };

  // Timer Ref
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Check if student has an existing ongoing attempt on mount
  useEffect(() => {
    if (!currentUser) return;
    const attempts = db.getAttempts();
    const existing = attempts.find(a => a.student_id === currentUser.id && a.status === 'ongoing');
    
    if (existing) {
      // Resume attempt
      const exam = db.getExams().find(e => e.id === existing.exam_id);
      if (exam) {
        setActiveExam(exam);
        const qsts = db.getQuestionsForExam(exam.id);
        setQuestions(qsts);
        setCurrentAttempt(existing);
        setCurrentQIndex(existing.current_question_index);
        setViolationCount(existing.tab_violations);

        // Load existing answers
        const ansPool = db.getAnswers().filter(a => a.attempt_id === existing.id);
        const ansMap: Record<string, 'A' | 'B' | 'C' | 'D' | 'E' | ''> = {};
        ansPool.forEach(ans => {
          ansMap[ans.question_id] = ans.chosen_option as any;
        });
        setSelectedAnswers(ansMap);
        
        // Enter Fullscreen automatically for exam focus mode if permitted
        requestFullscreenIfPossible();
      }
    }
  }, [currentUser]);

  // 2. ANTICHEAT: Monitor Tab switching and Visibility Changes
  useEffect(() => {
    if (!currentAttempt) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerTabInfraction();
      }
    };

    const handleWindowBlur = () => {
      triggerTabInfraction();
    };

    // Listeners for page visibility and window blur
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [currentAttempt, violationCount]);

  const triggerTabInfraction = () => {
    if (!currentAttempt) return;
    const nextViolations = violationCount + 1;
    setViolationCount(nextViolations);
    
    // Log violation to local storage database
    db.updateAttempt(currentAttempt.id, { tab_violations: nextViolations });
    
    // Trigger alarm warning overlay modal
    setShowInfractionAlert(true);
  };

  const requestFullscreenIfPossible = () => {
    try {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      }
    } catch (e) {
      console.warn("Fullscreen iframe constraint ignored in sandbox.");
    }
  };

  // 3. Quiz Timer Core
  useEffect(() => {
    if (!currentAttempt) return;

    timerIntervalRef.current = setInterval(() => {
      setCurrentAttempt(prev => {
        if (!prev) return null;
        const nextSeconds = prev.remaining_seconds - 1;
        
        // Update database with new duration remaining
        db.updateAttempt(prev.id, { remaining_seconds: nextSeconds });

        if (nextSeconds <= 0) {
          // Time expired! Auto submit exam!
          clearInterval(timerIntervalRef.current!);
          alert("Waktu ujian Anda telah habis! Ujian akan disubmit secara otomatis.");
          handleSubmitExamDirectly(prev.id);
          return null;
        }

        return {
          ...prev,
          remaining_seconds: nextSeconds
        };
      });
    }, 100); // Check speed

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [currentAttempt]);

  // 4. Token unlocks Exam Handler
  const handleVerifyToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;

    const examsPool = db.getExams();
    const matched = examsPool.find(ex => (ex.token || '').toUpperCase() === tokenInput.trim().toUpperCase() && ex.status === 'active');

    if (!matched) {
      alert('Token Ujian salah, tidak aktif, atau belum dikoordinasikan oleh proktor pengawas!');
      return;
    }

    // Verify if student already has a finished score for this exam
    const resultsPool = db.getResults();
    const completedPr = resultsPool.some(r => r.student_id === currentUser?.id && r.exam_id === matched.id);
    if (completedPr) {
      alert('Anda telah menyelesaikan ujian CBT di agenda ini sebelumnya! Hubungi guru untuk mereset.');
      return;
    }

    // Load exam questions
    const examQsts = db.getQuestionsForExam(matched.id);
    if (examQsts.length === 0) {
      alert('Informasi penting: Butir soal pada paket ini masih kosong. Hubungi panitia pengajar.');
      return;
    }

    setActiveExam(matched);
    setQuestions(examQsts);
    
    // Create new student attempt session
    if (currentUser) {
      const attempt = db.createAttempt(currentUser.id, matched.id, matched.duration_minutes);
      setCurrentAttempt(attempt);
      setCurrentQIndex(0);
      setViolationCount(0);
      setSelectedAnswers({});
      
      // Attempt fullscreen access
      requestFullscreenIfPossible();
    }
  };

  // 5. Answer selection
  const handleSelectOption = (option: 'A' | 'B' | 'C' | 'D' | 'E') => {
    if (!currentAttempt) return;
    const currentQ = questions[currentQIndex];
    if (!currentQ) return;

    // Update state
    setSelectedAnswers(prev => ({
      ...prev,
      [currentQ.id]: option
    }));

    // Persist answer to databases
    db.saveAnswer(currentAttempt.id, currentQ.id, option);
  };

  // 6. Submit Core
  const handleSubmitExamDirectly = (attemptId: string) => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    // Calculate score outcomes
    const res = db.calculateAndSaveResult(attemptId);
    setLatestResult(res);
    setIsExamCompleted(true);
    setCurrentAttempt(null);
    setActiveExam(null);
    setQuestions([]);

    // Sync final answers and result to MySQL XAMPP / Cloud in background if configured
    if (isMysqlConfigured()) {
      saveAttemptToMysql(attemptId, res).catch(() => {});
    }
    pushToSupabase().catch(() => {});
    
    // Attempt exit fullscreen
    try {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  };

  const handleManualSubmitTrigger = () => {
    const unansweredCount = questions.filter(q => !selectedAnswers[q.id]).length;
    setUnansweredCountState(unansweredCount);
    setShowConfirmSubmit(true);
  };

  const getTimerString = () => {
    if (!currentAttempt) return '00:00:00';
    const totalSecs = currentAttempt.remaining_seconds;
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const activeQuestion = questions[currentQIndex];

  return (
    <div className="space-y-6">
      
      {/* LOCKED OUT PERINGATAN TAB-LOCK WARNING MODAL OVERLAY */}
      {showInfractionAlert && (
        <div className="fixed inset-0 bg-[#ff3e1d]/90 backdrop-blur-md z-9999 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#232333] border-4 border-rose-650 max-w-lg w-full rounded-2xl p-6 text-center space-y-4 shadow-2xl animate-bounce">
            <div className="w-16 h-16 bg-rose-100 dark:bg-rose-950/20 text-rose-600 rounded-full flex items-center justify-center mx-auto scale-110">
              <ShieldAlert size={36} />
            </div>
            
            <h2 className="text-xl font-extrabold text-rose-600 uppercase tracking-wider">
              DETEKSI LALU LINTAS CURANG!
            </h2>
            
            <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200 leading-relaxed">
              Sistem mencatat browser Anda **meninggalkan layar ujian** (membuka Google, berpindah tab, menutup penuh window). Pelanggaran ini dikirimkan langsung ke guru pengawas Anda!
            </p>

            <div className="p-3 bg-rose-50 dark:bg-rose-950/20 rounded-xl space-y-1">
              <p className="text-[11px] text-rose-500 font-bold uppercase tracking-wider">JUMLAH PELANGGARAN DETECTED</p>
              <p className="text-2xl font-mono font-black text-rose-600">{violationCount} Kali</p>
            </div>

            <p className="text-[11px] text-slate-400">
              *Tindakan menutup tab kembali akan memicu penguncian otomatis akun ujian CBT Anda.
            </p>

            <button
              onClick={() => {
                setShowInfractionAlert(false);
                requestFullscreenIfPossible();
              }}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 rounded-lg text-xs tracking-wide transition-all uppercase cursor-pointer"
            >
              Saya Berjanji Tidak Mengulangi &amp; Lanjutkan Ujian
            </button>
          </div>
        </div>
      )}

      {/* SELESAI PAKSA CONFIRMATION MODAL OVERLAY */}
      {showConfirmSubmit && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-9999 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#232333] border border-slate-150 dark:border-slate-800 max-w-md w-full rounded-2xl p-6 text-center space-y-5 shadow-2xl relative">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${
              unansweredCountState > 0 ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-500' : 'bg-[#e7e7ff] dark:bg-indigo-950/20 text-[#696cff]'
            }`}>
              {unansweredCountState > 0 ? <AlertTriangle size={30} /> : <CheckCircle size={30} />}
            </div>
            
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-wider">
                {unansweredCountState > 0 ? 'Peringatan: Belum Selesai!' : 'Konfirmasi Kumpulkan Ujian'}
              </h3>
              <p className="text-xs text-slate-450 dark:text-slate-400">
                Sesi Ujian: <span className="font-bold text-slate-700 dark:text-slate-350">{activeExam?.title}</span>
              </p>
            </div>

            {unansweredCountState > 0 ? (
              <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 rounded-xl space-y-1.5 text-left">
                <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                  Butir Pertanyaan Kosong
                </p>
                <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed">
                  Terdapat <strong className="text-amber-600 dark:text-amber-400 text-sm font-black">{unansweredCountState} soal</strong> yang masih kosong belum dijawab dari total <strong className="font-bold">{questions.length} soal</strong>.
                </p>
              </div>
            ) : (
              <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl space-y-1.5 text-left">
                <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                  Seluruh Soal Terjawab
                </p>
                <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed">
                  Luar biasa! Seluruh <strong className="text-emerald-600 dark:text-emerald-400 text-sm font-black">{questions.length} soal</strong> telah berhasil Anda jawab dengan lengkap.
                </p>
              </div>
            )}

            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-left space-y-1">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">Sisa Waktu Pengerjaan</span>
              <span className="text-sm font-mono font-black text-rose-500">{getTimerString()}</span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Apakah Anda yakin ingin melakukan <strong className="text-rose-600 dark:text-rose-400">Selesai Paksa</strong> dan mengumpulkan lembar jawaban sekarang? Sisa waktu Anda akan dibatalkan secara permanen.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmSubmit(false)}
                className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-extrabold py-3 rounded-xl text-xs transition-colors cursor-pointer"
              >
                TIDAK, BATAL
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentAttempt) {
                    handleSubmitExamDirectly(currentAttempt.id);
                  }
                  setShowConfirmSubmit(false);
                }}
                className={`w-full text-white font-extrabold py-3 rounded-xl text-xs transition-colors cursor-pointer shadow-md ${
                  unansweredCountState > 0 ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#696cff] hover:bg-[#5f61e6]'
                }`}
              >
                YA, SELESAI PAKSA
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW A: UNLOCK AND TOKEN REQUEST SCREEN */}
      {!currentAttempt && !isExamCompleted && (
        <div className="max-w-md mx-auto bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl p-6 text-center space-y-5 shadow-sm">
          <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-950/20 text-[#696cff] flex items-center justify-center rounded-xl mx-auto shadow-sm">
            <Lock size={22} />
          </div>
          
          <div className="space-y-1">
            <h3 className="font-bold text-slate-800 dark:text-white text-base">Masuk Ruang Kelas Ujian</h3>
            <p className="text-xs text-slate-400">Silakan masukkan token ujian yang dibagikan oleh guru untuk mengakses lembar soal paket Anda.</p>
          </div>

          <form onSubmit={handleVerifyToken} className="space-y-4 text-xs text-left">
            <div>
              <label className="block text-slate-450 dark:text-slate-400 font-bold mb-1 uppercase tracking-wider">Token CBT</label>
              <div className="flex bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-150 dark:border-slate-800 focus-within:border-[#696cff] items-center gap-2">
                <Key size={16} className="text-slate-400" />
                <input 
                  type="text" 
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Contoh: MAT123 atau FIS456" 
                  className="bg-transparent border-none w-full focus:outline-none uppercase font-mono font-bold tracking-widest text-[#696cff] placeholder-slate-400" 
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-[#696cff]/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Verifikasi &amp; Ambil Soal</span>
              <ArrowRight size={14} />
            </button>
          </form>

          <div className="border-t border-dashed border-slate-150 dark:border-slate-800 pt-3 text-[11px] text-slate-400">
            *Pastikan baterai handphone/laptop Anda terisi serta jangan menutup browser saat ujian dimulai.
          </div>
        </div>
      )}

      {/* VIEW B: ONGOING EXAM CBT SCREEN (ACTIVE STATE) */}
      {currentAttempt && activeExam && activeQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Main Question Box Area */}
          <div className="lg:col-span-3 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm text-xs flex flex-col justify-between overflow-hidden">
            {/* Exam Header */}
            <div className="bg-[#696cff] text-white p-4 flex justify-between items-center flex-wrap gap-2">
              <div className="leading-tight">
                <h4 className="font-bold text-sm tracking-wide">{activeExam.title}</h4>
                <p className="text-[10px] text-white/80 font-mono">Kode-CBT: {activeExam.token} - Nomor Soal {currentQIndex + 1}</p>
              </div>
              
              {/* Anti-cheat Infraction warning banner */}
              {violationCount > 0 && (
                <span className="bg-rose-600 text-white font-extrabold px-2.5 py-1 rounded-md text-[10px] animate-pulse flex items-center gap-1">
                  <ShieldAlert size={12} />
                  Peringatan: {violationCount} Pelanggaran Tab
                </span>
              )}
            </div>

            {/* Question Text details */}
            <div className="p-6 sm:p-8 space-y-6 flex-1">
              <div className="space-y-4">
                <p className="text-slate-400 font-bold uppercase tracking-wider">Butir Pertanyaan Ke {currentQIndex + 1} dari {questions.length}</p>
                <h2 className="text-sm sm:text-base font-bold text-slate-850 dark:text-zinc-100 leading-relaxed">
                  {activeQuestion.question_text}
                </h2>
              </div>

              {/* Action Option Buttons */}
              <div className="grid grid-cols-1 gap-3 max-w-2xl pt-2">
                {[
                  { label: 'A', text: activeQuestion.option_a },
                  { label: 'B', text: activeQuestion.option_b },
                  { label: 'C', text: activeQuestion.option_c },
                  { label: 'D', text: activeQuestion.option_d },
                  { label: 'E', text: activeQuestion.option_e },
                ].map((opt) => {
                  const isSelected = selectedAnswers[activeQuestion.id] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      onClick={() => handleSelectOption(opt.label as any)}
                      className={`w-full text-left p-4 rounded-xl border flex items-center gap-4 transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-[#696cff] bg-[#696cff]/5 text-[#696cff] font-bold shadow-sm'
                          : 'border-slate-150 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-705 dark:text-slate-300'
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold ${
                        isSelected 
                          ? 'bg-[#696cff] text-white' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}>
                        {opt.label}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Footer controllers */}
            <div className="border-t border-slate-100 dark:border-slate-850 p-4 bg-slate-50 dark:bg-[#1a1a2b] flex justify-between items-center">
              <button
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex(prev => Math.max(prev - 1, 0))}
                className="px-4 py-2 bg-slate-205 hover:bg-slate-300 dark:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-350 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft size={14} />
                Sebelumnya
              </button>

              <button
                onClick={() => {
                  setMarkedFlag(prev => ({ ...prev, [activeQuestion.id]: !prev[activeQuestion.id] }));
                }}
                className={`px-3 py-2 rounded-lg font-bold ${
                  markedFlag[activeQuestion.id] 
                    ? 'bg-amber-400 text-white' 
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                🚩 Tandai Ragu-Ragu
              </button>

              <button
                onClick={() => {
                  if (currentQIndex < questions.length - 1) {
                    setCurrentQIndex(prev => prev + 1);
                  } else {
                    handleManualSubmitTrigger();
                  }
                }}
                className={`px-4 py-2 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                  currentQIndex === questions.length - 1 ? 'bg-emerald-650 bg-emerald-600 hover:bg-emerald-500' : 'bg-[#696cff] hover:bg-[#5f61e6]'
                }`}
              >
                <span>{currentQIndex === questions.length - 1 ? 'Selesai &amp; Kirim' : 'Selanjutnya'}</span>
                {currentQIndex !== questions.length - 1 && <ArrowRight size={14} />}
              </button>
            </div>
          </div>

          {/* Right Timer & Questionnaire Navigator Grid Card */}
          <div className="space-y-6 text-xs text-slate-800 dark:text-zinc-100">
            {/* Timer card widget */}
            <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center flex flex-col justify-center items-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/20 text-[#696cff] flex items-center justify-center">
                <Clock size={18} className="animate-spin-slow text-[#696cff]" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sisa Waktu Pengerjaan</p>
                <h2 className="text-xl font-mono font-black text-rose-500 mt-0.5 tracking-widest">{getTimerString()}</h2>
              </div>
            </div>

            {/* Sync & Refresh Widget */}
            <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 flex items-center justify-center">
                  <RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-800 dark:text-white text-xs">Aksi Lembar Ujian</h4>
                  <p className="text-[9px] text-slate-400">Penyimpanan &amp; pengumpulan ujian</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleSyncAndRefresh}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer text-xs transition-colors shadow-sm"
                  title="Simpan semua lembar jawaban dan segarkan koneksi database"
                >
                  <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
                  <span>{syncing ? 'Menyimpan...' : 'Simpan &amp; Refresh'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleManualSubmitTrigger}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer text-xs transition-colors shadow-sm"
                  title="Selesaikan pengerjaan dan kumpulkan ujian"
                >
                  <CheckCircle size={14} />
                  <span>Selesai &amp; Kirim Ujian</span>
                </button>
              </div>

              {syncMessage && (
                <div className={`p-2 rounded-lg text-[10px] leading-tight font-semibold border ${
                  syncStatus === 'success' 
                    ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30' 
                    : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/30'
                }`}>
                  {syncMessage}
                </div>
              )}
            </div>

            {/* Checklist index map */}
            <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h4 className="font-extrabold pb-2 border-b border-slate-100 dark:border-slate-800">Navigasi Lembar Soal</h4>
              
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = selectedAnswers[q.id];
                  const isRagu = markedFlag[q.id];
                  const isCurrent = idx === currentQIndex;

                  let colorClass = "bg-slate-100 dark:bg-slate-800 text-slate-500 border border-transparent";
                  if (isAnswered) colorClass = "bg-emerald-500 text-white";
                  if (isRagu) colorClass = "bg-amber-400 text-white";
                  if (isCurrent) colorClass += " ring-2 ring-[#696cff] ring-offset-2 dark:ring-offset-[#232333]";

                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQIndex(idx)}
                      className={`h-9 w-full rounded-lg font-bold flex items-center justify-center transition-all cursor-pointer ${colorClass}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Legend details */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-500 block"></span>
                  <span>Sudah Terjawab</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-400 block"></span>
                  <span>Ditandai Ragu-Ragu</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800 block"></span>
                  <span>Belum Terjawab</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* VIEW C: EXAM CONGRATULATION PAGE (SUBMISSION OUTCOME STATEMENT) */}
      {isExamCompleted && latestResult && (
        <div className="max-w-md mx-auto bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-2xl p-6 text-center space-y-6 shadow-2xl animate-in zoom-in duration-250">
          <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 flex items-center justify-center rounded-full mx-auto scale-110">
            <CheckCircle size={32} />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-black text-slate-800 dark:text-white uppercase tracking-wider">UJIAN SELESAI DIKIRIM</h2>
            <p className="text-xs text-slate-400 leading-relaxed">Selamat! Anda telah sukses menuntaskan lembar soal ujian sekolah secara jujur dan tertib.</p>
          </div>

          {/* Detailed outcomes widget summary */}
          <div className="p-4 bg-slate-50 dark:bg-[#1c1c2b] rounded-xl space-y-3 text-xs text-left">
            <div className="flex justify-between font-bold border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <span className="text-slate-400">Total Soal :</span>
              <span className="text-slate-800 dark:text-white">{latestResult.total_questions} butir</span>
            </div>
            <div className="flex justify-between font-bold border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <span className="text-slate-400 text-emerald-500">Jawaban Benar :</span>
              <span className="text-emerald-500 font-extrabold">{latestResult.correct_answers}</span>
            </div>
            <div className="flex justify-between font-bold border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <span className="text-slate-400 text-rose-500">Jawaban Salah :</span>
              <span className="text-rose-500 font-extrabold">{latestResult.wrong_answers}</span>
            </div>
            <div className="flex justify-between font-bold pt-1 text-sm">
              <span className="font-extrabold text-[#696cff]">SKOR AKHIR :</span>
              <span className="font-black text-[#696cff] text-base">{latestResult.score} / 100</span>
            </div>
          </div>

          <div className="p-3 rounded-lg text-xs font-bold uppercase tracking-wide bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600">
            Status Kelulusan: {latestResult.is_passed ? 'LULUS AMBANG KKM' : 'DIBAWAH KKM (REMEDIAL)'}
          </div>

          <button
            onClick={() => {
              setIsExamCompleted(false);
              setLatestResult(null);
            }}
            className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-[#696cff]/20 cursor-pointer"
          >
            Kembali ke Beranda Ujian
          </button>
        </div>
      )}

    </div>
  );
}
