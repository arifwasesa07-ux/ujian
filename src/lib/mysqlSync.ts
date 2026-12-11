import { db } from './db';
import {
  User,
  Subject,
  Exam,
  Question,
  ExamQuestion,
  ExamAttempt,
  Answer,
  ExamResult,
} from '../types';

const MYSQL_API_URL_KEY = 'ujian_mysql_api_url';
const MYSQL_DB_CONFIG_KEY = 'ujian_mysql_db_meta';

export interface MysqlGeneratorConfig {
  host: string;
  port: string;
  dbName: string;
  user: string;
  folderName: string;
}

const defaultGeneratorConfig: MysqlGeneratorConfig = {
  host: '127.0.0.1',
  port: '3306',
  dbName: 'db_ujian_sekolah',
  user: 'root',
  folderName: 'ujian-sekolah',
};

export const getMysqlConfig = (): { apiUrl: string; generator: MysqlGeneratorConfig } => {
  const apiUrl = localStorage.getItem(MYSQL_API_URL_KEY) || '';
  let generator = defaultGeneratorConfig;
  try {
    const saved = localStorage.getItem(MYSQL_DB_CONFIG_KEY);
    if (saved) {
      generator = { ...defaultGeneratorConfig, ...JSON.parse(saved) };
    }
  } catch {
    generator = defaultGeneratorConfig;
  }
  return { apiUrl, generator };
};

export const saveMysqlConfig = (apiUrl: string, generator: MysqlGeneratorConfig) => {
  const cleanUrl = apiUrl.trim();
  if (cleanUrl) {
    localStorage.setItem(MYSQL_API_URL_KEY, cleanUrl);
  } else {
    localStorage.removeItem(MYSQL_API_URL_KEY);
  }
  localStorage.setItem(MYSQL_DB_CONFIG_KEY, JSON.stringify(generator));
};

export const clearMysqlConfig = () => {
  localStorage.removeItem(MYSQL_API_URL_KEY);
};

export const isMysqlConfigured = (): boolean => {
  const { apiUrl } = getMysqlConfig();
  return !!apiUrl.trim();
};

const buildEndpointUrl = (baseUrl: string, action: string): string => {
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}action=${encodeURIComponent(action)}`;
};

export const testMysqlConnection = async (
  apiUrl: string
): Promise<{ success: boolean; message: string; details?: any }> => {
  const cleanUrl = apiUrl.trim();
  if (!cleanUrl) {
    return {
      success: false,
      message: 'Harap masukkan URL API Apache XAMPP terlebih dahulu (contoh: http://localhost/ujian-sekolah/api.php).',
    };
  }

  try {
    const res = await fetch(buildEndpointUrl(cleanUrl, 'ping'), {
      method: 'GET',
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data.message || 'Gagal terhubung ke API Apache & MySQL XAMPP.',
        details: data.details || data,
      };
    }
    return {
      success: true,
      message: data.message || 'Koneksi ke Apache & MySQL XAMPP berhasil!',
      details: data,
    };
  } catch (err: any) {
    return {
      success: false,
      message:
        'Tidak dapat menjangkau server Apache XAMPP. Pastikan Apache & MySQL di XAMPP Control Panel berstatus Running dan file api.php sudah berada di htdocs.',
      details: err?.message || String(err),
    };
  }
};

export const pushToMysql = async (): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> => {
  const { apiUrl } = getMysqlConfig();
  if (!apiUrl.trim()) {
    return { success: false, message: 'URL API MySQL XAMPP belum dikonfigurasi.' };
  }

  try {
    const payload = {
      subjects: db.getSubjects(),
      users: db.getUsers(),
      exams: db.getExams(),
      questions: db.getQuestions(),
      exam_questions: db.getExamQuestions(),
      exam_attempts: db.getAttempts(),
      answers: db.getAnswers(),
      exam_results: db.getResults(),
      settings: db.getSettings(),
    };

    const res = await fetch(buildEndpointUrl(apiUrl.trim(), 'push'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data.message || 'Gagal mengunggah data ke MySQL XAMPP.',
        details: data.details || data,
      };
    }

    return {
      success: true,
      message: data.message || 'Seluruh data lokal berhasil disimpan ke MySQL XAMPP!',
    };
  } catch (err: any) {
    return {
      success: false,
      message: 'Gagal menghubungi API Apache XAMPP saat mengunggah data.',
      details: err?.message || String(err),
    };
  }
};

export const pullFromMysql = async (): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> => {
  const { apiUrl } = getMysqlConfig();
  if (!apiUrl.trim()) {
    return { success: false, message: 'URL API MySQL XAMPP belum dikonfigurasi.' };
  }

  try {
    const res = await fetch(buildEndpointUrl(apiUrl.trim(), 'pull'), {
      method: 'GET',
    });
    const json = await res.json();

    if (!res.ok || !json.success || !json.data) {
      return {
        success: false,
        message: json.message || 'Gagal menarik data dari MySQL XAMPP.',
        details: json.details || json,
      };
    }

    const d = json.data;
    if (Array.isArray(d.subjects)) {
      const subjects: Subject[] = d.subjects.map((s: any) => ({
        id: s.id,
        name: s.name,
        code: s.code,
      }));
      db.saveSubjects(subjects);
    }
    if (Array.isArray(d.users)) {
      const users: User[] = d.users.map((u: any) => ({
        id: u.id,
        nip_or_nis: u.nip_or_nis,
        name: u.name,
        role: u.role,
        password: u.password || u.password_hash,
        agama: u.agama || undefined,
        jurusan: u.jurusan || undefined,
        kelas: u.kelas || undefined,
        rombel: u.rombel || undefined,
        photo_base64: u.photo_base64 || undefined,
      }));
      db.saveUsers(users);
    }
    if (Array.isArray(d.exams)) {
      const exams: Exam[] = d.exams.map((e: any) => ({
        id: e.id,
        title: e.title,
        token: e.token,
        duration_minutes: Number(e.duration_minutes),
        subject_id: e.subject_id,
        date: e.date,
        status: e.status,
        pass_percentage: Number(e.pass_percentage),
        kelas: e.kelas || undefined,
        jurusan: e.jurusan || undefined,
      }));
      db.saveExams(exams);
    }
    if (Array.isArray(d.questions)) {
      const questions: Question[] = d.questions.map((q: any) => ({
        id: q.id,
        subject_id: q.subject_id,
        question_text: q.question_text,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        option_e: q.option_e || '',
        correct_option: q.correct_option,
      }));
      db.saveQuestions(questions);
    }
    if (Array.isArray(d.exam_questions)) {
      const eqs: ExamQuestion[] = d.exam_questions.map((eq: any) => ({
        id: eq.id,
        exam_id: eq.exam_id,
        question_id: eq.question_id,
      }));
      db.saveExamQuestions(eqs);
    }
    if (Array.isArray(d.exam_attempts)) {
      const attempts: ExamAttempt[] = d.exam_attempts.map((a: any) => ({
        id: a.id,
        student_id: a.student_id,
        exam_id: a.exam_id,
        start_time: a.start_time,
        end_time: a.end_time || undefined,
        status: a.status,
        tab_violations: Number(a.tab_violations || 0),
        remaining_seconds: Number(a.remaining_seconds || 0),
        current_question_index: Number(a.current_question_index || 0),
      }));
      db.saveAttempts(attempts);
    }
    if (Array.isArray(d.answers)) {
      const answers: Answer[] = d.answers.map((ans: any) => ({
        id: ans.id,
        attempt_id: ans.attempt_id,
        question_id: ans.question_id,
        chosen_option: ans.chosen_option || '',
      }));
      db.saveAnswers(answers);
    }
    if (Array.isArray(d.exam_results)) {
      const results: ExamResult[] = d.exam_results.map((r: any) => ({
        id: r.id,
        attempt_id: r.attempt_id,
        student_id: r.student_id,
        exam_id: r.exam_id,
        score: Number(r.score || 0),
        correct_answers: Number(r.correct_answers || 0),
        wrong_answers: Number(r.wrong_answers || 0),
        total_questions: Number(r.total_questions || 0),
        is_passed: Boolean(r.is_passed),
        created_at: r.created_at,
      }));
      db.saveResults(results);
    }
    if (d.settings) {
      db.saveSettings({
        ...db.getSettings(),
        ...d.settings,
      });
      window.dispatchEvent(new Event('school_logo_updated'));
    }

    return {
      success: true,
      message: 'Seluruh data dari database MySQL XAMPP berhasil ditarik ke aplikasi!',
    };
  } catch (err: any) {
    return {
      success: false,
      message: 'Gagal menarik data dari MySQL XAMPP.',
      details: err?.message || String(err),
    };
  }
};

export const saveAttemptToMysql = async (
  attemptId: string,
  result?: ExamResult | null
): Promise<{ success: boolean; message: string }> => {
  const { apiUrl } = getMysqlConfig();
  if (!apiUrl.trim()) {
    return { success: false, message: 'URL API MySQL XAMPP belum aktif.' };
  }

  try {
    const attempt = db.getAttempts().find((a) => a.id === attemptId);
    const answers = db.getAnswers().filter((a) => a.attempt_id === attemptId);

    const res = await fetch(buildEndpointUrl(apiUrl.trim(), 'save_attempt'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        attempt: attempt || null,
        answers,
        result: result || null,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, message: data.message || 'Gagal menyimpan ke MySQL XAMPP.' };
    }
    return { success: true, message: data.message || 'Jawaban tersimpan di MySQL XAMPP!' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Gagal terhubung ke Apache MySQL.' };
  }
};

export const generateXamppApiPhp = (cfg: MysqlGeneratorConfig): string => {
  const safePhpStr = (val: string) => val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const host = safePhpStr(cfg.host || '127.0.0.1');
  const port = safePhpStr(cfg.port || '3306');
  const dbName = safePhpStr(cfg.dbName.replace(/[^a-zA-Z0-9_]/g, '') || 'db_ujian_sekolah');
  const user = safePhpStr(cfg.user || 'root');

  return `<?php
/**
 * =========================================================
 * API BRIDGE APACHE + PHP -> MYSQL (XAMPP)
 * Letakkan file ini di: C:\\xampp\\htdocs\\${safePhpStr(cfg.folderName || 'ujian-sekolah')}\\api.php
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

// Konfigurasi Koneksi MySQL XAMPP
$DB_HOST = '${host}';
$DB_PORT = '${port}';
$DB_NAME = '${dbName}';
$DB_USER = '${user}';
$DB_PASS = ''; // Isi password MySQL XAMPP jika Anda mengaturnya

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
`;
};

export const generateApacheHtaccess = (folderName: string): string => {
  const cleanFolder = folderName.replace(/^\/+|\/+$/g, '') || 'ujian-sekolah';
  return `<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /${cleanFolder}/

  # Jangan arahkan file api.php atau aset statis ke index.html
  RewriteRule ^api\\.php$ - [L]
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  # SPA Fallback untuk React Router / Refresh Halaman
  RewriteRule . index.html [L]
</IfModule>
`;
};
