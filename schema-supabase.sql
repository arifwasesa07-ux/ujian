-- =========================================================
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
    correct_option CHAR(1) CHECK (correct_option IN ('A', 'B', 'C', 'D')) NOT NULL,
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
    chosen_option CHAR(1) CHECK (chosen_option IN ('A', 'B', 'C', 'D', '')),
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
