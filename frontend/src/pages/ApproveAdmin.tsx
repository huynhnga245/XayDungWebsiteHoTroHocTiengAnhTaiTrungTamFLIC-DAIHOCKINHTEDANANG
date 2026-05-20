import "./approveAdmin.css";
import { useState, useEffect } from "react";


const API = "http://localhost:5000";
type ContentType = "khoahoc" | "baihocmo";


const skillColor: Record<string, string> = {
  Reading: '#3b82f6', Listening: '#8b5cf6', Speaking: '#10b981',
  Writing: '#f59e0b', Grammar: '#ef4444', Vocabulary: '#e87722',
}


function getContentSummary(item: any): { preview: string; meta: string } | null {
  if (!item?.NoiDung) return null
  let parsed: any = {}
  try { parsed = JSON.parse(item.NoiDung) } catch { return null }
  const ky = item.KyNang || ''


  if (ky === 'Reading') {
    const passage = parsed.passage || ''
    const qCount  = Array.isArray(parsed.questions) ? parsed.questions.length : 0
    const vCount  = Array.isArray(parsed.vocab) ? parsed.vocab.length : 0
    return {
      preview: passage ? passage.slice(0, 100) + (passage.length > 100 ? '…' : '') : '',
      meta: [qCount ? `${qCount} câu hỏi` : null, vCount ? `${vCount} từ vựng` : null].filter(Boolean).join(' · '),
    }
  }
  if (ky === 'Listening') {
    const obj = Array.isArray(parsed.objectives) ? parsed.objectives.filter((o: string) => o?.trim()) : []
    const qCount = Array.isArray(parsed.questions) ? parsed.questions.length : 0
    return {
      preview: obj[0] || '',
      meta: [qCount ? `${qCount} câu hỏi` : null, item.FileUrl ? 'Có file âm thanh' : null].filter(Boolean).join(' · '),
    }
  }
  if (ky === 'Speaking') {
    const phrases = Array.isArray(parsed.phrases) ? parsed.phrases.filter((p: any) => p?.text).length : 0
    return {
      preview: parsed.topics ? `Chủ đề: ${parsed.topics}` : '',
      meta: [parsed.level ? `Mức: ${parsed.level}` : null, phrases ? `${phrases} câu luyện nói` : null].filter(Boolean).join(' · '),
    }
  }
  if (ky === 'Writing') {
    const sCount = Array.isArray(parsed.sentences) ? parsed.sentences.filter((s: string) => s?.trim()).length : 0
    return {
      preview: parsed.prompt || '',
      meta: sCount ? `${sCount} câu sắp xếp` : '',
    }
  }
  if (ky === 'Grammar') {
    const exCount = Array.isArray(parsed.exercises) ? parsed.exercises.length : 0
    return {
      preview: parsed.subtitle || (parsed.explanation ? parsed.explanation.slice(0, 100) : ''),
      meta: [exCount ? `${exCount} câu bài tập` : null, parsed.explanation ? 'Có lý thuyết' : null].filter(Boolean).join(' · '),
    }
  }
  if (ky === 'Vocabulary') {
    const vCount = Array.isArray(parsed.vocabList) ? parsed.vocabList.filter((v: any) => v?.word && v?.meaning).length : 0
    return {
      preview: parsed.theme ? `Chủ đề: ${parsed.theme}` : '',
      meta: vCount ? `${vCount} từ vựng · Quiz trắc nghiệm` : '',
    }
  }
  return null
}


export default function ApproveAdmin() {
  const [contentType, setContentType]   = useState<ContentType>("khoahoc");
  const [activeTab, setActiveTab]       = useState("Tất cả");
  const [search, setSearch]             = useState("");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [khoaHocData, setKhoaHocData]   = useState<any[]>([]);
  const [baiHocMoData, setBaiHocMoData] = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);


  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch(`${API}/admin/khoahoc`).then(r => r.json()).catch(() => []),
      fetch(`${API}/baihocmo`).then(r => r.json()).catch(() => []),
    ])
      .then(([kh, bhm]) => {
        setKhoaHocData(Array.isArray(kh) ? kh : []);
        setBaiHocMoData(Array.isArray(bhm) ? bhm : []);
      })
      .finally(() => setLoading(false));
  };


  useEffect(() => { loadData(); }, []);


  const updateStatus = async (status: string) => {
    if (!selectedItem) return;
    try {
      if (contentType === "khoahoc") {
        await fetch(`${API}/admin/khoahoc/${selectedItem.MaKhoaHoc}/duyet`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ TrangThai: status })
        });
        setKhoaHocData(prev => prev.map(i => i.MaKhoaHoc === selectedItem.MaKhoaHoc ? { ...i, TrangThai: status } : i));
      } else {
        await fetch(`${API}/baihocmo/${selectedItem.MaBaiHocMo}/duyet`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ TrangThai: status })
        });
        setBaiHocMoData(prev => prev.map(i => i.MaBaiHocMo === selectedItem.MaBaiHocMo ? { ...i, TrangThai: status } : i));
      }
      setSelectedItem((prev: any) => prev ? { ...prev, TrangThai: status } : null);
    } catch { alert("Lỗi khi cập nhật"); }
  };


  const getStatusClass = (s: string) =>
    s === "Đã duyệt" || s === "Hoạt động" ? "approved" :
    s === "Từ chối"  || s === "Ẩn"        ? "rejected" : "pending";


  const getStatusLabel = (s: string) =>
    s === "Đã duyệt" || s === "Hoạt động" ? "Đã duyệt" :
    s === "Từ chối"  || s === "Ẩn"        ? "Từ chối"  : "Chờ duyệt";


  const currentData   = contentType === "khoahoc" ? khoaHocData : baiHocMoData;


  const filteredData = currentData.filter(item => {
    const tt = item.TrangThai || "";
    const matchTab =
      activeTab === "Tất cả" ||
      (activeTab === "Chờ duyệt" && (tt === "Pending"  || tt === "Chờ duyệt")) ||
      (activeTab === "Đã duyệt"  && (tt === "Đã duyệt" || tt === "Hoạt động")) ||
      (activeTab === "Từ chối"   && (tt === "Từ chối"  || tt === "Ẩn"));
    const matchSearch =
      (item.TenKhoaHoc  || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.TieuDe      || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.HoTen       || "").toLowerCase().includes(search.toLowerCase()) ||
      (item.TenNguoiTao || "").toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });


  const countTab = (tab: string) => currentData.filter(item => {
    const tt = item.TrangThai || "";
    if (tab === "Chờ duyệt") return tt === "Pending"  || tt === "Chờ duyệt";
    if (tab === "Đã duyệt")  return tt === "Đã duyệt" || tt === "Hoạt động";
    if (tab === "Từ chối")   return tt === "Từ chối"  || tt === "Ẩn";
    return true;
  }).length;


  const InfoRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value">{children || "—"}</span>
    </div>
  );


  return (
    <div className="approve-page">
      <h1>Quản lý kiểm duyệt</h1>
      <p className="approve-sub">Duyệt nội dung do quản trị viên nội dung gửi lên</p>


      {/* Chọn loại */}
      <div className="type-btns">
        {([
          { key: "khoahoc",  label: "📚 Khóa học",   count: khoaHocData.filter(k => k.TrangThai === "Pending" || k.TrangThai === "Chờ duyệt").length },
          { key: "baihocmo", label: "🎯 Bài học mở", count: baiHocMoData.filter(b => b.TrangThai === "Chờ duyệt").length },
        ] as const).map(({ key, label, count }) => (
          <button key={key} className={`type-btn ${contentType === key ? "active" : ""}`}
            onClick={() => { setContentType(key); setActiveTab("Tất cả"); }}>
            {label} <span className="type-count">({count} chờ)</span>
          </button>
        ))}
      </div>


      {/* Search */}
      <input className="search"
        placeholder={contentType === "khoahoc" ? "Tìm tên khóa học, giáo viên..." : "Tìm tên bài học, người tạo..."}
        value={search} onChange={e => setSearch(e.target.value)} />


      {/* Table */}
      <div className="table-box">
        <div className="table-header">
          <div>
            <h3>{contentType === "khoahoc" ? "Danh sách khóa học" : "Danh sách bài học mở chờ duyệt"}</h3>
            <p>{contentType === "khoahoc" ? "Kiểm tra và phê duyệt khóa học" : "Kiểm tra và phê duyệt bài học mở miễn phí cho sinh viên"}</p>
          </div>
          <div className="tabs">
            {["Tất cả", "Chờ duyệt", "Đã duyệt", "Từ chối"].map(tab => (
              <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>
                {tab} <span className={`tab-count ${activeTab === tab ? "tab-count-active" : ""}`}>{countTab(tab)}</span>
              </button>
            ))}
          </div>
        </div>


        {loading ? (
          <div className="loading-text">Đang tải...</div>
        ) : (
          <table>
            <thead>
              {contentType === "khoahoc" ? (
                <tr><th>Tên khóa học</th><th>Giáo viên</th><th>Trình độ</th><th>Trạng thái</th><th>Ngày tạo</th><th></th></tr>
              ) : (
                <tr><th>Tiêu đề bài học</th><th>Kỹ năng</th><th>Cấp độ</th><th>Người tạo</th><th>Trạng thái</th><th>Ngày tạo</th><th></th></tr>
              )}
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr><td colSpan={7} className="empty-row">Không có dữ liệu</td></tr>
              ) : contentType === "khoahoc" ? (
                filteredData.map((item, idx) => (
                  <tr key={idx}>
                    <td><strong>{item.TenKhoaHoc}</strong></td>
                    <td>{item.HoTen || "—"}</td>
                    <td>{item.TrinhDo || "—"}</td>
                    <td><span className={`status ${getStatusClass(item.TrangThai)}`}>{getStatusLabel(item.TrangThai)}</span></td>
                    <td>{item.NgayTao ? new Date(item.NgayTao).toLocaleDateString("vi-VN") : "—"}</td>
                    <td><button className="view-btn" onClick={() => setSelectedItem(item)}>Xem</button></td>
                  </tr>
                ))
              ) : (
                filteredData.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <strong>{item.TieuDe}</strong>
                      {item.MoTa && <div className="cell-sub">{item.MoTa.slice(0, 55)}{item.MoTa.length > 55 ? "..." : ""}</div>}
                    </td>
                    <td>
                      <span className="skill-badge" style={{ background: (skillColor[item.KyNang] || '#e87722') + '18', color: skillColor[item.KyNang] || '#e87722' }}>
                        {item.KyNang}
                      </span>
                    </td>
                    <td>{item.CapDo || "—"}</td>
                    <td>{item.TenNguoiTao || "—"}</td>
                    <td><span className={`status ${getStatusClass(item.TrangThai)}`}>{getStatusLabel(item.TrangThai)}</span></td>
                    <td>{item.NgayTao ? new Date(item.NgayTao).toLocaleDateString("vi-VN") : "—"}</td>
                    <td><button className="view-btn" onClick={() => setSelectedItem(item)}>Xem</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>


      {/* ── MODAL ── */}
      {selectedItem && (() => {
        const summary    = contentType === "baihocmo" ? getContentSummary(selectedItem) : null
        const statusCls  = getStatusClass(selectedItem.TrangThai)
        const statusLbl  = getStatusLabel(selectedItem.TrangThai)
        return (
          <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>


              {/* Header */}
              <div className="modal-head">
                <div>
                  <h2 className="modal-title">{selectedItem.TenKhoaHoc || selectedItem.TieuDe}</h2>
                  <p className="modal-subtitle">
                    {contentType === "khoahoc" ? "Khóa học" : `Bài học mở · ${selectedItem.KyNang || ""}`}
                    {" – "}
                    <span className={`status-inline ${statusCls}`}>{statusLbl}</span>
                  </p>
                </div>
                <button className="modal-x" onClick={() => setSelectedItem(null)}>✕</button>
              </div>


              {/* Body */}
              <div className="modal-body">
                {contentType === "khoahoc" ? (
                  <>
                    <InfoRow label="Giáo viên phụ trách"><strong>{selectedItem.HoTen || "Chưa phân công"}</strong></InfoRow>
                    <InfoRow label="Trình độ">{selectedItem.TrinhDo}</InfoRow>
                    <InfoRow label="Mô tả">{selectedItem.MoTa || "Chưa có mô tả"}</InfoRow>
                    <InfoRow label="Ngày tạo">{selectedItem.NgayTao ? new Date(selectedItem.NgayTao).toLocaleDateString("vi-VN") : "—"}</InfoRow>
                  </>
                ) : (
                  <>
                    <InfoRow label="Kỹ năng">
                      <span className="skill-badge" style={{ background: (skillColor[selectedItem.KyNang] || '#e87722') + '18', color: skillColor[selectedItem.KyNang] || '#e87722' }}>
                        {selectedItem.KyNang}
                      </span>
                    </InfoRow>
                    <InfoRow label="Cấp độ">{selectedItem.CapDo}</InfoRow>
                    <InfoRow label="Người tạo">{selectedItem.TenNguoiTao}</InfoRow>
                    <InfoRow label="Mô tả bài học">{selectedItem.MoTa || "—"}</InfoRow>


                    {/* Nội dung chính */}
                    {summary && (summary.preview || summary.meta) && (
                      <InfoRow label="Nội dung chính">
                        <div className="content-preview-box">
                          {summary.preview && (
                            <p className="cp-text">
                              {selectedItem.FileUrl && <span className="cp-file-icon">🖼 </span>}
                              {summary.preview}
                            </p>
                          )}
                          {summary.meta && <p className="cp-meta">{summary.meta}</p>}
                        </div>
                      </InfoRow>
                    )}


                    {selectedItem.FileUrl && (
                      <InfoRow label="File đính kèm">
                        <a href={selectedItem.FileUrl.startsWith("http") ? selectedItem.FileUrl : `${API}${selectedItem.FileUrl}`}
                          target="_blank" rel="noreferrer" className="file-link">
                          📎 {selectedItem.FileUrl.split("/").pop()}
                        </a>
                      </InfoRow>
                    )}
                    {selectedItem.LinkUrl && (
                      <InfoRow label="Link tài liệu">
                        <a href={selectedItem.LinkUrl} target="_blank" rel="noreferrer" className="file-link">
                          {selectedItem.LinkUrl}
                        </a>
                      </InfoRow>
                    )}
                    <InfoRow label="Ngày tạo">{selectedItem.NgayTao ? new Date(selectedItem.NgayTao).toLocaleDateString("vi-VN") : "—"}</InfoRow>
                  </>
                )}
              </div>


              {/* Actions */}
              <div className="modal-footer">
                {statusLbl !== "Đã duyệt" && (
                  <button className="btn-approve" onClick={() => updateStatus(contentType === "khoahoc" ? "Đã duyệt" : "Hoạt động")}>
                    ✓ Duyệt
                  </button>
                )}
                {statusLbl !== "Từ chối" && (
                  <button className="btn-reject" onClick={() => updateStatus(contentType === "khoahoc" ? "Từ chối" : "Ẩn")}>
                    ✕ Từ chối
                  </button>
                )}
                <button className="btn-close" onClick={() => setSelectedItem(null)}>Đóng</button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  );
}

