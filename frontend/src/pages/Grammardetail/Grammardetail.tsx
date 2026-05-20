import "./Grammardetail.css";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";


const API = "http://localhost:5000";


function Grammardetail() {
  const navigate = useNavigate()
  const { id } = useParams()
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


  // ===== FILE =====
  const fileName = data?.FileUrl?.split("/").pop()
  const isImage = data?.FileUrl?.match(/\.(jpg|jpeg|png|gif)$/i)
  const isPDF = data?.FileUrl?.match(/\.pdf$/i)


  const renderContent = () => {
    if (!data?.NoiDung) return <p className="gd-empty">Chưa có nội dung.</p>


    if (data.NoiDung.includes("<") && !data.NoiDung.startsWith("{")) {
      return <div dangerouslySetInnerHTML={{ __html: data.NoiDung }} />
    }


    if (parsed) {
      return (
        <div className="gd-sections">


          {parsed.subtitle && (
            <div className="gd-section">
              <h2 className="gd-section-title">📘 {parsed.subtitle}</h2>
            </div>
          )}


          {parsed.explanation && (
            <div className="gd-section">
              <h2 className="gd-section-title">🔵 Giải thích</h2>
              <div className="gd-section-body">
                {parsed.explanation.split("\n").map((line: string, i: number) =>
                  line.trim() === "" ? <br key={i} /> : <p key={i}>{line}</p>
                )}
              </div>
            </div>
          )}


          {parsed.vocabList && (
            <div className="gd-section">
              <h2 className="gd-section-title">📚 Danh sách từ vựng</h2>
              <div className="gd-section-body">
                <table className="gd-table">
                  <thead>
                    <tr>
                      <th>Từ / Cụm từ</th>
                      <th>Nghĩa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.vocabList.map((v: any, i: number) => (
                      <tr key={i}>
                        <td><strong>{v.word}</strong></td>
                        <td>{v.meaning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}


          {parsed.passage && (
            <div className="gd-section">
              <h2 className="gd-section-title">📖 Đoạn văn</h2>
              <div className="gd-section-body">
                <p className="gd-passage">{parsed.passage}</p>
              </div>
            </div>
          )}


          {parsed.questions && (
            <div className="gd-section">
              <h2 className="gd-section-title">❓ Câu hỏi luyện tập</h2>
              <div className="gd-section-body">
                <ol>
                  {(Array.isArray(parsed.questions) ? parsed.questions : []).map((q: any, i: number) => (
                    <li key={i}>
                      {typeof q === "string" ? q : q.text}
                      {q.answer && <span className="gd-answer">→ {q.answer}</span>}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}


        </div>
      )
    }


    return (
      <div className="gd-section">
        <div className="gd-section-body">
          <p className="gd-text">{data.NoiDung}</p>
        </div>
      </div>
    )
  }


  return (
    <div className="gd-content">


      <button className="gd-back" onClick={() => navigate(-1)}>‹ Quay lại</button>


      {loading ? (
        <div className="gd-loading">Đang tải...</div>
      ) : !data ? (
        <div className="gd-loading">Không tìm thấy bài học.</div>
      ) : (
        <>
          {/* HEADER */}
          <div className="gd-header">
            <h1>{data.TieuDe}</h1>


            {data.MoTa && <p className="gd-subtitle">🔷 {data.MoTa}</p>}


            {data.CapDo && (
              <span className="gd-level">{data.CapDo}</span>
            )}
          </div>


          {/* ===== FILE Ở TRÊN NỘI DUNG ===== */}
          {data.FileUrl && (
            <div className="gd-file">


              <div className="gd-file-box">
                <span>📄</span>


                <span className="gd-file-name">{fileName}</span>


                <a href={`${API}${data.FileUrl}`} target="_blank" rel="noreferrer" className="gd-file-view">
                  Xem
                </a>
              </div>


              {/* PREVIEW */}
              {isImage && (
                <img src={`${API}${data.FileUrl}`} className="gd-preview-img" />
              )}


              {isPDF && (
                <iframe src={`${API}${data.FileUrl}`} className="gd-preview-pdf" />
              )}
            </div>
          )}


          {/* ===== NỘI DUNG ===== */}
          {renderContent()}


          {/* LINK */}
          {data.LinkUrl && (
            <div className="gd-link">
              <a href={data.LinkUrl} target="_blank" rel="noreferrer">
                🔗 Xem tài nguyên bổ sung
              </a>
            </div>
          )}


          {/* BUTTON */}
          <div className="gd-footer-btn">
            <button
              className="gd-practice-btn"
              onClick={() => navigate(`/grammar/practice/${id}`)}
            >
              ✏️ Luyện tập
            </button>
          </div>
        </>
      )}
    </div>
  )
}


export default Grammardetail;