import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Download,
  FileSearch,
  Flame,
  GraduationCap,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  Upload,
} from 'lucide-react';
import { QuizView } from './components/QuizView';
import type { DataManifest, PriorityQuestion, Question, UserProgress } from './types';

const STORAGE_KEY = 'on_thi_vien_chuc_2026_progress_v1';

const DEFAULT_PROGRESS: UserProgress = {
  answered: {},
  bookmarks: [],
  wrongIds: [],
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function App() {
  const [manifest, setManifest] = useState<DataManifest | null>(null);
  const [cache, setCache] = useState<Record<string, Question[]>>({});
  const [loadingMsg, setLoadingMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [progress, setProgress] = useState<UserProgress>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_PROGRESS, ...JSON.parse(raw) } : DEFAULT_PROGRESS;
    } catch {
      return DEFAULT_PROGRESS;
    }
  });

  const [session, setSession] = useState<{
    title: string;
    mode: 'practice' | 'exam';
    questions: Question[];
  } | null>(null);

  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    fetch(`./data/manifest.json?v=${Date.now()}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Không tải được manifest dữ liệu');
        return r.json();
      })
      .then((data: DataManifest) => setManifest(data))
      .catch((err) => setErrorMsg(err.message));
  }, []);

  const docShortMap = useMemo(() => {
    const m: Record<string, string> = {};
    manifest?.documents.forEach((d) => {
      m[d.doc_id] = d.doc_short;
    });
    return m;
  }, [manifest]);

  const loadDoc = async (docId: string, file: string): Promise<Question[]> => {
    if (cache[docId]) return cache[docId];
    const r = await fetch(`./data/${file}`);
    if (!r.ok) throw new Error(`Không tải được dữ liệu ${docId}`);
    const qs: Question[] = await r.json();
    setCache((prev) => ({ ...prev, [docId]: qs }));
    return qs;
  };

  const loadAllDocs = async (): Promise<Question[]> => {
    if (!manifest) return [];
    setLoadingMsg('Đang tải toàn bộ ngân hàng câu hỏi...');
    try {
      const lists = await Promise.all(
        manifest.documents.map((d) => loadDoc(d.doc_id, d.file))
      );
      return lists.flat();
    } finally {
      setLoadingMsg(null);
    }
  };

  const startDocPractice = async (docId: string, file: string, title: string, examCount?: number) => {
    setLoadingMsg(`Đang tải ${title}...`);
    try {
      const qs = await loadDoc(docId, file);
      if (examCount) {
        setSession({
          title: `Thi thử: ${title} (${Math.min(examCount, qs.length)} câu)`,
          mode: 'exam',
          questions: shuffle(qs).slice(0, examCount),
        });
      } else {
        setSession({
          title,
          mode: 'practice',
          questions: qs,
        });
      }
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoadingMsg(null);
    }
  };

  const startMockExam = async (count: number) => {
    const all = await loadAllDocs();
    if (!all.length) return;
    setSession({
      title: `Thi thử tổng hợp ${count} câu (11 văn bản)`,
      mode: 'exam',
      questions: shuffle(all).slice(0, count),
    });
  };

  const startPriorityMode = async (groupId?: string, groupTitle?: string, examCount?: number) => {
    if (!manifest?.priority) return;
    setLoadingMsg('Đang tải bộ câu hỏi Trọng điểm...');
    try {
      const r = await fetch(`./data/${manifest.priority.file}?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('Không tải được bộ câu hỏi trọng điểm');
      const allPriority: PriorityQuestion[] = await r.json();
      const filtered = groupId
        ? allPriority.filter((q) => q.priority_group === groupId)
        : allPriority;
      const label = groupTitle || manifest.priority.title;
      if (examCount) {
        setSession({
          title: `Thi thử Trọng điểm: ${label} (${Math.min(examCount, filtered.length)} câu)`,
          mode: 'exam',
          questions: shuffle(filtered).slice(0, examCount),
        });
      } else {
        setSession({
          title: `Ôn Trọng điểm: ${label}`,
          mode: 'practice',
          questions: filtered,
        });
      }
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoadingMsg(null);
    }
  };

  const startWrongReview = async () => {
    if (!progress.wrongIds.length) return;
    const all = await loadAllDocs();
    const wrongSet = new Set(progress.wrongIds);
    const qs = all.filter((q) => wrongSet.has(q.id));
    setSession({
      title: `Ôn tập ${qs.length} câu đã làm sai`,
      mode: 'practice',
      questions: qs,
    });
  };

  const startBookmarkReview = async () => {
    if (!progress.bookmarks.length) return;
    const all = await loadAllDocs();
    const bmSet = new Set(progress.bookmarks);
    const qs = all.filter((q) => bmSet.has(q.id));
    setSession({
      title: `Ôn tập ${qs.length} câu đã đánh dấu`,
      mode: 'practice',
      questions: qs,
    });
  };

  const openSearch = async () => {
    await loadAllDocs();
    setSearchMode(true);
  };

  const handleRecordAnswer = (q: Question, selectedIdx: number) => {
    const isCorrect = selectedIdx === q.correct_index;
    setProgress((prev) => {
      const wrongSet = new Set(prev.wrongIds);
      if (isCorrect) wrongSet.delete(q.id);
      else wrongSet.add(q.id);
      return {
        ...prev,
        answered: {
          ...prev.answered,
          [q.id]: { selected: selectedIdx, correct: isCorrect, updatedAt: Date.now(), doc_id: q.doc_id },
        },
        wrongIds: Array.from(wrongSet),
      };
    });
  };

  const handleToggleBookmark = (qId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(qId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== qId)
          : [...prev.bookmarks, qId],
      };
    });
  };

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tien-do-on-thi-vien-chuc-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importProgress = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && typeof parsed === 'object' && parsed.answered) {
          setProgress({ ...DEFAULT_PROGRESS, ...parsed });
        }
      } catch {
        setErrorMsg('File tiến độ không hợp lệ');
      }
    };
    reader.readAsText(file);
  };

  const resetProgress = () => {
    if (window.confirm('Bạn có chắc muốn xóa toàn bộ lịch sử làm bài?')) {
      setProgress(DEFAULT_PROGRESS);
    }
  };

  const stats = useMemo(() => {
    const entries = Object.values(progress.answered);
    const totalDone = entries.length;
    const totalCorrect = entries.filter((e) => e.correct).length;
    return {
      totalDone,
      totalCorrect,
      accuracy: totalDone ? Math.round((totalCorrect / totalDone) * 100) : 0,
    };
  }, [progress.answered]);

  const searchResults = useMemo(() => {
    if (!searchMode || !searchQuery.trim()) return [];
    const q = searchQuery.trim().toLowerCase();
    const all = Object.values(cache).flat();
    return all
      .filter(
        (item) =>
          item.question.toLowerCase().includes(q) ||
          item.source_ref?.dieu?.toLowerCase().includes(q) ||
          item.source_ref?.quote?.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [searchMode, searchQuery, cache]);

  if (session) {
    return (
      <QuizView
        title={session.title}
        mode={session.mode}
        questions={session.questions}
        docShortMap={docShortMap}
        progress={progress}
        onRecordAnswer={handleRecordAnswer}
        onToggleBookmark={handleToggleBookmark}
        onExit={() => setSession(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-base sm:text-lg leading-tight">
                Ôn thi Viên chức 2026
              </h1>
              <p className="text-xs text-slate-500">
                Kiến thức Quản lý Nhà nước • 11 Văn bản Quy phạm Pháp luật
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openSearch}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs sm:text-sm font-medium cursor-pointer"
            >
              <FileSearch className="w-4 h-4" />
              Tra cứu
            </button>
            <button
              onClick={exportProgress}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs sm:text-sm font-medium cursor-pointer"
              title="Xuất tiến độ JSON"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Sao lưu</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs sm:text-sm font-medium cursor-pointer"
              title="Nhập tiến độ JSON"
            >
              <Upload className="w-4 h-4" />
              <span className="hidden sm:inline">Khôi phục</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={importProgress}
              className="hidden"
            />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {loadingMsg && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm font-medium">
            {loadingMsg}
          </div>
        )}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="underline text-xs cursor-pointer">
              Đóng
            </button>
          </div>
        )}

        {/* Search Panel */}
        {searchMode && (
          <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Search className="w-4 h-4 text-blue-600" />
                Tra cứu câu hỏi & trích dẫn điều luật
              </h2>
              <button
                onClick={() => setSearchMode(false)}
                className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                Đóng tra cứu
              </button>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nhập từ khóa (ví dụ: thời hiệu kỷ luật, tập sự, Điều 15, quy tắc ứng xử...)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            {searchQuery.trim() && (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {searchResults.length === 0 ? (
                  <p className="text-sm text-slate-500">Không tìm thấy câu hỏi phù hợp.</p>
                ) : (
                  searchResults.map((item) => (
                    <div key={item.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                        <span>{docShortMap[item.doc_id] || item.doc_id}</span>
                        <span>•</span>
                        <span>{item.source_ref?.dieu}</span>
                      </div>
                      <p className="font-medium text-slate-900">{item.question}</p>
                      <p className="text-emerald-700 font-medium">
                        Đáp án đúng: {item.options[item.correct_index]}
                      </p>
                      {item.source_ref?.quote && (
                        <p className="text-xs italic text-slate-600">“{item.source_ref.quote}”</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        )}

        {/* Stats & Quick Modes */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-blue-200 text-xs font-medium mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Bao phủ 100% điều khoản • Có trích dẫn nguyên văn
              </div>
              <h2 className="text-xl sm:text-2xl font-bold mb-1">
                Ngân hàng {manifest ? manifest.total_questions.toLocaleString('vi-VN') : '...'} câu hỏi trắc nghiệm
              </h2>
              <p className="text-slate-300 text-sm">
                Đã làm {stats.totalDone} câu • Tỷ lệ đúng {stats.accuracy}% ({stats.totalCorrect} câu đúng)
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => startMockExam(30)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-xs cursor-pointer"
              >
                <Timer className="w-4 h-4" />
                Thi thử 30 câu (30 phút)
              </button>
              <button
                onClick={() => startMockExam(60)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold cursor-pointer"
              >
                <Timer className="w-4 h-4" />
                Thi thử 60 câu (60 phút)
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-3">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
              Ôn tập trọng tâm
            </h3>
            <div className="space-y-2.5">
              <button
                onClick={startWrongReview}
                disabled={progress.wrongIds.length === 0}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/70 text-rose-900 disabled:opacity-50 cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  Làm lại câu sai
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold">
                  {progress.wrongIds.length}
                </span>
              </button>

              <button
                onClick={startBookmarkReview}
                disabled={progress.bookmarks.length === 0}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-amber-900 disabled:opacity-50 cursor-pointer transition"
              >
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <Bookmark className="w-4 h-4 text-amber-600" />
                  Câu đã đánh dấu
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-xs font-bold">
                  {progress.bookmarks.length}
                </span>
              </button>
            </div>

            <button
              onClick={resetProgress}
              className="inline-flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-rose-600 pt-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đặt lại tiến độ học
            </button>
          </div>
        </section>

        {/* Priority Hot Topics Section */}
        {manifest?.priority && (
          <section className="bg-gradient-to-br from-amber-50 via-orange-50/70 to-rose-50/60 border border-amber-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 text-xs font-bold mb-1.5">
                  <Flame className="w-3.5 h-3.5 text-orange-600" />
                  ƯU TIÊN SỐ 1 • XÁC SUẤT RA THI CAO NHẤT
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {manifest.priority.title} ({manifest.priority.total_questions} câu tinh lọc)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Tổng hợp các câu hỏi về thời hạn, thẩm quyền, hình thức kỷ luật, đánh giá xếp loại, quy tắc ứng xử và điểm mới 2025–2026 hay xuất hiện nhất trong đề thi viên chức.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => startPriorityMode()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold shadow-xs cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Học {manifest.priority.total_questions} câu Trọng điểm
                </button>
                <button
                  onClick={() => startPriorityMode(undefined, 'Tổng hợp 5 nhóm', 30)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-amber-100/70 text-amber-900 border border-amber-300 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Timer className="w-4 h-4 text-orange-600" />
                  Thi thử 30 câu Trọng điểm
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {manifest.priority.groups.map((grp) => (
                <div
                  key={grp.id}
                  className="bg-white/90 rounded-xl border border-amber-200/80 p-4 flex flex-col justify-between gap-3 hover:border-orange-400 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                        {grp.question_count} câu
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm leading-snug">{grp.title}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{grp.desc}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => startPriorityMode(grp.id, grp.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      Ôn nhóm này
                    </button>
                    <button
                      onClick={() => startPriorityMode(grp.id, grp.title, 25)}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <Timer className="w-3 h-3" />
                      25 câu
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Document List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Danh mục văn bản ôn thi
            </h2>
            <span className="text-xs text-slate-500">
              {manifest ? `${manifest.total_documents} văn bản` : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {manifest?.documents.map((doc) => {
              const doneInDoc = Object.values(progress.answered).filter(
                (entry) => entry.doc_id === doc.doc_id
              ).length;
              const pct = doc.question_count
                ? Math.min(100, Math.round((doneInDoc / doc.question_count) * 100))
                : 0;

              return (
                <div
                  key={doc.doc_id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 transition flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold">
                        {doc.doc_short}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        {doc.num_articles > 0 ? `${doc.num_articles} Điều • ` : ''}
                        {doc.question_count} câu
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm sm:text-base leading-snug">
                      {doc.doc_title}
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Tiến độ</span>
                        <span className="inline-flex items-center gap-1">
                          {pct === 100 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => startDocPractice(doc.doc_id, doc.file, doc.doc_short)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Học từng câu
                      </button>
                      <button
                        onClick={() => startDocPractice(doc.doc_id, doc.file, doc.doc_short, 25)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium cursor-pointer"
                      >
                        <Timer className="w-3.5 h-3.5" />
                        Thi 25 câu
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
