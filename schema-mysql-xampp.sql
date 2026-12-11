-- =========================================================
-- DATABASE SCHEMA UJIAN SEKOLAH (XAMPP / MYSQL / MARIADB)
-- Kompatibel dengan phpMyAdmin di XAMPP Apache & MySQL
-- =========================================================

CREATE DATABASE IF NOT EXISTS `db_ujian_sekolah`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `db_ujian_sekolah`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Tabel Mata Pelajaran (subjects)
CREATE TABLE IF NOT EXISTS `subjects` (
    `id` VARCHAR(100) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_subjects_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Pengguna: Admin, Guru, Siswa (users)
CREATE TABLE IF NOT EXISTS `users` (
    `id` VARCHAR(100) NOT NULL,
    `nip_or_nis` VARCHAR(50) NOT NULL,
    `name` VARCHAR(255) NOT NULL,
    `role` ENUM('admin', 'guru', 'siswa') NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `agama` VARCHAR(50) DEFAULT NULL,
    `jurusan` VARCHAR(50) DEFAULT NULL,
    `kelas` VARCHAR(20) DEFAULT NULL,
    `rombel` VARCHAR(50) DEFAULT NULL,
    `photo_base64` LONGTEXT DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_users_nip_nis` (`nip_or_nis`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Jadwal Ujian (exams)
CREATE TABLE IF NOT EXISTS `exams` (
    `id` VARCHAR(100) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `token` VARCHAR(50) NOT NULL,
    `duration_minutes` INT NOT NULL DEFAULT 60,
    `subject_id` VARCHAR(100) NOT NULL,
    `date` VARCHAR(30) NOT NULL,
    `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'inactive',
    `pass_percentage` INT NOT NULL DEFAULT 70,
    `kelas` VARCHAR(50) DEFAULT NULL,
    `jurusan` VARCHAR(50) DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_exams_subject` (`subject_id`),
    CONSTRAINT `fk_exams_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Bank Soal (questions)
CREATE TABLE IF NOT EXISTS `questions` (
    `id` VARCHAR(100) NOT NULL,
    `subject_id` VARCHAR(100) NOT NULL,
    `question_text` LONGTEXT NOT NULL,
    `option_a` TEXT NOT NULL,
    `option_b` TEXT NOT NULL,
    `option_c` TEXT NOT NULL,
    `option_d` TEXT NOT NULL,
    `option_e` TEXT NOT NULL,
    `correct_option` ENUM('A', 'B', 'C', 'D', 'E') NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_questions_subject` (`subject_id`),
    CONSTRAINT `fk_questions_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Relasi Soal Ujian (exam_questions)
CREATE TABLE IF NOT EXISTS `exam_questions` (
    `id` VARCHAR(100) NOT NULL,
    `exam_id` VARCHAR(100) NOT NULL,
    `question_id` VARCHAR(100) NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_exam_question` (`exam_id`, `question_id`),
    KEY `idx_eq_question` (`question_id`),
    CONSTRAINT `fk_eq_exam` FOREIGN KEY (`exam_id`) REFERENCES `exams` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_eq_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Sesi Pengerjaan Ujian Siswa (exam_attempts)
CREATE TABLE IF NOT EXISTS `exam_attempts` (
    `id` VARCHAR(100) NOT NULL,
    `student_id` VARCHAR(100) NOT NULL,
    `exam_id` VARCHAR(100) NOT NULL,
    `start_time` VARCHAR(64) NOT NULL,
    `end_time` VARCHAR(64) DEFAULT NULL,
    `status` ENUM('ongoing', 'finished') NOT NULL DEFAULT 'ongoing',
    `tab_violations` INT NOT NULL DEFAULT 0,
    `remaining_seconds` INT NOT NULL,
    `current_question_index` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    KEY `idx_attempts_student` (`student_id`),
    KEY `idx_attempts_exam` (`exam_id`),
    CONSTRAINT `fk_attempts_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_attempts_exam` FOREIGN KEY (`exam_id`) REFERENCES `exams` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Jawaban Siswa (answers)
CREATE TABLE IF NOT EXISTS `answers` (
    `id` VARCHAR(100) NOT NULL,
    `attempt_id` VARCHAR(100) NOT NULL,
    `question_id` VARCHAR(100) NOT NULL,
    `chosen_option` VARCHAR(5) NOT NULL DEFAULT '',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_attempt_question` (`attempt_id`, `question_id`),
    KEY `idx_answers_question` (`question_id`),
    CONSTRAINT `fk_answers_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_answers_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel Rekap Nilai Hasil Ujian (exam_results)
CREATE TABLE IF NOT EXISTS `exam_results` (
    `id` VARCHAR(100) NOT NULL,
    `attempt_id` VARCHAR(100) NOT NULL,
    `student_id` VARCHAR(100) NOT NULL,
    `exam_id` VARCHAR(100) NOT NULL,
    `score` INT NOT NULL,
    `correct_answers` INT NOT NULL,
    `wrong_answers` INT NOT NULL,
    `total_questions` INT NOT NULL,
    `is_passed` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` VARCHAR(64) NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_results_attempt` (`attempt_id`),
    KEY `idx_results_student` (`student_id`),
    KEY `idx_results_exam` (`exam_id`),
    CONSTRAINT `fk_results_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_results_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_results_exam` FOREIGN KEY (`exam_id`) REFERENCES `exams` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Tabel Pengaturan Sekolah (app_settings)
CREATE TABLE IF NOT EXISTS `app_settings` (
    `id` VARCHAR(50) NOT NULL DEFAULT 'default',
    `school_name` VARCHAR(255) NOT NULL,
    `city_or_regency` VARCHAR(255) NOT NULL,
    `address` TEXT NOT NULL,
    `principal_name` VARCHAR(255) NOT NULL,
    `principal_nip` VARCHAR(100) NOT NULL,
    `academic_year` VARCHAR(50) NOT NULL,
    `cop_school_name` VARCHAR(255) NOT NULL,
    `school_logo_base64` LONGTEXT DEFAULT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
