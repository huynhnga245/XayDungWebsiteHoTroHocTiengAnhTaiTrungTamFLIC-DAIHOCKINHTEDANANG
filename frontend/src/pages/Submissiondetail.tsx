// SubmissionDetail.tsx
// Route: /exercise/:maExercise
// Navigate từ Assignments với state: { maLopHoc }

import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import "./Submissiondetai.css";

const API = "http://localhost:5000";

// ─── Parse Questions string theo loại bài ────────────────────────────────────

function parseQuestions(raw: string, type: string): any {
  if (!raw) return null;
  const parts = raw.split("|").map((s) => s.trim());

  switch (type) {
    case "Trắc nghiệm": {
      const question = parts.find((p) => p.startsWith("Câu hỏi:"))?.replace("Câu hỏi:", "").trim() || parts[0];
      const options = parts.filter((p) => /^[A-Da-d]\./.test(p));
      const correctRaw = parts.find((p) => p.startsWith("Đáp án đúng:"));
      const correct = correctRaw?.replace("Đáp án đúng:", "").trim() || "";
      return { question, options, correct };
    }
    case "Nối":
      return { pairs: parts.map((p) => { const [a, b] = p.split("=>").map((s) => s.trim()); return { a, b }; }) };
    case "Sắp xếp": {
      const wordRaw = parts.find((p) => p.startsWith("Từ:"));
      const words = wordRaw ? wordRaw.replace("Từ:", "").trim().split(",").map((w) => w.trim()) : parts;
      const ansRaw = parts.find((p) => p.startsWith("Đáp án:"));
      return { words, answer: ansRaw?.replace("Đáp án:", "").trim() || "" };
    }
    case "Ghép từ":
      return { pairs: parts.map((p) => { const [word, meaning] = p.split("-").map((s) => s.trim()); return { word, meaning }; }) };
    case "Nghe": {
      const ansRaw = parts.find((p) => p.startsWith("Đáp án:"));
      return { question: parts[0], answer: ansRaw?.replace("Đáp án:", "").trim() || "" };
    }
    case "Nói":
      return { prompt: parts.join(" ") };
    case "Tự luận":
    default:
      return { prompt: parts.join(" ") };
  }
}

function parseStudentAnswer(noiDung: string): string {
  if (!noiDung) return "";
  if (noiDung.startsWith("Đáp án chọn:")) return noiDung.replace("Đáp án chọn:", "").trim();
  return noiDung;
}

// ─── Score Ring SVG ───────────────────────────────────────────────────────────

function ScoreRing({ score }: { score: number | null }) {
  if (score === null) return <div className="sd-no-score">⏳<span>Chờ chấm</span></div>;
  const color = score >= 8 ? "#22c55e" : score >= 5 ? "#f97316" : "#ef4444";
  const r = 38, circ = 2 * Math.PI * r, dash = (score / 10) * circ;
  return (
    <div className="sd-ring-wrap">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={r} fill="none" stroke="#ede8e1" strokeWidth="9" />
        <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="9"
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeDashoffset={circ / 4} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.9s ease" }} />
        <text x="48" y="54" textAnchor="middle" fontSize="20" fontWeight="700" fill={color}>{score}</text>
      </svg>
      <p className="sd-ring-sub">/ 10</p>
    </div>
  );
}

// ─── Question Renderers ───────────────────────────────────────────────────────

function TracNghiemResult({ parsed, studentAnswer, showAnswer }: any) {
  const { question, options, correct } = parsed;
  return (
    <div>
      <p className="sd-question">{question}</p>
      <div className="sd-options">
        {options.map((opt: string, i: number) => {
          const letter = opt[0].toUpperCase();
          const chosen = studentAnswer?.toUpperCase() === letter;
          const isCorrect = correct?.toUpperCase() === letter;
          let cls = "sd-opt";
          if (chosen && isCorrect) cls += " sd-opt-correct";
          else if (chosen && !isCorrect) cls += " sd-opt-wrong";
          else if (showAnswer && isCorrect) cls += " sd-opt-hint";
          return (
            <div key={i} className={cls}>
              <span className="sd-opt-icon">
                {chosen ? (isCorrect ? "✅" : "❌") : showAnswer && isCorrect ? "✔" : "○"}
              </span>
              {opt}
            </div>
          );
        })}
      </div>
      {showAnswer && correct && (
        <p className="sd-correct-note">Đáp án đúng: <strong>{correct}</strong></p>
      )}
    </div>
  );
}

function TuLuanResult({ parsed, studentAnswer }: any) {
  return (
    <div>
      {parsed.prompt && <p className="sd-question">{parsed.prompt}</p>}
      <div className="sd-answer-box">
        <p className="sd-box-label">📝 Bài làm của bạn</p>
        <p className="sd-answer-text">{studentAnswer || <em className="sd-empty">Chưa có nội dung</em>}</p>
      </div>
    </div>
  );
}

function NoiResult({ parsed, studentAnswer, showAnswer }: any) {
  return (
    <div>
      <p className="sd-box-label">Câu hỏi nối từ:</p>
      {parsed.pairs?.filter((p: any) => p.a && p.b).map((p: any, i: number) => (
        <div key={i} className="sd-pair">
          <span className="sd-pair-a">{p.a}</span>
          <span className="sd-arrow">⟶</span>
          <span className="sd-pair-b">{p.b}</span>
        </div>
      ))}
      {studentAnswer && (
        <div className="sd-answer-box" style={{ marginTop: 12 }}>
          <p className="sd-box-label">Câu trả lời của bạn:</p>
          <p>{studentAnswer}</p>
        </div>
      )}
    </div>
  );
}

function SapXepResult({ parsed, studentAnswer, showAnswer }: any) {
  return (
    <div>
      <p className="sd-box-label">Sắp xếp thành câu đúng:</p>
      <div className="sd-chips">
        {parsed.words?.map((w: string, i: number) => <span key={i} className="sd-chip">{w}</span>)}
      </div>
      <div className="sd-answer-box">
        <p className="sd-box-label">Câu trả lời của bạn:</p>
        <p>{studentAnswer || <em className="sd-empty">Chưa trả lời</em>}</p>
      </div>
      {showAnswer && parsed.answer && (
        <p className="sd-correct-note">Đáp án đúng: <strong>{parsed.answer}</strong></p>
      )}
    </div>
  );
}

function GhepTuResult({ parsed, studentAnswer }: any) {
  return (
    <div>
      <p className="sd-box-label">Ghép từ với nghĩa:</p>
      {parsed.pairs?.filter((p: any) => p.word).map((p: any, i: number) => (
        <div key={i} className="sd-pair">
          <span className="sd-pair-a">{p.word}</span>
          <span className="sd-arrow">⟷</span>
          <span className="sd-pair-b">{p.meaning}</span>
        </div>
      ))}
      {studentAnswer && (
        <div className="sd-answer-box" style={{ marginTop: 12 }}>
          <p className="sd-box-label">Câu trả lời của bạn:</p>
          <p>{studentAnswer}</p>
        </div>
      )}
    </div>
  );
}

function NgheResult({ parsed, studentAnswer, exercise }: any) {
  return (
    <div>
      {parsed.question && <p className="sd-question">{parsed.question}</p>}
      {exercise?.AudioUrl && (
        <div className="sd-audio-wrap">
          <p className="sd-box-label">🔊 File nghe:</p>
          <audio controls src={`${API}${exercise.AudioUrl}`} className="sd-audio" />
        </div>
      )}
      <div className="sd-answer-box">
        <p className="sd-box-label">Câu trả lời của bạn:</p>
        <p>{studentAnswer || <em className="sd-empty">Chưa trả lời</em>}</p>
      </div>
      {parsed.answer && (
        <p className="sd-correct-note">Đáp án tham khảo: <strong>{parsed.answer}</strong></p>
      )}
    </div>
  );
}

function NoiResult2({ parsed, studentAnswer, exercise }: any) {
  return (
    <div>
      <p className="sd-question">Chủ đề: {parsed.prompt}</p>
      {exercise?.FileUrl && (
        <div className="sd-answer-box">
          <p className="sd-box-label">📎 File bài nộp:</p>
          <a href={`${API}${exercise.FileUrl}`} target="_blank" rel="noreferrer" className="sd-file-link">
            Xem / Nghe file bài nộp ↗
          </a>
        </div>
      )}
      {studentAnswer && (
        <div className="sd-answer-box">
          <p className="sd-box-label">Ghi chú:</p>
          <p>{studentAnswer}</p>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function SubmissionDetail() {
  const { maExercise } = useParams<{ maExercise: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const user = JSON.parse(sessionStorage.getItem("user") || "{}");
  const maNguoiDung = user.MaNguoiDung;

  const [exercise, setExercise] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
  if (!maExercise || !maNguoiDung) return;
  Promise.all([
    fetch(`${API}/exercise/${maExercise}`).then((r) => r.json()),
    fetch(`${API}/bainop/exercise/${maExercise}/user/${maNguoiDung}`).then((r) => r.json()),
  ])
    .then(([exData, nopData]) => {
      setExercise(exData);
      // Nếu API trả về 1 object thì dùng trực tiếp, nếu array thì lấy phần tử đầu
      const mine = Array.isArray(nopData) ? nopData[0] || null : nopData || null;
      setSubmission(mine);
    })
    .catch(() => setErr("Không thể tải dữ liệu."))
    .finally(() => setLoading(false));
}, [maExercise, maNguoiDung]);

  if (loading) return <div className="sd-center"><div className="sd-spinner" /><p>Đang tải...</p></div>;
  if (err)     return <div className="sd-center sd-err">{err}</div>;
  if (!exercise) return <div className="sd-center">Không tìm thấy bài tập.</div>;

  const type = exercise.Type || "Tự luận";
  const parsed = parseQuestions(exercise.Questions || "", type);
  const studentAnswer = parseStudentAnswer(submission?.NoiDung || "");
  const score  = submission?.Diem ?? null;
  const status = submission?.TrangThai || "Chưa nộp";
  const showAnswer = exercise.ShowAnswer === 1 || exercise.ShowAnswer === true;

  const badges: Record<string, string> = {
    "Đã chấm":  "sd-badge-done",
    "Chờ chấm": "sd-badge-wait",
    "Đã nộp":   "sd-badge-wait",
    "Chưa nộp": "sd-badge-none",
  };

  function renderBody() {
    if (!submission) return (
      <div className="sd-no-submit">
        <p>😕 Bạn chưa nộp bài tập này.</p>
        <button className="sd-do-btn" onClick={() => navigate(`/exercise/${maExercise}`, { state: location.state })}>
          Làm bài ngay →
        </button>
      </div>
    );
    if (!parsed) return <p className="sd-empty">Không có nội dung bài tập.</p>;

    switch (type) {
      case "Trắc nghiệm": return <TracNghiemResult parsed={parsed} studentAnswer={studentAnswer} showAnswer={showAnswer} />;
      case "Nối":         return <NoiResult parsed={parsed} studentAnswer={studentAnswer} showAnswer={showAnswer} />;
      case "Sắp xếp":    return <SapXepResult parsed={parsed} studentAnswer={studentAnswer} showAnswer={showAnswer} />;
      case "Ghép từ":    return <GhepTuResult parsed={parsed} studentAnswer={studentAnswer} />;
      case "Nghe":        return <NgheResult parsed={parsed} studentAnswer={studentAnswer} exercise={exercise} />;
      case "Nói":         return <NoiResult2 parsed={parsed} studentAnswer={studentAnswer} exercise={exercise} />;
      default:            return <TuLuanResult parsed={parsed} studentAnswer={studentAnswer} />;
    }
  }

  return (
    <div className="sd-page">

      {/* ── Header ── */}
      <div className="sd-topbar">
        <button className="sd-back" onClick={() => navigate(-1)}>← Quay lại</button>
        <div className="sd-meta">
          <span className="sd-type-pill">{type}</span>
          <h1 className="sd-title">{exercise.Title}</h1>
        </div>
      </div>

      {/* ── Score + Status bar ── */}
      <div className="sd-scorebar">
        <ScoreRing score={score} />
        <div className="sd-score-info">
          <div className="sd-info-row">
            <span className="sd-info-key">Trạng thái</span>
            <span className={`sd-badge ${badges[status] || "sd-badge-none"}`}>{status}</span>
          </div>
          {submission?.NgayNop && (
            <div className="sd-info-row">
              <span className="sd-info-key">Ngày nộp</span>
              <span>{new Date(submission.NgayNop).toLocaleString("vi-VN")}</span>
            </div>
          )}
          {score === null && submission && (
            <p className="sd-pending">Bài đang chờ giảng viên chấm điểm</p>
          )}
        </div>
        {submission?.NhanXet && (
          <div className="sd-feedback">
            <p className="sd-box-label">💬 Nhận xét của giảng viên</p>
            <p className="sd-feedback-text">{submission.NhanXet}</p>
          </div>
        )}
      </div>

      {/* ── Nội dung bài làm ── */}
      <div className="sd-card">
        <h2 className="sd-card-title">Bài làm của bạn</h2>
        {renderBody()}
      </div>

      {/* ── Mô tả bài tập ── */}
      {exercise.Content && (
        <div className="sd-card">
          <h2 className="sd-card-title">Mô tả bài tập</h2>
          <p className="sd-content">{exercise.Content}</p>
        </div>
      )}

    </div>
  );
}