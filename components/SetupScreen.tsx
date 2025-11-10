import React, { useState, useRef, useEffect } from 'react';
import type { Student, Question } from '../types';

declare const XLSX: any;

interface SetupScreenProps {
  onStart: (students: Student[], questions: Question[]) => void;
  userEmail: string | null;
}

const SetupScreen: React.FC<SetupScreenProps> = ({ onStart, userEmail }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [studentListText, setStudentListText] = useState('');
  const studentFileRef = useRef<HTMLInputElement>(null);
  const questionFileRef = useRef<HTMLInputElement>(null);

  const [currentQuestion, setCurrentQuestion] = useState({
    question: '',
    options: ['', '', '', ''],
    correctAnswer: 0,
  });
  
  const getStorageKey = () => userEmail ? `fun_classroom_questions_${userEmail}` : null;

  // Load questions on user change, or clear them on logout
  useEffect(() => {
    const storageKey = getStorageKey();
    if (storageKey) {
      const savedQuestions = localStorage.getItem(storageKey);
      if (savedQuestions) {
        try {
          const parsedQuestions: Question[] = JSON.parse(savedQuestions);
          if (Array.isArray(parsedQuestions)) {
            setQuestions(parsedQuestions);
          }
        } catch (e) {
          console.error("Failed to parse saved questions:", e);
          localStorage.removeItem(storageKey); // Clear corrupted data
        }
      } else {
        setQuestions([]); // No saved data for this user, ensure state is clean
      }
    } else {
      setQuestions([]); // User logged out, clear questions from state
    }
  }, [userEmail]);

  // Save questions whenever they change if user is logged in
  useEffect(() => {
    const storageKey = getStorageKey();
    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(questions));
    }
  }, [questions, userEmail]);

  const handleClearAllQuestions = () => {
    if (confirm("Bạn có chắc chắn muốn xóa TẤT CẢ các câu hỏi đã lưu cho tài khoản này? Hành động này không thể hoàn tác.")) {
        setQuestions([]);
        // The useEffect hook for 'questions' will handle updating localStorage
    }
  };

  const handleAddStudentsFromTextArea = () => {
    const namesFromText = studentListText
      .split('\n')
      .map(name => name.trim())
      .filter(name => name !== '');

    if (namesFromText.length === 0) {
      return;
    }

    const existingNames = new Set(students.map(s => s.name.toLowerCase()));
    const newStudents: Student[] = [];

    namesFromText.forEach((name, index) => {
      if (!existingNames.has(name.toLowerCase())) {
        newStudents.push({ id: Date.now() + index, name });
        existingNames.add(name.toLowerCase());
      }
    });

    if (newStudents.length > 0) {
      setStudents(prev => [...prev, ...newStudents]);
    }

    const duplicateCount = namesFromText.length - newStudents.length;
    if (duplicateCount > 0) {
      alert(`Đã thêm ${newStudents.length} học sinh mới. Bỏ qua ${duplicateCount} tên bị trùng lặp hoặc đã tồn tại.`);
    }

    setStudentListText('');
  };

  const handleStudentFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        const existingNames = new Set(students.map(s => s.name.toLowerCase()));
        const newStudentsFromFile = json
          .flat()
          .map(name => String(name || '').trim())
          .filter(name => name !== '');

        const uniqueNewStudents: Student[] = [];
        newStudentsFromFile.forEach((name, index) => {
            if (!existingNames.has(name.toLowerCase())) {
                uniqueNewStudents.push({ id: Date.now() + index, name });
                existingNames.add(name.toLowerCase()); // Add to set to handle duplicates within the same file
            }
        });
        
        setStudents(prev => [...prev, ...uniqueNewStudents]);

        const duplicateCount = newStudentsFromFile.length - uniqueNewStudents.length;
        if (duplicateCount > 0) {
            alert(`Đã bỏ qua ${duplicateCount} tên học sinh bị trùng lặp.`);
        }
      };
      reader.readAsArrayBuffer(file);
      if (studentFileRef.current) studentFileRef.current.value = '';
    }
  };

  const handleAddQuestion = () => {
    if (currentQuestion.question.trim() && currentQuestion.options.every(o => o.trim())) {
      setQuestions([...questions, { id: Date.now(), ...currentQuestion }]);
      setCurrentQuestion({ question: '', options: ['', '', '', ''], correctAnswer: 0 });
    } else {
        alert('Vui lòng điền đầy đủ nội dung câu hỏi và các phương án trả lời.');
    }
  };

  const handleQuestionFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        const newQuestions = json.slice(1) // skip header
          .filter(row => row && row.length >= 6 && row[0] && row[1] && row[2] && row[3] && row[4] && row[5])
          .map((row, index) => ({
            id: Date.now() + index,
            question: String(row[0]).trim(),
            options: [String(row[1]).trim(), String(row[2]).trim(), String(row[3]).trim(), String(row[4]).trim()],
            correctAnswer: ['A', 'B', 'C', 'D'].indexOf(String(row[5]).toUpperCase()),
          })).filter(q => q.correctAnswer !== -1);
        
        if (newQuestions.length > 0) {
            const questionTexts = new Set(questions.map(q => q.question));
            const uniqueNewQuestions = newQuestions.filter(q => !questionTexts.has(q.question));
            setQuestions(prev => [...prev, ...uniqueNewQuestions]);
            const duplicateCount = newQuestions.length - uniqueNewQuestions.length;
            if (duplicateCount > 0) {
                alert(`Đã bỏ qua ${duplicateCount} câu hỏi bị trùng lặp.`);
            }
        }
      };
      reader.readAsArrayBuffer(file);
      if(questionFileRef.current) questionFileRef.current.value = '';
    }
  };

  const handleStartGame = () => {
    if (students.length > 0 && questions.length > 0) {
      onStart(students, questions);
    } else {
      alert('Vui lòng nhập danh sách học sinh và câu hỏi để bắt đầu!');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fade-in-up">
      {/* Student Setup */}
      <div className="bg-slate-800 p-6 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4 text-cyan-400">1. Nhập danh sách học sinh</h2>
        <div className="mb-4">
          <textarea
            value={studentListText}
            onChange={(e) => setStudentListText(e.target.value)}
            placeholder="Dán danh sách học sinh tại đây, mỗi tên một dòng."
            className="w-full h-24 bg-slate-700 text-white p-2 rounded border border-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button 
            onClick={handleAddStudentsFromTextArea} 
            className="mt-2 w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded transition-colors"
          >
            Thêm từ danh sách
          </button>
        </div>
        <div className="flex gap-2 mb-4">
            <button onClick={() => studentFileRef.current?.click()} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition-colors">Nhập từ Excel</button>
            <input type="file" ref={studentFileRef} onChange={handleStudentFile} className="hidden" accept=".xlsx, .xls, .csv"/>
            <button onClick={() => setStudents([])} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition-colors">Xoá tất cả</button>
        </div>
        <div className="bg-slate-900 rounded p-2 h-48 overflow-y-auto">
          {students.map((s, i) => <div key={s.id} className="p-2 text-sm">{i+1}. {s.name}</div>)}
        </div>
      </div>

      {/* Question Setup */}
      <div className="bg-slate-800 p-6 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4 text-pink-400">2. Nhập câu hỏi trắc nghiệm</h2>
        <div className="space-y-3 mb-4">
            <input type="text" value={currentQuestion.question} onChange={e => setCurrentQuestion({...currentQuestion, question: e.target.value})} placeholder="Nội dung câu hỏi" className="w-full bg-slate-700 p-2 rounded border border-slate-600 focus:outline-none focus:ring-2 focus:ring-pink-500"/>
            {currentQuestion.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                    <input type="radio" name="correctAnswer" checked={currentQuestion.correctAnswer === i} onChange={() => setCurrentQuestion({...currentQuestion, correctAnswer: i})} className="form-radio h-5 w-5 text-pink-500 bg-slate-700 border-slate-600 focus:ring-pink-500" />
                    <input type="text" value={opt} onChange={e => {
                        const newOptions = [...currentQuestion.options];
                        newOptions[i] = e.target.value;
                        setCurrentQuestion({...currentQuestion, options: newOptions});
                    }} placeholder={`Phương án ${String.fromCharCode(65 + i)}`} className="w-full bg-slate-700 p-2 rounded border border-slate-600 focus:outline-none focus:ring-2 focus:ring-pink-500"/>
                </div>
            ))}
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
            <button onClick={handleAddQuestion} className="bg-pink-600 hover:bg-pink-700 text-white font-bold py-2 px-4 rounded transition-colors">Thêm câu hỏi</button>
            <button onClick={() => questionFileRef.current?.click()} className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition-colors">Nhập từ Excel</button>
        </div>
        {userEmail && 
            <button onClick={handleClearAllQuestions} className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition-colors mb-2">
                Xoá tất cả câu hỏi đã lưu
            </button>
        }
        <input type="file" ref={questionFileRef} onChange={handleQuestionFile} className="hidden" accept=".xlsx, .xls, .csv"/>
        <p className="text-xs text-slate-400 mb-2">Định dạng file Excel câu hỏi: Cột A (Câu hỏi), B-E (Đáp án A-D), F (Đáp án đúng, vd: A)</p>
        <div className="bg-slate-900 rounded p-2 h-24 overflow-y-auto">
          {questions.map((q, i) => <div key={q.id} className="p-2 text-sm truncate">{i+1}. {q.question}</div>)}
        </div>
      </div>
      
      <div className="md:col-span-2 text-center mt-4">
        <button onClick={handleStartGame} disabled={students.length === 0 || questions.length === 0} className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-4 px-12 rounded-full text-xl shadow-lg transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100">
            Bắt đầu trò chơi
        </button>
      </div>
    </div>
  );
};

export default SetupScreen;
