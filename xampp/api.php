<?php
/**
 * =========================================================
 * API BRIDGE APACHE + PHP -> MYSQL (XAMPP)
 * Letakkan file ini di: C:\xampp\htdocs\ujian-sekolah\api.php
 * =========================================================
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Konfigurasi Koneksi MySQL XAMPP (Sesuaikan jika menggunakan password)
$DB_HOST = getenv('MYSQL_HOST') ?: '127.0.0.1';
$DB_PORT = getenv('MYSQL_PORT') ?: '3306';
$DB_NAME = getenv('MYSQL_DATABASE') ?: 'db_ujian_sekolah';
$DB_USER = getenv('MYSQL_USER') ?: 'root';
$DB_PASS = getenv('MYSQL_PASSWORD') ?: '';

try {
    $dsn = "mysql:host={$DB_HOST};port={$DB_PORT};dbname={$DB_NAME};charset=utf8mb4";
    $pdo = new PDO($dsn, $DB_USER, $DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Gagal terhubung ke MySQL XAMPP. Pastikan service MySQL berjalan dan database sudah dibuat.',
        'details' => $e->getMessage()
    ]);
    exit();
}

$action = $_GET['action'] ?? '';

if ($action === 'ping') {
    try {
        $stmt = $pdo->query("SHOW TABLES");
        $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
        $required = ['subjects', 'users', 'exams', 'questions', 'exam_questions', 'exam_attempts', 'answers', 'exam_results'];
        $missing = array_values(array_diff($required, $tables));

        echo json_encode([
            'success' => true,
            'message' => count($missing) === 0
                ? 'Koneksi Apache & MySQL XAMPP berhasil dan seluruh tabel database siap digunakan!'
                : 'Koneksi ke database berhasil, tetapi tabel berikut belum diimpor: ' . implode(', ', $missing),
            'tables' => $tables,
            'missing_tables' => $missing
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
    exit();
}

if ($action === 'pull') {
    try {
        $subjects = $pdo->query("SELECT id, code, name FROM subjects")->fetchAll();
        $users = $pdo->query("SELECT id, nip_or_nis, name, role, password_hash AS password, agama, jurusan, kelas, rombel, photo_base64 FROM users")->fetchAll();
        $exams = $pdo->query("SELECT id, title, token, duration_minutes, subject_id, date, status, pass_percentage, kelas, jurusan FROM exams")->fetchAll();
        $questions = $pdo->query("SELECT id, subject_id, question_text, option_a, option_b, option_c, option_d, option_e, correct_option FROM questions")->fetchAll();
        $exam_questions = $pdo->query("SELECT id, exam_id, question_id FROM exam_questions")->fetchAll();
        $exam_attempts = $pdo->query("SELECT id, student_id, exam_id, start_time, end_time, status, tab_violations, remaining_seconds, current_question_index FROM exam_attempts")->fetchAll();
        $answers = $pdo->query("SELECT id, attempt_id, question_id, chosen_option FROM answers")->fetchAll();
        $exam_results = $pdo->query("SELECT id, attempt_id, student_id, exam_id, score, correct_answers, wrong_answers, total_questions, is_passed, created_at FROM exam_results")->fetchAll();

        $settingsRows = [];
        try {
            $settingsRows = $pdo->query("SELECT school_name, city_or_regency, address, principal_name, principal_nip, academic_year, cop_school_name, school_logo_base64 FROM app_settings WHERE id = 'default' LIMIT 1")->fetchAll();
        } catch (PDOException $ignored) {}

        // Cast numeric and boolean fields cleanly
        foreach ($exams as &$e) {
            $e['duration_minutes'] = (int)$e['duration_minutes'];
            $e['pass_percentage'] = (int)$e['pass_percentage'];
        }
        foreach ($exam_attempts as &$a) {
            $a['tab_violations'] = (int)$a['tab_violations'];
            $a['remaining_seconds'] = (int)$a['remaining_seconds'];
            $a['current_question_index'] = (int)$a['current_question_index'];
        }
        foreach ($exam_results as &$r) {
            $r['score'] = (int)$r['score'];
            $r['correct_answers'] = (int)$r['correct_answers'];
            $r['wrong_answers'] = (int)$r['wrong_answers'];
            $r['total_questions'] = (int)$r['total_questions'];
            $r['is_passed'] = (bool)$r['is_passed'];
        }

        echo json_encode([
            'success' => true,
            'data' => [
                'subjects' => $subjects,
                'users' => $users,
                'exams' => $exams,
                'questions' => $questions,
                'exam_questions' => $exam_questions,
                'exam_attempts' => $exam_attempts,
                'answers' => $answers,
                'exam_results' => $exam_results,
                'settings' => count($settingsRows) > 0 ? $settingsRows[0] : null,
            ]
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Gagal membaca data dari MySQL.', 'details' => $e->getMessage()]);
    }
    exit();
}

if ($action === 'push') {
    $raw = file_get_contents('php://input');
    $payload = json_decode($raw, true);
    if (!is_array($payload)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Payload JSON tidak valid.']);
        exit();
    }

    try {
        $pdo->beginTransaction();

        if (!empty($payload['subjects'])) {
            $stmt = $pdo->prepare("INSERT INTO subjects (id, code, name) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE code = VALUES(code), name = VALUES(name)");
            foreach ($payload['subjects'] as $s) {
                $stmt->execute([$s['id'], $s['code'], $s['name']]);
            }
        }

        if (!empty($payload['users'])) {
            $stmt = $pdo->prepare("INSERT INTO users (id, nip_or_nis, name, role, password_hash, agama, jurusan, kelas, rombel, photo_base64) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE nip_or_nis = VALUES(nip_or_nis), name = VALUES(name), role = VALUES(role), password_hash = VALUES(password_hash), agama = VALUES(agama), jurusan = VALUES(jurusan), kelas = VALUES(kelas), rombel = VALUES(rombel), photo_base64 = VALUES(photo_base64)");
            foreach ($payload['users'] as $u) {
                $stmt->execute([
                    $u['id'],
                    $u['nip_or_nis'],
                    $u['name'],
                    $u['role'],
                    $u['password'] ?? ($u['password_hash'] ?? 'password123'),
                    $u['agama'] ?? null,
                    $u['jurusan'] ?? null,
                    $u['kelas'] ?? null,
                    $u['rombel'] ?? null,
                    $u['photo_base64'] ?? null
                ]);
            }
        }

        if (!empty($payload['exams'])) {
            $stmt = $pdo->prepare("INSERT INTO exams (id, title, token, duration_minutes, subject_id, date, status, pass_percentage, kelas, jurusan) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title), token = VALUES(token), duration_minutes = VALUES(duration_minutes), subject_id = VALUES(subject_id), date = VALUES(date), status = VALUES(status), pass_percentage = VALUES(pass_percentage), kelas = VALUES(kelas), jurusan = VALUES(jurusan)");
            foreach ($payload['exams'] as $e) {
                $stmt->execute([
                    $e['id'],
                    $e['title'],
                    $e['token'],
                    (int)($e['duration_minutes'] ?? 60),
                    $e['subject_id'],
                    $e['date'],
                    $e['status'] ?? 'inactive',
                    (int)($e['pass_percentage'] ?? 70),
                    $e['kelas'] ?? null,
                    $e['jurusan'] ?? null
                ]);
            }
        }

        if (!empty($payload['questions'])) {
            $stmt = $pdo->prepare("INSERT INTO questions (id, subject_id, question_text, option_a, option_b, option_c, option_d, option_e, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE subject_id = VALUES(subject_id), question_text = VALUES(question_text), option_a = VALUES(option_a), option_b = VALUES(option_b), option_c = VALUES(option_c), option_d = VALUES(option_d), option_e = VALUES(option_e), correct_option = VALUES(correct_option)");
            foreach ($payload['questions'] as $q) {
                $stmt->execute([
                    $q['id'],
                    $q['subject_id'],
                    $q['question_text'],
                    $q['option_a'] ?? '',
                    $q['option_b'] ?? '',
                    $q['option_c'] ?? '-',
                    $q['option_d'] ?? '-',
                    $q['option_e'] ?? '-',
                    $q['correct_option']
                ]);
            }
        }

        if (!empty($payload['exam_questions'])) {
            $stmt = $pdo->prepare("INSERT INTO exam_questions (id, exam_id, question_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE exam_id = VALUES(exam_id), question_id = VALUES(question_id)");
            foreach ($payload['exam_questions'] as $eq) {
                $stmt->execute([$eq['id'], $eq['exam_id'], $eq['question_id']]);
            }
        }

        if (!empty($payload['exam_attempts'])) {
            $stmt = $pdo->prepare("INSERT INTO exam_attempts (id, student_id, exam_id, start_time, end_time, status, tab_violations, remaining_seconds, current_question_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE end_time = VALUES(end_time), status = VALUES(status), tab_violations = VALUES(tab_violations), remaining_seconds = VALUES(remaining_seconds), current_question_index = VALUES(current_question_index)");
            foreach ($payload['exam_attempts'] as $a) {
                $stmt->execute([
                    $a['id'],
                    $a['student_id'],
                    $a['exam_id'],
                    $a['start_time'],
                    $a['end_time'] ?? null,
                    $a['status'] ?? 'ongoing',
                    (int)($a['tab_violations'] ?? 0),
                    (int)($a['remaining_seconds'] ?? 0),
                    (int)($a['current_question_index'] ?? 0)
                ]);
            }
        }

        if (!empty($payload['answers'])) {
            $stmt = $pdo->prepare("INSERT INTO answers (id, attempt_id, question_id, chosen_option) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE chosen_option = VALUES(chosen_option)");
            foreach ($payload['answers'] as $ans) {
                $stmt->execute([
                    $ans['id'],
                    $ans['attempt_id'],
                    $ans['question_id'],
                    $ans['chosen_option'] ?? ''
                ]);
            }
        }

        if (!empty($payload['exam_results'])) {
            $stmt = $pdo->prepare("INSERT INTO exam_results (id, attempt_id, student_id, exam_id, score, correct_answers, wrong_answers, total_questions, is_passed, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE score = VALUES(score), correct_answers = VALUES(correct_answers), wrong_answers = VALUES(wrong_answers), total_questions = VALUES(total_questions), is_passed = VALUES(is_passed)");
            foreach ($payload['exam_results'] as $r) {
                $stmt->execute([
                    $r['id'],
                    $r['attempt_id'],
                    $r['student_id'],
                    $r['exam_id'],
                    (int)$r['score'],
                    (int)$r['correct_answers'],
                    (int)$r['wrong_answers'],
                    (int)$r['total_questions'],
                    !empty($r['is_passed']) ? 1 : 0,
                    $r['created_at']
                ]);
            }
        }

        if (!empty($payload['settings'])) {
            $st = $payload['settings'];
            try {
                $stmt = $pdo->prepare("INSERT INTO app_settings (id, school_name, city_or_regency, address, principal_name, principal_nip, academic_year, cop_school_name, school_logo_base64) VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE school_name = VALUES(school_name), city_or_regency = VALUES(city_or_regency), address = VALUES(address), principal_name = VALUES(principal_name), principal_nip = VALUES(principal_nip), academic_year = VALUES(academic_year), cop_school_name = VALUES(cop_school_name), school_logo_base64 = VALUES(school_logo_base64)");
                $stmt->execute([
                    $st['school_name'] ?? '',
                    $st['city_or_regency'] ?? '',
                    $st['address'] ?? '',
                    $st['principal_name'] ?? '',
                    $st['principal_nip'] ?? '',
                    $st['academic_year'] ?? '',
                    $st['cop_school_name'] ?? '',
                    $st['school_logo_base64'] ?? null
                ]);
            } catch (PDOException $ignored) {}
        }

        $pdo->commit();
        echo json_encode(['success' => true, 'message' => 'Seluruh data berhasil disinkronkan ke MySQL XAMPP!']);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Gagal menyimpan data ke MySQL.', 'details' => $e->getMessage()]);
    }
    exit();
}

if ($action === 'save_attempt') {
    $raw = file_get_contents('php://input');
    $payload = json_decode($raw, true);
    if (!is_array($payload)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Payload JSON tidak valid.']);
        exit();
    }

    try {
        $pdo->beginTransaction();

        if (!empty($payload['attempt'])) {
            $a = $payload['attempt'];
            $stmt = $pdo->prepare("INSERT INTO exam_attempts (id, student_id, exam_id, start_time, end_time, status, tab_violations, remaining_seconds, current_question_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE end_time = VALUES(end_time), status = VALUES(status), tab_violations = VALUES(tab_violations), remaining_seconds = VALUES(remaining_seconds), current_question_index = VALUES(current_question_index)");
            $stmt->execute([
                $a['id'],
                $a['student_id'],
                $a['exam_id'],
                $a['start_time'],
                $a['end_time'] ?? null,
                $a['status'] ?? 'ongoing',
                (int)($a['tab_violations'] ?? 0),
                (int)($a['remaining_seconds'] ?? 0),
                (int)($a['current_question_index'] ?? 0)
            ]);
        }

        if (!empty($payload['answers']) && is_array($payload['answers'])) {
            $stmt = $pdo->prepare("INSERT INTO answers (id, attempt_id, question_id, chosen_option) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE chosen_option = VALUES(chosen_option)");
            foreach ($payload['answers'] as $ans) {
                $stmt->execute([
                    $ans['id'],
                    $ans['attempt_id'],
                    $ans['question_id'],
                    $ans['chosen_option'] ?? ''
                ]);
            }
        }

        if (!empty($payload['result'])) {
            $r = $payload['result'];
            $stmt = $pdo->prepare("INSERT INTO exam_results (id, attempt_id, student_id, exam_id, score, correct_answers, wrong_answers, total_questions, is_passed, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE score = VALUES(score), correct_answers = VALUES(correct_answers), wrong_answers = VALUES(wrong_answers), total_questions = VALUES(total_questions), is_passed = VALUES(is_passed)");
            $stmt->execute([
                $r['id'],
                $r['attempt_id'],
                $r['student_id'],
                $r['exam_id'],
                (int)$r['score'],
                (int)$r['correct_answers'],
                (int)$r['wrong_answers'],
                (int)$r['total_questions'],
                !empty($r['is_passed']) ? 1 : 0,
                $r['created_at']
            ]);
        }

        $pdo->commit();
        echo json_encode(['success' => true, 'message' => 'Jawaban dan progres ujian berhasil disimpan ke MySQL XAMPP!']);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Gagal menyimpan jawaban ke MySQL.', 'details' => $e->getMessage()]);
    }
    exit();
}

http_response_code(400);
echo json_encode(['success' => false, 'message' => 'Parameter action tidak dikenal. Gunakan ?action=ping, pull, push, atau save_attempt.']);
