import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Student, Question, Result } from '../types';
import { GamePhase } from '../types';
import Wheel from './Wheel';
import Confetti from './Confetti';

interface GameScreenProps {
  initialStudents: Student[];
  questions: Question[];
  onGameEnd: (results: Result[]) => void;
}

// const spinAudio = new Audio('https://bigsoundbank.com/UPLOAD/mp3/1429.mp3');
// spinAudio.loop = true;
const winAudio = new Audio('https://bigsoundbank.com/UPLOAD/mp3/0211.mp3');
// const correctAudio = new Audio('https://bigsoundbank.com/UPLOAD/mp3/0847.mp3');
// const incorrectAudio = new Audio('https://bigsoundbank.com/UPLOAD/mp3/0832.mp3');

const GameScreen: React.FC<GameScreenProps> = ({ initialStudents, questions, onGameEnd }) => {
  const [phase, setPhase] = useState<GamePhase>(GamePhase.READY_TO_SPIN);
  const [availableStudents, setAvailableStudents] = useState<Student[]>(initialStudents);
  const [calledStudents, setCalledStudents] = useState<Student[]>([]);
  const [availableQuestions, setAvailableQuestions] = useState<Question[]>(questions);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [timer, setTimer] = useState(30);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // Memoize shuffled questions for consistent random order throughout the game
  const shuffledQuestions = useMemo(() => [...questions].sort(() => Math.random() - 0.5), [questions]);

  const selectRandomQuestion = useCallback(() => {
    if (availableQuestions.length === 0) {
      setAvailableQuestions(shuffledQuestions); // Reset if all questions have been used
      return shuffledQuestions[0];
    }
    const randomIndex = Math.floor(Math.random() * availableQuestions.length);
    const question = availableQuestions[randomIndex];
    setAvailableQuestions(availableQuestions.filter((_, i) => i !== randomIndex));
    return question;
  }, [availableQuestions, shuffledQuestions]);

  const handleSpin = () => {
    setPhase(GamePhase.SPINNING);
    // spinAudio.play().catch(console.error);
  };
  
  const handleSpinEnd = (winner: Student) => {
    // spinAudio.pause();
    // spinAudio.currentTime = 0;
    winAudio.play().catch(console.error);
    
    setCurrentStudent(winner);
    setPhase(GamePhase.STUDENT_SELECTED);
    setAvailableStudents(availableStudents.filter(s => s.id !== winner.id));
    setCalledStudents([...calledStudents, winner]);
  };
  
  const handleAnswer = (answerIndex: number, time: number) => {
    if (isAnswered) return;
    setIsAnswered(true);
    setSelectedAnswer(answerIndex);
    const isCorrect = answerIndex === currentQuestion?.correctAnswer;
    
    if(isCorrect) {
        // correctAudio.play().catch(console.error);
    } else {
        // incorrectAudio.play().catch(console.error);
    }
    
    if (currentStudent && currentQuestion) {
        setResults([...results, { studentName: currentStudent.name, question: currentQuestion, isCorrect, timeTaken: 30 - time }]);
    }
    
    setTimeout(() => {
        setPhase(GamePhase.ANSWER_RESULT);
    }, 500);
  };

  useEffect(() => {
    // Fix: Use ReturnType<typeof setTimeout> for browser compatibility instead of NodeJS.Timeout.
    let timeoutId: ReturnType<typeof setTimeout>;
    if (phase === GamePhase.STUDENT_SELECTED) {
      timeoutId = setTimeout(() => {
        setCurrentQuestion(selectRandomQuestion());
        setPhase(GamePhase.QUESTION_TIME);
        setIsAnswered(false);
        setSelectedAnswer(null);
        setTimer(30);
      }, 5000);
    }
    return () => clearTimeout(timeoutId);
  }, [phase, selectRandomQuestion]);

  useEffect(() => {
    // Fix: Use ReturnType<typeof setInterval> for browser compatibility instead of NodeJS.Timeout.
    let intervalId: ReturnType<typeof setInterval>;
    if (phase === GamePhase.QUESTION_TIME && timer > 0 && !isAnswered) {
      intervalId = setInterval(() => {
        setTimer(t => t - 1);
      }, 1000);
    } else if (phase === GamePhase.QUESTION_TIME && timer === 0 && !isAnswered) {
        handleAnswer(-1, 0); // Times out, incorrect answer
    }
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timer, isAnswered]);

  const nextTurn = () => {
    if (availableStudents.length > 0) {
      setPhase(GamePhase.READY_TO_SPIN);
      setCurrentStudent(null);
      setCurrentQuestion(null);
    } else {
      onGameEnd(results);
    }
  }

  const getButtonClass = (index: number) => {
    if (phase !== GamePhase.ANSWER_RESULT) {
      return selectedAnswer === index 
        ? 'bg-yellow-500 scale-105' 
        : 'bg-blue-500 hover:bg-blue-600';
    }
    
    if (index === currentQuestion?.correctAnswer) {
      return 'bg-green-600 animate-pulse';
    }
    if (index === selectedAnswer && index !== currentQuestion?.correctAnswer) {
      return 'bg-red-600';
    }
    return 'bg-slate-700 opacity-70';
  }

  return (
    <div className="w-full flex flex-row gap-2 md:gap-8">
      {/* Student Lists */}
      <div className="w-1/3 md:w-1/4 lg:w-1/5 bg-slate-800 p-2 md:p-4 rounded-lg shadow-lg flex flex-col">
        <h3 className="font-bold text-base md:text-lg mb-2 text-cyan-400">Sẵn sàng ({availableStudents.length})</h3>
        <ul className="h-40 overflow-y-auto mb-2 md:mb-4">
          {availableStudents.map(s => <li key={s.id} className="p-1 text-sm md:text-base">{s.name}</li>)}
        </ul>
        <h3 className="font-bold text-base md:text-lg mb-2 text-pink-400">Đã gọi ({calledStudents.length})</h3>
        <ul className="flex-1 overflow-y-auto">
          {calledStudents.map(s => <li key={s.id} className="p-1 text-sm md:text-base text-slate-500 line-through">{s.name}</li>)}
        </ul>
      </div>

      {/* Main Game Area */}
      <div className="flex-1 bg-slate-800 p-2 md:p-6 rounded-lg shadow-2xl flex items-center justify-center min-h-[60vh] relative overflow-hidden">
        {phase === GamePhase.READY_TO_SPIN && (
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-8">Sẵn sàng cho lượt tiếp theo!</h2>
            <button
                onClick={handleSpin}
                className="bg-gradient-to-r from-green-400 to-blue-500 hover:from-green-500 hover:to-blue-600 text-white font-bold py-4 px-12 rounded-full text-2xl shadow-lg transform hover:scale-110 transition-all duration-300"
            >
                QUAY NGAY
            </button>
          </div>
        )}
        {phase === GamePhase.SPINNING && <Wheel items={availableStudents.map(s => s.name)} onSpinEnd={winnerName => {
            const winner = availableStudents.find(s => s.name === winnerName);
            if (winner) handleSpinEnd(winner);
        }} />}
        
        {phase === GamePhase.STUDENT_SELECTED && currentStudent && (
            <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center z-10 animate-fade-in">
                <Confetti />
                <div className="text-center">
                    <p className="text-2xl text-slate-300 mb-2">Xin chúc mừng</p>
                    <h2 className="text-5xl sm:text-7xl md:text-9xl font-extrabold text-yellow-300 animate-bounce" style={{textShadow: '0 0 20px #fef08a, 0 0 30px #fef08a'}}>
                        {currentStudent.name}
                    </h2>
                    <p className="mt-6 text-xl text-slate-300">Hãy sẵn sàng trả lời câu hỏi!</p>
                </div>
            </div>
        )}

        {(phase === GamePhase.QUESTION_TIME || phase === GamePhase.ANSWER_RESULT) && currentQuestion && (
            <div className="w-full text-center animate-fade-in-up">
                <div className="absolute top-4 right-4 text-3xl font-bold bg-slate-700 w-16 h-16 rounded-full flex items-center justify-center border-4 border-yellow-400">{timer}</div>
                <p className="text-slate-400 mb-2">Câu hỏi cho: <span className="font-bold text-cyan-300">{currentStudent?.name}</span></p>
                <h2 className="text-2xl md:text-3xl font-bold mb-8 min-h-[6rem]">{currentQuestion.question}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentQuestion.options.map((opt, i) => (
                        <button key={i} onClick={() => handleAnswer(i, timer)} disabled={isAnswered} className={`p-4 rounded-lg text-lg font-semibold transition-all duration-300 transform ${getButtonClass(i)}`}>
                            <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span> {opt}
                        </button>
                    ))}
                </div>
                 {phase === GamePhase.ANSWER_RESULT && (
                    <div className="mt-8 animate-fade-in">
                        <h3 className={`text-4xl font-bold ${selectedAnswer === currentQuestion.correctAnswer ? 'text-green-400' : 'text-red-400'}`}>
                            {selectedAnswer === currentQuestion.correctAnswer ? 'Chính xác!' : 'Tiếc quá, sai rồi!'}
                        </h3>
                        <button onClick={nextTurn} className="mt-6 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-full text-lg shadow-lg transform hover:scale-105 transition-all">
                           {availableStudents.length > 0 ? 'Lượt tiếp theo' : 'Xem kết quả'}
                        </button>
                    </div>
                )}
            </div>
        )}

      </div>
    </div>
  );
};

export default GameScreen;