import "./VocabularyDetail.css";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";


const API = "http://localhost:5000";


function VocabularyDetail() {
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


  const vocabList = parsed?.vocabList || []


  const examples =
    parsed?.examples ||
    vocabList.filter((v: any) => v.example).map((v: any) => ({
      word: v.word,
      sentence: v.example
    }))
  const isImage = data?.FileUrl?.match(/\.(jpg|jpeg|png|gif)$/i)
  const isPDF = data?.FileUrl?.match(/\.pdf$/i)


  return (
    <div className="vd-content">


      <button className="vd-back" onClick={() => navigate(-1)}>‹ Quay lại</button>


      {loading ? (
        <div className="vd-loading">Đang tải...</div>
      ) : !data ? (
        <div className="vd-loading">Không tìm thấy bài học.</div>
      ) : (
        <div className="vd-card">


          <h2 className="vd-title">{data.TieuDe}</h2>


          {data.MoTa && <p className="vd-desc">{data.MoTa}</p>}


          {data.CapDo && (
            <span className="vd-level">{data.CapDo}</span>
          )}


          {/* FILE */}
          {data.FileUrl && (
            <div className="vd-file">
              <p className="vd-file-title">📁 Tài liệu đính kèm</p>
              {/* Preview */}
              {isImage && (
                <img src={`${API}${data.FileUrl}`} className="vd-preview-img" />
              )}


              {isPDF && (
                <iframe src={`${API}${data.FileUrl}`} className="vd-preview-pdf" />
              )}
            </div>
          )}


          {/* TABLE */}
          {vocabList.length > 0 && (
            <table className="vd-table">
              <thead>
                <tr>
                  <th>Từ vựng</th>
                  <th>Nghĩa tiếng Việt</th>
                </tr>
              </thead>
              <tbody>
                {vocabList.map((item: any, i: number) => (
                  <tr key={i}>
                    <td>{i + 1}. {item.word}</td>
                    <td>{item.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}


          {/* EXAMPLES */}
          {examples.length > 0 && (
            <div className="vd-examples">
              <p className="vd-examples-title">💡 Câu ví dụ</p>
              {examples.map((item: any, i: number) => (
                <div key={i} className="vd-example-item">
                  <p className="vd-example-word">{item.word}</p>
                  <p className="vd-example-sentence">➡️ {item.sentence}</p>
                </div>
              ))}
            </div>
          )}


          {/* LINK */}
          {data.LinkUrl && (
            <div className="vd-link">
              <a href={data.LinkUrl} target="_blank" rel="noreferrer">
                🔗 Xem tài nguyên bổ sung
              </a>
            </div>
          )}


          <div className="vd-footer">
            <button
              className="vd-practice-btn"
              onClick={() =>
                navigate(`/vocabulary/practice/${id}`, {
                  state: { title: data.TieuDe }
                })
              }
            >
              Luyện tập
            </button>
          </div>


        </div>
      )}
    </div>
  )
}


export default VocabularyDetail;