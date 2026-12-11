import { getSupabaseClient } from './supabaseClient';
import { db } from './db';
import { User, Subject, Exam, Question, ExamQuestion, ExamAttempt, Answer, ExamResult, AppSettings } from '../types';

export interface SyncProgress {
  subjects: { pushed: number; pulled: number };
  users: { pushed: number; pulled: number };
  exams: { pushed: number; pulled: number };
  questions: { pushed: number; pulled: number };
  exam_questions: { pushed: number; pulled: number };
  exam_attempts: { pushed: number; pulled: number };
  answers: { pushed: number; pulled: number };
  exam_results: { pushed: number; pulled: number };
}

// Map the items to DB schema compatible with either UUID or text PKs
export const pushToSupabase = async (): Promise<{ success: boolean; message: string; details?: any }> => {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, message: 'Supabase belum dikonfigurasikan atau tidak aktif.' };
  }

  try {
    // 0. Fetch remote subjects to resolve possible unique constraint conflicts on 'code'
    let remoteSubjects: any[] = [];
    try {
      const { data } = await supabase.from('subjects').select('id, name, code');
      if (data) {
        remoteSubjects = data;
      }
    } catch (e) {
      console.warn('Failed to fetch remote subjects for deduplication:', e);
    }

    const localSubjects = db.getSubjects();
    const subjectIdMap: Record<string, string> = {};
    const finalSubjectsMap: Map<string, { id: string; name: string; code: string }> = new Map();

    // First pass: identify mapping of local ID to target remote ID based on remote matches
    localSubjects.forEach(s => {
      const sanitizedCode = s.code ? s.code.trim() : '';
      const fallbackCode = sanitizedCode || `SBJ-${s.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 10)}-${s.id.replace('sbj-', '').substring(0, 5)}`;
      
      // Check remote conflict by ID first
      const remoteById = remoteSubjects.find(r => r.id === s.id);
      // Check remote conflict by Code next (case-insensitive)
      const remoteByCode = remoteSubjects.find(
        r => r.code && r.code.trim().toUpperCase() === fallbackCode.trim().toUpperCase()
      );

      if (remoteByCode) {
        // Code matches an existing remote subject. Map this local subject's ID to the remote ID.
        subjectIdMap[s.id] = remoteByCode.id;
      } else if (remoteById) {
        // ID matches, use this ID
        subjectIdMap[s.id] = s.id;
      } else {
        // No remote match yet
        subjectIdMap[s.id] = s.id;
      }
    });

    // Second pass: Deduplicate and resolve internal conflicts among local subjects mapping to the same target ID or same code
    localSubjects.forEach(s => {
      const targetId = subjectIdMap[s.id];
      const sanitizedCode = s.code ? s.code.trim() : '';
      const fallbackCode = sanitizedCode || `SBJ-${s.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 10)}-${s.id.replace('sbj-', '').substring(0, 5)}`;

      // Check if we already have this targetId in finalSubjectsMap
      if (finalSubjectsMap.has(targetId)) {
        // Already mapped. If this local subject has a different ID, map it to targetId
        if (s.id !== targetId) {
          subjectIdMap[s.id] = targetId;
        }
        return;
      }

      // Check if we already have an item with the same code (case-insensitive) in finalSubjectsMap
      let codeConflictId: string | null = null;
      for (const item of finalSubjectsMap.values()) {
        if (item.code.toUpperCase() === fallbackCode.toUpperCase()) {
          codeConflictId = item.id;
          break;
        }
      }

      if (codeConflictId) {
        // Code is already occupied by another subject in our final list. Map this local ID to that existing subject's ID.
        subjectIdMap[s.id] = codeConflictId;
      } else {
        // Unique! Add to final list.
        finalSubjectsMap.set(targetId, {
          id: targetId,
          name: s.name ? s.name.trim() : 'Mata Pelajaran',
          code: fallbackCode
        });
      }
    });

    const subjectsToUpsert = Array.from(finalSubjectsMap.values());

    // 1. Push subjects
    if (subjectsToUpsert.length > 0) {
      const { error } = await supabase.from('subjects').upsert(subjectsToUpsert);
      if (error) return { success: false, message: 'Gagal sinkronisasi data Mata Pelajaran (subjects).', details: error };
    }

    // 2. Push users
    const localUsers = db.getUsers();
    if (localUsers.length > 0) {
      const { error } = await supabase.from('users').upsert(
        localUsers.map(u => ({
          id: u.id,
          nip_or_nis: u.nip_or_nis,
          name: u.name,
          role: u.role,
          password_hash: u.password, // map password as password_hash
          agama: u.agama || null,
          jurusan: u.jurusan || null,
          kelas: u.kelas || null,
          rombel: u.rombel || null
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Pengguna (users).', details: error };
    }

    // 3. Push exams
    const localExams = db.getExams();
    if (localExams.length > 0) {
      const { error } = await supabase.from('exams').upsert(
        localExams.map(e => ({
          id: e.id,
          title: e.title,
          token: e.token,
          duration_minutes: e.duration_minutes,
          subject_id: subjectIdMap[e.subject_id] || e.subject_id,
          date: e.date,
          status: e.status,
          pass_percentage: e.pass_percentage
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Jadwal Ujian (exams).', details: error };
    }

    // 4. Push questions
    const localQuestions = db.getQuestions();
    if (localQuestions.length > 0) {
      const { error } = await supabase.from('questions').upsert(
        localQuestions.map(q => ({
          id: q.id,
          subject_id: subjectIdMap[q.subject_id] || q.subject_id,
          question_text: q.question_text,
          option_a: q.option_a || '',
          option_b: q.option_b || '',
          option_c: q.option_c || '-',
          option_d: q.option_d || '-',
          option_e: q.option_e || '-',
          correct_option: q.correct_option
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Bank Soal (questions).', details: error };
    }

    // 5. Push exam questions map
    const localExamQuestions = db.getExamQuestions();
    if (localExamQuestions.length > 0) {
      const { error } = await supabase.from('exam_questions').upsert(
        localExamQuestions.map(eq => ({
          id: eq.id,
          exam_id: eq.exam_id,
          question_id: eq.question_id
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Map Soal Ujian (exam_questions).', details: error };
    }

    // 6. Push attempts
    const localAttempts = db.getAttempts();
    if (localAttempts.length > 0) {
      const { error } = await supabase.from('exam_attempts').upsert(
        localAttempts.map(a => ({
          id: a.id,
          student_id: a.student_id,
          exam_id: a.exam_id,
          start_time: a.start_time,
          end_time: a.end_time || null,
          status: a.status,
          tab_violations: a.tab_violations,
          remaining_seconds: a.remaining_seconds,
          current_question_index: a.current_question_index
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Akses Ujian (exam_attempts).', details: error };
    }

    // 7. Push answers
    const localAnswers = db.getAnswers();
    if (localAnswers.length > 0) {
      const { error } = await supabase.from('answers').upsert(
        localAnswers.map(ans => ({
          id: ans.id,
          attempt_id: ans.attempt_id,
          question_id: ans.question_id,
          chosen_option: ans.chosen_option
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Jawaban Siswa (answers).', details: error };
    }

    // 8. Push results
    const localResults = db.getResults();
    if (localResults.length > 0) {
      const { error } = await supabase.from('exam_results').upsert(
        localResults.map(r => ({
          id: r.id,
          attempt_id: r.attempt_id,
          student_id: r.student_id,
          exam_id: r.exam_id,
          score: r.score,
          correct_answers: r.correct_answers,
          wrong_answers: r.wrong_answers,
          total_questions: r.total_questions,
          is_passed: r.is_passed,
          created_at: r.created_at
        }))
      );
      if (error) return { success: false, message: 'Gagal sinkronisasi data Nilai Mandiri (exam_results).', details: error };
    }

    // Heal/save resolved subject IDs locally to ensure permanent consistency with Cloud database
    if (Object.keys(subjectIdMap).length > 0) {
      try {
        const currentSubjects = db.getSubjects().map(s => {
          if (subjectIdMap[s.id]) {
            return { ...s, id: subjectIdMap[s.id] };
          }
          return s;
        });
        db.saveSubjects(currentSubjects);

        const currentExams = db.getExams().map(e => {
          if (subjectIdMap[e.subject_id]) {
            return { ...e, subject_id: subjectIdMap[e.subject_id] };
          }
          return e;
        });
        db.saveExams(currentExams);

        const currentQuestions = db.getQuestions().map(q => {
          if (subjectIdMap[q.subject_id]) {
            return { ...q, subject_id: subjectIdMap[q.subject_id] };
          }
          return q;
        });
        db.saveQuestions(currentQuestions);
      } catch (healErr) {
        console.warn('Failed to heal local DB subject IDs:', healErr);
      }
    }

    return { success: true, message: 'Semua data lokal berhasil diunggah (upsert) ke database Supabase!' };
  } catch (err: any) {
    return { success: false, message: 'Terjadi kesalahan sistem saat mengunggah data.', details: err?.message || err };
  }
};

export const pullFromSupabase = async (): Promise<{ success: boolean; message: string; details?: any }> => {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, message: 'Supabase belum dikonfigurasikan atau tidak aktif.' };
  }

  try {
    // 1. Fetch subjects
    const { data: suSubjects, error: errS } = await supabase.from('subjects').select('*');
    if (errS) return { success: false, message: 'Gagal menarik data subjek.', details: errS };

    // 2. Fetch users
    const { data: suUsers, error: errU } = await supabase.from('users').select('*');
    if (errU) return { success: false, message: 'Gagal menarik data user.', details: errU };

    // 3. Fetch exams
    const { data: suExams, error: errE } = await supabase.from('exams').select('*');
    if (errE) return { success: false, message: 'Gagal menarik data jadwal ujian.', details: errE };

    // 4. Fetch questions
    const { data: suQuestions, error: errQ } = await supabase.from('questions').select('*');
    if (errQ) return { success: false, message: 'Gagal menarik data bank soal.', details: errQ };

    // 5. Fetch exam_questions
    const { data: suExamQ, error: errEQ } = await supabase.from('exam_questions').select('*');
    if (errEQ) return { success: false, message: 'Gagal menarik data map soal-ujian.', details: errEQ };

    // 6. Fetch exam_attempts
    const { data: suAttempts, error: errA } = await supabase.from('exam_attempts').select('*');
    if (errA) return { success: false, message: 'Gagal menarik data pengerjaan ujian.', details: errA };

    // 7. Fetch answers
    const { data: suAnswers, error: errAns } = await supabase.from('answers').select('*');
    if (errAns) return { success: false, message: 'Gagal menarik data jawaban.', details: errAns };

    // 8. Fetch exam_results
    const { data: suResults, error: errR } = await supabase.from('exam_results').select('*');
    if (errR) return { success: false, message: 'Gagal menarik data nilai hasil.', details: errR };

    // Merge/Write back to Local Storage
    if (suSubjects) {
      const subjects: Subject[] = suSubjects.map(s => ({ id: s.id, name: s.name, code: s.code }));
      db.saveSubjects(subjects);
    }
    if (suUsers) {
      const users: User[] = suUsers.map(u => ({
        id: u.id,
        nip_or_nis: u.nip_or_nis,
        name: u.name,
        role: u.role as any,
        password: u.password_hash,
        agama: u.agama,
        jurusan: u.jurusan,
        kelas: u.kelas,
        rombel: u.rombel
      }));
      db.saveUsers(users);
    }
    if (suExams) {
      const exams: Exam[] = suExams.map(e => ({
        id: e.id,
        title: e.title,
        token: e.token,
        duration_minutes: e.duration_minutes,
        subject_id: e.subject_id,
        date: e.date,
        status: e.status as any,
        pass_percentage: e.pass_percentage
      }));
      db.saveExams(exams);
    }
    if (suQuestions) {
      const questions: Question[] = suQuestions.map(q => ({
        id: q.id,
        subject_id: q.subject_id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        option_e: q.option_e || '',
        correct_option: q.correct_option as any
      }));
      db.saveQuestions(questions);
    }
    if (suExamQ) {
      const examQuestions: ExamQuestion[] = suExamQ.map(eq => ({
        id: eq.id,
        exam_id: eq.exam_id,
        question_id: eq.question_id
      }));
      db.saveExamQuestions(examQuestions);
    }
    if (suAttempts) {
      const attempts: ExamAttempt[] = suAttempts.map(a => ({
        id: a.id,
        student_id: a.student_id,
        exam_id: a.exam_id,
        start_time: a.start_time,
        end_time: a.end_time,
        status: a.status as any,
        tab_violations: a.tab_violations,
        remaining_seconds: a.remaining_seconds,
        current_question_index: a.current_question_index
      }));
      db.saveAttempts(attempts);
    }
    if (suAnswers) {
      const answers: Answer[] = suAnswers.map(ans => ({
        id: ans.id,
        attempt_id: ans.attempt_id,
        question_id: ans.question_id,
        chosen_option: ans.chosen_option as any
      }));
      db.saveAnswers(answers);
    }
    if (suResults) {
      const results: ExamResult[] = suResults.map(r => ({
        id: r.id,
        attempt_id: r.attempt_id,
        student_id: r.student_id,
        exam_id: r.exam_id,
        score: r.score,
        correct_answers: r.correct_answers,
        wrong_answers: r.wrong_answers,
        total_questions: r.total_questions,
        is_passed: r.is_passed,
        created_at: r.created_at
      }));
      db.saveResults(results);
    }

    return { success: true, message: 'Semua data dari Supabase berhasil ditarik dan disinkronisasikan ke dalam sistem lokal!' };
  } catch (err: any) {
    return { success: false, message: 'Gagal menarik data dari server Supabase.', details: err?.message || err };
  }
};
