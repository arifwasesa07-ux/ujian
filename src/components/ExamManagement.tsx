import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  BookOpen, 
  FileCheck, 
  MapPin, 
  Clock, 
  Printer, 
  FileSpreadsheet, 
  HelpCircle,
  Award,
  Key,
  Database,
  ArrowRight,
  UserCheck,
  Upload,
  Download,
  X,
  Info,
  FileText,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { db } from '../lib/db';
import { User, Subject, Exam, Question, ExamQuestion, AppSettings } from '../types';

interface ExamManagementProps {
  initialSubTab?: 'bank_soal' | 'kartu' | 'hadir' | 'berita';
}

export default function ExamManagement({ initialSubTab = 'bank_soal' }: ExamManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'bank_soal' | 'kartu' | 'hadir' | 'berita'>(initialSubTab);
  
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const [bankSubTab, setBankSubTab] = useState<'subjects' | 'exams' | 'questions'>('exams');

  // Core Entity States
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    school_name: '', city_or_regency: '', address: '', principal_name: '', principal_nip: '', academic_year: '', cop_school_name: ''
  });

  // Filter conditions
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showExamModal, setShowExamModal] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    type: 'subject' | 'exam' | 'question';
    id: string;
    title: string;
  } | null>(null);

  // Import States & Engines
  const [importTab, setImportTab] = useState<'excel' | 'word' | 'gform'>('excel');
  const [importSubjectId, setImportSubjectId] = useState<string>('');
  const [importExamId, setImportExamId] = useState<string>('none');
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<Partial<Question>[]>([]);
  const [wordText, setWordText] = useState<string>('');
  const [wordPreview, setWordPreview] = useState<Partial<Question>[]>([]);
  const [gformText, setGformText] = useState<string>('');
  const [gformPreview, setGformPreview] = useState<Partial<Question>[]>([]);
  const [importError, setImportError] = useState<string>('');

  // Form Field States
  const [subjectForm, setSubjectForm] = useState({ id: '', name: '', code: '' });
  const [examForm, setExamForm] = useState<Partial<Exam>>({
    id: '', title: '', token: '', duration_minutes: 60, subject_id: '', date: '', status: 'inactive', pass_percentage: 70
  });
  const [questionForm, setQuestionForm] = useState<Partial<Question>>({
    id: '', subject_id: '', question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', option_e: '', correct_option: 'A'
  });

  // Berita Acara Form
  const [beritaAcaraForm, setBeritaAcaraForm] = useState({
    hari: 'Senin',
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    waktuMulai: '08:00',
    waktuSelesai: '09:30',
    ruang: 'LAB KOMPUTER 1',
    pengawas: 'Rina Wijayanti, S.Pd.',
    pengawasNip: '198503202010022001',
    catatan: 'Ujian berlangsung tertib, tidak ada kendala koneksi server local.',
    hadirCount: 15,
    absenCount: 0
  });

  // Cetak Kartu Filter States
  const [cardKelasFilter, setCardKelasFilter] = useState('all');
  const [cardJurusanFilter, setCardJurusanFilter] = useState('all');
  const [cardSearchFilter, setCardSearchFilter] = useState('');
  const [cardCols, setCardCols] = useState(3);
  const [cardRuang, setCardRuang] = useState('LAB KOMPUTER UTAMA');
  const [showPrintOptionModal, setShowPrintOptionModal] = useState(false);
  const [filteredStudentsForPrint, setFilteredStudentsForPrint] = useState<User[]>([]);

  // Cetak Daftar Hadir States
  const [showPrintAttendanceModal, setShowPrintAttendanceModal] = useState(false);
  const [attendanceRuang, setAttendanceRuang] = useState('LAB KOMPUTER UTAMA');
  const [attendanceHariTanggal, setAttendanceHariTanggal] = useState('Senin, 24 Juni 2026');
  const [attendancePengawas, setAttendancePengawas] = useState('Rina Wijayanti, S.Pd.');

  // Cetak Berita Acara States
  const [showPrintBeritaModal, setShowPrintBeritaModal] = useState(false);

  // Load and refresh everything
  const reloadAll = () => {
    setSubjects(db.getSubjects());
    const loadedExams = db.getExams();
    setExams(loadedExams);
    setQuestions(db.getQuestions());
    setStudents(db.getUsers().filter(u => u.role === 'siswa'));
    setSettings(db.getSettings());

    if (loadedExams.length > 0 && !selectedExamFilter) {
      setSelectedExamFilter(loadedExams[0].id);
    }
  };

  useEffect(() => {
    reloadAll();
  }, []);

  // CRUD SUbjects
  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectForm.name || !subjectForm.code) return;

    if (isEditMode && subjectForm.id) {
      db.updateSubject(subjectForm.id, subjectForm.name, subjectForm.code);
    } else {
      db.addSubject({ name: subjectForm.name, code: subjectForm.code } as Subject);
    }
    setShowSubjectModal(false);
    reloadAll();
  };

  const handleDeleteSubject = (id: string, name: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'subject',
      id,
      title: name
    });
  };

  // CRUD Exams
  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examForm.title || !examForm.subject_id || !examForm.token) {
      alert('Judul, Mata Pelajaran, dan Token Ujian wajib diisi!');
      return;
    }

    if (isEditMode && examForm.id) {
      db.updateExam(examForm.id, examForm);
    } else {
      db.addExam({
        title: examForm.title || 'Ujian Baru',
        token: examForm.token || 'TKN-' + Math.floor(Math.random() * 1000),
        duration_minutes: Number(examForm.duration_minutes) || 60,
        subject_id: examForm.subject_id || '',
        date: examForm.date || new Date().toISOString().split('T')[0],
        status: examForm.status || 'inactive',
        pass_percentage: Number(examForm.pass_percentage) || 70,
        kelas: examForm.kelas || 'XII',
        jurusan: examForm.jurusan || 'Semua Jurusan'
      });
    }
    setShowExamModal(false);
    reloadAll();
  };

  const handleDeleteExam = (id: string, title: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'exam',
      id,
      title
    });
  };

  // CRUD Questions
  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionForm.subject_id || !questionForm.question_text || !questionForm.option_a || !questionForm.option_b) {
      alert('Isi pertanyaan, mata pelajaran, serta sekurang-kurangnya Opsi A dan B!');
      return;
    }

    const qData = {
      subject_id: questionForm.subject_id,
      question_text: questionForm.question_text,
      option_a: questionForm.option_a,
      option_b: questionForm.option_b,
      option_c: questionForm.option_c || '-',
      option_d: questionForm.option_d || '-',
      option_e: questionForm.option_e || '-',
      correct_option: questionForm.correct_option || 'A'
    } as Question;

    let savedQstId = '';
    if (isEditMode && questionForm.id) {
      db.updateQuestion(questionForm.id, qData);
      savedQstId = questionForm.id;
    } else {
      const q = db.addQuestion(qData);
      savedQstId = q.id;
    }

    // Automatically link to active exam if requested
    if (selectedExamFilter && !isEditMode) {
      db.addQuestionToExam(selectedExamFilter, savedQstId);
    }

    setShowQuestionModal(false);
    reloadAll();
  };

  const handleDeleteQuestion = (id: string) => {
    const q = questions.find(item => item.id === id);
    setDeleteConfirm({
      isOpen: true,
      type: 'question',
      id,
      title: q?.question_text || 'Butir soal ini'
    });
  };

  const executeDelete = () => {
    if (!deleteConfirm) return;
    const { type, id } = deleteConfirm;

    if (type === 'subject') {
      db.deleteSubject(id);
    } else if (type === 'exam') {
      db.deleteExam(id);
    } else if (type === 'question') {
      db.deleteQuestion(id);
    }

    setDeleteConfirm(null);
    reloadAll();
  };

  // Reset states
  const resetImportState = () => {
    setExcelFile(null);
    setExcelPreview([]);
    setWordText('');
    setWordPreview([]);
    setGformText('');
    setGformPreview([]);
    setImportError('');
  };

  // Set default subject on modal show
  useEffect(() => {
    if (showImportModal) {
      if (selectedSubjectFilter && selectedSubjectFilter !== 'all') {
        setImportSubjectId(selectedSubjectFilter);
      } else if (subjects.length > 0) {
        setImportSubjectId(subjects[0].id);
      }
    }
  }, [showImportModal, selectedSubjectFilter, subjects]);

  // Word live parsing hook
  useEffect(() => {
    if (wordText) {
      setWordPreview(parseWordText(wordText));
    } else {
      setWordPreview([]);
    }
  }, [wordText]);

  // Google Form live parsing hook
  useEffect(() => {
    if (gformText) {
      setGformPreview(parseWordText(gformText));
    } else {
      setGformPreview([]);
    }
  }, [gformText]);

  // Parse Text (Word / Copy-Paste)
  const parseWordText = (text: string): Partial<Question>[] => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l !== '');
    const parsedQuestions: Partial<Question>[] = [];
    let currentQ: Partial<Question> | null = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Match question start like "1. ", "10) ", "Soal 1: ", "Q2. "
      const qMatch = line.match(/^(?:\d+[\.\)\-:]\s*|Soal\s*\d+[\.\)\-:]\s*|Q\d+[\.\)\-:]\s*)(.*)$/i);
      if (qMatch) {
        if (currentQ && currentQ.question_text) {
          parsedQuestions.push(currentQ);
        }
        currentQ = {
          id: 'temp_w_' + i + '_' + Math.random().toString(36).substring(2, 5),
          question_text: qMatch[1].trim(),
          option_a: '', option_b: '', option_c: '', option_d: '', option_e: '',
          correct_option: 'A'
        };
        continue;
      }
      
      if (currentQ) {
        // Match options A. B. C. D. E. or A) B) C) D) E)
        const optMatch = line.match(/^([A-Ea-e])[\.\)\-\s]+(.*)$/);
        if (optMatch) {
          const optLetter = optMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'E';
          const optText = optMatch[2].trim();
          if (optLetter === 'A') currentQ.option_a = optText;
          else if (optLetter === 'B') currentQ.option_b = optText;
          else if (optLetter === 'C') currentQ.option_c = optText;
          else if (optLetter === 'D') currentQ.option_d = optText;
          else if (optLetter === 'E') currentQ.option_e = optText;
          continue;
        }
        
        // Match key like "Kunci: A" or "Jawaban: B" or "Kunci Jawaban: C"
        const keyMatch = line.match(/^(?:Kunci|Kunci\s*Jawaban|Jawaban|Key|Ans|Correct)\s*[:=\-]?\s*([A-Ea-e])/i);
        if (keyMatch) {
          currentQ.correct_option = keyMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'E';
          continue;
        }
        
        // If it doesn't match an option or key, append to current question text (handling multi-line questions)
        if (!line.match(/^[A-Ea-e]/i)) {
          currentQ.question_text = (currentQ.question_text + ' ' + line).trim();
        }
      }
    }
    
    if (currentQ && currentQ.question_text) {
      parsedQuestions.push(currentQ);
    }
    
    return parsedQuestions;
  };

  // Download Excel Template
  const handleDownloadExcelTemplate = () => {
    try {
      const wsData = [
        ["Pertanyaan/Soal", "Opsi A", "Opsi B", "Opsi C", "Opsi D", "Opsi E", "Kunci Jawaban (A/B/C/D/E)"],
        ["Siapakah presiden pertama Republik Indonesia?", "Ir. Soekarno", "Drs. Mohammad Hatta", "Soeharto", "B.J. Habibie", "Abdurrahman Wahid", "A"],
        ["Lambang dari sila pertama Pancasila adalah...", "Bintang", "Rantai", "Pohon Beringin", "Kepala Banteng", "Padi dan Kapas", "A"],
        ["Berapakah hasil dari 5 + 3 x 2?", "16", "11", "13", "10", "15", "B"]
      ];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      
      // Set column widths for nice appearance
      ws['!cols'] = [
        { wch: 50 }, // Soal
        { wch: 20 }, // Opsi A
        { wch: 20 }, // Opsi B
        { wch: 20 }, // Opsi C
        { wch: 20 }, // Opsi D
        { wch: 20 }, // Opsi E
        { wch: 25 }  // Kunci
      ];

      XLSX.utils.book_append_sheet(wb, ws, "Template Soal CBT");
      XLSX.writeFile(wb, "Template_Import_Soal_SMK.xlsx");
    } catch (err) {
      console.error(err);
      alert('Gagal mendownload template Excel.');
    }
  };

  // Upload and Parse Excel File
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelFile(file);
    setImportError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json<any>(worksheet, { header: 1 });
        
        if (rows.length < 2) {
          setImportError('File Excel tidak memiliki baris data atau kosong.');
          setExcelPreview([]);
          return;
        }

        const headers = rows[0].map((h: any) => String(h || '').trim().toLowerCase());
        
        // Match header indices
        const idxQuestion = headers.findIndex((h: string) => h.includes('soal') || h.includes('tanya') || h.includes('question') || h.includes('pertanyaan'));
        const idxOptA = headers.findIndex((h: string) => h.includes('opsi a') || h.includes('jawaban a') || h.includes('pilihan a') || h === 'a');
        const idxOptB = headers.findIndex((h: string) => h.includes('opsi b') || h.includes('jawaban b') || h.includes('pilihan b') || h === 'b');
        const idxOptC = headers.findIndex((h: string) => h.includes('opsi c') || h.includes('jawaban c') || h.includes('pilihan c') || h === 'c');
        const idxOptD = headers.findIndex((h: string) => h.includes('opsi d') || h.includes('jawaban d') || h.includes('pilihan d') || h === 'd');
        const idxOptE = headers.findIndex((h: string) => h.includes('opsi e') || h.includes('jawaban e') || h.includes('pilihan e') || h === 'e');
        const idxCorrect = headers.findIndex((h: string) => h.includes('kunci') || h.includes('jawaban') || h.includes('correct') || h.includes('kunci jawaban'));

        const parsed: Partial<Question>[] = [];
        
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.length === 0) continue;
          
          const qText = idxQuestion !== -1 ? String(row[idxQuestion] || '') : String(row[0] || '');
          const optA = idxOptA !== -1 ? String(row[idxOptA] || '') : String(row[1] || '');
          const optB = idxOptB !== -1 ? String(row[idxOptB] || '') : String(row[2] || '');
          const optC = idxOptC !== -1 ? String(row[idxOptC] || '') : String(row[3] || '');
          const optD = idxOptD !== -1 ? String(row[idxOptD] || '') : String(row[4] || '');
          const optE = idxOptE !== -1 ? String(row[idxOptE] || '') : String(row[5] || '');
          let correct = idxCorrect !== -1 ? String(row[idxCorrect] || '').trim().toUpperCase() : String(row[6] || '').trim().toUpperCase();

          if (!['A', 'B', 'C', 'D', 'E'].includes(correct)) {
            correct = 'A';
          }

          if (qText.trim() !== '') {
            parsed.push({
              id: 'temp_x_' + i + '_' + Math.random().toString(36).substring(2, 5),
              question_text: qText.trim(),
              option_a: optA.trim() || '-',
              option_b: optB.trim() || '-',
              option_c: optC.trim() || '-',
              option_d: optD.trim() || '-',
              option_e: optE.trim() || '-',
              correct_option: correct as 'A' | 'B' | 'C' | 'D' | 'E'
            });
          }
        }

        if (parsed.length === 0) {
          setImportError('Tidak ada butir soal valid yang ditemukan. Periksa header kolom.');
        } else {
          setExcelPreview(parsed);
        }
      } catch (err) {
        console.error(err);
        setImportError('Gagal membaca file Excel. Pastikan file valid.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Perform actual DB import insertion
  const handleDoImport = () => {
    if (!importSubjectId) {
      alert('Silakan pilih Mata Pelajaran asosiasi!');
      return;
    }

    let itemsToImport: Partial<Question>[] = [];
    if (importTab === 'excel') itemsToImport = excelPreview;
    else if (importTab === 'word') itemsToImport = wordPreview;
    else if (importTab === 'gform') itemsToImport = gformPreview;

    if (itemsToImport.length === 0) {
      alert('Tidak ada butir soal yang terbaca untuk diimpor.');
      return;
    }

    let successCount = 0;
    itemsToImport.forEach(item => {
      const qData = {
        subject_id: importSubjectId,
        question_text: item.question_text || '',
        option_a: item.option_a || '-',
        option_b: item.option_b || '-',
        option_c: item.option_c || '-',
        option_d: item.option_d || '-',
        option_e: item.option_e || '-',
        correct_option: item.correct_option || 'A'
      } as Question;

      const q = db.addQuestion(qData);
      
      // If linked to an exam, add association
      if (importExamId && importExamId !== 'none') {
        db.addQuestionToExam(importExamId, q.id);
      }
      successCount++;
    });

    alert(`Berhasil mengimpor ${successCount} butir soal ke Bank Soal!`);
    setShowImportModal(false);
    resetImportState();
    reloadAll();
  };

  // Participant Card Print logic
  const performDirectPrint = (htmlContent: string) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      const printScript = `
        <script>
          window.addEventListener('load', () => {
            setTimeout(() => {
              window.print();
            }, 600);
          });
        </script>
      `;
      const finalHtml = htmlContent.replace('</body>', `${printScript}</body>`);
      printWindow.document.write(finalHtml);
      printWindow.document.close();
      printWindow.focus();
    } else {
      alert("Gagal membuka jendela cetak. Silakan izinkan pop-up untuk aplikasi ini di pengaturan browser Anda.");
    }
  };

  const handlePrintCards = (filteredStudents: User[]) => {
    setFilteredStudentsForPrint(filteredStudents);
    setShowPrintOptionModal(true);
  };

  const handleDownloadPrintHTML = (filteredStudents: User[], isDirectPrint: boolean = false) => {
    const cardElements = filteredStudents.map((std) => `
      <div class="print-exam-card">
        <!-- School Header inside card -->
        <div class="card-header">
          <h4 class="school-name">${settings.school_name || 'NAMA SEKOLAH'}</h4>
          <p class="address">${settings.address || 'Alamat Sekolah'}</p>
          <p class="card-title">KARTU PESERTA UJIAN SEKOLAH</p>
        </div>

        <!-- Card Fields -->
        <div class="card-body">
          <div class="grid-row">
            <span class="label">No. NISN:</span>
            <span class="value font-mono font-bold">${std.nip_or_nis || '-'}</span>
          </div>
          <div class="grid-row">
            <span class="label">Nama Siswa:</span>
            <span class="value font-bold text-dark">${std.name || '-'}</span>
          </div>
          <div class="grid-row">
            <span class="label">Kelas/Rombel:</span>
            <span class="value"><span class="badge">${std.kelas || 'N/A'} - ${std.rombel || 'N/A'}</span></span>
          </div>
          <div class="grid-row divider">
            <span class="label accent">Password:</span>
            <span class="value font-mono font-bold accent-val">${std.password || 'password123'}</span>
          </div>
          <div class="grid-row">
            <span class="label">Ruang Ujian:</span>
            <span class="value font-bold uppercase text-dark">${cardRuang || 'LAB KOMPUTER UTAMA'}</span>
          </div>
        </div>

        <!-- Signature inside Card -->
        <div class="card-footer">
          <div class="ta-year">T.A. ${settings.academic_year || '2025/2026'}</div>
          <div class="signature">
            <p class="role">Kepala Sekolah</p>
            <div class="signed-placeholder">Signed</div>
            <p class="name">${(settings.principal_name || 'Kepala Sekolah').split(',')[0]}</p>
          </div>
        </div>
      </div>
    `).join('');

    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Cetak Kartu Ujian - ${settings.school_name || 'Sekolah'}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background-color: #f4f5fa;
      color: #32324d;
      margin: 0;
      padding: 30px;
    }
    
    .no-print-bar {
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      color: #32324d;
      padding: 18px 24px;
      border-radius: 16px;
      margin-bottom: 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 18px 0 rgba(105, 108, 255, 0.1);
    }
    
    .no-print-bar h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: #696cff;
      letter-spacing: -0.3px;
    }
    
    .no-print-bar p {
      margin: 4px 0 0 0;
      font-size: 11px;
      color: #8e8ea9;
      font-weight: 500;
    }
    
    .btn-print {
      background-color: #696cff;
      color: #ffffff;
      border: none;
      padding: 12px 22px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s ease;
      box-shadow: 0 4px 12px 0 rgba(105, 108, 255, 0.3);
    }
    
    .btn-print:hover {
      background-color: #5f61e6;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px 0 rgba(105, 108, 255, 0.4);
    }
    
    #cards-container {
      display: grid;
      grid-template-cols: repeat(${cardCols}, 1fr);
      gap: 20px;
    }
    
    .print-exam-card {
      background: #ffffff;
      border: 2px dashed #dbdade;
      border-radius: 14px;
      padding: 18px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 270px;
      box-shadow: 0 2px 6px 0 rgba(67, 89, 113, 0.05);
      position: relative;
    }
    
    .card-header {
      border-bottom: 2px solid #32324d;
      padding-bottom: 8px;
      text-align: center;
      margin-bottom: 12px;
    }
    
    .school-name {
      margin: 0;
      font-size: 11px;
      color: #696cff;
      text-transform: uppercase;
      font-weight: 900;
      letter-spacing: 0.5px;
    }
    
    .address {
      margin: 2px 0 0 0;
      font-size: 8px;
      color: #8e8ea9;
      font-weight: 600;
    }
    
    .card-title {
      margin: 6px 0 0 0;
      font-size: 10px;
      font-weight: 900;
      color: #32324d;
      letter-spacing: 0.8px;
      text-transform: uppercase;
    }
    
    .card-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    
    .grid-row {
      display: grid;
      grid-template-cols: 90px 1fr;
      font-size: 11px;
      align-items: center;
    }
    
    .grid-row.divider {
      border-top: 1px dashed #e6e6ec;
      padding-top: 6px;
      margin-top: 4px;
    }
    
    .label {
      color: #8e8ea9;
      font-size: 10px;
      font-weight: 500;
    }
    
    .label.accent {
      color: #b45309;
      font-weight: 700;
    }
    
    .value {
      color: #4b4b63;
    }
    
    .value.font-bold {
      font-weight: 700;
    }
    
    .value.text-dark {
      color: #232333;
    }
    
    .value.font-mono {
      font-family: monospace;
    }
    
    .accent-val {
      color: #696cff !important;
      font-weight: 800;
    }
    
    .badge {
      background-color: #f5f3ff;
      color: #696cff;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 700;
      display: inline-block;
      width: fit-content;
    }
    
    .card-footer {
      border-top: 1px solid #e6e6ec;
      padding-top: 8px;
      margin-top: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 9px;
    }
    
    .ta-year {
      color: #8e8ea9;
      font-weight: 600;
      font-family: monospace;
    }
    
    .signature {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1.2;
    }
    
    .role {
      margin: 0;
      color: #8e8ea9;
      font-size: 8px;
      font-weight: 600;
    }
    
    .signed-placeholder {
      width: 48px;
      height: 24px;
      color: #696cff;
      font-style: italic;
      text-decoration: line-through;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 8px;
      opacity: 0.6;
    }
    
    .name {
      margin: 0;
      font-weight: 800;
      color: #32324d;
      font-size: 8px;
    }
    
    @media print {
      body {
        background-color: #ffffff !important;
        color: #000000 !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      
      .no-print-bar {
        display: none !important;
      }
      
      #cards-container {
        display: grid !important;
        grid-template-cols: repeat(2, 1fr) !important;
        gap: 15px !important;
        width: 100% !important;
      }
      
      .print-exam-card {
        border: 2px solid #32324d !important;
        box-shadow: none !important;
        background: #ffffff !important;
        color: #000000 !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      
      .print-exam-card * {
        color: #000000 !important;
        border-color: #32324d !important;
      }
      
      .badge {
        background: none !important;
        border: 1px solid #32324d !important;
        color: #000000 !important;
        padding: 1px 4px !important;
      }
      
      .accent-val {
        color: #000000 !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print-bar">
    <div>
      <h3>Pratinjau Kartu Ujian</h3>
      <p>Tekan tombol Cetak di sebelah kanan untuk mulai mencetak kartu peserta ini.</p>
    </div>
    <button class="btn-print" onclick="window.print()">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
      Cetak Sekarang (Ctrl + P)
    </button>
  </div>
  <div id="cards-container">
    ${cardElements}
  </div>
</body>
</html>`;

    if (isDirectPrint) {
      performDirectPrint(htmlContent);
      return;
    }

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kartu-peserta-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Participant Attendance Sheet Print Logic
  const handlePrintAttendance = () => {
    // Pre-fill fields from Berita Acara or default
    setAttendanceRuang(beritaAcaraForm.ruang || 'LAB KOMPUTER UTAMA');
    setAttendanceHariTanggal(`${beritaAcaraForm.hari}, ${beritaAcaraForm.tanggal}`);
    setAttendancePengawas(beritaAcaraForm.pengawas || 'Rina Wijayanti, S.Pd.');
    setShowPrintAttendanceModal(true);
  };

  const handleDownloadPrintAttendanceHTML = (printStudents: User[], isDirectPrint: boolean = false) => {
    const selectedExam = exams.find(e => e.id === selectedExamFilter);
    const selectedSbj = subjects.find(s => s.id === selectedExam?.subject_id);
    const subjectName = selectedSbj?.name || '-';
    const examTitle = selectedExam?.title || '-';
    const examToken = selectedExam?.token || '-';
    
    // Zigzag signature rows for professional look
    const tableRows = printStudents.map((std, idx) => {
      const isOdd = (idx + 1) % 2 !== 0;
      const signatureCell = isOdd 
        ? `<div class="sig-col-odd">${idx + 1}. .................</div>`
        : `<div class="sig-col-even">${idx + 1}. .................</div>`;

      return `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td class="font-mono text-center font-bold">${std.nip_or_nis || '-'}</td>
          <td class="font-bold text-dark">${std.name}</td>
          <td class="text-center">${std.kelas || 'N/A'} - ${std.rombel || 'N/A'}</td>
          <td class="text-center">${std.agama || 'Islam'}</td>
          <td>
            ${signatureCell}
          </td>
        </tr>
      `;
    }).join('');

    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Daftar Hadir - ${examTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background-color: #f4f5fa;
      color: #32324d;
      margin: 0;
      padding: 30px;
    }
    
    .no-print-bar {
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      color: #32324d;
      padding: 18px 24px;
      border-radius: 16px;
      margin-bottom: 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 18px 0 rgba(105, 108, 255, 0.1);
    }
    
    .no-print-bar h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: #696cff;
      letter-spacing: -0.3px;
    }
    
    .no-print-bar p {
      margin: 4px 0 0 0;
      font-size: 11px;
      color: #8e8ea9;
      font-weight: 500;
    }
    
    .btn-print {
      background-color: #696cff;
      color: #ffffff;
      border: none;
      padding: 12px 22px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s ease;
      box-shadow: 0 4px 12px 0 rgba(105, 108, 255, 0.3);
    }
    
    .btn-print:hover {
      background-color: #5f61e6;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px 0 rgba(105, 108, 255, 0.4);
    }
    
    .print-sheet {
      background-color: #ffffff;
      border: 1px solid #dbdade;
      border-radius: 14px;
      padding: 40px;
      max-width: 800px;
      margin: 0 auto;
      box-shadow: 0 2px 6px 0 rgba(67, 89, 113, 0.05);
    }
    
    /* Kop Surat Styles */
    .kop-surat {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      gap: 20px;
      border-bottom: 4px double #32324d;
      padding-bottom: 15px;
      margin-bottom: 25px;
    }
    
    .kop-logo {
      width: 70px;
      height: 70px;
      object-fit: contain;
    }
    
    .kop-text {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      flex: 1;
    }
    
    .school-name {
      margin: 0;
      font-size: 18px;
      font-weight: 900;
      text-transform: uppercase;
      color: #232333;
      letter-spacing: 0.5px;
    }
    
    .school-address {
      margin: 4px 0 0 0;
      font-size: 11px;
      color: #4b4b63;
      font-weight: 500;
    }
    
    /* Document Title */
    .doc-title {
      font-size: 14px;
      font-weight: 900;
      text-align: center;
      text-transform: uppercase;
      margin: 0 0 25px 0;
      color: #232333;
      letter-spacing: 0.8px;
    }
    
    /* Meta Info Grid */
    .meta-grid {
      display: grid;
      grid-template-cols: 1fr 1fr;
      gap: 15px;
      margin-bottom: 25px;
      font-size: 12px;
    }
    
    .meta-item {
      display: grid;
      grid-template-cols: 130px 1fr;
    }
    
    .meta-label {
      color: #8e8ea9;
      font-weight: 600;
    }
    
    .meta-value {
      color: #232333;
      font-weight: 700;
    }
    
    /* Table Styles */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
      margin-bottom: 35px;
    }
    
    th {
      border: 1.5px solid #32324d;
      padding: 10px 8px;
      background-color: #f4f5fa;
      color: #232333;
      font-weight: 800;
      text-transform: uppercase;
      font-size: 10px;
    }
    
    td {
      border: 1.5px solid #32324d;
      padding: 8px 10px;
      color: #32324d;
    }
    
    .text-center {
      text-align: center;
    }
    
    .font-mono {
      font-family: monospace;
    }
    
    .font-bold {
      font-weight: 700;
    }
    
    .text-dark {
      color: #232333;
    }
    
    /* Zigzag Signature Column styles */
    .sig-col-odd {
      text-align: left;
      font-weight: 600;
      padding-left: 10px;
    }
    
    .sig-col-even {
      text-align: center;
      font-weight: 600;
    }
    
    /* Signature Area */
    .signature-container {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      margin-top: 40px;
      page-break-inside: avoid;
    }
    
    .sig-box {
      width: 220px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    
    .sig-box p {
      margin: 0;
    }
    
    .sig-space {
      height: 70px;
    }
    
    .sig-name {
      font-weight: 800;
      border-bottom: 1px solid #32324d;
      width: fit-content;
      padding: 0 10px 2px 10px;
    }
    
    .sig-nip {
      font-size: 10px;
      color: #4b4b63;
      margin-top: 4px !important;
    }
    
    @media print {
      body {
        background-color: #ffffff !important;
        color: #000000 !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      
      .no-print-bar {
        display: none !important;
      }
      
      .print-sheet {
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        max-width: 100% !important;
      }
      
      th {
        background-color: #ffffff !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print-bar">
    <div>
      <h3>Pratinjau Daftar Hadir Peserta</h3>
      <p>Tekan tombol Cetak di sebelah kanan untuk mulai mencetak daftar hadir ini.</p>
    </div>
    <button class="btn-print" onclick="window.print()">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
      Cetak Sekarang (Ctrl + P)
    </button>
  </div>

  <div class="print-sheet">
    <!-- Kop Surat -->
    <div class="kop-surat">
      ${settings.school_logo_base64 ? `<img src="${settings.school_logo_base64}" class="kop-logo" alt="Logo Sekolah" />` : ''}
      <div class="kop-text">
        <h2 class="school-name">${settings.school_name || 'NAMA SEKOLAH'}</h2>
        <p class="school-address">${settings.address || 'Alamat Lengkap Sekolah'} - ${settings.city_or_regency || ''}</p>
      </div>
      ${settings.school_logo_base64 ? `<div style="width: 70px;"></div>` : ''}
    </div>

    <!-- Title -->
    <h3 class="doc-title">DAFTAR HADIR PESERTA UJIAN SEKOLAH</h3>

    <!-- Meta Info -->
    <div class="meta-grid">
      <div class="left-meta">
        <div class="meta-item">
          <span class="meta-label">Ujian / Sesi:</span>
          <span class="meta-value">${examTitle}</span>
        </div>
        <div class="meta-item" style="margin-top: 6px;">
          <span class="meta-label">Mata Pelajaran:</span>
          <span class="meta-value">${subjectName}</span>
        </div>
        <div class="meta-item" style="margin-top: 6px;">
          <span class="meta-label">Token Ujian:</span>
          <span class="meta-value font-mono">${examToken}</span>
        </div>
      </div>
      <div class="right-meta">
        <div class="meta-item">
          <span class="meta-label">Hari, Tanggal:</span>
          <span class="meta-value">${attendanceHariTanggal}</span>
        </div>
        <div class="meta-item" style="margin-top: 6px;">
          <span class="meta-label">Ruang Ujian:</span>
          <span class="meta-value uppercase">${attendanceRuang}</span>
        </div>
        <div class="meta-item" style="margin-top: 6px;">
          <span class="meta-label">Tahun Pelajaran:</span>
          <span class="meta-value">${settings.academic_year || '2025/2026'}</span>
        </div>
      </div>
    </div>

    <!-- Attendance Table -->
    <table>
      <thead>
        <tr>
          <th style="width: 40px;">No</th>
          <th style="width: 110px;">NISN Siswa</th>
          <th>Nama Lengkap Peserta</th>
          <th style="width: 100px;">Kelas / Rombel</th>
          <th style="width: 90px;">Agama</th>
          <th style="width: 180px;">Tanda Tangan</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <!-- Signature Block -->
    <div class="signature-container">
      <div class="sig-box">
        <p style="font-weight: 600;">Pengawas Ujian,</p>
        <div class="sig-space"></div>
        <p class="sig-name">${attendancePengawas}</p>
        <p class="sig-nip">NIP. .....................................</p>
      </div>

      <div class="sig-box">
        <p style="font-weight: 600;">Kepala Sekolah / Ketua Panitia,</p>
        <div class="sig-space"></div>
        <p class="sig-name">${settings.principal_name || 'Kepala Sekolah'}</p>
        <p class="sig-nip">NIP. ${settings.principal_nip || '.....................................'}</p>
      </div>
    </div>
  </div>
</body>
</html>`;

    if (isDirectPrint) {
      performDirectPrint(htmlContent);
      return;
    }

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daftar-hadir-${examTitle.replace(/ /g, '_')}-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintBerita = () => {
    setShowPrintBeritaModal(true);
  };

  const handleDownloadPrintBeritaHTML = (isDirectPrint: boolean = false) => {
    const selectedExam = exams.find(e => e.id === selectedExamFilter);
    const examTitle = selectedExam?.title || 'Ujian Sekolah';
    
    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Berita Acara - ${examTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
    
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background-color: #f4f5fa;
      color: #32324d;
      margin: 0;
      padding: 30px;
    }
    
    .no-print-bar {
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      color: #32324d;
      padding: 18px 24px;
      border-radius: 16px;
      margin-bottom: 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 18px 0 rgba(105, 108, 255, 0.1);
    }
    
    .no-print-bar h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: #696cff;
      letter-spacing: -0.3px;
    }
    
    .no-print-bar p {
      margin: 4px 0 0 0;
      font-size: 11px;
      color: #8e8ea9;
      font-weight: 500;
    }
    
    .btn-print {
      background-color: #696cff;
      color: #ffffff;
      border: none;
      padding: 12px 22px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s ease;
      box-shadow: 0 4px 12px 0 rgba(105, 108, 255, 0.3);
    }
    
    .btn-print:hover {
      background-color: #5f61e6;
      transform: translateY(-1px);
      box-shadow: 0 6px 16px 0 rgba(105, 108, 255, 0.4);
    }
    
    .print-sheet {
      background-color: #ffffff;
      border: 1px solid #dbdade;
      border-radius: 14px;
      padding: 50px 60px;
      max-width: 800px;
      margin: 0 auto;
      box-shadow: 0 2px 6px 0 rgba(67, 89, 113, 0.05);
      line-height: 1.6;
    }
    
    /* Kop Surat Styles */
    .kop-surat {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      gap: 20px;
      border-bottom: 4px double #32324d;
      padding-bottom: 15px;
      margin-bottom: 30px;
    }
    
    .kop-logo {
      width: 70px;
      height: 70px;
      object-fit: contain;
    }
    
    .kop-text {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      flex: 1;
    }
    
    .school-name {
      margin: 0;
      font-size: 18px;
      font-weight: 900;
      text-transform: uppercase;
      color: #232333;
      letter-spacing: 0.5px;
    }
    
    .school-address {
      margin: 4px 0 0 0;
      font-size: 11px;
      color: #4b4b63;
      font-weight: 500;
    }
    
    /* Document Title */
    .doc-title {
      font-size: 14px;
      font-weight: 900;
      text-align: center;
      text-transform: uppercase;
      margin: 0;
      color: #232333;
      letter-spacing: 0.8px;
    }
    
    .doc-subtitle {
      font-size: 11px;
      font-weight: 700;
      text-align: center;
      color: #4b4b63;
      margin: 4px 0 30px 0;
    }
    
    .content-p {
      font-size: 12px;
      color: #232333;
      text-align: justify;
      margin-bottom: 20px;
    }
    
    /* Metadata Box */
    .metadata-box {
      border: 1.5px solid #32324d;
      border-radius: 10px;
      padding: 18px;
      margin-bottom: 25px;
      font-size: 12px;
      background-color: #f4f5fa;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    
    .grid-row {
      display: grid;
      grid-template-cols: 160px 1fr;
    }
    
    .label {
      font-weight: 700;
      color: #4b4b63;
    }
    
    .value {
      color: #232333;
      font-weight: 500;
    }
    
    .font-mono {
      font-family: monospace;
    }
    
    .font-bold {
      font-weight: 800;
    }
    
    /* Signature Area */
    .signature-container {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      margin-top: 50px;
      page-break-inside: avoid;
    }
    
    .sig-box {
      width: 250px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    
    .sig-box p {
      margin: 0;
    }
    
    .sig-space {
      height: 80px;
    }
    
    .sig-name {
      font-weight: 800;
      border-bottom: 1px solid #32324d;
      width: fit-content;
      padding: 0 10px 2px 10px;
    }
    
    .sig-nip {
      font-size: 10px;
      color: #4b4b63;
      margin-top: 4px !important;
    }
    
    @media print {
      body {
        background-color: #ffffff !important;
        color: #000000 !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      
      .no-print-bar {
        display: none !important;
      }
      
      .print-sheet {
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        max-width: 100% !important;
      }
      
      .metadata-box {
        background-color: #ffffff !important;
        border-color: #000000 !important;
      }
      
      * {
        color: #000000 !important;
        border-color: #000000 !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print-bar">
    <div>
      <h3>Pratinjau Berita Acara</h3>
      <p>Tekan tombol Cetak di sebelah kanan untuk mulai mencetak berita acara ini.</p>
    </div>
    <button class="btn-print" onclick="window.print()">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
      Cetak Sekarang (Ctrl + P)
    </button>
  </div>

  <div class="print-sheet">
    <!-- Kop Surat -->
    <div class="kop-surat">
      ${settings.school_logo_base64 ? `<img src="${settings.school_logo_base64}" class="kop-logo" alt="Logo Sekolah" />` : ''}
      <div class="kop-text">
        <h2 class="school-name">${settings.school_name || 'NAMA SEKOLAH'}</h2>
        <p class="school-address">${settings.address || 'Alamat Lengkap Sekolah'} - ${settings.city_or_regency || ''}</p>
      </div>
      ${settings.school_logo_base64 ? `<div style="width: 70px;"></div>` : ''}
    </div>

    <!-- Title -->
    <h3 class="doc-title">BERITA ACARA PELAKSANAAN UJIAN SEKOLAH</h3>
    <p class="doc-subtitle">TAHUN PELAJARAN ${settings.academic_year || '2025/2026'}</p>

    <!-- Narration -->
    <p class="content-p">
      Pada hari ini <strong>${beritaAcaraForm.hari || '-'}</strong>, tanggal <strong>${beritaAcaraForm.tanggal || '-'}</strong>, telah dilaksanakan Ujian Sekolah Secara Daring Terbuka (Computer Based Test) untuk ruang <strong>${beritaAcaraForm.ruang || '-'}</strong> dengan keterangan pelaksanaan ujian sebagai berikut:
    </p>

    <!-- Metadata Box -->
    <div class="metadata-box">
      <div class="grid-row">
        <span class="label">Mata Pelajaran:</span>
        <span class="value font-bold">${examTitle}</span>
      </div>
      <div class="grid-row">
        <span class="label">Waktu Pelaksanaan:</span>
        <span class="value font-mono">${beritaAcaraForm.waktuMulai || '-'} s.d ${beritaAcaraForm.waktuSelesai || '-'} WIB</span>
      </div>
      <div class="grid-row">
        <span class="label">Pengawas Ujian:</span>
        <span class="value font-bold">${beritaAcaraForm.pengawas || '-'} (NIP. ${beritaAcaraForm.pengawasNip || '-'})</span>
      </div>
      <div class="grid-row">
        <span class="label">Kehadiran Peserta:</span>
        <span class="value">Hadir: <strong>${beritaAcaraForm.hadirCount || 0}</strong> Orang, Alpa/Absen: <strong>${beritaAcaraForm.absenCount || 0}</strong> Orang</span>
      </div>
      <div class="grid-row">
        <span class="label">Catatan Kejadian:</span>
        <span class="value"><em>"${beritaAcaraForm.catatan || 'Pelaksanaan ujian berjalan dengan tertib, lancar, dan aman.'}"</em></span>
      </div>
    </div>

    <p class="content-p">
      Demikian berita acara pelaksanaan ujian sekolah ini dibuat secara sadar, sebenar-benarnya tanpa paksaan, untuk dipergunakan sebagaimana mestinya.
    </p>

    <!-- Signature Block -->
    <div class="signature-container">
      <div class="sig-box">
        <p>Mengetahui,</p>
        <p style="font-weight: 600;">Kepala ${settings.school_name || 'Sekolah'},</p>
        <div class="sig-space"></div>
        <p class="sig-name">${settings.principal_name || 'Kepala Sekolah'}</p>
        <p class="sig-nip">NIP. ${settings.principal_nip || '.....................................'}</p>
      </div>

      <div class="sig-box">
        <p>${settings.city_or_regency?.split(' ')[1] || 'Jakarta'}, ${beritaAcaraForm.tanggal || '-'}</p>
        <p style="font-weight: 600;">Pengawas Ruang,</p>
        <div class="sig-space"></div>
        <p class="sig-name">${beritaAcaraForm.pengawas || 'Pengawas'}</p>
        <p class="sig-nip">NIP. ${beritaAcaraForm.pengawasNip || '.....................................'}</p>
      </div>
    </div>
  </div>
</body>
</html>`;

    if (isDirectPrint) {
      performDirectPrint(htmlContent);
      return;
    }

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `berita-acara-${examTitle.replace(/ /g, '_')}-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Attendance Sheet export values
  const exportAttendanceExcel = () => {
    const selectedExam = exams.find(e => e.id === selectedExamFilter);
    const selectedSbj = subjects.find(s => s.id === selectedExam?.subject_id);
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `DAFTAR HADIR PESERTA UJIAN - ${settings.school_name}\n`;
    csvContent += `Ujian: ${selectedExam?.title || ''}\n`;
    csvContent += `Mata Pelajaran: ${selectedSbj?.name || ''}\n`;
    csvContent += `Token: ${selectedExam?.token || ''}\n\n`;
    csvContent += "No,NISN,Nama Siswa,Kelas,Rombel,Agama,Status Kehadiran,Tanda Tangan\n";
    
    students.forEach((std, index) => {
      csvContent += `${index + 1},${std.nip_or_nis},${std.name},${std.kelas || ''},${std.rombel || ''},${std.agama || ''},HADIR,_________\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Daftar_Hadir_${selectedExam?.title.replace(/ /g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Section Tab List */}
      <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-3 shadow-sm">
        <div className="flex flex-wrap gap-1 bg-slate-50 dark:bg-[#1c1c27] p-1 rounded-lg">
          <button 
            onClick={() => setActiveSubTab('bank_soal')}
            className={`flex-1 px-4 py-2.5 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'bank_soal' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-650 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            📂 Bank Soal
          </button>
          <button 
            onClick={() => setActiveSubTab('kartu')}
            className={`flex-1 px-4 py-2.5 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'kartu' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-650 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            🪪 Kartu Peserta
          </button>
          <button 
            onClick={() => setActiveSubTab('hadir')}
            className={`flex-1 px-4 py-2.5 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'hadir' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-650 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            📋 Daftar Hadir Siswa
          </button>
          <button 
            onClick={() => setActiveSubTab('berita')}
            className={`flex-1 px-4 py-2.5 text-xs font-bold rounded-lg transition-all ${
              activeSubTab === 'berita' 
                ? 'bg-[#696cff] text-white shadow-sm' 
                : 'text-slate-650 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            ✍️ Berita Acara Ujian
          </button>
        </div>
      </div>

      {/* SUB-TAB PANELS */}

      {/* 1. BANK SOAL & UJIAN */}
      {activeSubTab === 'bank_soal' && (
        <div className="space-y-6">
          <div className="flex bg-slate-100 dark:bg-[#13131c] p-1 rounded-lg w-fit">
            <button 
              onClick={() => setBankSubTab('exams')}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                bankSubTab === 'exams' ? 'bg-white dark:bg-[#232333] text-[#696cff] shadow-xs' : 'text-slate-500'
              }`}
            >
              Agenda Ujian
            </button>
            <button 
              onClick={() => setBankSubTab('subjects')}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                bankSubTab === 'subjects' ? 'bg-white dark:bg-[#232333] text-[#696cff] shadow-xs' : 'text-slate-500'
              }`}
            >
              Mata Pelajaran ({subjects.length})
            </button>
            <button 
              onClick={() => setBankSubTab('questions')}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                bankSubTab === 'questions' ? 'bg-white dark:bg-[#232333] text-[#696cff] shadow-xs' : 'text-slate-500'
              }`}
            >
              Butir Soal ({questions.length})
            </button>
          </div>

          {/* 1a. AGENDA UJIAN */}
          {bankSubTab === 'exams' && (
            <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Daftar Jadwal & Agenda Ujian</h3>
                  <p className="text-[10px] text-slate-400">Setiap ujian harus di-aktifkan agar muncul di portal login murid</p>
                </div>
                <button
                  onClick={() => {
                    setIsEditMode(false);
                    setExamForm({ title: '', token: Math.random().toString(36).substring(3, 9).toUpperCase(), duration_minutes: 60, subject_id: subjects[0]?.id || '', date: new Date().toISOString().split('T')[0], status: 'inactive', pass_percentage: 70, kelas: 'XII', jurusan: 'Semua Jurusan' });
                    setShowExamModal(true);
                  }}
                  className="bg-[#696cff] hover:bg-[#5f61e6] text-white text-xs font-bold px-3 py-2 rounded-lg"
                >
                  + Jadwal Ujian Baru
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-150 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-4">Nama Ujian</th>
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Kelas</th>
                      <th className="py-3 px-4">Jurusan</th>
                      <th className="py-3 px-4">Token</th>
                      <th className="py-3 px-4">Durasi</th>
                      <th className="py-3 px-4">Minimum (KKM)</th>
                      <th className="py-3 px-4">Hari Ujian</th>
                      <th className="py-3 px-4">Status Portal</th>
                      <th className="py-3 px-4 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {exams.map((ex) => {
                      const course = subjects.find(s => s.id === ex.subject_id);
                      return (
                        <tr key={ex.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{ex.title}</td>
                          <td className="py-3 px-4 font-semibold text-[#696cff]">{course?.name || 'Mata Pelajaran'}</td>
                          <td className="py-3 px-4 text-slate-550 dark:text-slate-350">{ex.kelas || 'XII'}</td>
                          <td className="py-3 px-4 text-slate-550 dark:text-slate-350">{ex.jurusan || 'Semua Jurusan'}</td>
                          <td className="py-3 px-4">
                            <span className="bg-amber-100/80 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 font-mono font-bold px-2 py-0.5 rounded text-[11px]">
                              {ex.token}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold">{ex.duration_minutes} Menit</td>
                          <td className="py-3 px-4 font-semibold">{ex.pass_percentage}%</td>
                          <td className="py-3 px-4 font-mono font-medium">{ex.date}</td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => {
                                const nextStat = ex.status === 'active' ? 'inactive' : 'active';
                                db.updateExam(ex.id, { status: nextStat });
                                reloadAll();
                              }}
                              className={`px-2 py-1 text-[10px] font-bold rounded-full cursor-pointer transition-all ${
                                ex.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/10'
                                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {ex.status === 'active' ? '● AKTIF / LIVE' : '○ NONAKTIF'}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setIsEditMode(true);
                                  setExamForm({ ...ex });
                                  setShowExamModal(true);
                                }}
                                className="p-1 text-blue-500 hover:bg-blue-50 rounded"
                              >
                                <Edit size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteExam(ex.id, ex.title)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 1b. MATA PELAJARAN */}
          {bankSubTab === 'subjects' && (
            <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Manajemen Bidang Studi / Mapel</h3>
                  <p className="text-[10px] text-slate-400">Mata pelajaran yang diampu oleh bapak/ibu guru pengajar</p>
                </div>
                <button
                  onClick={() => {
                    setIsEditMode(false);
                    setSubjectForm({ id: '', name: '', code: '' });
                    setShowSubjectModal(true);
                  }}
                  className="bg-[#696cff] hover:bg-[#5f61e6] text-white text-xs font-bold px-3 py-2 rounded-lg"
                >
                  + Tambah Mapel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {subjects.map((sub) => (
                  <div key={sub.id} className="p-4 bg-slate-50 dark:bg-[#1a1a26] border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-400 font-mono font-bold tracking-wider">{sub.code}</p>
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm mt-0.5">{sub.name}</h4>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setIsEditMode(true);
                          setSubjectForm({ id: sub.id, name: sub.name, code: sub.code });
                          setShowSubjectModal(true);
                        }}
                        className="p-1.5 text-blue-500 hover:bg-blue-100/50 rounded-lg"
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteSubject(sub.id, sub.name)}
                        className="p-1.5 text-rose-500 hover:bg-rose-100/50 rounded-lg"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1c. BUTIR SOAL */}
          {bankSubTab === 'questions' && (
            <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-between sm:items-center">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Butir Pertanyaan (Soal Pilihan Ganda)</h3>
                  <p className="text-[10px] text-slate-400">Pilih mata pelajaran untuk memfilter bank soal</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedSubjectFilter}
                    onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-850 p-2 text-xs border border-slate-100 dark:border-slate-700 rounded-lg focus:outline-none"
                  >
                    <option value="all">Semua Mata Pelajaran</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>

                  <button
                    onClick={() => {
                      setIsEditMode(false);
                      setQuestionForm({ id: '', subject_id: selectedSubjectFilter !== 'all' ? selectedSubjectFilter : subjects[0]?.id || '', question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', option_e: '', correct_option: 'A' });
                      setShowQuestionModal(true);
                    }}
                    className="bg-[#696cff] hover:bg-[#5f61e6] text-white text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                  >
                    + Butir Soal Baru
                  </button>
                  <button
                    onClick={() => {
                      setShowImportModal(true);
                    }}
                    className="bg-[#e7e7ff] hover:bg-[#dbdaff] text-[#696cff] text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload size={14} /> Impor & Upload Soal
                  </button>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {questions
                  .filter(q => selectedSubjectFilter === 'all' || q.subject_id === selectedSubjectFilter)
                  .map((q, idx) => {
                    const sbj = subjects.find(s => s.id === q.subject_id);
                    return (
                      <div key={q.id} className="p-4 bg-slate-50 dark:bg-[#1f1f2d] border border-slate-100 dark:border-slate-800 rounded-xl text-xs space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="font-bold text-[#696cff] bg-indigo-50 dark:bg-indigo-950/20 px-2 py-0.5 rounded text-[9px] uppercase">
                            {sbj?.name || 'Fisika'}
                          </span>
                          <div className="flex gap-1">
                            <button
                              onClick={() => {
                                setIsEditMode(true);
                                setQuestionForm({ ...q });
                                setShowQuestionModal(true);
                              }}
                              className="p-1 text-blue-500 hover:bg-blue-100/40 rounded"
                            >
                              <Edit size={12} />
                            </button>
                            <button
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="p-1 text-rose-500 hover:bg-rose-100/40 rounded"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        <p className="font-semibold text-slate-800 dark:text-white leading-relaxed">
                          {idx + 1}. {q.question_text}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-4 text-slate-600 dark:text-slate-400">
                          <div className={q.correct_option === 'A' ? 'font-bold text-emerald-600' : ''}>
                            A. {q.option_a}
                          </div>
                          <div className={q.correct_option === 'B' ? 'font-bold text-emerald-600' : ''}>
                            B. {q.option_b}
                          </div>
                          <div className={q.correct_option === 'C' ? 'font-bold text-emerald-600' : ''}>
                            C. {q.option_c}
                          </div>
                          <div className={q.correct_option === 'D' ? 'font-bold text-emerald-600' : ''}>
                            D. {q.option_d}
                          </div>
                          <div className={q.correct_option === 'E' ? 'font-bold text-emerald-600' : ''}>
                            E. {q.option_e}
                          </div>
                        </div>
                        <div className="pt-2 text-[10px] text-slate-400 font-bold border-t border-dashed border-slate-150 dark:border-slate-800">
                          Kunci Jawaban Benar: <span className="text-emerald-500 font-mono font-bold text-xs">{q.correct_option}</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. KARTU PESERTA */}
      {activeSubTab === 'kartu' && (() => {
        // Dynamic options derived from active student list
        const uniqueKelases = Array.from(new Set(students.map(s => s.kelas).filter(Boolean))) as string[];
        const uniqueJurusans = Array.from(new Set(students.map(s => s.jurusan).filter(Boolean))) as string[];

        // Apply filters
        const filteredStudentsForCards = students.filter(std => {
          const matchKelas = cardKelasFilter === 'all' || std.kelas === cardKelasFilter;
          const matchJurusan = cardJurusanFilter === 'all' || std.jurusan === cardJurusanFilter;
          const matchSearch = cardSearchFilter === '' || 
            std.name.toLowerCase().includes(cardSearchFilter.toLowerCase()) || 
            (std.nip_or_nis && std.nip_or_nis.includes(cardSearchFilter));
          return matchKelas && matchJurusan && matchSearch;
        });

        return (
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Kartu Ujian Peserta</h3>
                <p className="text-[10px] text-slate-400">Gunakan cetak ini untuk dibagikan kepada peserta sebelum ujian</p>
              </div>
              
              <div className="flex items-center gap-2 self-stretch sm:self-auto">
                <button
                  onClick={() => handlePrintCards(filteredStudentsForCards)}
                  disabled={filteredStudentsForCards.length === 0}
                  className="bg-[#696cff] hover:bg-[#5f61e6] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer shadow-sm ml-auto sm:ml-0"
                >
                  <Printer size={16} />
                  Cetak {filteredStudentsForCards.length} Kartu
                </button>
              </div>
            </div>

            {/* Premium Filter Controls Widget */}
            <div className="bg-slate-50 dark:bg-[#1a1a26] border border-slate-150 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs no-print">
              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Cari Nama / NISN</label>
                <input
                  type="text"
                  value={cardSearchFilter}
                  onChange={(e) => setCardSearchFilter(e.target.value)}
                  placeholder="Cari nama atau NISN..."
                  className="w-full bg-white dark:bg-[#232333] border border-slate-200 dark:border-slate-700 p-2 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Filter Kelas</label>
                <select
                  value={cardKelasFilter}
                  onChange={(e) => setCardKelasFilter(e.target.value)}
                  className="w-full bg-white dark:bg-[#232333] border border-slate-200 dark:border-slate-700 p-2 rounded-lg text-xs cursor-pointer"
                >
                  <option value="all">Semua Kelas ({students.length})</option>
                  {uniqueKelases.map(kls => (
                    <option key={kls} value={kls}>
                      Kelas {kls} ({students.filter(s => s.kelas === kls).length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Filter Jurusan</label>
                <select
                  value={cardJurusanFilter}
                  onChange={(e) => setCardJurusanFilter(e.target.value)}
                  className="w-full bg-white dark:bg-[#232333] border border-slate-200 dark:border-slate-700 p-2 rounded-lg text-xs cursor-pointer"
                >
                  <option value="all">Semua Jurusan</option>
                  {uniqueJurusans.map(jrs => (
                    <option key={jrs} value={jrs}>
                      {jrs} ({students.filter(s => s.jurusan === jrs).length})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Lokasi Ruang Ujian</label>
                <input
                  type="text"
                  value={cardRuang}
                  onChange={(e) => setCardRuang(e.target.value)}
                  placeholder="Contoh: LAB KOMPUTER 1"
                  className="w-full bg-white dark:bg-[#232333] border border-slate-200 dark:border-slate-700 p-2 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Kolom Pratinjau</label>
                <div className="flex bg-white dark:bg-[#232333] border border-slate-200 dark:border-slate-700 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setCardCols(1)}
                    className={`flex-1 py-1 rounded text-[10px] font-bold ${cardCols === 1 ? 'bg-[#696cff] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-850'}`}
                  >
                    1 Kolom
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardCols(2)}
                    className={`flex-1 py-1 rounded text-[10px] font-bold ${cardCols === 2 ? 'bg-[#696cff] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-850'}`}
                  >
                    2 Kolom
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardCols(3)}
                    className={`flex-1 py-1 rounded text-[10px] font-bold ${cardCols === 3 ? 'bg-[#696cff] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-850'}`}
                  >
                    3 Kolom
                  </button>
                </div>
              </div>
            </div>

            {/* Render Cards Grid */}
            <div id="exam-cards-printable-container" className="pt-2">
              {filteredStudentsForCards.length > 0 ? (
                <div 
                  id="exam-cards-printable" 
                  className={`grid grid-cols-1 ${
                    cardCols === 2 ? 'md:grid-cols-2' : cardCols === 1 ? 'max-w-lg mx-auto' : 'md:grid-cols-2 lg:grid-cols-3'
                  } gap-6`}
                >
                  {filteredStudentsForCards.map((std) => (
                    <div 
                      key={std.id} 
                      className="print-exam-card border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 bg-slate-50 dark:bg-[#1a1a26] text-slate-800 dark:text-slate-200 text-xs flex flex-col justify-between space-y-4 print:bg-white print:border-solid print:shadow-none font-sans"
                    >
                      {/* School Header inside card */}
                      <div className="border-b-2 border-solid border-slate-850/80 dark:border-slate-700 pb-2 text-center">
                        <h4 className="font-extrabold text-[10px] text-[#696cff] uppercase tracking-wide">{settings.school_name}</h4>
                        <p className="text-[8px] text-slate-500 font-semibold">{settings.address}</p>
                        <p className="text-[9px] font-black text-slate-800 dark:text-zinc-200 mt-1 uppercase tracking-wider">KARTU PESERTA UJIAN SEKOLAH</p>
                      </div>

                      {/* Card Fields */}
                      <div className="space-y-1.5 flex-1 p-1">
                        <div className="grid grid-cols-3 gap-1">
                          <span className="text-slate-400 text-[10px]">No. NISN:</span>
                          <span className="col-span-2 font-mono font-bold">{std.nip_or_nis}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <span className="text-slate-400 text-[10px]">Nama Siswa:</span>
                          <span className="col-span-2 font-black text-slate-900 dark:text-white truncate">{std.name}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <span className="text-slate-400 text-[10px]">Kelas/Rombel:</span>
                          <span className="col-span-2 font-bold bg-indigo-50 dark:bg-indigo-950/20 text-[#696cff] px-1.5 py-0.5 rounded text-[10px] inline-block w-fit">
                            {std.kelas || 'N/A'} - {std.rombel || 'N/A'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-dashed border-slate-200 dark:border-slate-800">
                          <span className="text-amber-600 dark:text-amber-400 text-[10px] font-bold">Password:</span>
                          <span className="col-span-2 font-mono font-bold text-[#696cff]">{std.password || 'password123'}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <span className="text-slate-400 text-[10px]">Ruang Ujian:</span>
                          <span className="col-span-2 font-bold text-slate-600 dark:text-slate-350 uppercase">{cardRuang || 'LAB KOMPUTER UTAMA'}</span>
                        </div>
                      </div>

                      {/* Signature inside Card */}
                      <div className="flex justify-between items-end border-t border-slate-200 dark:border-slate-800 pt-2 text-[9px]">
                        <div className="text-[8px] text-slate-400 font-mono">T.A. {settings.academic_year}</div>
                        <div className="text-right flex flex-col items-end leading-tight">
                          <p className="text-[7px] text-slate-400">Kepala Sekolah</p>
                          <div className="w-12 h-6 border border-transparent flex items-center justify-center font-serif text-[8px] italic text-[#696cff] line-through">
                            Signed
                          </div>
                          <p className="font-bold text-[8px] text-slate-800 dark:text-zinc-100">{settings.principal_name?.split(',')[0]}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 bg-slate-50 dark:bg-[#1a1a26] border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <p className="font-medium text-xs">Siswa tidak ditemukan</p>
                  <p className="text-[10px] text-slate-400 mt-1">Gunakan kombinasi pencarian atau filter yang berbeda.</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 3. DAFTAR HADIR */}
      {activeSubTab === 'hadir' && (
        <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Daftar Kehadiran Siswa Real-time</h3>
              <p className="text-[10px] text-slate-400">Pilih mata pelajaran ujian untuk memfilter absensi siswa</p>
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto">
              <select
                value={selectedExamFilter}
                onChange={(e) => setSelectedExamFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-850 text-xs border border-slate-100 dark:border-slate-700 p-2.5 rounded-lg focus:outline-none"
              >
                {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>

              <button
                onClick={exportAttendanceExcel}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs p-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <FileSpreadsheet size={15} />
                Ekspor Excel
              </button>

              <button
                onClick={handlePrintAttendance}
                className="bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold text-xs p-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Printer size={15} />
                Cetak Daftar Hadir
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800 text-slate-500 border-b border-slate-100 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NISN Siswa</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Agama</th>
                  <th className="py-3 px-4">Status Log</th>
                  <th className="py-3 px-4 text-center">Tanda Tangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {students.map((std, idx) => (
                  <tr key={std.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono font-semibold">{std.nip_or_nis}</td>
                    <td className="py-3 px-4 font-bold text-slate-800 dark:text-white">{std.name}</td>
                    <td className="py-3 px-4">{std.kelas} - {std.rombel}</td>
                    <td className="py-3 px-4">{std.agama || 'Islam'}</td>
                    <td className="py-3 px-4">
                      <span className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                        ● HADIR / TERDATA
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-400 italic">
                      {idx + 1}. ___________________
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. BERITA ACARA */}
      {activeSubTab === 'berita' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls input Form Form */}
          <div className="bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 dark:text-white text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
              Isi Data Berita Acara
            </h3>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Hari Ujian</label>
                  <input 
                    type="text" 
                    value={beritaAcaraForm.hari}
                    onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, hari: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Tanggal</label>
                  <input 
                    type="text" 
                    value={beritaAcaraForm.tanggal}
                    onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, tanggal: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Jam Mulai</label>
                  <input 
                    type="text" 
                    value={beritaAcaraForm.waktuMulai}
                    onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, waktuMulai: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Jam Selesai</label>
                  <input 
                    type="text" 
                    value={beritaAcaraForm.waktuSelesai}
                    onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, waktuSelesai: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Lokasi Ruang</label>
                <input 
                  type="text" 
                  value={beritaAcaraForm.ruang}
                  onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, ruang: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Nama Pengawas Utama</label>
                <input 
                  type="text" 
                  value={beritaAcaraForm.pengawas}
                  onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, pengawas: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">NIP Pengawas</label>
                <input 
                  type="text" 
                  value={beritaAcaraForm.pengawasNip}
                  onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, pengawasNip: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Hadir (Siswa)</label>
                  <input 
                    type="number" 
                    value={beritaAcaraForm.hadirCount}
                    onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, hadirCount: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Absen (Mangkir)</label>
                  <input 
                    type="number" 
                    value={beritaAcaraForm.absenCount}
                    onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, absenCount: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Catatan Khusus Kejadian</label>
                <textarea 
                  rows={3}
                  value={beritaAcaraForm.catatan}
                  onChange={(e) => setBeritaAcaraForm({ ...beritaAcaraForm, catatan: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 rounded-lg p-2.5 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-150">
              <button
                onClick={handlePrintBerita}
                className="w-full bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Printer size={16} />
                Cetak Cetakan Resmi
              </button>
            </div>
          </div>

          {/* Letter preview */}
          <div className="lg:col-span-2 bg-white dark:bg-[#232333] border border-slate-150 rounded-xl p-8 text-black dark:text-zinc-100 space-y-6 shadow-sm print:shadow-none print:border-none font-serif text-xs leading-relaxed max-h-[700px] overflow-y-auto">
            
            {/* Header / Kop surat */}
            <div className="border-b-4 border-double border-black dark:border-white pb-4 text-center">
              <p className="font-extrabold text-[#696cff] text-base font-sans tracking-wide uppercase">{settings.school_name}</p>
              <p className="text-[10px] font-sans text-slate-500 font-semibold">{settings.address} - {settings.city_or_regency}</p>
              <p className="text-[9px] font-mono text-slate-400 font-bold mt-0.5">Website: www.{settings.school_name?.toLowerCase().replace(/ /g,'')}.sch.id</p>
            </div>

            {/* Document Title */}
            <div className="text-center space-y-1">
              <p className="font-bold text-sm underline uppercase tracking-wider">BERITA ACARA PELAKSANAAN UJIAN SEKOLAH</p>
              <p className="text-[10px] text-slate-500 font-bold">TAHUN AJARAN {settings.academic_year}</p>
            </div>

            {/* Narration */}
            <div className="space-y-4 font-sans text-slate-700 dark:text-zinc-300 text-[11px]">
              <p>
                Pada hari ini <span className="font-bold">{beritaAcaraForm.hari}</span>, tanggal <span className="font-bold">{beritaAcaraForm.tanggal}</span>, telah dilaksanakan Ujian Sekolah Secara Daring Terbuka (Computer Based Test) ruang <span className="font-bold">{beritaAcaraForm.ruang}</span>, dengan keterangan sebagai berikut:
              </p>

              {/* Table metadata log */}
              <div className="bg-slate-50 dark:bg-slate-850 border border-slate-150 p-4 rounded-xl space-y-2">
                <div className="grid grid-cols-3">
                  <span className="font-bold">Mata Pelajaran:</span>
                  <span className="col-span-2 text-slate-900 dark:text-white font-extrabold">{exams.find(e => e.id === selectedExamFilter)?.title || 'Pilih Ujian'}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="font-bold">Waktu Pelaksanaan:</span>
                  <span className="col-span-2 font-mono">{beritaAcaraForm.waktuMulai} s.d {beritaAcaraForm.waktuSelesai} WIB</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="font-bold">Pengawas Ujian:</span>
                  <span className="col-span-2 font-bold">{beritaAcaraForm.pengawas} (NIP. {beritaAcaraForm.pengawasNip})</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="font-bold">Kehadiran Siswa:</span>
                  <span className="col-span-2 font-bold text-emerald-600">
                    Hadir: {beritaAcaraForm.hadirCount} Orang / Alpa: {beritaAcaraForm.absenCount} Orang
                  </span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="font-bold">Catatan Pengawas:</span>
                  <span className="col-span-2 text-slate-600 dark:text-slate-400 italic font-medium">"{beritaAcaraForm.catatan}"</span>
                </div>
              </div>

              <p>
                Demikian berita acara pelaksanaan ujian sekolah ini dibuat secara sadar, sebenar-benarnya tanpa paksaan, untuk digunakan sebagaimana mestinya.
              </p>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 pt-12 text-[11px] font-sans">
              <div className="text-center flex flex-col items-center">
                <p>Mengetahui,</p>
                <p className="font-bold">Kepala {settings.school_name}</p>
                <div className="h-16 flex items-center justify-center italic text-[#696cff]/40 text-xs">
                  --- KEPALA SEKOLAH SIGN ---
                </div>
                <p className="font-bold text-slate-900 dark:text-white underline">{settings.principal_name}</p>
                <p className="text-[10px] text-slate-400">NIP. {settings.principal_nip}</p>
              </div>

              <div className="text-center flex flex-col items-center">
                <p>{settings.city_or_regency?.split(' ')[1] || 'Jakarta'}, {beritaAcaraForm.tanggal}</p>
                <p className="font-bold">Pengawas Ruang,</p>
                <div className="h-16 flex items-center justify-center italic text-[#696cff]/40 text-xs text-center">
                  --- PENGAWAS SIGN ---
                </div>
                <p className="font-bold text-slate-900 dark:text-white underline">{beritaAcaraForm.pengawas}</p>
                <p className="text-[10px] text-slate-400">NIP. {beritaAcaraForm.pengawasNip}</p>
              </div>
            </div>

          </div>
        </div>
      )}


      {/* MODAL KONFIRMASI HAPUS (KUSTOM) */}
      {deleteConfirm && deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#232333] rounded-xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="bg-rose-500 p-4 text-white font-bold text-sm flex items-center gap-2">
              <AlertTriangle size={18} />
              <span>Konfirmasi Hapus Data</span>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <p className="font-semibold text-sm text-slate-850 dark:text-white">
                Apakah Anda yakin ingin menghapus {deleteConfirm.type === 'subject' ? 'Mata Pelajaran' : deleteConfirm.type === 'exam' ? 'Agenda Ujian' : 'Butir Soal'} berikut?
              </p>
              <div className="p-3 bg-slate-50 dark:bg-[#1a1a26] border border-slate-100 dark:border-slate-800 rounded-lg">
                <span className="font-bold text-slate-900 dark:text-white break-words">
                  {deleteConfirm.title}
                </span>
              </div>
              {deleteConfirm.type === 'subject' && (
                <p className="text-[10px] text-rose-500 font-medium">
                  * Peringatan: Menghapus mata pelajaran ini akan secara otomatis menghapus semua daftar ujian dan butir pertanyaan/soal yang terasosiasi dengannya demi menjaga integritas data ujian!
                </p>
              )}
              {deleteConfirm.type === 'exam' && (
                <p className="text-[10px] text-rose-500 font-medium">
                  * Peringatan: Menghapus agenda ujian ini tidak menghapus butir pertanyaan dari bank soal, tetapi relasi penugasan pengerjaan akan terhapus.
                </p>
              )}
            </div>
            <div className="p-4 bg-slate-50 dark:bg-[#1a1a26] border-t border-slate-100 dark:border-slate-800/80 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-3.5 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold transition-all cursor-pointer text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer text-xs shadow-sm"
              >
                <Trash2 size={13} /> Ya, Hapus Sekarang
              </button>
            </div>
          </div>
        </div>
      )}


      {/* MODAL GURU: Mata Pelajaran (Subject) */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#232333] rounded-xl max-w-sm w-full overflow-hidden shadow-2xl">
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm">
              {isEditMode ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran Baru'}
            </div>
            <form onSubmit={handleSaveSubject} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1 uppercase">Kode Mapel</label>
                <input 
                  type="text" 
                  required
                  placeholder="Contoh: MAT-XII"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1 uppercase">Nama Mata Pelajaran</label>
                <input 
                  type="text" 
                  required
                  placeholder="Contoh: Matematika Peminatan"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowSubjectModal(false)} className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-650 rounded-lg">Batal</button>
                <button type="submit" className="px-3 py-2 bg-[#696cff] hover:bg-[#5f61e6] text-white rounded-lg font-bold">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GURU: Agenda Ujian (Exam Schedule) */}
      {showExamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#232333] rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm">
              {isEditMode ? 'Edit Agenda Ujian' : 'Tambah Jadwal Ujian Baru'}
            </div>
            <form onSubmit={handleSaveExam} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1 uppercase">Judul Agenda Ujian</label>
                <input 
                  type="text" 
                  required
                  placeholder="Contoh: Ujian Akhir Semester Ganjil KIMIA"
                  value={examForm.title || ''}
                  onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-150 dark:border-slate-800 focus:outline-none focus:border-[#696cff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1 uppercase">Mata Pelajaran</label>
                  <select
                    value={examForm.subject_id || ''}
                    required
                    onChange={(e) => setExamForm({ ...examForm, subject_id: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 border border-slate-150 dark:border-slate-800 rounded-lg focus:outline-none"
                  >
                    <option value="">-- Pilih Mapel --</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1 uppercase">Token Ujian</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Contoh: CHE778"
                    value={examForm.token || ''}
                    onChange={(e) => setExamForm({ ...examForm, token: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-150 dark:border-slate-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-slate-400 font-bold mb-1 uppercase">Hari Pelaksanaan</label>
                  <input 
                    type="date" 
                    required
                    value={examForm.date || ''}
                    onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2 border border-slate-150 dark:border-slate-800 rounded-lg focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1 uppercase">Remidial KKM</label>
                  <input 
                    type="number" 
                    min={40} max={100}
                    value={examForm.pass_percentage || 70}
                    onChange={(e) => setExamForm({ ...examForm, pass_percentage: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-150 dark:border-slate-800 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1 uppercase">Kelas Sasaran</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: XII, Semua Kelas"
                    value={examForm.kelas || ''}
                    onChange={(e) => setExamForm({ ...examForm, kelas: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-150 dark:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1 uppercase">Jurusan Sasaran</label>
                  <input 
                    type="text" 
                    placeholder="Contoh: RPL, Semua Jurusan"
                    value={examForm.jurusan || ''}
                    onChange={(e) => setExamForm({ ...examForm, jurusan: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-150 dark:border-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1 uppercase">Durasi Ujian (Dalam Menit)</label>
                <input 
                  type="number" 
                  min={10} max={300}
                  value={examForm.duration_minutes || 60}
                  onChange={(e) => setExamForm({ ...examForm, duration_minutes: Number(e.target.value) })}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-150 dark:border-slate-800 font-bold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setShowExamModal(false)} className="px-3 py-2 bg-slate-100 text-slate-650 rounded-lg">Batal</button>
                <button type="submit" className="px-3 py-2 bg-[#696cff] hover:bg-[#5f61e6] text-white rounded-lg font-bold">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GURU: Butir Soal (Questions) */}
      {showQuestionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#232333] rounded-xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm">
              {isEditMode ? 'Ubah Butir Pertanyaan' : 'Tambah Butir Soal Baru'}
            </div>
            
            <form onSubmit={handleSaveQuestion} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Mata Pelajaran Asosiasi</label>
                <select
                  value={questionForm.subject_id || ''}
                  required
                  onChange={(e) => setQuestionForm({ ...questionForm, subject_id: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none"
                >
                  <option value="">-- Pilih Mapel --</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Butir Kalimat Pertanyaan</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ketik butir soal atau rumusan pertanyaan di sini..."
                  value={questionForm.question_text || ''}
                  onChange={(e) => setQuestionForm({ ...questionForm, question_text: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-850 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 focus:outline-none"
                />
              </div>

              {/* Options A, B, C, D */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-0.5">Opsi Pilihan A</label>
                    <input 
                      type="text" required
                      value={questionForm.option_a || ''}
                      onChange={(e) => setQuestionForm({ ...questionForm, option_a: e.target.value })}
                      placeholder="Jawaban A"
                      className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-200 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-0.5">Opsi Pilihan B</label>
                    <input 
                      type="text" required
                      value={questionForm.option_b || ''}
                      onChange={(e) => setQuestionForm({ ...questionForm, option_b: e.target.value })}
                      placeholder="Jawaban B"
                      className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-0.5">Opsi Pilihan C</label>
                    <input 
                      type="text"
                      value={questionForm.option_c || ''}
                      onChange={(e) => setQuestionForm({ ...questionForm, option_c: e.target.value })}
                      placeholder="Jawaban C"
                      className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-200 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-0.5">Opsi Pilihan D</label>
                    <input 
                      type="text"
                      value={questionForm.option_d || ''}
                      onChange={(e) => setQuestionForm({ ...questionForm, option_d: e.target.value })}
                      placeholder="Jawaban D"
                      className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-0.5">Opsi Pilihan E</label>
                  <input 
                    type="text"
                    value={questionForm.option_e || ''}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_e: e.target.value })}
                    placeholder="Jawaban E"
                    className="w-full bg-slate-50 dark:bg-slate-850 p-2 rounded-lg border border-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1 text-emerald-600 font-bold">Kunci Pilihan Benar</label>
                <select
                  value={questionForm.correct_option || 'A'}
                  onChange={(e) => setQuestionForm({ ...questionForm, correct_option: e.target.value as any })}
                  className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 p-2 border border-emerald-100 rounded-lg w-full font-extrabold focus:outline-none"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                  <option value="E">E</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-850">
                <button type="button" onClick={() => setShowQuestionModal(false)} className="px-3 py-2 bg-slate-100 text-slate-650 rounded-lg cursor-pointer">Batal</button>
                <button type="submit" className="px-3 py-2 bg-[#696cff] text-white rounded-lg font-bold cursor-pointer">Simpan Butir</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL IMPOR & UPLOAD TEMPLATE SOAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#232333] rounded-xl max-w-4xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm flex justify-between items-center">
              <span className="flex items-center gap-2">📥 Impor & Upload Templet Soal</span>
              <button 
                onClick={() => {
                  setShowImportModal(false);
                  resetImportState();
                }}
                className="text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body with scrollable content */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              
              {/* Asosiasi / Mapping Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-[#1a1a26] p-4 rounded-xl border border-slate-100 dark:border-slate-800/60">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 font-semibold mb-1">1. Mata Pelajaran Asosiasi <span className="text-rose-500">*</span></label>
                  <select
                    value={importSubjectId}
                    required
                    onChange={(e) => setImportSubjectId(e.target.value)}
                    className="w-full bg-white dark:bg-slate-850 p-2.5 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none font-medium"
                  >
                    <option value="">-- Pilih Mapel --</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">Soal yang diimpor akan didaftarkan ke mata pelajaran ini.</p>
                </div>

                <div>
                  <label className="block text-slate-500 dark:text-slate-400 font-semibold mb-1">2. Asosiasikan Langsung ke Ujian (Opsional)</label>
                  <select
                    value={importExamId}
                    onChange={(e) => setImportExamId(e.target.value)}
                    className="w-full bg-white dark:bg-slate-850 p-2.5 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none font-medium text-slate-700 dark:text-slate-300"
                  >
                    <option value="none">Simpan di Bank Soal saja (Tidak masuk ujian langsung)</option>
                    {exams.map(e => {
                      const associatedSbj = subjects.find(s => s.id === e.subject_id);
                      return (
                        <option key={e.id} value={e.id}>
                          {e.title} {associatedSbj ? `[Mapel: ${associatedSbj.name}]` : ''}
                        </option>
                      );
                    })}
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">Sangat praktis! Soal otomatis ditautkan ke lembar ujian yang dipilih.</p>
                </div>
              </div>

              {/* Tab Selector */}
              <div className="flex border-b border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setImportTab('excel')}
                  className={`px-4 py-2.5 font-bold flex items-center gap-2 border-b-2 text-xs transition-all cursor-pointer ${
                    importTab === 'excel'
                      ? 'border-[#696cff] text-[#696cff]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <FileSpreadsheet size={15} />
                  Excel (.xlsx, .xls)
                </button>
                <button
                  type="button"
                  onClick={() => setImportTab('word')}
                  className={`px-4 py-2.5 font-bold flex items-center gap-2 border-b-2 text-xs transition-all cursor-pointer ${
                    importTab === 'word'
                      ? 'border-[#696cff] text-[#696cff]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <FileText size={15} />
                  Word & Copy-Paste Teks
                </button>
                <button
                  type="button"
                  onClick={() => setImportTab('gform')}
                  className={`px-4 py-2.5 font-bold flex items-center gap-2 border-b-2 text-xs transition-all cursor-pointer ${
                    importTab === 'gform'
                      ? 'border-[#696cff] text-[#696cff]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <span className="w-1.5 h-1.5 bg-[#696cff] rounded-full"></span>
                  Google Form
                </button>
              </div>

              {/* TAB 1: EXCEL */}
              {importTab === 'excel' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-emerald-50/50 dark:bg-emerald-950/10 p-3 rounded-xl border border-emerald-100/55 text-[11px] text-emerald-800 dark:text-emerald-350">
                    <div className="flex items-start gap-2">
                      <Info size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold">Gunakan Templet Soal Standar SMK:</span>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">Unduh templet Excel resmi kami, isi daftar pertanyaan dan kunci jawaban, lalu upload kembali ke sini.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadExcelTemplate}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-stretch sm:self-auto text-center justify-center text-[10px]"
                    >
                      <Download size={12} /> Unduh Template Excel
                    </button>
                  </div>

                  {/* Drag and Drop File Input */}
                  <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center hover:bg-slate-50 dark:hover:bg-[#1a1a26]/40 transition-colors relative">
                    <input
                      type="file"
                      accept=".xlsx, .xls"
                      onChange={handleExcelUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="space-y-2 pointer-events-none">
                      <div className="mx-auto w-10 h-10 rounded-full bg-[#e7e7ff] text-[#696cff] flex items-center justify-center">
                        <Upload size={20} />
                      </div>
                      <p className="font-bold text-slate-700 dark:text-slate-200 text-xs">
                        {excelFile ? excelFile.name : 'Pilih atau Seret File Excel (.xlsx / .xls)'}
                      </p>
                      <p className="text-[10px] text-slate-400">Maksimum kapasitas file 10MB</p>
                    </div>
                  </div>

                  {importError && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-lg flex items-center gap-2 font-medium">
                      <span className="font-bold">Kesalahan:</span> {importError}
                    </div>
                  )}

                  {/* Excel Preview Table */}
                  {excelPreview.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-700 dark:text-slate-200">Pratinjau Hasil Pembacaan Excel ({excelPreview.length} Soal)</span>
                        <span className="text-[10px] text-emerald-600 font-bold">✓ Terbaca Sempurna</span>
                      </div>
                      <div className="border border-slate-100 dark:border-slate-800 rounded-xl max-h-[220px] overflow-y-auto">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-slate-50 dark:bg-slate-850 text-slate-500 font-bold sticky top-0 border-b border-slate-100 dark:border-slate-800">
                            <tr>
                              <th className="p-2.5 w-10 text-center">No</th>
                              <th className="p-2.5">Butir Pertanyaan</th>
                              <th className="p-2.5">Pilihan Opsi</th>
                              <th className="p-2.5 w-16 text-center">Kunci</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {excelPreview.map((q, idx) => (
                              <tr key={q.id} className="hover:bg-slate-50/50 dark:hover:bg-[#1a1a26]/20">
                                <td className="p-2.5 text-center font-bold text-slate-400">{idx + 1}</td>
                                <td className="p-2.5 font-medium text-slate-800 dark:text-slate-200 max-w-xs truncate">{q.question_text}</td>
                                <td className="p-2.5 text-slate-500 text-[10px] space-y-0.5">
                                  <div><span className="font-semibold text-slate-700 dark:text-slate-400">A:</span> {q.option_a}</div>
                                  <div><span className="font-semibold text-slate-700 dark:text-slate-400">B:</span> {q.option_b}</div>
                                </td>
                                <td className="p-2.5 text-center font-bold text-emerald-600 bg-emerald-500/5">{q.correct_option}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: WORD & COPY PASTE */}
              {importTab === 'word' && (
                <div className="space-y-4">
                  <div className="p-3 bg-[#e7e7ff]/50 dark:bg-slate-850 text-[#696cff] dark:text-slate-350 rounded-xl border border-[#e7e7ff] text-[11px] grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <span className="font-bold flex items-center gap-1">📋 Format Pertanyaan Word yang Didukung:</span>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Setiap soal diawali nomor diikuti opsi huruf kapital A sampai E, serta diakhiri baris kunci jawaban.</p>
                    </div>
                    <div className="bg-white dark:bg-[#1f1f2d] p-2.5 rounded-lg font-mono text-[9px] text-slate-650 dark:text-slate-300 space-y-0.5 border border-slate-100 dark:border-slate-800">
                      <div>1. Lambang negara Indonesia adalah...</div>
                      <div>A. Burung Garuda</div>
                      <div>B. Pohon Beringin</div>
                      <div>C. Rantai Emas</div>
                      <div>D. Kepala Banteng</div>
                      <div>E. Padi dan Kapas</div>
                      <div className="font-bold text-[#696cff]">Kunci: A</div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-slate-400 font-semibold mb-1">Tempelkan Teks dari Word / Dokumen Soal:</label>
                    <textarea
                      rows={8}
                      value={wordText}
                      onChange={(e) => setWordText(e.target.value)}
                      placeholder="Tempel teks soal (Copy-Paste dari Ms. Word) di sini. Sistem akan mendeteksi soal, pilihan opsi A-E, dan Kunci Jawaban secara real-time..."
                      className="w-full bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none font-mono text-[11px] placeholder:font-sans"
                    />
                  </div>

                  {/* Word Preview List */}
                  {wordPreview.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-700 dark:text-slate-200">Pratinjau Hasil Parsing Word ({wordPreview.length} Soal Terdeteksi)</span>
                        <span className="text-[10px] text-emerald-600 font-bold">✓ Live Parsing Aktif</span>
                      </div>
                      <div className="border border-slate-100 dark:border-slate-800 rounded-xl max-h-[220px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50/20 dark:bg-[#1f1f2d]/20 p-2 space-y-2">
                        {wordPreview.map((q, idx) => (
                          <div key={q.id || idx} className="p-3 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800/80 rounded-lg text-[10px] space-y-1.5 shadow-xs">
                            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-start gap-1">
                              <span className="text-[#696cff] font-bold">{idx + 1}.</span>
                              <p>{q.question_text}</p>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-slate-500 pl-4">
                              <div className={q.correct_option === 'A' ? 'font-bold text-emerald-600' : ''}>A. {q.option_a || '-'}</div>
                              <div className={q.correct_option === 'B' ? 'font-bold text-emerald-600' : ''}>B. {q.option_b || '-'}</div>
                              <div className={q.correct_option === 'C' ? 'font-bold text-emerald-600' : ''}>C. {q.option_c || '-'}</div>
                              <div className={q.correct_option === 'D' ? 'font-bold text-emerald-600' : ''}>D. {q.option_d || '-'}</div>
                              <div className={q.correct_option === 'E' ? 'font-bold text-emerald-600' : ''}>E. {q.option_e || '-'}</div>
                            </div>
                            <div className="pl-4">
                              <span className="inline-block bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded font-extrabold text-[9px]">Kunci: {q.correct_option}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: GOOGLE FORM */}
              {importTab === 'gform' && (
                <div className="space-y-4">
                  <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/55 p-4 rounded-xl text-amber-850 dark:text-amber-300 space-y-2">
                    <span className="font-bold flex items-center gap-1.5"><HelpCircle size={15} /> Cara Terbaik Mengimpor dari Google Form:</span>
                    <p className="text-[10.5px] leading-relaxed text-slate-650 dark:text-slate-300">
                      Google Form tidak memiliki fitur ekspor soal langsung dalam file teks, tetapi dapat diekspor melalui <strong>Google Sheets (Tanggapan)</strong> dengan sangat cepat:
                    </p>
                    <ol className="list-decimal pl-5 space-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                      <li>Buka Google Form yang berisi butir soal ujian Anda.</li>
                      <li>Pilih Tab <strong>"Jawaban" (Responses)</strong> di bagian atas layar Google Form Anda.</li>
                      <li>Klik ikon berwarna hijau <strong>"Link ke Spreadsheet" (Link to Sheets)</strong> di pojok kanan atas tanggapan.</li>
                      <li>Setelah lembar Google Sheets terbuka, pilih menu <strong>File &gt; Download &gt; Microsoft Excel (.xlsx)</strong>.</li>
                      <li>Gunakan tab <strong>"Excel (.xlsx)"</strong> di atas untuk mengunggah file tersebut ke Bank Soal SMK.</li>
                    </ol>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-slate-500 dark:text-slate-400 font-semibold mb-1">Metode Alternatif: Paste Teks Pratinjau Google Form:</label>
                    <textarea
                      rows={5}
                      value={gformText}
                      onChange={(e) => setGformText(e.target.value)}
                      placeholder="Tempelkan teks salinan butir soal dari pratinjau kuesioner Google Form Anda di sini..."
                      className="w-full bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none font-mono text-[11px] placeholder:font-sans"
                    />
                  </div>

                  {gformPreview.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-700 dark:text-slate-200 font-medium">Hasil Pembacaan Google Form ({gformPreview.length} Soal Terbaca)</span>
                      </div>
                      <div className="border border-slate-100 dark:border-slate-800 rounded-xl max-h-[160px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-2">
                        {gformPreview.map((q, idx) => (
                          <div key={q.id || idx} className="p-2.5 bg-white dark:bg-[#232333] border border-slate-100 dark:border-slate-800 rounded-lg text-[10px] space-y-1">
                            <p className="font-bold text-slate-800 dark:text-slate-200">{idx + 1}. {q.question_text}</p>
                            <p className="text-[9px] text-slate-400">Opsi Terdeteksi: A: {q.option_a} | B: {q.option_b} | C: {q.option_c} | Kunci: {q.correct_option}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-[#1a1a26] border-t border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {importTab === 'excel' && `${excelPreview.length} butir siap diimpor`}
                {importTab === 'word' && `${wordPreview.length} butir siap diimpor`}
                {importTab === 'gform' && `${gformPreview.length} butir siap diimpor`}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportModal(false);
                    resetImportState();
                  }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={
                    !importSubjectId || 
                    (importTab === 'excel' && excelPreview.length === 0) ||
                    (importTab === 'word' && wordPreview.length === 0) ||
                    (importTab === 'gform' && gformPreview.length === 0)
                  }
                  onClick={handleDoImport}
                  className="px-4 py-2 bg-[#696cff] hover:bg-[#5f61e6] disabled:bg-slate-300 dark:disabled:bg-slate-800/80 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <CheckCircle2 size={14} /> Impor Sekarang
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* PRINT OPTIONS OVERLAY MODAL */}
      {showPrintOptionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#232333] border border-slate-150 dark:border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-fade-in">
            {/* Header */}
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm flex justify-between items-center">
              <span className="flex items-center gap-2 uppercase tracking-wide">
                <Printer size={16} /> Opsi Cetak Kartu Peserta
              </span>
              <button 
                onClick={() => setShowPrintOptionModal(false)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 rounded-xl space-y-1 text-slate-700 dark:text-slate-300">
                <p className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle size={14} /> Batasan Keamanan Browser (iFrame)
                </p>
                <p className="leading-relaxed text-[10.5px]">
                  Karena aplikasi dijalankan di dalam panel pratinjau AI Studio (iFrame), sistem keamanan browser seringkali <strong>memblokir / menolak</strong> tombol Cetak Bawaan secara langsung.
                </p>
              </div>

              <p className="font-bold text-slate-800 dark:text-slate-200">Silakan pilih salah satu metode cetak di bawah ini:</p>

              <div className="space-y-3">
                {/* METHOD 1: DOWNLOAD HTML CARD FILE */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/40 hover:border-[#696cff] transition-all">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                      <Download size={16} />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">
                        Metode A: Unduh File HTML (Sangat Direkomendasikan)
                      </h4>
                      <p className="text-slate-450 dark:text-slate-400 text-[10px] leading-relaxed">
                        Mengunduh file cetak mandiri berisi <strong>{filteredStudentsForPrint.length} kartu</strong>. Sangat rapi, bisa dibuka offline di komputer/HP manapun, bebas dari gangguan iFrame, dan tinggal tekan <strong>Ctrl + P</strong> untuk cetak kapan saja!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadPrintHTML(filteredStudentsForPrint);
                          setShowPrintOptionModal(false);
                        }}
                        className="mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3.5 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Download size={12} />
                        Unduh File HTML Kartu ({filteredStudentsForPrint.length} Kartu)
                      </button>
                    </div>
                  </div>
                </div>

                {/* METHOD 2: DIRECT PRINT VIA BROWSER */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/40 hover:border-[#696cff] transition-all">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#696cff]/10 text-[#696cff] flex items-center justify-center shrink-0">
                      <Printer size={16} />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">
                        Metode B: Cetak Langsung Browser (Harus di Tab Baru)
                      </h4>
                      <p className="text-slate-450 dark:text-slate-400 text-[10px] leading-relaxed">
                        Jika Anda telah mengklik tombol <strong>'Buka di Tab Baru' (Open in New Tab)</strong> di pojok kanan atas layar Anda, Anda dapat memanggil dialog cetak langsung dari peramban Anda.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadPrintHTML(filteredStudentsForPrint, true);
                          setShowPrintOptionModal(false);
                        }}
                        className="mt-2 bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold px-3.5 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Printer size={12} />
                        Coba Cetak Langsung
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 dark:bg-[#1a1a26] border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrintOptionModal(false)}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold transition-all cursor-pointer text-[10px]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT ATTENDANCE OPTIONS OVERLAY MODAL */}
      {showPrintAttendanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-[#232333] border border-slate-150 dark:border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-fade-in">
            {/* Header */}
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm flex justify-between items-center">
              <span className="flex items-center gap-2 uppercase tracking-wide">
                <Printer size={16} /> Opsi Cetak Lembar Daftar Hadir
              </span>
              <button 
                onClick={() => setShowPrintAttendanceModal(false)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 rounded-xl space-y-1 text-slate-700 dark:text-slate-300">
                <p className="font-bold text-[#696cff] flex items-center gap-1">
                  <Info size={14} /> Atur Keterangan Daftar Hadir
                </p>
                <p className="text-[10.5px] leading-relaxed text-slate-500">
                  Keterangan di bawah ini akan dicetak otomatis ke dalam lembar daftar hadir peserta ujian.
                </p>
              </div>

              {/* Form Fields for customization */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Hari & Tanggal Ujian</label>
                  <input
                    type="text"
                    value={attendanceHariTanggal}
                    onChange={(e) => setAttendanceHariTanggal(e.target.value)}
                    placeholder="Contoh: Senin, 24 Juni 2026"
                    className="w-full bg-slate-50 dark:bg-[#1a1a26] border border-slate-200 dark:border-slate-700 p-2.5 rounded-lg text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Ruang Ujian</label>
                    <input
                      type="text"
                      value={attendanceRuang}
                      onChange={(e) => setAttendanceRuang(e.target.value)}
                      placeholder="Contoh: LAB KOMPUTER UTAMA"
                      className="w-full bg-slate-50 dark:bg-[#1a1a26] border border-slate-200 dark:border-slate-700 p-2.5 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-bold uppercase mb-1">Nama Pengawas</label>
                    <input
                      type="text"
                      value={attendancePengawas}
                      onChange={(e) => setAttendancePengawas(e.target.value)}
                      placeholder="Nama Pengawas"
                      className="w-full bg-slate-50 dark:bg-[#1a1a26] border border-slate-200 dark:border-slate-700 p-2.5 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-3">
                <p className="font-bold text-slate-800 dark:text-slate-200">Silakan pilih salah satu metode cetak:</p>

                {/* METHOD A: DOWNLOAD HTML */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-900/40 hover:border-[#696cff] transition-all">
                  <div className="flex gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                      <Download size={15} />
                    </div>
                    <div className="space-y-1 flex-1">
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">
                        Metode A: Unduh Lembar Cetak (Sangat Rapi)
                      </h4>
                      <p className="text-slate-450 dark:text-slate-400 text-[9.5px] leading-relaxed">
                        Mengunduh file HTML mandiri yang siap dicetak di kertas A4 secara rapi, lengkap dengan Kop Surat sekolah, tabel garis presisi, kolom zigzag tanda tangan, serta tanda tangan pengawas dan kepala sekolah.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadPrintAttendanceHTML(students);
                          setShowPrintAttendanceModal(false);
                        }}
                        className="mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Download size={11} />
                        Unduh File Cetak Daftar Hadir ({students.length} Siswa)
                      </button>
                    </div>
                  </div>
                </div>

                {/* METHOD B: DIRECT PRINT */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-900/40 hover:border-[#696cff] transition-all">
                  <div className="flex gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[#696cff]/10 text-[#696cff] flex items-center justify-center shrink-0">
                      <Printer size={15} />
                    </div>
                    <div className="space-y-1 flex-1">
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">
                        Metode B: Cetak Langsung Browser (Harus di Tab Baru)
                      </h4>
                      <p className="text-slate-450 dark:text-slate-400 text-[9.5px] leading-relaxed">
                        Panggil dialog cetak instan peramban Anda. Hanya berfungsi jika Anda telah mengklik tombol <strong>'Buka di Tab Baru'</strong> di kanan atas browser.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadPrintAttendanceHTML(students, true);
                          setShowPrintAttendanceModal(false);
                        }}
                        className="mt-2 bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold px-3 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Printer size={11} />
                        Coba Cetak Langsung
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 dark:bg-[#1a1a26] border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrintAttendanceModal(false)}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold transition-all cursor-pointer text-[10px]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT BERITA ACARA OPTIONS OVERLAY MODAL */}
      {showPrintBeritaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-[#232333] border border-slate-150 dark:border-slate-800 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl animate-fade-in">
            {/* Header */}
            <div className="bg-[#696cff] p-4 text-white font-bold text-sm flex justify-between items-center">
              <span className="flex items-center gap-2 uppercase tracking-wide">
                <Printer size={16} /> Opsi Cetak Berita Acara
              </span>
              <button 
                onClick={() => setShowPrintBeritaModal(false)}
                className="text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 rounded-xl space-y-1 text-slate-700 dark:text-slate-300">
                <p className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle size={14} /> Batasan Keamanan Browser (iFrame)
                </p>
                <p className="leading-relaxed text-[10.5px]">
                  Karena aplikasi dijalankan di dalam panel pratinjau AI Studio (iFrame), sistem keamanan browser seringkali <strong>memblokir / menolak</strong> tombol Cetak Bawaan secara langsung.
                </p>
              </div>

              <p className="font-bold text-slate-800 dark:text-slate-200">Silakan pilih salah satu metode cetak di bawah ini:</p>

              <div className="space-y-3">
                {/* METHOD 1: DOWNLOAD HTML CARD FILE */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/40 hover:border-[#696cff] transition-all">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                      <Download size={16} />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">
                        Metode A: Unduh Lembar Berita Acara (Sangat Rapi)
                      </h4>
                      <p className="text-slate-450 dark:text-slate-400 text-[10px] leading-relaxed">
                        Mengunduh file cetak mandiri berita acara dengan format surat dinas resmi, lengkap dengan kop surat sekolah dan area tanda tangan. Bebas dari gangguan iFrame, dan tinggal tekan <strong>Ctrl + P</strong> untuk cetak kapan saja!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadPrintBeritaHTML();
                          setShowPrintBeritaModal(false);
                        }}
                        className="mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3.5 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Download size={12} />
                        Unduh File HTML Berita Acara
                      </button>
                    </div>
                  </div>
                </div>

                {/* METHOD 2: DIRECT PRINT VIA BROWSER */}
                <div className="border border-slate-150 dark:border-slate-800 rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/40 hover:border-[#696cff] transition-all">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#696cff]/10 text-[#696cff] flex items-center justify-center shrink-0">
                      <Printer size={16} />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h4 className="font-bold text-slate-800 dark:text-white text-xs">
                        Metode B: Cetak Langsung Browser (Harus di Tab Baru)
                      </h4>
                      <p className="text-slate-450 dark:text-slate-400 text-[10px] leading-relaxed">
                        Jika Anda telah mengklik tombol <strong>'Buka di Tab Baru' (Open in New Tab)</strong> di pojok kanan atas layar Anda, Anda dapat memanggil dialog cetak langsung dari peramban Anda.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleDownloadPrintBeritaHTML(true);
                          setShowPrintBeritaModal(false);
                        }}
                        className="mt-2 bg-[#696cff] hover:bg-[#5f61e6] text-white font-bold px-3.5 py-1.5 rounded-lg text-[10px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Printer size={12} />
                        Coba Cetak Langsung
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 dark:bg-[#1a1a26] border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrintBeritaModal(false)}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold transition-all cursor-pointer text-[10px]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
