import "./LessonList.css";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";

interface Lesson {
  MaLesson: number;
  TenLesson: string;
  MoTa: string;
  NgayBatDau: string;
  NgayKetThuc: string;
  ThuTu: number;
  TienDo?: number;
}

const LessonList = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // maLopHoc
  const location = useLocation();
  const tenKhoaHoc = location.state?.tenKhoaHoc || "Chi tiết khóa học";
  const tenLop = location.state?.tenLop || "Danh sách buổi học";

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1)
      .toString().padStart(2, "0")}/${d.getFullYear()}`;
  };

  useEffect(() => {
    const fetchLessonsWithProgress = async () => {
      try {
        // 1. Lấy danh sách lessons
        const res = await fetch(`http://localhost:5000/classes/${id}/lessons`);
        const data: Lesson[] = await res.json();
console.log("user:", JSON.parse(sessionStorage.getItem("user") || "{}")) // ← thêm dòng này

        // 2. Lấy tiến độ từng lesson song song
        const withProgress = await Promise.all(
          data.map(async (lesson) => {
            try {
              const r = await fetch(
                `http://localhost:5000/lophoc/${id}/lessons/${lesson.MaLesson}/tiendo`
              );
              const { TienDo } = await r.json();
              return { ...lesson, TienDo: TienDo ?? 0 };
            } catch {
              return { ...lesson, TienDo: 0 };
            }
          })
        );

        setLessons(withProgress);
      } catch (err) {
        console.log(err);
      }
    };

    fetchLessonsWithProgress();
  }, [id]);

  const filteredLessons = lessons.filter((lesson) =>
    lesson.TenLesson.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="lesson-wrapper">
      {/* HEADER */}
      {/* Quay lại bên trái */}
      <span className="lesson-back" onClick={() => navigate(-1)}>← Quay lại</span>
      <div className="lesson-header">
        <div>
          <h1 className="lesson-title">{tenLop}</h1>
          <p className="lesson-subtitle">
            {tenKhoaHoc} · Quản lý các buổi học trong lớp và theo dõi tiến độ.
          </p>
        </div>
      </div>

      {/* SEARCH */}
      <input
        type="text"
        placeholder="Tìm kiếm buổi..."
        className="lesson-search"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />

      {/* LESSON GRID */}
      <div className="lesson-grid">
        {filteredLessons.map((lesson) => {
          const tienDo = lesson.TienDo ?? 0;
          return (
            <div key={lesson.MaLesson} className="lesson-card">
              <h3>{lesson.TenLesson}</h3>
              <p>{lesson.MoTa}</p>
              <p>📅 {formatDate(lesson.NgayBatDau)} - {formatDate(lesson.NgayKetThuc)}</p>

              {/* PROGRESS BAR */}
              <div className="lesson-progress-section">
                <div className="lesson-progress-label">
                  <span>Tiến độ khóa học</span>
                  <span className="lesson-progress-percent">{tienDo}%</span>
                </div>
                <div className="lesson-progress-bar-bg">
                  <div
                    className="lesson-progress-bar-fill"
                    style={{ width: `${tienDo}%` }}
                  />
                </div>
              </div>

              <button
                className="lesson-btn"
                onClick={() =>
                  navigate(`/class/${lesson.MaLesson}`, {
                    state: { tenKhoaHoc, tenLop, maLopHoc: id },
                  })
                }
              >
                📖 Xem chi tiết
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LessonList;