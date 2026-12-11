export interface User {
  id: string;
  nip_or_nis: string;
  name: string;
  role: 'admin' | 'guru' | 'siswa';
  password?: string;
  agama?: string;
  jurusan?: string;
  kelas?: string;
  rombel?: string;
  photo_base64?: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
}

export interface Exam {
  id: string;
  title: string;
  token: string;
  duration_minutes: number;
  subject_id: string;
  date: string;
  status: 'active' | 'inactive';
  pass_percentage: number;
  kelas?: string;
  jurusan?: string;
}

export interface Question {
  id: string;
  subject_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e: string;
  correct_option: 'A' | 'B' | 'C' | 'D' | 'E';
}

export interface ExamQuestion {
  id: string;
  exam_id: string;
  question_id: string;
}

export interface ExamAttempt {
  id: string;
  student_id: string;
  exam_id: string;
  start_time: string;
  end_time?: string;
  status: 'ongoing' | 'finished';
  tab_violations: number;
  remaining_seconds: number;
  current_question_index: number;
}

export interface Answer {
  id: string;
  attempt_id: string;
  question_id: string;
  chosen_option: 'A' | 'B' | 'C' | 'D' | 'E' | '';
}

export interface ExamResult {
  id: string;
  attempt_id: string;
  student_id: string;
  exam_id: string;
  score: number;
  correct_answers: number;
  wrong_answers: number;
  total_questions: number;
  is_passed: boolean;
  created_at: string;
}

export interface AppSettings {
  school_name: string;
  city_or_regency: string;
  address: string;
  principal_name: string;
  principal_nip: string;
  academic_year: string;
  cop_school_name: string;
  logo_city_base64?: string;
  principal_signature_base64?: string;
  school_logo_base64?: string;
}
