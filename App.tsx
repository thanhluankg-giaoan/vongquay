import React, { useState, useEffect } from 'react';
import SetupScreen from './components/SetupScreen';
import GameScreen from './components/GameScreen';
import { Student, Question, Result } from './types';
import { GameStage } from './types';

const App: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [gameStage, setGameStage] = useState<GameStage>(GameStage.SETUP);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const savedEmail = localStorage.getItem('userEmail');
    if (savedEmail) {
      setUserEmail(savedEmail);
    }
  }, []);

  const handleLogin = () => {
    const email = prompt("Vui lòng nhập địa chỉ email Google của bạn:", "teacher@google.com");
    if (email && email.includes('@') && email.endsWith('.com')) {
      localStorage.setItem('userEmail', email);
      setUserEmail(email);
    } else if (email) {
      alert("Vui lòng sử dụng một địa chỉ email hợp lệ.");
    }
  };

  const handleLogout = () => {
    if (confirm("Bạn có chắc chắn muốn đăng xuất?")) {
      localStorage.removeItem('userEmail');
      setUserEmail(null);
      handleRestart(); // Reset the entire app state
    }
  };

  const handleGameStart = (newStudents: Student[], newQuestions: Question[]) => {
    const seenNames = new Set<string>();
    const uniqueStudents = newStudents.filter(student => {
        const lowerCaseName = student.name.toLowerCase().trim();
        if (seenNames.has(lowerCaseName)) {
            return false;
        } else {
            seenNames.add(lowerCaseName);
            return true;
        }
    });

    if (uniqueStudents.length < newStudents.length) {
        alert(`Đã tự động loại bỏ ${newStudents.length - uniqueStudents.length} tên học sinh bị trùng lặp để đảm bảo vòng quay công bằng.`);
    }

    setStudents(uniqueStudents);
    setQuestions(newQuestions);
    setGameStage(GameStage.GAME);
  };

  const handleGameEnd = (finalResults: Result[]) => {
    setResults(finalResults);
    setGameStage(GameStage.RESULTS);
  };

  const handleRestart = () => {
    setStudents([]);
    setQuestions([]);
    setResults([]);
    setGameStage(GameStage.SETUP);
  };

  return (
    <div className="bg-slate-900 text-white min-h-screen font-sans flex flex-col items-center p-4">
      <div className="w-full max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-8">
            <div className="flex-1"></div>
            <div className="flex-1 text-center">
                 <h1 className="text-4xl md:text-4xl font-bold text-green-500">
                    VÒNG QUAY MAY MẮN
                </h1>
                <p className="text-white mt-2 text-[16pt]">Trợ lý AI - Mr_Luân - Zalo: 0987.881.443</p>
            </div>
          <div className="flex-1 flex justify-end">
            {userEmail ? (
              <div className="flex items-center gap-4">
                <span className="text-slate-300 hidden sm:block">{userEmail}</span>
                <button onClick={handleLogout} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition-colors">
                  Đăng xuất
                </button>
              </div>
            ) : (
              <button onClick={handleLogin} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded flex items-center gap-2 transition-colors whitespace-nowrap">
                <svg className="w-5 h-5" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 381.5 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 25.5 169.3 65.5l-69.2 69.2c-29.3-27.8-68.5-44.9-113.8-44.9-86.4 0-156.4 70-156.4 156.4s70 156.4 156.4 156.4c98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 26.9 3.9 41.4z"></path></svg>
                Đăng nhập với Google
              </button>
            )}
          </div>
        </header>
        
        <main className="w-full">
          {gameStage === GameStage.SETUP && <SetupScreen onStart={handleGameStart} userEmail={userEmail} />}
          {gameStage === GameStage.GAME && <GameScreen initialStudents={students} questions={questions} onGameEnd={handleGameEnd} />}
          {gameStage === GameStage.RESULTS && (
            <div className="bg-slate-800 p-8 rounded-xl shadow-2xl text-center animate-fade-in">
              <h2 className="text-3xl font-bold text-yellow-400 mb-6">Kết quả chung cuộc</h2>
              <div className="max-h-96 overflow-y-auto mb-6">
                <table className="w-full text-left">
                  <thead className="bg-slate-700">
                    <tr>
                      <th className="p-3">Học sinh</th>
                      <th className="p-3">Câu hỏi</th>
                      <th className="p-3">Kết quả</th>
                      <th className="p-3">Thời gian (giây)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result, index) => (
                      <tr key={index} className="border-b border-slate-700 hover:bg-slate-700/50">
                        <td className="p-3">{result.studentName}</td>
                        <td className="p-3 truncate max-w-xs">{result.question.question}</td>
                        <td className={`p-3 font-bold ${result.isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                          {result.isCorrect ? 'Đúng' : 'Sai'}
                        </td>
                        <td className="p-3">{result.timeTaken}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={handleRestart}
                className="mt-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                Chơi lại
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;