import "./WritingDetail.css";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";


const API = "http://localhost:5000";


// ── File helpers ────────────────────────────────────────────────────────
const getFileIcon = (url: string) => {
  const ext = url.split('.').pop()?.toLowerCase() || ''
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return '🖼️'
  if (ext === 'pdf') return '📄'
  if (['doc','docx'].includes(ext)) return '📝'
  if (['mp3','wav','ogg','m4a'].includes(ext)) return '🎵'
  if (['mp4','webm','mov'].includes(ext)) return '🎬'
  return '📎'
}
const isImage = (url: string) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url)
const isAudio = (url: string) => /\.(mp3|wav|ogg|m4a)$/i.test(url)
const isVideo = (url: string) => /\.(mp4|webm|mov)$/i.test(url)
const isPdf   = (url: string) => /\.pdf$/i.test(url)


function WritingDetail() {
  const navigate        = useNavigate()
  const { id }          = useParams()
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)


  useEffect(() => {
    if (!id) return
    fetch(`${API}/baihocmo/${id}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [id])


  const parsed = (() => {
    if (!data?.NoiDung) return null
    try { return JSON.parse(data.NoiDung) } catch { return null }
  })()


  // Build sections từ parsed JSON
  const buildSections = () => {
    if (!parsed) return []
    const sections: { title: string; items: { label: string; bullets: string[] }[] }[] = []


    if (parsed.prompt) {
      sections.push({
        title: "A. Đề bài (Writing Prompt)",
        items: [{ label: "📌 Yêu cầu", bullets: [parsed.prompt] }]
      })
    }


    if (parsed.guide) {
      const steps = parsed.guide.split("→").map((s: string) => s.trim()).filter(Boolean)
      sections.push({
        title: "B. Hướng dẫn cấu trúc",
        items: [{ label: "📋 Các bước", bullets: steps.length > 1 ? steps : [parsed.guide] }]
      })
    }


    return sections
  }


  const sections = buildSections()


  const tips: string[] = parsed?.tips
    ? (typeof parsed.tips === "string"
        ? parsed.tips.split("\n").filter((t: string) => t.trim())
        : parsed.tips)
    : []


  // ── Câu luyện tập sắp xếp (sentences) ─────────────────────────────────
  const sentences: string[] = Array.isArray(parsed?.sentences)
    ? parsed.sentences.filter((s: string) => s.trim())
    : []




  // ── Render file đã upload ──────────────────────────────────────────────
  const renderUploadedFile = (fileUrl: string) => {
    const fullUrl  = fileUrl.startsWith('http') ? fileUrl : `${API}${fileUrl}`
    const fileName = fileUrl.split('/').pop() || 'file'


    if (isImage(fileUrl)) return (
      <div className="wd-file-section">
        <h3 className="wd-section-title">
          <span>🖼️</span> Hình ảnh đính kèm
        </h3>
        <img
          src={fullUrl} alt={fileName}
          style={{ maxWidth:'100%', borderRadius:12, border:'1px solid #e2e8f0', boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}
        />
      </div>
    )


    if (isAudio(fileUrl)) return (
      <div className="wd-file-section">
        <h3 className="wd-section-title">
          <span>🎵</span> File âm thanh đính kèm
        </h3>
        <audio controls style={{ width:'100%', borderRadius:8, marginTop:8 }} src={fullUrl}>
          Trình duyệt không hỗ trợ audio.
        </audio>
      </div>
    )


    if (isVideo(fileUrl)) return (
      <div className="wd-file-section">
        <h3 className="wd-section-title">
          <span>🎬</span> Video đính kèm
        </h3>
        <video controls style={{ width:'100%', borderRadius:12, marginTop:8, background:'#000' }} src={fullUrl}>
          Trình duyệt không hỗ trợ video.
        </video>
      </div>
    )


    if (isPdf(fileUrl)) return (
      <div className="wd-file-section">
        <h3 className="wd-section-title">
          <span>📄</span> Tài liệu PDF đính kèm
        </h3>
        <iframe
          src={fullUrl} title={fileName}
          style={{ width:'100%', height:520, border:'none', borderRadius:10, boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}
        />
        <a href={fullUrl} target="_blank" rel="noreferrer" className="wd-file-download-btn">
          ⬇️ Tải xuống PDF
        </a>
      </div>
    )


    return (
      <div className="wd-file-section">
        <h3 className="wd-section-title">
          <span>{getFileIcon(fileUrl)}</span> Tài liệu đính kèm
        </h3>
        <a href={fullUrl} target="_blank" rel="noreferrer" className="wd-file-download-btn">
          ⬇️ Tải xuống: {fileName}
        </a>
      </div>
    )
  }


  return (
    <div className="wd-content">


      {/* Breadcrumb + Back */}
      <div className="wd-top">
        <nav className="wd-breadcrumb">
          <span className="wd-link" onClick={() => navigate("/skills/writing")}>Kỹ Năng</span>
          <span className="wd-sep">›</span>
          <span className="wd-link" onClick={() => navigate("/skills/writing")}>Writing</span>
        </nav>
        <button className="wd-back" onClick={() => navigate(-1)}>← Quay lại</button>
      </div>


      {loading ? (
        <div style={{ textAlign:"center", padding:40, color:"#999" }}>Đang tải...</div>
      ) : !data ? (
        <div style={{ textAlign:"center", padding:40, color:"#999" }}>Không tìm thấy bài học.</div>
      ) : (
        <>
          <h1 className="wd-title">{data.TieuDe}</h1>
          {data.MoTa && <p className="wd-subtitle">{data.MoTa}</p>}
          {data.CapDo && (
            <span style={{ background:"#fff3e0", color:"#e87722", padding:"3px 12px", borderRadius:20, fontSize:13, fontWeight:600, display:"inline-block", marginBottom:16 }}>
              {data.CapDo}
            </span>
          )}


          {/* ── File đã upload ── */}
          {data.FileUrl && (
            <div className="wd-card">
              {renderUploadedFile(data.FileUrl)}
            </div>
          )}


          {/* ── Sections (Prompt, Guide) ── */}
          {sections.map(section => (
            <div className="wd-card" key={section.title}>
              <h3 className="wd-section-title">{section.title}</h3>
              {section.items.map(item => (
                <div className="wd-item" key={item.label}>
                  <p className="wd-item-label">{item.label}</p>
                  <ul className="wd-bullets">
                    {item.bullets.map((b, i) => <li key={i}>{b}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          ))}


          {/* ── Câu luyện tập sắp xếp ── */}
          {sentences.length > 0 && (
            <div className="wd-card">
              <h3 className="wd-section-title">B. Câu luyện tập ({sentences.length} câu)</h3>
              <p style={{ fontSize:13, color:'#888', marginBottom:12 }}>
                Sắp xếp các câu sau thành đoạn văn hoàn chỉnh.
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {sentences.map((s, i) => (
                  <div key={i} style={{
                    display:'flex', alignItems:'flex-start', gap:10,
                    background:'#f8fafc', borderRadius:8,
                    padding:'10px 14px', border:'1px solid #e2e8f0'
                  }}>
                    <span style={{
                      minWidth:24, height:24, borderRadius:'50%',
                      background:'#e87722', color:'#fff',
                      fontSize:12, fontWeight:700,
                      display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0
                    }}>{i+1}</span>
                    <span style={{ fontSize:14, lineHeight:1.6, color:'#374151' }}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}


          {/* ── Tips ── */}
          {tips.length > 0 && (
            <div className="wd-card wd-tips">
              <h3 className="wd-section-title">D. Writing Tips & Useful Phrases</h3>
              {tips.map((tip, i) => (
                <p className="wd-tip" key={i}>✅ {tip}</p>
              ))}
            </div>
          )}


          {/* ── Link bổ sung ── */}
          {data.LinkUrl && (
            <div style={{ marginBottom:16 }}>
              <a href={data.LinkUrl} target="_blank" rel="noreferrer"
                style={{ color:"#e87722", fontWeight:600 }}>
                🔗 Xem tài nguyên bổ sung
              </a>
            </div>
          )}


          {/* ── Nút Luyện tập ── */}
          <div className="wd-footer">
            <button
              className="wd-submit-btn"
              onClick={() => navigate(`/skills/writing/practice/${id}`, {
                state: { title: data.TieuDe }
              })}
            >
              Luyện tập
            </button>
          </div>
        </>
      )}
    </div>
  )
}


export default WritingDetail;