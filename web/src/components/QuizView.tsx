import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  Grid,
  Send,
  XCircle,
} from 'lucide-react';
import type { Question, QuestionType, UserProgress } from '../types';

const TYPE_LABELS: Record<QuestionType, { label: string; color: string }> = {
  ghi_nho: { label: 'Ghi nhớ', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  thoi_han: { label: 'Thời hạn & Số liệu', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  tham_quyen: { label: 'Thẩm quyền', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  dieu_kien: { label: 'Điều kiện & Ngoại lệ', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  phu_dinh: { label: 'Phủ định / Phân biệt', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  tinh_huong: { label: 'Tình huống', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

interface QuizViewProps {
  title: string;
  mode: 'practice' | 'exam';
  questions: Question[];
  docShortMap: Record<string, string>;
  progress: UserProgress;
  onRecordAnswer: (q: Question, selectedIdx: number) => void;
  onToggleBookmark: (qId: string) => void;
  onExit: () => void;
}

export const QuizView: React.FC<QuizViewProps> = ({
  title,
  mode,
  questions,
  docShortMap,
  progress,
  onRecordAnswer,
  onToggleBookmark,
  onExit,
}) => {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    if (mode === 'practice') {
      const init: Record<string, number> = {};
      for (const q of questions) {
        if (progress.answered[q.id]) {
          init[q.id] = progress.answered[q.id].selected;
        }
      }
      return init;
    }
    return {};
  });
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(questions.length * 60);

  useEffect(() => {
    if (mode !== 'exam' || examSubmitted) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setExamSubmitted(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, examSubmitted]);

  const current = questions[idx];
  const selected = answers[current?.id];
  const showFeedback = mode === 'practice' ? selected !== undefined : examSubmitted;

  const handleSelect = (optIdx: number) => {
    if (!current) return;
    if (mode === 'exam' && examSubmitted) return;
    if (mode === 'practice' && answers[current.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [current.id]: optIdx }));
    onRecordAnswer(current, optIdx);
  };

  const handleSubmitExam = () => {
    setExamSubmitted(true);
    setIdx(0);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current) return;
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(questions.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
      if (['1', '2', '3', '4'].includes(e.key)) handleSelect(Number(e.key) - 1);
      if (['a', 'b', 'c', 'd', 'A', 'B', 'C', 'D'].includes(e.key)) {
        handleSelect('abcd'.indexOf(e.key.toLowerCase()));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!current) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center">
        <p className="text-slate-600 mb-4">Không có câu hỏi nào trong mục này.</p>
        <button onClick={onExit} className="px-4 py-2 bg-slate-800 text-white rounded-lg">
          Quay lại
        </button>
      </div>
    );
  }

  const isBookmarked = progress.bookmarks.includes(current.id);
  const typeMeta = TYPE_LABELS[current.question_type] ?? {
    label: current.question_type,
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const examScoreCount = examSubmitted
    ? questions.filter((q) => answers[q.id] === q.correct_index).length
    : 0;
  const examScore30 = ((examScoreCount / questions.length) * 30).toFixed(2);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-950 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Trang chủ
        </button>

        <div className="text-center flex-1 min-w-[180px]">
          <h2 className="font-semibold text-slate-900 text-sm sm:text-base truncate">{title}</h2>
          <p className="text-xs text-slate-500">
            Câu {idx + 1} / {questions.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'exam' && !examSubmitted && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-sm font-mono font-medium">
              <Clock className="w-4 h-4" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
          )}

          <button
            onClick={() => setShowGrid((g) => !g)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-sm font-medium cursor-pointer"
            title="Danh sách câu hỏi"
          >
            <Grid className="w-4 h-4" />
            <span className="hidden sm:inline">Bảng câu</span>
          </button>

          {mode === 'exam' && !examSubmitted && (
            <button
              onClick={handleSubmitExam}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Nộp bài
            </button>
          )}
        </div>
      </div>

      {/* Exam Result Banner */}
      {mode === 'exam' && examSubmitted && (
        <div className="mb-5 p-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-blue-100 text-sm">Kết quả thi thử</p>
            <h3 className="text-2xl font-bold">
              Đúng {examScoreCount} / {questions.length} câu ({Math.round((examScoreCount / questions.length) * 100)}%)
            </h3>
          </div>
          <div className="bg-white/15 px-4 py-2 rounded-lg text-right">
            <p className="text-xs text-blue-100">Quy đổi thang 30 điểm (Phần I)</p>
            <p className="text-xl font-bold">{examScore30} / 30</p>
          </div>
        </div>
      )}

      {/* Question Navigator Grid */}
      {showGrid && (
        <div className="mb-5 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Chuyển nhanh đến câu hỏi</span>
            <span className="text-xs text-slate-500">
              Đã trả lời: {Object.keys(answers).length}/{questions.length}
            </span>
          </div>
          <div className="grid grid-cols-8 sm:grid-cols-12 md:grid-cols-15 gap-1.5 max-h-56 overflow-y-auto pr-1">
            {questions.map((q, i) => {
              const ans = answers[q.id];
              const isCur = i === idx;
              let cls = 'bg-slate-100 text-slate-700 hover:bg-slate-200';
              if (ans !== undefined) {
                if (mode === 'practice' || examSubmitted) {
                  cls =
                    ans === q.correct_index
                      ? 'bg-emerald-500 text-white'
                      : 'bg-rose-500 text-white';
                } else {
                  cls = 'bg-blue-600 text-white';
                }
              }
              return (
                <button
                  key={q.id}
                  onClick={() => {
                    setIdx(i);
                    setShowGrid(false);
                  }}
                  className={`h-8 rounded-md text-xs font-medium transition cursor-pointer ${cls} ${
                    isCur ? 'ring-2 ring-offset-1 ring-slate-900' : ''
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Question Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-7">
        {/* Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
              {docShortMap[current.doc_id] || current.doc_id}
            </span>
            {current.source_ref?.dieu && (
              <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                {current.source_ref.dieu}
                {current.source_ref.khoan ? ` • ${current.source_ref.khoan}` : ''}
              </span>
            )}
            <span className={`px-2.5 py-1 rounded-md text-xs font-medium border ${typeMeta.color}`}>
              {typeMeta.label}
            </span>
          </div>

          <button
            onClick={() => onToggleBookmark(current.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
              isBookmarked
                ? 'bg-amber-50 text-amber-700 border-amber-300'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
            {isBookmarked ? 'Đã đánh dấu' : 'Đánh dấu'}
          </button>
        </div>

        {/* Question Prompt */}
        <h3 className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed mb-5">
          {current.question}
        </h3>

        {/* Options */}
        <div className="space-y-2.5">
          {current.options.map((opt, optIdx) => {
            const isSelected = selected === optIdx;
            const isCorrect = optIdx === current.correct_index;

            let cardStyle =
              'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800';
            if (showFeedback) {
              if (isCorrect) {
                cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
              } else if (isSelected && !isCorrect) {
                cardStyle = 'border-rose-500 bg-rose-50 text-rose-950';
              } else {
                cardStyle = 'border-slate-200 bg-slate-50/60 text-slate-500';
              }
            } else if (isSelected) {
              cardStyle = 'border-blue-600 bg-blue-50 text-blue-950 font-medium';
            }

            return (
              <button
                key={optIdx}
                onClick={() => handleSelect(optIdx)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-xl border-2 transition flex items-start gap-3 cursor-pointer ${cardStyle}`}
              >
                <div className="flex-1 text-sm sm:text-base leading-relaxed">{opt}</div>
                {showFeedback && isCorrect && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {showFeedback && isSelected && !isCorrect && (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation & Legal Quote */}
        {showFeedback && (
          <div className="mt-6 p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Giải thích
              </p>
              <p className="text-sm text-slate-800 leading-relaxed">{current.explanation}</p>
            </div>
            {current.source_ref?.quote && (
              <div className="pt-3 border-t border-slate-200">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Căn cứ pháp lý ({current.source_ref.chuong ? `${current.source_ref.chuong} — ` : ''}
                  {current.source_ref.dieu}
                  {current.source_ref.khoan ? ` ${current.source_ref.khoan}` : ''})
                </p>
                <blockquote className="text-xs sm:text-sm italic text-slate-700 border-l-3 border-blue-500 pl-3 py-0.5">
                  “{current.source_ref.quote}”
                </blockquote>
              </div>
            )}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Câu trước
          </button>

          <span className="text-xs text-slate-400 hidden sm:inline">
            Phím tắt: A/B/C/D hoặc 1–4 để chọn • ←/→ chuyển câu
          </span>

          <button
            onClick={() => setIdx((i) => Math.min(questions.length - 1, i + 1))}
            disabled={idx === questions.length - 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium disabled:opacity-40 cursor-pointer"
          >
            Câu tiếp
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

