import "./createExercise.css";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

interface Question {
  question: string;
  answers: string[];
  correct: string;
}

const CreateExercise = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [lesson, setLesson] = useState<any>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("multiple");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [extraContents, setExtraContents] = useState<string[]>([]);

  const [questions, setQuestions] = useState<Question[]>([
    { question: "", answers: ["", "", "", ""], correct: "A" }
  ]);

  const [singleQuestion, setSingleQuestion]  = useState("");
  const [speakingAnswer, setSpeakingAnswer]  = useState("");
  const [connectPairs,   setConnectPairs]    = useState([{ left: "", right: "" }]);
  const [matchingPairs,  setMatchingPairs]   = useState([{ left: "", right: "" }]);
  const [vocabPairs,     setVocabPairs]      = useState([{ word: "", meaning: "" }]);

  /* ===== LOAD LESSON ===== */
  useEffect(() => {
    if (!id) return;
    fetch(`http://localhost:5000/lesson/${id}`)
      .then(res => res.json())
      .then(data => setLesson(Array.isArray(data) ? data[0] : data))
      .catch(err => console.log(err));
  }, [id]);

  /* ===== HANDLE FILE ===== */
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setUploadedFile(e.target.files[0]);
  };

  const handleAudioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setAudioFile(e.target.files[0]);
  };

  /* ===== HANDLE QUESTIONS ===== */
  const addQuestion = () => {
    setQuestions([...questions, { question: "", answers: ["", "", "", ""], correct: "A" }]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const updated = [...questions];
    (updated[index] as any)[field] = value;
    setQuestions(updated);
  };

  const updateAnswer = (qIndex: number, aIndex: number, value: string) => {
    const updated = [...questions];
    updated[qIndex].answers[aIndex] = value;
    setQuestions(updated);
  };

  /* ===== HANDLE CONNECT ===== */
  const handleConnectChange = (index: number, field: "left" | "right", value: string) => {
    const updated = [...connectPairs];
    updated[index][field] = value;
    setConnectPairs(updated);
  };
  const addConnectPair    = () => setConnectPairs([...connectPairs, { left: "", right: "" }]);
  const removeConnectPair = (index: number) => {
    if (connectPairs.length === 1) return;
    setConnectPairs(connectPairs.filter((_, i) => i !== index));
  };

  /* ===== HANDLE MATCHING ===== */
  const handleMatchingChange = (index: number, field: "left" | "right", value: string) => {
    const updated = [...matchingPairs];
    updated[index][field] = value;
    setMatchingPairs(updated);
  };
  const addMatchingPair    = () => setMatchingPairs([...matchingPairs, { left: "", right: "" }]);
  const removeMatchingPair = (index: number) => {
    if (matchingPairs.length === 1) return;
    setMatchingPairs(matchingPairs.filter((_, i) => i !== index));
  };

  /* ===== HANDLE VOCAB ===== */
  const handleVocabChange = (index: number, field: "word" | "meaning", value: string) => {
    const updated = [...vocabPairs];
    updated[index][field] = value;
    setVocabPairs(updated);
  };
  const addVocabPair    = () => setVocabPairs([...vocabPairs, { word: "", meaning: "" }]);
  const removeVocabPair = (index: number) => {
    if (vocabPairs.length === 1) return;
    setVocabPairs(vocabPairs.filter((_, i) => i !== index));
  };

  /* ===== HANDLE EXTRA CONTENTS ===== */
  const addExtraContent    = () => setExtraContents([...extraContents, ""]);
  const updateExtraContent = (index: number, value: string) => {
    const updated = [...extraContents];
    updated[index] = value;
    setExtraContents(updated);
  };
  const removeExtraContent = (index: number) => {
    setExtraContents(extraContents.filter((_, i) => i !== index));
  };

  /* ===== CREATE ===== */
  const handleCreate = async () => {
    if (!title) { alert("Vui lòng nhập tiêu đề"); return; }

    const today = new Date().toISOString().split("T")[0];
    let content      = "";
    let questionsStr = "";
    let audioUrl     = "";
    let fileUrl = "";
    let vocabularyStr = "";

    if (type === "multiple" || type === "listening") {
      questionsStr = questions.map(q => {
        const answersStr = q.answers
          .map((a, i) => `${["A","B","C","D"][i]}. ${a}`)
          .join("|");
        return `${q.question}||${answersStr}|Đáp án đúng: ${q.correct}`;
      }).join("###");
    }

    if (type === "essay") {
      content      = singleQuestion;
      questionsStr = "";
    }
    if (type === "speaking") {
      content      = singleQuestion;
      questionsStr = speakingAnswer;
    }
    if (type === "ordering") {
      content = singleQuestion;
    }
    if (type === "connect") {
      questionsStr = connectPairs.map(p => `${p.left}::${p.right}`).join("|");
    }
    if (type === "matching") {
      questionsStr = matchingPairs.map(p => `${p.left}::${p.right}`).join("|");
    }
    if (type === "essay") {
      vocabularyStr = vocabPairs
        .filter(p => p.word.trim())
        .map(p => `${p.word.trim()}::${p.meaning.trim()}`)
        .join("|");
    }
    if (extraContents.length > 0) {
      content += "\n---\n" + extraContents.join("\n---\n");
    }

    try {
      if (audioFile) {
        const formData = new FormData();
        formData.append("file", audioFile);
        const uploadRes = await fetch("http://localhost:5000/upload", { method: "POST", body: formData });
        const uploadData = await uploadRes.json();
        audioUrl = uploadData.url || "";
      }
      if (uploadedFile) {
        const formData = new FormData();
        formData.append("file", uploadedFile);
        const uploadRes = await fetch("http://localhost:5000/upload", { method: "POST", body: formData });
        const uploadData = await uploadRes.json();
        console.log("uploadData:", uploadData)  // ← thêm dòng này
        fileUrl = uploadData.url || "";
        console.log("fileUrl:", fileUrl)        // ← thêm dòng này
      }

      await fetch("http://localhost:5000/exercises/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          Title:       title,
          Type:        type,
          Content:     content,
          Questions:   questionsStr,
          Vocabulary:  vocabularyStr,
          CreatedDate: today,
          MaLesson:    Number(id),
          AudioUrl:    audioUrl,
          FileUrl:     fileUrl,   // ← thêm
          ShowAnswer:  showAnswer ? 1 : 0,
        })
      });

      setShowSuccess(true);
      setTimeout(() => navigate(`/bai-tap/${id}`), 1500);
    } catch (err) {
      console.log(err);
      alert("Lỗi khi tạo bài tập");
    }
  };

  if (!lesson) return <p>Đang tải...</p>;

  return (
    <div className="ce-wrapper">

      <div className="back" onClick={() => navigate(-1)}>← Quay lại</div>

      {/* HEADER CARD */}
      <div className="ce-header-card">
        <h1>{lesson?.TenLesson || "Đang tải..."}</h1>
        <p>{lesson?.MoTa || ""}</p>
        <p>Mã lớp: B239B1</p>
      </div>

      {/* TABS */}
      <div className="tabs">
        <button className="tab" onClick={() => navigate(`/class/${id}`)}>Tổng quan</button>
        <button className="tab active" onClick={() => navigate(`/bai-tap/${id}`)}>Bài tập</button>
        <button className="tab" onClick={() => navigate(`/quan-ly-bai-giang/${id}/${id}`)}>Bài giảng</button>
        <button className="tab" onClick={() => navigate(`/documents/${id}/${id}`)}>Tài liệu</button>
      </div>

      {/* EXERCISE EDITOR */}
      <div className="exercise-editor">

        <input
          className="exercise-title"
          placeholder="Tiêu đề bài tập"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <select
          className="exercise-type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setQuestions([{ question: "", answers: ["", "", "", ""], correct: "A" }]);
            setSingleQuestion("");
            setExtraContents([]);
            setAudioFile(null);
            setConnectPairs([{ left: "", right: "" }]);
            setMatchingPairs([{ left: "", right: "" }]);
            setVocabPairs([{ word: "", meaning: "" }]);
            setSpeakingAnswer("");
          }}
        >
          <option value="multiple">Trắc nghiệm</option>
          <option value="essay">Tự luận</option>
          <option value="matching">Ghép từ</option>
          <option value="connect">Nối</option>
          <option value="ordering">Sắp xếp từ</option>
          <option value="listening">Nghe</option>
          <option value="speaking">Nói</option>
        </select>

        {/* ── TRẮC NGHIỆM ── */}
        {type === "multiple" && (
          <div>
            {questions.map((q, qIndex) => (
              <div key={qIndex} className="question-block">
                <div className="question-block-header">
                  <h4>Câu {qIndex + 1}</h4>
                  {questions.length > 1 && (
                    <button className="remove-btn" onClick={() => removeQuestion(qIndex)}>✕ Xóa</button>
                  )}
                </div>
                <textarea
                  className="exercise-content"
                  placeholder={`Nhập câu hỏi ${qIndex + 1}`}
                  value={q.question}
                  onChange={(e) => updateQuestion(qIndex, "question", e.target.value)}
                />
                {["A", "B", "C", "D"].map((label, aIndex) => (
                  <input
                    key={label}
                    className="exercise-content"
                    placeholder={`Đáp án ${label}`}
                    value={q.answers[aIndex]}
                    onChange={(e) => updateAnswer(qIndex, aIndex, e.target.value)}
                  />
                ))}
                <select
                  className="exercise-type"
                  value={q.correct}
                  onChange={(e) => updateQuestion(qIndex, "correct", e.target.value)}
                >
                  {["A", "B", "C", "D"].map((label) => (
                    <option key={label} value={label}>Đáp án đúng: {label}</option>
                  ))}
                </select>
              </div>
            ))}
            <div className="add-content" onClick={addQuestion}>+ Thêm câu hỏi</div>
          </div>
        )}

        {/* ── TỰ LUẬN ── */}
        {type === "essay" && (
          <div>
            <textarea
              className="exercise-content"
              placeholder="Nhập đoạn văn / nội dung đề bài..."
              value={singleQuestion}
              onChange={(e) => setSingleQuestion(e.target.value)}
            />
            <div className="question-block" style={{ marginTop: 16 }}>
              <div className="question-block-header">
                <h4>📚 Từ vựng (tuỳ chọn)</h4>
              </div>
              <p style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>
                Nhập từ vựng và nghĩa để hiển thị bảng Vocabulary Practice
              </p>
              {vocabPairs.map((pair, index) => (
                <div key={index} className="connect-row">
                  <input
                    className="exercise-content"
                    placeholder="Từ vựng (vd: Biodiversity)"
                    value={pair.word}
                    onChange={(e) => handleVocabChange(index, "word", e.target.value)}
                  />
                  <input
                    className="exercise-content"
                    placeholder="Nghĩa (vd: variety of different living things)"
                    value={pair.meaning}
                    onChange={(e) => handleVocabChange(index, "meaning", e.target.value)}
                  />
                  {vocabPairs.length > 1 && (
                    <button className="remove-btn" onClick={() => removeVocabPair(index)}>✕</button>
                  )}
                </div>
              ))}
              <div className="add-content" onClick={addVocabPair}>+ Thêm từ vựng</div>
            </div>
          </div>
        )}

        {/* ── GHÉP TỪ ── */}
        {type === "matching" && (
          <div>
            <p style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>
              Nhập từng cặp từ và nghĩa tương ứng. Học viên sẽ click để ghép đúng cặp.
            </p>
            {matchingPairs.map((pair, index) => (
              <div key={index} className="connect-row">
                <input
                  className="exercise-content"
                  placeholder="Từ / cụm từ"
                  value={pair.left}
                  onChange={(e) => handleMatchingChange(index, "left", e.target.value)}
                />
                <input
                  className="exercise-content"
                  placeholder="Nghĩa / định nghĩa"
                  value={pair.right}
                  onChange={(e) => handleMatchingChange(index, "right", e.target.value)}
                />
                {matchingPairs.length > 1 && (
                  <button className="remove-btn" onClick={() => removeMatchingPair(index)}>✕</button>
                )}
              </div>
            ))}
            <div className="add-content" onClick={addMatchingPair}>+ Thêm cặp từ</div>
          </div>
        )}

        {/* ── SẮP XẾP TỪ ── */}
        {type === "ordering" && (
          <div>
            <p style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>
              Nhập các từ cần sắp xếp, mỗi từ/cụm từ một dòng. Học viên sẽ kéo thả để sắp xếp đúng thứ tự.
            </p>
            <textarea
              className="exercise-content"
              placeholder={"Nhập từng từ/cụm từ, mỗi từ một dòng\nVD:\nThe\nquick\nbrown\nfox"}
              value={singleQuestion}
              onChange={(e) => setSingleQuestion(e.target.value)}
              rows={6}
            />
            {/* PREVIEW KÉO THẢ */}
            {singleQuestion.trim() && (
              <OrderingPreview
                words={singleQuestion.split("\n").map(w => w.trim()).filter(Boolean)}
              />
            )}
          </div>
        )}

        {/* ── NỐI TỪ ── */}
        {type === "connect" && (
          <div>
            {connectPairs.map((pair, index) => (
              <div key={index} className="connect-row">
                <input
                  className="exercise-content"
                  placeholder="Từ bên trái"
                  value={pair.left}
                  onChange={(e) => handleConnectChange(index, "left", e.target.value)}
                />
                <input
                  className="exercise-content"
                  placeholder="Từ bên phải"
                  value={pair.right}
                  onChange={(e) => handleConnectChange(index, "right", e.target.value)}
                />
                {connectPairs.length > 1 && (
                  <button className="remove-btn" onClick={() => removeConnectPair(index)}>✕</button>
                )}
              </div>
            ))}
            <div className="add-content" onClick={addConnectPair}>+ Thêm cặp nối</div>
          </div>
        )}

        {/* ── NGHE ── */}
        {type === "listening" && (
          <div>
            <p className="upload-label">🎵 Upload file âm thanh</p>
            <div
              className="upload-box"
              onClick={() => document.getElementById("audio-input")?.click()}
            >
              <input
                id="audio-input"
                type="file"
                accept=".mp3,.wav,.m4a"
                onChange={handleAudioChange}
                hidden
              />
              {audioFile ? (
                <div className="upload-selected">
                  <span className="upload-icon">🎵</span>
                  <span className="upload-filename">{audioFile.name}</span>
                  <span className="upload-remove" onClick={(e) => { e.stopPropagation(); setAudioFile(null); }}>✕</span>
                </div>
              ) : (
                <div className="upload-placeholder">
                  <span className="upload-icon">⬆️</span>
                  <span>Kéo thả hoặc <u>chọn file âm thanh</u></span>
                  <span className="upload-hint">MP3, WAV, M4A</span>
                </div>
              )}
            </div>

            {questions.map((q, qIndex) => (
              <div key={qIndex} className="question-block">
                <div className="question-block-header">
                  <h4>Câu {qIndex + 1}</h4>
                  {questions.length > 1 && (
                    <button className="remove-btn" onClick={() => removeQuestion(qIndex)}>✕ Xóa</button>
                  )}
                </div>
                <textarea
                  className="exercise-content"
                  placeholder={`Nhập câu hỏi ${qIndex + 1} sau khi nghe...`}
                  value={q.question}
                  onChange={(e) => updateQuestion(qIndex, "question", e.target.value)}
                />
                {["A", "B", "C", "D"].map((label, aIndex) => (
                  <input
                    key={label}
                    className="exercise-content"
                    placeholder={`Đáp án ${label}`}
                    value={q.answers[aIndex]}
                    onChange={(e) => updateAnswer(qIndex, aIndex, e.target.value)}
                  />
                ))}
                <select
                  className="exercise-type"
                  value={q.correct}
                  onChange={(e) => updateQuestion(qIndex, "correct", e.target.value)}
                >
                  {["A", "B", "C", "D"].map((label) => (
                    <option key={label} value={label}>Đáp án đúng: {label}</option>
                  ))}
                </select>
              </div>
            ))}
            <div className="add-content" onClick={addQuestion}>+ Thêm câu hỏi</div>
          </div>
        )}

        {/* ── NÓI ── */}
        {type === "speaking" && (
          <div>
            <textarea
              className="exercise-content"
              placeholder="Nhập chủ đề / câu hỏi cho phần nói..."
              value={singleQuestion}
              onChange={(e) => setSingleQuestion(e.target.value)}
            />
            <input
              className="exercise-content"
              placeholder="Gợi ý từ vựng (ví dụ: travel, holiday, beach...)"
            />
            <textarea
              className="exercise-content"
              placeholder="Hướng dẫn (ví dụ: Hãy nói 2-3 phút về chủ đề này...)"
            />
            <div className="question-block" style={{ marginTop: 16 }}>
              <div className="question-block-header">
                <h4>🎯 Đáp án mẫu (dùng để máy chấm)</h4>
              </div>
              <p style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>
                Nhập câu / đoạn văn học viên cần đọc đúng. Máy sẽ nhận diện giọng nói và so sánh.
              </p>
              <textarea
                className="exercise-content"
                placeholder="VD: The quick brown fox jumps over the lazy dog"
                value={speakingAnswer}
                onChange={(e) => setSpeakingAnswer(e.target.value)}
                rows={3}
              />
            </div>
          </div>
        )}

        {/* ── EXTRA CONTENTS ── */}
        {extraContents.map((content, index) => (
          <div key={index} className="question-block">
            <div className="question-block-header">
              <h4>Câu hỏi {index + 1}</h4>
              <button className="remove-btn" onClick={() => removeExtraContent(index)}>✕ Xóa</button>
            </div>
            <textarea
              className="exercise-content"
              placeholder="Nhập câu hỏi..."
              value={content}
              onChange={(e) => updateExtraContent(index, e.target.value)}
            />
          </div>
        ))}

        {type === "essay" && (
          <div className="add-content" onClick={addExtraContent}>+ Thêm câu hỏi</div>
        )}

        {/* ── UPLOAD FILE ── */}
        <div className="upload-section">
          <p className="upload-label">📎 Upload file bài tập</p>
          <div
            className="upload-box"
            onClick={() => document.getElementById("file-input")?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              hidden
            />
            {uploadedFile ? (
              <div className="upload-selected">
                <span className="upload-icon">📄</span>
                <span className="upload-filename">{uploadedFile.name}</span>
                <span className="upload-remove" onClick={(e) => { e.stopPropagation(); setUploadedFile(null); }}>✕</span>
              </div>
            ) : (
              <div className="upload-placeholder">
                <span className="upload-icon">⬆️</span>
                <span>Kéo thả hoặc <u>chọn file</u></span>
                <span className="upload-hint">PDF, DOC, DOCX, PNG, JPG</span>
              </div>
            )}
          </div>
        </div>

        {/* ── HIỂN THỊ ĐÁP ÁN ── */}
        <div style={{ marginTop: "15px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={showAnswer}
              onChange={(e) => setShowAnswer(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: "#e87722", cursor: "pointer" }}
            />
            <span style={{ fontSize: 14, color: "#5a3e2b" }}>
              Hiển thị đáp án cho học viên sau khi nộp bài
            </span>
          </label>
        </div>

        <button className="save-btn" onClick={handleCreate}>Lưu</button>

      </div>

      {/* SUCCESS */}
      {showSuccess && (
        <div className="success-overlay">
          <div className="success-popup">
            <div className="check-icon">✓</div>
            <p>Lưu kết quả thành công</p>
          </div>
        </div>
      )}

    </div>
  );
};

/* ── ORDERING DRAG & DROP PREVIEW ── */
function OrderingPreview({ words }: { words: string[] }) {
  const [items, setItems] = useState(() =>
    [...words].sort(() => Math.random() - 0.5).map((w, i) => ({ id: i, text: w }))
  );
  const [dragIndex,     setDragIndex]     = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    setItems([...words].sort(() => Math.random() - 0.5).map((w, i) => ({ id: i, text: w })));
  }, [words.join(",")]);

  const handleDragStart = (index: number) => setDragIndex(index);

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDrop = (index: number) => {
    if (dragIndex === null || dragIndex === index) return;
    const updated = [...items];
    const [moved] = updated.splice(dragIndex, 1);
    updated.splice(index, 0, moved);
    setItems(updated);
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const correctOrder = words.join(" ");
  const currentOrder = items.map(i => i.text).join(" ");
  const isCorrect    = currentOrder === correctOrder;

  return (
    <div style={{
      marginTop: 16, background: "#fdf8f3", borderRadius: 12,
      padding: 16, border: "1px solid #e0d4c3"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: "#5a3e2b", margin: 0 }}>
          👀 Preview — Kéo thả để thử
        </p>
        <button
          onClick={() => setItems([...words].sort(() => Math.random() - 0.5).map((w, i) => ({ id: i, text: w })))}
          style={{
            fontSize: 12, padding: "4px 10px", borderRadius: 6,
            border: "1px solid #e0d4c3", background: "#fff",
            cursor: "pointer", color: "#888"
          }}
        >
          🔀 Xáo trộn lại
        </button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 48 }}>
        {items.map((item, index) => (
          <div
            key={item.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={() => handleDrop(index)}
            onDragEnd={handleDragEnd}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: dragOverIndex === index ? "2px dashed #e87722" : "2px solid #e0d4c3",
              background: dragIndex === index ? "#fff4e8" : "#fff",
              cursor: "grab",
              fontSize: 14,
              fontWeight: 500,
              color: "#333",
              opacity: dragIndex === index ? 0.5 : 1,
              transition: "border .15s, opacity .15s",
              userSelect: "none",
              boxShadow: dragIndex === index
                ? "0 4px 12px rgba(232,119,34,0.2)"
                : "0 1px 3px rgba(0,0,0,0.06)"
            }}
          >
            ⠿ {item.text}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, fontSize: 12, color: "#aaa" }}>
        Đáp án đúng: <span style={{ color: "#5a3e2b", fontWeight: 600 }}>{correctOrder}</span>
      </div>

      {isCorrect && (
        <div style={{ marginTop: 8, color: "#16a34a", fontWeight: 600, fontSize: 13 }}>
          ✅ Đúng thứ tự!
        </div>
      )}
    </div>
  );
}

export default CreateExercise;