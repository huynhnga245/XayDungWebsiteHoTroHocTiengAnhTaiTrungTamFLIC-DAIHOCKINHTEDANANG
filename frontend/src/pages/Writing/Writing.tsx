import "./Writing.css";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const API = "http://localhost:5000";

const capDoEmoji: Record<string, string> = {
  "Beginner":     "🟢",
  "Intermediate": "🟡",
  "Advanced":     "🔴",
  "TOEIC":        "💼",
  "IELTS":        "🎓",
}

function Writing() {
  const [data, setData]       = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState("")
  const navigate = useNavigate()

  const user = JSON.parse(sessionStorage.getItem("user") || "{}")
  const storageKey = `writing_viewed_${user.MaNguoiDung}`
  const [viewed, setViewed] = useState<number[]>(() => {
    const saved = localStorage.getItem(storageKey)
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    fetch(`${API}/baihocmo/public`)
      .then(r => r.json())
      .then(all => {
        const writing = Array.isArray(all)
          ? all.filter((b: any) => b.KyNang === "Writing")
          : []
        setData(writing)
      })
      .catch(() => setData([]))
      .finally(() => setLoading(false))
  }, [])

  const filtered = data.filter(t =>
    t.TieuDe.toLowerCase().includes(search.toLowerCase()) ||
    t.MoTa?.toLowerCase().includes(search.toLowerCase())
  )

  const capDoColor: Record<string, { bg: string; color: string }> = {
    "Beginner":     { bg:"#e8f5e9", color:"#2e7d32" },
    "Intermediate": { bg:"#fff3e0", color:"#e65100" },
    "Advanced":     { bg:"#fce4ec", color:"#c62828" },
    "TOEIC":        { bg:"#e3f2fd", color:"#1565c0" },
    "IELTS":        { bg:"#f3e5f5", color:"#6a1b9a" },
  }

  const handleAccess = (topic: any) => {
    const newViewed = viewed.includes(topic.MaBaiHocMo)
      ? viewed
      : [...viewed, topic.MaBaiHocMo]
    setViewed(newViewed)
    localStorage.setItem(storageKey, JSON.stringify(newViewed))

    navigate(`/skills/writing/detail/${topic.MaBaiHocMo}`, {
      state: { title: topic.TieuDe }
    })
  }

  const daDaCount = data.filter(t => viewed.includes(t.MaBaiHocMo)).length

  return (
    <div className="wr-content">

      {/* Breadcrumb */}
      <nav className="wr-breadcrumb">
        <span className="wr-link" onClick={() => navigate("/skills")}>Kỹ Năng</span>
        <span className="wr-sep">›</span>
        <span className="wr-active">Writing</span>
      </nav>

      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:22, fontWeight:700, color:"#5a3e2b", margin:0 }}>✍️ Writing</h1>
        <p style={{ color:"#888", fontSize:14, marginTop:4 }}>
          Tổng hợp các bài học kỹ năng viết tiếng Anh miễn phí
        </p>
      </div>

      {/* Search */}
      <div className="wr-search">
        <span>🔍</span>
        <input
          placeholder="Tìm kiếm theo chủ đề..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Thống kê đã học */}
      {daDaCount > 0 && (
        <div style={{
          background: "#f0fdf4", border: "1px solid #86efac",
          borderRadius: 10, padding: "10px 16px", marginBottom: 20,
          display: "flex", alignItems: "center", gap: 8
        }}>
          <span>✅</span>
          <span style={{ color: "#15803d", fontWeight: 600, fontSize: 14 }}>
            Bạn đã học {daDaCount}/{data.length} bài
          </span>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign:"center", padding:40, color:"#999" }}>Đang tải...</div>
      ) : (
        <div className="wr-list">
          {filtered.length === 0 ? (
            <p className="wr-empty">Không tìm thấy chủ đề.</p>
          ) : filtered.map(topic => {
            const clr = capDoColor[topic.CapDo] || { bg:"#f5f5f5", color:"#555" }
            const emoji = capDoEmoji[topic.CapDo] || "✍️"
            const isDone = viewed.includes(topic.MaBaiHocMo)
            return (
              <div
                className="wr-item"
                key={topic.MaBaiHocMo}
                style={isDone ? { border: "2px solid #86efac" } : {}}
              >
                <div className="wr-item-text">
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4, flexWrap:"wrap" }}>
                    <span>{emoji}</span>
                    <p className="wr-item-title" style={{ margin:0 }}>{topic.TieuDe}</p>
                    {topic.CapDo && (
                      <span style={{
                        background: clr.bg, color: clr.color,
                        padding:"2px 8px", borderRadius:12,
                        fontSize:11, fontWeight:600, whiteSpace:"nowrap"
                      }}>
                        {topic.CapDo}
                      </span>
                    )}
                    {isDone && (
                      <span style={{
                        background: "#dcfce7", color: "#15803d",
                        padding:"2px 8px", borderRadius:12,
                        fontSize:11, fontWeight:600, whiteSpace:"nowrap"
                      }}>
                        ✓ Đã học
                      </span>
                    )}
                  </div>
                  <p className="wr-item-desc">{topic.MoTa || "Bài học kỹ năng viết tiếng Anh"}</p>
                </div>
                <button
                  className="wr-btn"
                  style={isDone ? { background: "#16a34a" } : {}}
                  onClick={() => handleAccess(topic)}
                >
                  {isDone ? "Học lại" : "Xem Chi Tiết"}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Writing;