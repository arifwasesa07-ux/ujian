import { User, Subject, Exam, Question, ExamQuestion, ExamAttempt, Answer, ExamResult, AppSettings } from '../types';

// Helper to generate IDs
export const generateId = () => Math.random().toString(36).substring(2, 11);

// Standard Key Constants for LocalStorage
const KEYS = {
  USERS: 'ujian_users',
  SUBJECTS: 'ujian_subjects',
  EXAMS: 'ujian_exams',
  QUESTIONS: 'ujian_questions',
  EXAM_QUESTIONS: 'ujian_exam_questions',
  EXAM_ATTEMPTS: 'ujian_exam_attempts',
  ANSWERS: 'ujian_answers',
  EXAM_RESULTS: 'ujian_exam_results',
  SETTINGS: 'ujian_settings',
  THEME: 'ujian_theme',
};

// Initial Seed Data
const initialUsers: User[] = [
  { id: 'usr-admin', nip_or_nis: 'admin', name: 'Admin Sekolah', role: 'admin', password: 'admin' },
  { id: 'usr-guru1', nip_or_nis: '198005122005011002', name: 'Drs. Budi Santoso, M.Pd.', role: 'guru', password: 'password123' },
  { id: 'usr-guru2', nip_or_nis: '198503202010022001', name: 'Rina Wijayanti, S.Pd.', role: 'guru', password: 'password123' },
  { id: 'usr-siswa1', nip_or_nis: '21220101', name: 'Ahmad Fauzi', role: 'siswa', password: 'password123', agama: 'Islam', jurusan: 'MIPA', kelas: 'XII', rombel: 'XII MIPA 1' },
  { id: 'usr-siswa2', nip_or_nis: '21220102', name: 'Jessica Clara', role: 'siswa', password: 'password123', agama: 'Kristen', jurusan: 'IPS', kelas: 'XII', rombel: 'XII IPS 2' },
  { id: 'usr-siswa3', nip_or_nis: '21220103', name: 'I Dewa Gede Raka', role: 'siswa', password: 'password123', agama: 'Hindu', jurusan: 'MIPA', kelas: 'XII', rombel: 'XII MIPA 2' },
];

const initialSubjects: Subject[] = [
  { id: 'sbj-01', name: 'Matematika Peminatan', code: 'MAT-XII' },
  { id: 'sbj-02', name: 'Bahasa Indonesia', code: 'IND-XII' },
  { id: 'sbj-03', name: 'Fisika', code: 'FIS-XII' },
  { id: 'sbj-04', name: 'Sejarah Indonesia', code: 'SEJ-XII' },
  { id: 'sbj-05', name: 'Pendidikan Agama Islam', code: 'PAI-XII' },
];

const initialExams: Exam[] = [
  { id: 'exm-01', title: 'Ujian Akhir Semester Ganjil Matematika', token: 'MAT123', duration_minutes: 60, subject_id: 'sbj-01', date: '2026-06-25', status: 'active', pass_percentage: 70, kelas: 'XII', jurusan: 'RPL' },
  { id: 'exm-02', title: 'Penilaian Tengah Semester Fisika', token: 'FIS456', duration_minutes: 45, subject_id: 'sbj-03', date: '2026-06-26', status: 'active', pass_percentage: 65, kelas: 'XII', jurusan: 'ATP' },
  { id: 'exm-03', title: 'Ujian Tengah Semester Pendidikan Agama Islam', token: '123PAI', duration_minutes: 60, subject_id: 'sbj-05', date: '2026-06-27', status: 'active', pass_percentage: 70, kelas: 'XII', jurusan: 'Semua Jurusan' },
];

const initialQuestions: Question[] = [
  // Matematika Questions
  {
    id: 'qst-mat1',
    subject_id: 'sbj-01',
    question_text: 'Berapakah hasil dari INTEGRAL batas atas 2 dan batas bawah 0 untuk fungsi (3x^2 + 2x) dx?',
    option_a: '12',
    option_b: '10',
    option_c: '14',
    option_d: '16',
    option_e: '18',
    correct_option: 'A',
  },
  {
    id: 'qst-mat2',
    subject_id: 'sbj-01',
    question_text: 'Akar-akar persamaan kuadrat x^2 - 5x + 6 = 0 adalah x1 dan x2. Nilai dari x1^2 + x2^2 adalah...',
    option_a: '12',
    option_b: '13',
    option_c: '25',
    option_d: '19',
    option_e: '11',
    correct_option: 'B',
  },
  {
    id: 'qst-mat3',
    subject_id: 'sbj-01',
    question_text: 'Nilai dari limit x mendekati 0 untuk sin(4x) / tan(2x) adalah...',
    option_a: '1',
    option_b: '2',
    option_c: '4',
    option_d: '0.5',
    option_e: '0',
    correct_option: 'B',
  },
  {
    id: 'qst-mat4',
    subject_id: 'sbj-01',
    question_text: 'Turunan pertama dari f(x) = sin^3(2x) adalah f\'(x) = ...',
    option_a: '3 sin^2(2x) cos(2x)',
    option_b: '6 sin^2(2x) cos(2x)',
    option_c: '6 sin(2x) cos^2(2x)',
    option_d: '2 sin^2(2x)',
    option_e: '2 sin(2x) cos(2x)',
    correct_option: 'B',
  },
  {
    id: 'qst-mat5',
    subject_id: 'sbj-01',
    question_text: 'Panjang proyeksi orthogonal vektor a = [2, -1, 4] pada b = [1, 2, 2] adalah...',
    option_a: '8/3',
    option_b: '2',
    option_c: '3',
    option_d: '10/3',
    option_e: '4',
    correct_option: 'A',
  },
  // Fisika Questions
  {
    id: 'qst-fis1',
    subject_id: 'sbj-03',
    question_text: 'Sebuah pegas yang digantungkan vertikal bertambah panjang 4 cm ketika diberi beban 2 kg. Energi potensial pegas adalah...',
    option_a: '0.4 Joule',
    option_b: '0.2 Joule',
    option_c: '0.8 Joule',
    option_d: '4.0 Joule',
    option_e: '2.0 Joule',
    correct_option: 'A',
  },
  {
    id: 'qst-fis2',
    subject_id: 'sbj-03',
    question_text: 'Sebuah benda berotasi dengan kecepatan sudut konstan 10 rad/s. Jika momen inersianya 2 kg.m^2, berapakah momentum angular benda tersebut?',
    option_a: '5 kg.m^2/s',
    option_b: '20 kg.m^2/s',
    option_c: '10 kg.m^2/s',
    option_d: '40 kg.m^2/s',
    option_e: '30 kg.m^2/s',
    correct_option: 'B',
  },
  // Pendidikan Agama Islam Questions
  {
    id: 'qst-pai1',
    subject_id: 'sbj-05',
    question_text: 'Di antara rukun Islam yang ketiga adalah...',
    option_a: 'Mengucapkan dua kalimat syahadat',
    option_b: 'Mendirikan shalat',
    option_c: 'Membayar zakat',
    option_d: 'Menjalankan puasa Ramadhan',
    option_e: 'Menunaikan ibadah haji',
    correct_option: 'C',
  },
  {
    id: 'qst-pai2',
    subject_id: 'sbj-05',
    question_text: 'Kitab suci Al-Quran diturunkan kepada Nabi...',
    option_a: 'Nabi Isa AS',
    option_b: 'Nabi Musa AS',
    option_c: 'Nabi Daud AS',
    option_d: 'Nabi Ibrahim AS',
    option_e: 'Nabi Muhammad SAW',
    correct_option: 'E',
  },
  {
    id: 'qst-pai3',
    subject_id: 'sbj-05',
    question_text: 'Perilaku jujur dan dapat dipercaya dalam Islam disebut dengan istilah...',
    option_a: 'Amanah',
    option_b: 'Fathanah',
    option_c: 'Tabligh',
    option_d: 'Shiddiq',
    option_e: 'Istiqamah',
    correct_option: 'A',
  },
  {
    id: 'qst-pai4',
    subject_id: 'sbj-05',
    question_text: 'Hukum menuntut ilmu bagi setiap muslim laki-laki dan perempuan adalah...',
    option_a: 'Sunnah muakkad',
    option_b: 'Fardhu ain',
    option_c: 'Fardhu kifayah',
    option_d: 'Mubah',
    option_e: 'Makruh',
    correct_option: 'B',
  },
  {
    id: 'qst-pai5',
    subject_id: 'sbj-05',
    question_text: 'Sikap berserah diri kepada kehendak Allah SWT setelah melakukan usaha secara maksimal disebut...',
    option_a: 'Tawadhu',
    option_b: 'Qanaah',
    option_c: 'Tawakal',
    option_d: 'Tasamuh',
    option_e: 'Istiqamah',
    correct_option: 'C',
  }
];

const initialExamQuestions: ExamQuestion[] = [
  { id: 'eq-1', exam_id: 'exm-01', question_id: 'qst-mat1' },
  { id: 'eq-2', exam_id: 'exm-01', question_id: 'qst-mat2' },
  { id: 'eq-3', exam_id: 'exm-01', question_id: 'qst-mat3' },
  { id: 'eq-4', exam_id: 'exm-01', question_id: 'qst-mat4' },
  { id: 'eq-5', exam_id: 'exm-01', question_id: 'qst-mat5' },
  { id: 'eq-6', exam_id: 'exm-02', question_id: 'qst-fis1' },
  { id: 'eq-7', exam_id: 'exm-02', question_id: 'qst-fis2' },
  { id: 'eq-8', exam_id: 'exm-03', question_id: 'qst-pai1' },
  { id: 'eq-9', exam_id: 'exm-03', question_id: 'qst-pai2' },
  { id: 'eq-10', exam_id: 'exm-03', question_id: 'qst-pai3' },
  { id: 'eq-11', exam_id: 'exm-03', question_id: 'qst-pai4' },
  { id: 'eq-12', exam_id: 'exm-03', question_id: 'qst-pai5' },
];

const initialSettings: AppSettings = {
  school_name: 'SMK Negeri 1 Way Kenanga',
  city_or_regency: 'Kota Jakarta Selatan',
  address: 'Jl. Merdeka Belajar No. 45, Kebayoran Baru, Jakarta Selatan',
  principal_name: 'Dr. H. Ahmad Fauzan, M.Pd.',
  principal_nip: '19720815 199803 1 003',
  academic_year: '2026/2027',
  cop_school_name: 'SURAT KEPUTUSAN KELULUSAN & KARTU HASIL UJIAN',
};

// Initial setup helper
const getStoredOrSeed = <T>(key: string, seed: T): T => {
  const item = localStorage.getItem(key);
  if (item) {
    try {
      return JSON.parse(item) as T;
    } catch {
      return seed;
    }
  }
  localStorage.setItem(key, JSON.stringify(seed));
  return seed;
};

// Main Export Database Interface
export const db = {
  // Initializer
  init() {
    getStoredOrSeed(KEYS.USERS, initialUsers);
    getStoredOrSeed(KEYS.SUBJECTS, initialSubjects);
    getStoredOrSeed(KEYS.EXAMS, initialExams);
    getStoredOrSeed(KEYS.QUESTIONS, initialQuestions);
    getStoredOrSeed(KEYS.EXAM_QUESTIONS, initialExamQuestions);
    getStoredOrSeed(KEYS.EXAM_ATTEMPTS, []);
    getStoredOrSeed(KEYS.ANSWERS, []);
    getStoredOrSeed(KEYS.EXAM_RESULTS, []);
    const loadedSettings = getStoredOrSeed(KEYS.SETTINGS, initialSettings);
    // Auto-migrate old academic year to 2026/2027 if it hasn't been custom modified
    let needsSave = false;
    if (loadedSettings) {
      if (loadedSettings.academic_year === '2025/2026') {
        loadedSettings.academic_year = '2026/2027';
        needsSave = true;
      }
      if (loadedSettings.school_name === 'SMA Negeri 1 Nusantara') {
        loadedSettings.school_name = 'SMK Negeri 1 Way Kenanga';
        needsSave = true;
      }
      if (needsSave) {
        this.saveSettings(loadedSettings);
      }
    }

    // Programmatically inject Pendidikan Agama Islam subject, exam (PAI123) and questions if missing (for self-healing / migration of existing data)
    try {
      const currentSubjects = this.getSubjects();
      if (!currentSubjects.some(s => s.id === 'sbj-05')) {
        let code = 'PAI-XII';
        if (currentSubjects.some(s => s.code === 'PAI-XII')) {
          code = 'PAI-XII-ALT';
        }
        currentSubjects.push({ id: 'sbj-05', name: 'Pendidikan Agama Islam', code });
        this.saveSubjects(currentSubjects);
      }

      const currentExams = this.getExams();
      let updatedExams = false;
      currentExams.forEach(e => {
        if (e.token.toUpperCase() === 'PAI123') {
          e.token = '123PAI';
          updatedExams = true;
        }
      });
      if (!currentExams.some(e => e.id === 'exm-03' || e.token.toUpperCase() === '123PAI')) {
        currentExams.push({ id: 'exm-03', title: 'Ujian Tengah Semester Pendidikan Agama Islam', token: '123PAI', duration_minutes: 60, subject_id: 'sbj-05', date: '2026-06-27', status: 'active', pass_percentage: 70, kelas: 'XII', jurusan: 'Semua Jurusan' });
        updatedExams = true;
      }
      if (updatedExams) {
        this.saveExams(currentExams);
      }

      const currentQuestions = this.getQuestions();
      const paiQuestionsToInject: Question[] = [
        {
          id: 'qst-pai1',
          subject_id: 'sbj-05',
          question_text: 'Di antara rukun Islam yang ketiga adalah...',
          option_a: 'Mengucapkan dua kalimat syahadat',
          option_b: 'Mendirikan shalat',
          option_c: 'Membayar zakat',
          option_d: 'Menjalankan puasa Ramadhan',
          option_e: 'Menunaikan ibadah haji',
          correct_option: 'C',
        },
        {
          id: 'qst-pai2',
          subject_id: 'sbj-05',
          question_text: 'Kitab suci Al-Quran diturunkan kepada Nabi...',
          option_a: 'Nabi Isa AS',
          option_b: 'Nabi Musa AS',
          option_c: 'Nabi Daud AS',
          option_d: 'Nabi Ibrahim AS',
          option_e: 'Nabi Muhammad SAW',
          correct_option: 'E',
        },
        {
          id: 'qst-pai3',
          subject_id: 'sbj-05',
          question_text: 'Perilaku jujur dan dapat dipercaya dalam Islam disebut dengan istilah...',
          option_a: 'Amanah',
          option_b: 'Fathanah',
          option_c: 'Tabligh',
          option_d: 'Shiddiq',
          option_e: 'Istiqamah',
          correct_option: 'A',
        },
        {
          id: 'qst-pai4',
          subject_id: 'sbj-05',
          question_text: 'Hukum menuntut ilmu bagi setiap muslim laki-laki dan perempuan adalah...',
          option_a: 'Sunnah muakkad',
          option_b: 'Fardhu ain',
          option_c: 'Fardhu kifayah',
          option_d: 'Mubah',
          option_e: 'Makruh',
          correct_option: 'B',
        },
        {
          id: 'qst-pai5',
          subject_id: 'sbj-05',
          question_text: 'Sikap berserah diri kepada kehendak Allah SWT setelah melakukan usaha secara maksimal disebut...',
          option_a: 'Tawadhu',
          option_b: 'Qanaah',
          option_c: 'Tawakal',
          option_d: 'Tasamuh',
          option_e: 'Istiqamah',
          correct_option: 'C',
        }
      ];

      let addedAnyQ = false;
      paiQuestionsToInject.forEach(q => {
        if (!currentQuestions.some(existingQ => existingQ.id === q.id)) {
          currentQuestions.push(q);
          addedAnyQ = true;
        }
      });
      if (addedAnyQ) {
        this.saveQuestions(currentQuestions);
      }

      const currentExamQuestions = this.getExamQuestions();
      const mappingsToInject = [
        { id: 'eq-8', exam_id: 'exm-03', question_id: 'qst-pai1' },
        { id: 'eq-9', exam_id: 'exm-03', question_id: 'qst-pai2' },
        { id: 'eq-10', exam_id: 'exm-03', question_id: 'qst-pai3' },
        { id: 'eq-11', exam_id: 'exm-03', question_id: 'qst-pai4' },
        { id: 'eq-12', exam_id: 'exm-03', question_id: 'qst-pai5' },
      ];
      let addedAnyMap = false;
      mappingsToInject.forEach(m => {
        if (!currentExamQuestions.some(existingM => existingM.id === m.id)) {
          currentExamQuestions.push(m);
          addedAnyMap = true;
        }
      });
      if (addedAnyMap) {
        this.saveExamQuestions(currentExamQuestions);
      }
    } catch (err) {
      console.error("Migration error injecting PAI:", err);
    }
  },

  // USERS
  getUsers(): User[] {
    return getStoredOrSeed(KEYS.USERS, initialUsers);
  },
  saveUsers(users: User[]) {
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  },
  addUser(user: User) {
    const users = this.getUsers();
    const newUser = { ...user, id: user.id || 'usr-' + generateId() };
    users.push(newUser);
    this.saveUsers(users);
    return newUser;
  },
  updateUser(id: string, updatedUser: Partial<User>) {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index !== -1) {
      users[index] = { ...users[index], ...updatedUser };
      this.saveUsers(users);
      return users[index];
    }
    return null;
  },
  deleteUser(id: string) {
    const users = this.getUsers().filter(u => u.id !== id);
    this.saveUsers(users);
  },

  // SUBJECTS
  getSubjects(): Subject[] {
    return getStoredOrSeed(KEYS.SUBJECTS, initialSubjects);
  },
  saveSubjects(subjects: Subject[]) {
    localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(subjects));
  },
  addSubject(subject: Subject) {
    const subjs = this.getSubjects();
    const newSbj = { ...subject, id: 'sbj-' + generateId() };
    subjs.push(newSbj);
    this.saveSubjects(subjs);
    return newSbj;
  },
  updateSubject(id: string, name: string, code: string) {
    const subjs = this.getSubjects();
    const idx = subjs.findIndex(s => s.id === id);
    if (idx !== -1) {
      subjs[idx] = { ...subjs[idx], name, code };
      this.saveSubjects(subjs);
    }
  },
  deleteSubject(id: string) {
    const subjs = this.getSubjects().filter(s => s.id !== id);
    this.saveSubjects(subjs);

    // Cascade delete associated questions
    const qsts = this.getQuestions().filter(q => q.subject_id !== id);
    this.saveQuestions(qsts);

    // Get all exam IDs of this subject to clean up associations
    const exams = this.getExams();
    const examsToDelete = exams.filter(e => e.subject_id === id).map(e => e.id);
    const examsToKeep = exams.filter(e => e.subject_id !== id);
    this.saveExams(examsToKeep);

    // Clean up exam questions links
    const eq = this.getExamQuestions().filter(item => !examsToDelete.includes(item.exam_id));
    this.saveExamQuestions(eq);
  },

  // EXAMS
  getExams(): Exam[] {
    return getStoredOrSeed(KEYS.EXAMS, initialExams);
  },
  saveExams(exams: Exam[]) {
    localStorage.setItem(KEYS.EXAMS, JSON.stringify(exams));
  },
  addExam(exam: Omit<Exam, 'id'>) {
    const exams = this.getExams();
    const newExam = { ...exam, id: 'exm-' + generateId() };
    exams.push(newExam);
    this.saveExams(exams);
    return newExam;
  },
  updateExam(id: string, updatedExam: Partial<Exam>) {
    const exams = this.getExams();
    const idx = exams.findIndex(e => e.id === id);
    if (idx !== -1) {
      exams[idx] = { ...exams[idx], ...updatedExam };
      this.saveExams(exams);
      return exams[idx];
    }
    return null;
  },
  deleteExam(id: string) {
    const exams = this.getExams().filter(e => e.id !== id);
    this.saveExams(exams);
    // clean up associated link
    const examQsts = this.getExamQuestions().filter(eq => eq.exam_id !== id);
    this.saveExamQuestions(examQsts);
  },

  // QUESTIONS
  getQuestions(): Question[] {
    return getStoredOrSeed(KEYS.QUESTIONS, initialQuestions);
  },
  saveQuestions(questions: Question[]) {
    localStorage.setItem(KEYS.QUESTIONS, JSON.stringify(questions));
  },
  addQuestion(qst: Omit<Question, 'id'>) {
    const questions = this.getQuestions();
    const newQst = { ...qst, id: 'qst-' + generateId() };
    questions.push(newQst);
    this.saveQuestions(questions);
    return newQst;
  },
  updateQuestion(id: string, updatedQst: Partial<Question>) {
    const questions = this.getQuestions();
    const idx = questions.findIndex(q => q.id === id);
    if (idx !== -1) {
      questions[idx] = { ...questions[idx], ...updatedQst };
      this.saveQuestions(questions);
      return questions[idx];
    }
    return null;
  },
  deleteQuestion(id: string) {
    const questions = this.getQuestions().filter(q => q.id !== id);
    this.saveQuestions(questions);
    // remove mappings
    const examQsts = this.getExamQuestions().filter(eq => eq.question_id !== id);
    this.saveExamQuestions(examQsts);
  },

  // EXAM QUESTIONS mapping
  getExamQuestions(): ExamQuestion[] {
    return getStoredOrSeed(KEYS.EXAM_QUESTIONS, initialExamQuestions);
  },
  saveExamQuestions(eqs: ExamQuestion[]) {
    localStorage.setItem(KEYS.EXAM_QUESTIONS, JSON.stringify(eqs));
  },
  addQuestionToExam(examId: string, questionId: string) {
    const eqs = this.getExamQuestions();
    const exists = eqs.some(e => e.exam_id === examId && e.question_id === questionId);
    if (!exists) {
      const newMapping = { id: 'eq-' + generateId(), exam_id: examId, question_id: questionId };
      eqs.push(newMapping);
      this.saveExamQuestions(eqs);
    }
  },
  removeQuestionFromExam(examId: string, questionId: string) {
    const eqs = this.getExamQuestions().filter(e => !(e.exam_id === examId && e.question_id === questionId));
    this.saveExamQuestions(eqs);
  },
  getQuestionsForExam(examId: string) {
    const eqs = this.getExamQuestions().filter(eq => eq.exam_id === examId);
    const questions = this.getQuestions();
    
    let result = questions.filter(q => eqs.some(m => m.question_id === q.id));
    
    // Fallback: If no explicit mappings exist for this exam, but there are questions for its subject,
    // use those questions!
    if (result.length === 0) {
      const exam = this.getExams().find(e => e.id === examId);
      if (exam) {
        result = questions.filter(q => q.subject_id === exam.subject_id);
      }
    }
    return result;
  },

  // EXAM ATTEMPTS
  getAttempts(): ExamAttempt[] {
    return getStoredOrSeed<ExamAttempt[]>(KEYS.EXAM_ATTEMPTS, []);
  },
  saveAttempts(attempts: ExamAttempt[]) {
    localStorage.setItem(KEYS.EXAM_ATTEMPTS, JSON.stringify(attempts));
  },
  createAttempt(studentId: string, examId: string, durationMinutes: number): ExamAttempt {
    const attempts = this.getAttempts();
    const newAttempt: ExamAttempt = {
      id: 'att-' + generateId(),
      student_id: studentId,
      exam_id: examId,
      start_time: new Date().toISOString(),
      status: 'ongoing',
      tab_violations: 0,
      remaining_seconds: durationMinutes * 60,
      current_question_index: 0,
    };
    attempts.push(newAttempt);
    this.saveAttempts(attempts);
    return newAttempt;
  },
  updateAttempt(id: string, updated: Partial<ExamAttempt>) {
    const attempts = this.getAttempts();
    const idx = attempts.findIndex(a => a.id === id);
    if (idx !== -1) {
      attempts[idx] = { ...attempts[idx], ...updated };
      this.saveAttempts(attempts);
      return attempts[idx];
    }
    return null;
  },

  // ANSWERS (student submissions)
  getAnswers(): Answer[] {
    return getStoredOrSeed<Answer[]>(KEYS.ANSWERS, []);
  },
  saveAnswers(answers: Answer[]) {
    localStorage.setItem(KEYS.ANSWERS, JSON.stringify(answers));
  },
  saveAnswer(attemptId: string, questionId: string, chosenOption: 'A' | 'B' | 'C' | 'D' | 'E' | '') {
    const answers = this.getAnswers();
    const idx = answers.findIndex(a => a.attempt_id === attemptId && a.question_id === questionId);
    if (idx !== -1) {
      answers[idx].chosen_option = chosenOption;
    } else {
      answers.push({
        id: 'ans-' + generateId(),
        attempt_id: attemptId,
        question_id: questionId,
        chosen_option: chosenOption,
      });
    }
    this.saveAnswers(answers);
  },

  // EXAM RESULTS
  getResults(): ExamResult[] {
    return getStoredOrSeed<ExamResult[]>(KEYS.EXAM_RESULTS, []);
  },
  saveResults(results: ExamResult[]) {
    localStorage.setItem(KEYS.EXAM_RESULTS, JSON.stringify(results));
  },
  calculateAndSaveResult(attemptId: string): ExamResult | null {
    const attempts = this.getAttempts();
    const attempt = attempts.find(a => a.id === attemptId);
    if (!attempt) return null;

    // Load exam questions
    const examQuestions = this.getQuestionsForExam(attempt.exam_id);
    const answers = this.getAnswers().filter(ans => ans.attempt_id === attemptId);

    let correctCount = 0;
    examQuestions.forEach(q => {
      const studentAns = answers.find(ans => ans.question_id === q.id);
      if (studentAns && studentAns.chosen_option === q.correct_option) {
        correctCount += 1;
      }
    });

    const totalQCount = examQuestions.length || 1;
    const score = Math.round((correctCount / totalQCount) * 100);

    const exam = this.getExams().find(e => e.id === attempt.exam_id);
    const passPercentage = exam?.pass_percentage || 70;
    const isPassed = score >= passPercentage;

    const results = this.getResults();
    // remove prior result for same attempt if exists
    const cleanResults = results.filter(r => r.attempt_id !== attemptId);

    const newResult: ExamResult = {
      id: 'res-' + generateId(),
      attempt_id: attemptId,
      student_id: attempt.student_id,
      exam_id: attempt.exam_id,
      score,
      correct_answers: correctCount,
      wrong_answers: totalQCount - correctCount,
      total_questions: totalQCount,
      is_passed: isPassed,
      created_at: new Date().toISOString(),
    };

    cleanResults.push(newResult);
    this.saveResults(cleanResults);

    // Mark attempt as finished
    this.updateAttempt(attemptId, {
      status: 'finished',
      end_time: new Date().toISOString(),
    });

    return newResult;
  },

  // SETTINGS
  getSettings(): AppSettings {
    return getStoredOrSeed(KEYS.SETTINGS, initialSettings);
  },
  saveSettings(settings: AppSettings) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  // BACKUP & RESTORE
  exportBackup(): string {
    const data = {
      users: this.getUsers(),
      subjects: this.getSubjects(),
      exams: this.getExams(),
      questions: this.getQuestions(),
      examQuestions: this.getExamQuestions(),
      attempts: this.getAttempts(),
      answers: this.getAnswers(),
      results: this.getResults(),
      settings: this.getSettings(),
    };
    return JSON.stringify(data, null, 2);
  },

  importBackup(backupStr: string): boolean {
    try {
      const data = JSON.parse(backupStr);
      if (data.users) localStorage.setItem(KEYS.USERS, JSON.stringify(data.users));
      if (data.subjects) localStorage.setItem(KEYS.SUBJECTS, JSON.stringify(data.subjects));
      if (data.exams) localStorage.setItem(KEYS.EXAMS, JSON.stringify(data.exams));
      if (data.questions) localStorage.setItem(KEYS.QUESTIONS, JSON.stringify(data.questions));
      if (data.examQuestions) localStorage.setItem(KEYS.EXAM_QUESTIONS, JSON.stringify(data.examQuestions));
      if (data.attempts) localStorage.setItem(KEYS.EXAM_ATTEMPTS, JSON.stringify(data.attempts));
      if (data.answers) localStorage.setItem(KEYS.ANSWERS, JSON.stringify(data.answers));
      if (data.results) localStorage.setItem(KEYS.EXAM_RESULTS, JSON.stringify(data.results));
      if (data.settings) localStorage.setItem(KEYS.SETTINGS, JSON.stringify(data.settings));
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  },

  getSqlSchema(): string {
    return `-- =========================================================
-- DATABASE SCHEMA UJIAN SEKOLAH (SUPABASE / POSTGRES COMPATIBLE)
-- =========================================================

-- Disable trigger rules if needed for full synchronization.
-- We use VARCHAR(100) for IDs to maintain full offline-first LocalStorage consistency.

-- 1. Create table: subjects
CREATE TABLE IF NOT EXISTS public.subjects (
    id VARCHAR(100) PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create table: users (teachers, students, admin)
CREATE TABLE IF NOT EXISTS public.users (
    id VARCHAR(100) PRIMARY KEY,
    nip_or_nis VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('admin', 'guru', 'siswa')) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    agama VARCHAR(50),
    jurusan VARCHAR(50),
    kelas VARCHAR(20),
    rombel VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create table: exams
CREATE TABLE IF NOT EXISTS public.exams (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    token VARCHAR(50) NOT NULL,
    duration_minutes INT DEFAULT 60 NOT NULL,
    subject_id VARCHAR(100) REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
    date DATE NOT NULL,
    status VARCHAR(20) CHECK (status IN ('active', 'inactive')) DEFAULT 'inactive' NOT NULL,
    pass_percentage INT DEFAULT 70 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create table: questions
CREATE TABLE IF NOT EXISTS public.questions (
    id VARCHAR(100) PRIMARY KEY,
    subject_id VARCHAR(100) REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    option_e TEXT NOT NULL,
    correct_option CHAR(1) CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Create table: exam_questions (joining exams and questions)
CREATE TABLE IF NOT EXISTS public.exam_questions (
    id VARCHAR(100) PRIMARY KEY,
    exam_id VARCHAR(100) REFERENCES public.exams(id) ON DELETE CASCADE NOT NULL,
    question_id VARCHAR(100) REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    CONSTRAINT unique_exam_question UNIQUE(exam_id, question_id)
);

-- 6. Create table: exam_attempts
CREATE TABLE IF NOT EXISTS public.exam_attempts (
    id VARCHAR(100) PRIMARY KEY,
    student_id VARCHAR(100) REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    exam_id VARCHAR(100) REFERENCES public.exams(id) ON DELETE CASCADE NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) CHECK (status IN ('ongoing', 'finished')) DEFAULT 'ongoing' NOT NULL,
    tab_violations INT DEFAULT 0 NOT NULL,
    remaining_seconds INT NOT NULL,
    current_question_index INT DEFAULT 0 NOT NULL
);

-- 7. Create table: answers
CREATE TABLE IF NOT EXISTS public.answers (
    id VARCHAR(100) PRIMARY KEY,
    attempt_id VARCHAR(100) REFERENCES public.exam_attempts(id) ON DELETE CASCADE NOT NULL,
    question_id VARCHAR(100) REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
    chosen_option CHAR(1) CHECK (chosen_option IN ('A', 'B', 'C', 'D', 'E', '')),
    CONSTRAINT unique_attempt_question UNIQUE(attempt_id, question_id)
);

-- 8. Create table: exam_results
CREATE TABLE IF NOT EXISTS public.exam_results (
    id VARCHAR(100) PRIMARY KEY,
    attempt_id VARCHAR(100) REFERENCES public.exam_attempts(id) ON DELETE CASCADE UNIQUE NOT NULL,
    student_id VARCHAR(100) REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    exam_id VARCHAR(100) REFERENCES public.exams(id) ON DELETE CASCADE NOT NULL,
    score INT NOT NULL,
    correct_answers INT NOT NULL,
    wrong_answers INT NOT NULL,
    total_questions INT NOT NULL,
    is_passed BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Row Level Security (enable RLS and create bypass rules for open sync)
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;

-- Dynamic bypass security policy for general admin sync client
CREATE POLICY "Allow Full Public Access" ON public.subjects FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.exams FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.questions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.exam_questions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.exam_attempts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.answers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow Full Public Access" ON public.exam_results FOR ALL USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_exams_subject ON public.exams(subject_id);
CREATE INDEX IF NOT EXISTS idx_questions_subject ON public.questions(subject_id);
CREATE INDEX IF NOT EXISTS idx_attempts_student ON public.exam_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_results_student ON public.exam_results(student_id);
`;
  },

  getMysqlSchema(dbNameInput: string = 'db_ujian_sekolah'): string {
    const safeDbName = dbNameInput.replace(/[^a-zA-Z0-9_]/g, '') || 'db_ujian_sekolah';
    return `-- =========================================================
-- DATABASE SCHEMA UJIAN SEKOLAH (XAMPP / MYSQL / MARIADB)
-- Kompatibel dengan phpMyAdmin di XAMPP Apache & MySQL
-- =========================================================

CREATE DATABASE IF NOT EXISTS \`${safeDbName}\`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE \`${safeDbName}\`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Tabel Mata Pelajaran (subjects)
CREATE TABLE IF NOT EXISTS \`subjects\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`code\` VARCHAR(50) NOT NULL,
    \`name\` VARCHAR(255) NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_subjects_code\` (\`code\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Pengguna: Admin, Guru, Siswa (users)
CREATE TABLE IF NOT EXISTS \`users\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`nip_or_nis\` VARCHAR(50) NOT NULL,
    \`name\` VARCHAR(255) NOT NULL,
    \`role\` ENUM('admin', 'guru', 'siswa') NOT NULL,
    \`password_hash\` VARCHAR(255) NOT NULL,
    \`agama\` VARCHAR(50) DEFAULT NULL,
    \`jurusan\` VARCHAR(50) DEFAULT NULL,
    \`kelas\` VARCHAR(20) DEFAULT NULL,
    \`rombel\` VARCHAR(50) DEFAULT NULL,
    \`photo_base64\` LONGTEXT DEFAULT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_users_nip_nis\` (\`nip_or_nis\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Jadwal Ujian (exams)
CREATE TABLE IF NOT EXISTS \`exams\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`title\` VARCHAR(255) NOT NULL,
    \`token\` VARCHAR(50) NOT NULL,
    \`duration_minutes\` INT NOT NULL DEFAULT 60,
    \`subject_id\` VARCHAR(100) NOT NULL,
    \`date\` VARCHAR(30) NOT NULL,
    \`status\` ENUM('active', 'inactive') NOT NULL DEFAULT 'inactive',
    \`pass_percentage\` INT NOT NULL DEFAULT 70,
    \`kelas\` VARCHAR(50) DEFAULT NULL,
    \`jurusan\` VARCHAR(50) DEFAULT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    KEY \`idx_exams_subject\` (\`subject_id\`),
    CONSTRAINT \`fk_exams_subject\` FOREIGN KEY (\`subject_id\`) REFERENCES \`subjects\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Bank Soal (questions)
CREATE TABLE IF NOT EXISTS \`questions\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`subject_id\` VARCHAR(100) NOT NULL,
    \`question_text\` LONGTEXT NOT NULL,
    \`option_a\` TEXT NOT NULL,
    \`option_b\` TEXT NOT NULL,
    \`option_c\` TEXT NOT NULL,
    \`option_d\` TEXT NOT NULL,
    \`option_e\` TEXT NOT NULL,
    \`correct_option\` ENUM('A', 'B', 'C', 'D', 'E') NOT NULL,
    \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`id\`),
    KEY \`idx_questions_subject\` (\`subject_id\`),
    CONSTRAINT \`fk_questions_subject\` FOREIGN KEY (\`subject_id\`) REFERENCES \`subjects\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Relasi Soal Ujian (exam_questions)
CREATE TABLE IF NOT EXISTS \`exam_questions\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`exam_id\` VARCHAR(100) NOT NULL,
    \`question_id\` VARCHAR(100) NOT NULL,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_exam_question\` (\`exam_id\`, \`question_id\`),
    KEY \`idx_eq_question\` (\`question_id\`),
    CONSTRAINT \`fk_eq_exam\` FOREIGN KEY (\`exam_id\`) REFERENCES \`exams\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT \`fk_eq_question\` FOREIGN KEY (\`question_id\`) REFERENCES \`questions\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Sesi Pengerjaan Ujian Siswa (exam_attempts)
CREATE TABLE IF NOT EXISTS \`exam_attempts\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`student_id\` VARCHAR(100) NOT NULL,
    \`exam_id\` VARCHAR(100) NOT NULL,
    \`start_time\` VARCHAR(64) NOT NULL,
    \`end_time\` VARCHAR(64) DEFAULT NULL,
    \`status\` ENUM('ongoing', 'finished') NOT NULL DEFAULT 'ongoing',
    \`tab_violations\` INT NOT NULL DEFAULT 0,
    \`remaining_seconds\` INT NOT NULL,
    \`current_question_index\` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (\`id\`),
    KEY \`idx_attempts_student\` (\`student_id\`),
    KEY \`idx_attempts_exam\` (\`exam_id\`),
    CONSTRAINT \`fk_attempts_student\` FOREIGN KEY (\`student_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT \`fk_attempts_exam\` FOREIGN KEY (\`exam_id\`) REFERENCES \`exams\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Jawaban Siswa (answers)
CREATE TABLE IF NOT EXISTS \`answers\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`attempt_id\` VARCHAR(100) NOT NULL,
    \`question_id\` VARCHAR(100) NOT NULL,
    \`chosen_option\` VARCHAR(5) NOT NULL DEFAULT '',
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_attempt_question\` (\`attempt_id\`, \`question_id\`),
    KEY \`idx_answers_question\` (\`question_id\`),
    CONSTRAINT \`fk_answers_attempt\` FOREIGN KEY (\`attempt_id\`) REFERENCES \`exam_attempts\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT \`fk_answers_question\` FOREIGN KEY (\`question_id\`) REFERENCES \`questions\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel Rekap Nilai Hasil Ujian (exam_results)
CREATE TABLE IF NOT EXISTS \`exam_results\` (
    \`id\` VARCHAR(100) NOT NULL,
    \`attempt_id\` VARCHAR(100) NOT NULL,
    \`student_id\` VARCHAR(100) NOT NULL,
    \`exam_id\` VARCHAR(100) NOT NULL,
    \`score\` INT NOT NULL,
    \`correct_answers\` INT NOT NULL,
    \`wrong_answers\` INT NOT NULL,
    \`total_questions\` INT NOT NULL,
    \`is_passed\` TINYINT(1) NOT NULL DEFAULT 0,
    \`created_at\` VARCHAR(64) NOT NULL,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uk_results_attempt\` (\`attempt_id\`),
    KEY \`idx_results_student\` (\`student_id\`),
    KEY \`idx_results_exam\` (\`exam_id\`),
    CONSTRAINT \`fk_results_attempt\` FOREIGN KEY (\`attempt_id\`) REFERENCES \`exam_attempts\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT \`fk_results_student\` FOREIGN KEY (\`student_id\`) REFERENCES \`users\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT \`fk_results_exam\` FOREIGN KEY (\`exam_id\`) REFERENCES \`exams\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Tabel Pengaturan Sekolah (app_settings)
CREATE TABLE IF NOT EXISTS \`app_settings\` (
    \`id\` VARCHAR(50) NOT NULL DEFAULT 'default',
    \`school_name\` VARCHAR(255) NOT NULL,
    \`city_or_regency\` VARCHAR(255) NOT NULL,
    \`address\` TEXT NOT NULL,
    \`principal_name\` VARCHAR(255) NOT NULL,
    \`principal_nip\` VARCHAR(100) NOT NULL,
    \`academic_year\` VARCHAR(50) NOT NULL,
    \`cop_school_name\` VARCHAR(255) NOT NULL,
    \`school_logo_base64\` LONGTEXT DEFAULT NULL,
    PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
`;
  },

  exportMysqlDump(dbNameInput: string = 'db_ujian_sekolah'): string {
    const esc = (val: string | number | boolean | null | undefined): string => {
      if (val === null || val === undefined) return 'NULL';
      if (typeof val === 'number') return String(val);
      if (typeof val === 'boolean') return val ? '1' : '0';
      return (
        "'" +
        String(val)
          .replace(/\\/g, '\\\\')
          .replace(/'/g, "\\'")
          .replace(/\r/g, '\\r')
          .replace(/\n/g, '\\n')
          .replace(/\0/g, '\\0') +
        "'"
      );
    };

    const schemaSql = this.getMysqlSchema(dbNameInput);
    const lines: string[] = [
      schemaSql,
      '-- =========================================================',
      '-- DATA DUMP OTOMATIS DARI APLIKASI UJIAN SEKOLAH',
      `-- Diekspor pada: ${new Date().toISOString()}`,
      '-- =========================================================',
      'SET FOREIGN_KEY_CHECKS = 0;',
      '',
    ];

    const subjects = this.getSubjects();
    if (subjects.length > 0) {
      lines.push('-- Data Mata Pelajaran (subjects)');
      subjects.forEach((s) => {
        lines.push(
          `INSERT INTO \`subjects\` (\`id\`, \`code\`, \`name\`) VALUES (${esc(s.id)}, ${esc(s.code)}, ${esc(s.name)}) ON DUPLICATE KEY UPDATE \`code\`=VALUES(\`code\`), \`name\`=VALUES(\`name\`);`
        );
      });
      lines.push('');
    }

    const users = this.getUsers();
    if (users.length > 0) {
      lines.push('-- Data Pengguna (users)');
      users.forEach((u) => {
        lines.push(
          `INSERT INTO \`users\` (\`id\`, \`nip_or_nis\`, \`name\`, \`role\`, \`password_hash\`, \`agama\`, \`jurusan\`, \`kelas\`, \`rombel\`, \`photo_base64\`) VALUES (${esc(u.id)}, ${esc(u.nip_or_nis)}, ${esc(u.name)}, ${esc(u.role)}, ${esc(u.password || 'password123')}, ${esc(u.agama || null)}, ${esc(u.jurusan || null)}, ${esc(u.kelas || null)}, ${esc(u.rombel || null)}, ${esc(u.photo_base64 || null)}) ON DUPLICATE KEY UPDATE \`name\`=VALUES(\`name\`), \`role\`=VALUES(\`role\`), \`password_hash\`=VALUES(\`password_hash\`), \`agama\`=VALUES(\`agama\`), \`jurusan\`=VALUES(\`jurusan\`), \`kelas\`=VALUES(\`kelas\`), \`rombel\`=VALUES(\`rombel\`);`
        );
      });
      lines.push('');
    }

    const exams = this.getExams();
    if (exams.length > 0) {
      lines.push('-- Data Jadwal Ujian (exams)');
      exams.forEach((e) => {
        lines.push(
          `INSERT INTO \`exams\` (\`id\`, \`title\`, \`token\`, \`duration_minutes\`, \`subject_id\`, \`date\`, \`status\`, \`pass_percentage\`, \`kelas\`, \`jurusan\`) VALUES (${esc(e.id)}, ${esc(e.title)}, ${esc(e.token)}, ${esc(e.duration_minutes)}, ${esc(e.subject_id)}, ${esc(e.date)}, ${esc(e.status)}, ${esc(e.pass_percentage)}, ${esc(e.kelas || null)}, ${esc(e.jurusan || null)}) ON DUPLICATE KEY UPDATE \`title\`=VALUES(\`title\`), \`token\`=VALUES(\`token\`), \`duration_minutes\`=VALUES(\`duration_minutes\`), \`status\`=VALUES(\`status\`), \`pass_percentage\`=VALUES(\`pass_percentage\`), \`kelas\`=VALUES(\`kelas\`), \`jurusan\`=VALUES(\`jurusan\`);`
        );
      });
      lines.push('');
    }

    const questions = this.getQuestions();
    if (questions.length > 0) {
      lines.push('-- Data Bank Soal (questions)');
      questions.forEach((q) => {
        lines.push(
          `INSERT INTO \`questions\` (\`id\`, \`subject_id\`, \`question_text\`, \`option_a\`, \`option_b\`, \`option_c\`, \`option_d\`, \`option_e\`, \`correct_option\`) VALUES (${esc(q.id)}, ${esc(q.subject_id)}, ${esc(q.question_text)}, ${esc(q.option_a || '')}, ${esc(q.option_b || '')}, ${esc(q.option_c || '-')}, ${esc(q.option_d || '-')}, ${esc(q.option_e || '-')}, ${esc(q.correct_option)}) ON DUPLICATE KEY UPDATE \`question_text\`=VALUES(\`question_text\`), \`option_a\`=VALUES(\`option_a\`), \`option_b\`=VALUES(\`option_b\`), \`option_c\`=VALUES(\`option_c\`), \`option_d\`=VALUES(\`option_d\`), \`option_e\`=VALUES(\`option_e\`), \`correct_option\`=VALUES(\`correct_option\`);`
        );
      });
      lines.push('');
    }

    const examQuestions = this.getExamQuestions();
    if (examQuestions.length > 0) {
      lines.push('-- Data Relasi Soal Ujian (exam_questions)');
      examQuestions.forEach((eq) => {
        lines.push(
          `INSERT INTO \`exam_questions\` (\`id\`, \`exam_id\`, \`question_id\`) VALUES (${esc(eq.id)}, ${esc(eq.exam_id)}, ${esc(eq.question_id)}) ON DUPLICATE KEY UPDATE \`exam_id\`=VALUES(\`exam_id\`), \`question_id\`=VALUES(\`question_id\`);`
        );
      });
      lines.push('');
    }

    const attempts = this.getAttempts();
    if (attempts.length > 0) {
      lines.push('-- Data Sesi Pengerjaan Ujian (exam_attempts)');
      attempts.forEach((a) => {
        lines.push(
          `INSERT INTO \`exam_attempts\` (\`id\`, \`student_id\`, \`exam_id\`, \`start_time\`, \`end_time\`, \`status\`, \`tab_violations\`, \`remaining_seconds\`, \`current_question_index\`) VALUES (${esc(a.id)}, ${esc(a.student_id)}, ${esc(a.exam_id)}, ${esc(a.start_time)}, ${esc(a.end_time || null)}, ${esc(a.status)}, ${esc(a.tab_violations)}, ${esc(a.remaining_seconds)}, ${esc(a.current_question_index)}) ON DUPLICATE KEY UPDATE \`end_time\`=VALUES(\`end_time\`), \`status\`=VALUES(\`status\`), \`tab_violations\`=VALUES(\`tab_violations\`), \`remaining_seconds\`=VALUES(\`remaining_seconds\`), \`current_question_index\`=VALUES(\`current_question_index\`);`
        );
      });
      lines.push('');
    }

    const answers = this.getAnswers();
    if (answers.length > 0) {
      lines.push('-- Data Jawaban Siswa (answers)');
      answers.forEach((ans) => {
        lines.push(
          `INSERT INTO \`answers\` (\`id\`, \`attempt_id\`, \`question_id\`, \`chosen_option\`) VALUES (${esc(ans.id)}, ${esc(ans.attempt_id)}, ${esc(ans.question_id)}, ${esc(ans.chosen_option || '')}) ON DUPLICATE KEY UPDATE \`chosen_option\`=VALUES(\`chosen_option\`);`
        );
      });
      lines.push('');
    }

    const results = this.getResults();
    if (results.length > 0) {
      lines.push('-- Data Nilai Hasil Ujian (exam_results)');
      results.forEach((r) => {
        lines.push(
          `INSERT INTO \`exam_results\` (\`id\`, \`attempt_id\`, \`student_id\`, \`exam_id\`, \`score\`, \`correct_answers\`, \`wrong_answers\`, \`total_questions\`, \`is_passed\`, \`created_at\`) VALUES (${esc(r.id)}, ${esc(r.attempt_id)}, ${esc(r.student_id)}, ${esc(r.exam_id)}, ${esc(r.score)}, ${esc(r.correct_answers)}, ${esc(r.wrong_answers)}, ${esc(r.total_questions)}, ${esc(r.is_passed)}, ${esc(r.created_at)}) ON DUPLICATE KEY UPDATE \`score\`=VALUES(\`score\`), \`correct_answers\`=VALUES(\`correct_answers\`), \`wrong_answers\`=VALUES(\`wrong_answers\`), \`total_questions\`=VALUES(\`total_questions\`), \`is_passed\`=VALUES(\`is_passed\`);`
        );
      });
      lines.push('');
    }

    const settings = this.getSettings();
    if (settings) {
      lines.push('-- Data Pengaturan Sekolah (app_settings)');
      lines.push(
        `INSERT INTO \`app_settings\` (\`id\`, \`school_name\`, \`city_or_regency\`, \`address\`, \`principal_name\`, \`principal_nip\`, \`academic_year\`, \`cop_school_name\`, \`school_logo_base64\`) VALUES ('default', ${esc(settings.school_name)}, ${esc(settings.city_or_regency)}, ${esc(settings.address)}, ${esc(settings.principal_name)}, ${esc(settings.principal_nip)}, ${esc(settings.academic_year)}, ${esc(settings.cop_school_name)}, ${esc(settings.school_logo_base64 || null)}) ON DUPLICATE KEY UPDATE \`school_name\`=VALUES(\`school_name\`), \`city_or_regency\`=VALUES(\`city_or_regency\`), \`address\`=VALUES(\`address\`), \`principal_name\`=VALUES(\`principal_name\`), \`principal_nip\`=VALUES(\`principal_nip\`), \`academic_year\`=VALUES(\`academic_year\`), \`cop_school_name\`=VALUES(\`cop_school_name\`), \`school_logo_base64\`=VALUES(\`school_logo_base64\`);`
      );
      lines.push('');
    }

    lines.push('SET FOREIGN_KEY_CHECKS = 1;');
    return lines.join('\n');
  }
};
