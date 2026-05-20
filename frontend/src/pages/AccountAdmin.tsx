import "./accountAdmin.css";
import { useState, useEffect } from "react";

const API = "http://localhost:5000";

type User = {
  MaNguoiDung: number;
  TenDangNhap: string;
  HoTen: string;
  Email: string;
  GioiTinh: string;
  TrangThai: string;
  NgayTao: string;
  VaiTro: string;
};

export default function AccountAdmin() {
  const [users, setUsers]           = useState<User[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [filterRole, setFilterRole] = useState("Tất cả");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showModal, setShowModal]       = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [toast, setToast]           = useState<{ msg: string; type?: "success" | "error" }>({ msg: "" });

  // Delete modal (single)
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget]       = useState<User | null>(null);

  // Bulk delete
  const [selectedIds, setSelectedIds]         = useState<Set<number>>(new Set());
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  // Registration filter
  const [registrationFilter, setRegistrationFilter] = useState<"all" | "registered" | "unregistered">("all");
  const [registrationIds, setRegistrationIds] = useState<number[]>([]);

  const [newUser, setNewUser] = useState({
    username: "", fullname: "", email: "", password: "123456",
    role: "Học Viên", gioiTinh: "Nam",
  });

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "" }), 2500);
  };

  const loadUsers = () => {
    setLoading(true);
    fetch(`${API}/admin/users`)
      .then(r => r.json())
      .then(data => { setUsers(Array.isArray(data) ? data : []); setSelectedIds(new Set()); })
      .catch(() => showToast("Lỗi tải danh sách", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  const handleRegistrationFilter = async (value: "all" | "registered" | "unregistered") => {
    setRegistrationFilter(value);
    setSelectedIds(new Set());
    if (value === "all") { setRegistrationIds([]); return; }
    try {
      const endpoint = value === "registered" ? "/admin/users/registered" : "/admin/users/unregistered";
      const res = await fetch(`${API}${endpoint}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setRegistrationIds(data.map((u: { MaNguoiDung: number }) => u.MaNguoiDung));
    } catch { showToast("Lỗi tải dữ liệu đăng ký", "error"); }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch =
      u.HoTen?.toLowerCase().includes(search.toLowerCase()) ||
      u.TenDangNhap?.toLowerCase().includes(search.toLowerCase()) ||
      u.Email?.toLowerCase().includes(search.toLowerCase());
    const matchRole = filterRole === "Tất cả" || u.VaiTro === filterRole;
    const matchReg =
      registrationFilter === "all" ? true : registrationIds.includes(u.MaNguoiDung);
    return matchSearch && matchRole && matchReg;
  });

  // ── Checkbox helpers ──────────────────────────────────────────────────
  const allFilteredSelected =
    filteredUsers.length > 0 && filteredUsers.every(u => selectedIds.has(u.MaNguoiDung));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      // deselect all visible
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredUsers.forEach(u => next.delete(u.MaNguoiDung));
        return next;
      });
    } else {
      // select all visible
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredUsers.forEach(u => next.add(u.MaNguoiDung));
        return next;
      });
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ── Save edit ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selectedUser) return;
    try {
      const res = await fetch(`${API}/admin/users/${selectedUser.MaNguoiDung}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          HoTen: selectedUser.HoTen,
          Email: selectedUser.Email,
          TrangThai: selectedUser.TrangThai,
          GioiTinh: selectedUser.GioiTinh,
        })
      });
      if (!res.ok) throw new Error();
      showToast("Đã lưu thay đổi!");
      setShowModal(false);
      loadUsers();
    } catch { showToast("Lỗi khi lưu", "error"); }
  };

  // ── Single delete ─────────────────────────────────────────────────────
  const handleDelete = (user: User) => {
    setDeleteTarget(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API}/admin/users/${deleteTarget.MaNguoiDung}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      showToast("Đã xóa tài khoản!");
      loadUsers();
    } catch { showToast("Lỗi khi xóa", "error"); }
    setShowDeleteModal(false);
    setDeleteTarget(null);
  };

  // ── Bulk delete ───────────────────────────────────────────────────────
  const confirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    let successCount = 0;
    let failCount = 0;

    await Promise.all(
      ids.map(async id => {
        try {
          const res = await fetch(`${API}/admin/users/${id}`, { method: "DELETE" });
          res.ok ? successCount++ : failCount++;
        } catch { failCount++; }
      })
    );

    if (failCount === 0) {
      showToast(`Đã xóa ${successCount} tài khoản!`);
    } else {
      showToast(`Xóa ${successCount} thành công, ${failCount} thất bại`, "error");
    }

    setShowBulkDeleteModal(false);
    loadUsers();
  };

  // ── Toggle status ─────────────────────────────────────────────────────
  const handleToggleStatus = async (user: User) => {
    const next = isActive(user.TrangThai) ? "Khóa" : "Active";
    try {
      const res = await fetch(`${API}/admin/users/${user.MaNguoiDung}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ TrangThai: next })
      });
      if (!res.ok) throw new Error();
      showToast(`Đã ${next === "Khóa" ? "khóa" : "mở khóa"} tài khoản!`);
      loadUsers();
    } catch { showToast("Lỗi", "error"); }
  };

  // ── Create user ───────────────────────────────────────────────────────
  const handleCreateUser = async () => {
    if (!newUser.username.trim() || !newUser.email.trim()) {
      alert("Vui lòng nhập tên đăng nhập và email!"); return;
    }
    try {
      const res = await fetch(`${API}/admin/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          TenDangNhap: newUser.username,
          HoTen: newUser.fullname,
          Email: newUser.email,
          MatKhau: newUser.password,
          GioiTinh: newUser.gioiTinh,
          VaiTro: newUser.role,
        })
      });
      if (!res.ok) throw new Error();
      showToast("Đã tạo tài khoản!");
      setShowAddModal(false);
      setNewUser({ username:"", fullname:"", email:"", password:"123456", role:"Học Viên", gioiTinh:"Nam" });
      loadUsers();
    } catch { showToast("Lỗi khi tạo tài khoản", "error"); }
  };

  const isActive = (s: string) => s === "Active" || s === "Hoạt động" || s === "active";

  const roleColor: Record<string, { bg: string; color: string }> = {
    "Học Viên":          { bg: "#e3f2fd", color: "#1565c0" },
    "Giảng Viên":        { bg: "#e8f5e9", color: "#2e7d32" },
    "Quản Trị Viên":     { bg: "#fce4ec", color: "#c62828" },
    "Quản Trị Nội Dung": { bg: "#fff3e0", color: "#e65100" },
  };

  return (
    <div className="account-page">
      {/* HEADER */}
      <h1>Quản lý tài khoản người dùng</h1>
      <p className="sub-title">Quản lý tổng hợp, tìm kiếm, thêm mới, sửa, xóa tài khoản</p>

      {/* SEARCH + FILTER */}
      <div className="account-top">
        {/* BÊN TRÁI: search */}
        <input
          placeholder="Tìm kiếm theo tên, email, tài khoản..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {/* BÊN PHẢI: 2 dropdown + nút */}
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          <select
            value={filterRole}
            onChange={e => setFilterRole(e.target.value)}
            style={{ padding:"8px 12px", borderRadius:8, border:"1px solid #ddd", fontSize:14 }}
          >
            <option value="Tất cả">Tất cả vai trò</option>
            <option value="Học Viên">Học Viên</option>
            <option value="Giảng Viên">Giảng Viên</option>
            <option value="Quản Trị Viên">Quản Trị Viên</option>
            <option value="Quản Trị Nội Dung">Quản Trị Nội Dung</option>
          </select>
          <select
            value={registrationFilter}
            onChange={e => handleRegistrationFilter(e.target.value as "all" | "registered" | "unregistered")}
            style={{ padding:"8px 12px", borderRadius:8, border:"1px solid #ddd", fontSize:14 }}
          >
            <option value="all">Tất cả đăng ký</option>
            <option value="registered">✅ Đã đăng ký khóa học</option>
            <option value="unregistered">⭕ Chưa đăng ký khóa học</option>
          </select>
          <button className="add-btn" onClick={() => setShowAddModal(true)}>
            + Thêm người dùng
          </button>
        </div>
      </div>

      {/* BULK ACTION BAR — chỉ hiện khi có checkbox được chọn */}
      {selectedIds.size > 0 && (
        <div style={{
          display:"flex", alignItems:"center", gap:12,
          background:"#fff3e0", border:"1px solid #ffb74d",
          borderRadius:10, padding:"10px 16px", marginBottom:12,
          animation:"fadeIn .2s ease"
        }}>
          <span style={{ fontWeight:600, color:"#e65100", fontSize:14 }}>
            Đã chọn <b>{selectedIds.size}</b> tài khoản
          </span>
          <button
            onClick={() => setShowBulkDeleteModal(true)}
            style={{
              padding:"7px 18px", borderRadius:8, border:"none",
              background:"#ef5350", color:"#fff",
              fontWeight:600, cursor:"pointer", fontSize:13,
              display:"flex", alignItems:"center", gap:6
            }}
          >
            🗑 Xóa {selectedIds.size} tài khoản đã chọn
          </button>
          <button
            onClick={() => setSelectedIds(new Set())}
            style={{
              padding:"7px 14px", borderRadius:8, border:"1px solid #ddd",
              background:"#fff", color:"#555",
              fontWeight:500, cursor:"pointer", fontSize:13
            }}
          >
            Bỏ chọn
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="account-stats">
        <div className="box"><p>Tổng người dùng</p><h3>{users.length}</h3></div>
        <div className="box"><p>Sinh viên</p><h3>{users.filter(u => u.VaiTro === "Học Viên").length}</h3></div>
        <div className="box"><p>Giảng viên</p><h3>{users.filter(u => u.VaiTro === "Giảng Viên").length}</h3></div>
        <div className="box"><p>Đang hoạt động</p><h3>{users.filter(u => isActive(u.TrangThai)).length}</h3></div>
      </div>

      {/* TABLE */}
      <div className="account-table">
        {loading ? (
          <div style={{ padding:40, textAlign:"center", color:"#999" }}>Đang tải...</div>
        ) : (
          <table>
            <thead>
              <tr>
                {/* Checkbox chọn tất cả */}
                <th style={{ width:40, textAlign:"center" }}>
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    title="Chọn tất cả"
                    style={{ width:16, height:16, cursor:"pointer", accentColor:"#1976d2" }}
                  />
                </th>
                <th>Tên người dùng</th>
                <th>Tài khoản</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:"center", padding:20, color:"#999" }}>Không có dữ liệu</td></tr>
              ) : filteredUsers.map(u => {
                const isChecked = selectedIds.has(u.MaNguoiDung);
                return (
                  <tr
                    key={u.MaNguoiDung}
                    style={{
                      background: isChecked ? "#e3f2fd" : undefined,
                      transition: "background .15s"
                    }}
                  >
                    {/* Checkbox từng dòng */}
                    <td style={{ textAlign:"center" }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelect(u.MaNguoiDung)}
                        style={{ width:16, height:16, cursor:"pointer", accentColor:"#1976d2" }}
                      />
                    </td>
                    <td>
                      <div style={{ fontWeight:600 }}>{u.HoTen}</div>
                      <div style={{ fontSize:12, color:"#888" }}>{u.GioiTinh || "—"}</div>
                    </td>
                    <td style={{ fontSize:13, color:"#555" }}>{u.TenDangNhap}</td>
                    <td style={{ fontSize:13 }}>{u.Email}</td>
                    <td>
                      <span style={{
                        background: roleColor[u.VaiTro]?.bg ?? "#f5f5f5",
                        color: roleColor[u.VaiTro]?.color ?? "#333",
                        padding:"3px 10px", borderRadius:12, fontSize:12, fontWeight:600
                      }}>
                        {u.VaiTro || "—"}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${isActive(u.TrangThai) ? "active" : "locked"}`}>
                        {isActive(u.TrangThai) ? "Hoạt động" : "Khóa"}
                      </span>
                    </td>
                    <td style={{ fontSize:13 }}>
                      {u.NgayTao ? new Date(u.NgayTao).toLocaleDateString("vi-VN") : "—"}
                    </td>
                    <td>
                      <button className="edit" onClick={() => { setSelectedUser({...u}); setShowModal(true); }}>Sửa</button>
                      <button
                        className={isActive(u.TrangThai) ? "delete" : "edit"}
                        style={{ marginLeft:4 }}
                        onClick={() => handleToggleStatus(u)}
                      >
                        {isActive(u.TrangThai) ? "Khóa" : "Mở"}
                      </button>
                      <button
                        className="delete"
                        style={{ marginLeft:4 }}
                        onClick={() => handleDelete(u)}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* EDIT MODAL */}
      {showModal && selectedUser && (
        <div className="admin-modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Chỉnh sửa tài khoản</h3>
              <span className="close" onClick={() => setShowModal(false)}>×</span>
            </div>
            <p className="modal-sub">Cập nhật thông tin người dùng</p>
            <label>Họ và tên</label>
            <input value={selectedUser.HoTen} onChange={e => setSelectedUser({...selectedUser, HoTen: e.target.value})} />
            <label>Email</label>
            <input value={selectedUser.Email} onChange={e => setSelectedUser({...selectedUser, Email: e.target.value})} />
            <label>Giới tính</label>
            <select value={selectedUser.GioiTinh || "Nam"} onChange={e => setSelectedUser({...selectedUser, GioiTinh: e.target.value})}>
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
            <label>Trạng thái</label>
            <select value={selectedUser.TrangThai} onChange={e => setSelectedUser({...selectedUser, TrangThai: e.target.value})}>
              <option value="Active">Hoạt động</option>
              <option value="Khóa">Khóa</option>
            </select>
            <div className="modal-actions">
              <button className="cancel" onClick={() => setShowModal(false)}>Hủy</button>
              <button className="save" onClick={handleSave}>Lưu thay đổi</button>
            </div>
          </div>
        </div>
      )}

      {/* ADD USER MODAL */}
      {showAddModal && (
        <div className="admin-modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Thêm người dùng mới</h3>
              <span className="close" onClick={() => setShowAddModal(false)}>×</span>
            </div>
            <p className="modal-sub">Điền thông tin để tạo tài khoản mới</p>
            <label>Tên đăng nhập <span style={{ color:"red" }}>*</span></label>
            <input placeholder="VD: nguyenvana" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} />
            <label>Họ và tên</label>
            <input placeholder="Nguyễn Văn A" value={newUser.fullname} onChange={e => setNewUser({...newUser, fullname: e.target.value})} />
            <label>Email <span style={{ color:"red" }}>*</span></label>
            <input placeholder="example@email.com" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} />
            <label>Mật khẩu</label>
            <input type="password" placeholder="Mặc định: 123456" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
            <label>Giới tính</label>
            <select value={newUser.gioiTinh} onChange={e => setNewUser({...newUser, gioiTinh: e.target.value})}>
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
            <label>Vai trò</label>
            <select value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
              <option value="Học Viên">Học Viên</option>
              <option value="Giảng Viên">Giảng Viên</option>
              <option value="Quản Trị Nội Dung">Quản Trị Nội Dung</option>
              <option value="Quản Trị Viên">Quản Trị Viên</option>
            </select>
            <div className="modal-actions">
              <button className="cancel" onClick={() => setShowAddModal(false)}>Hủy</button>
              <button className="save" onClick={handleCreateUser}>Tạo tài khoản</button>
            </div>
          </div>
        </div>
      )}

      {/* SINGLE DELETE MODAL */}
      {showDeleteModal && deleteTarget && (
        <DeleteConfirmModal
          title="Xác nhận xóa"
          message={<>Bạn có chắc muốn xóa tài khoản <b>{deleteTarget.HoTen}</b>?</>}
          onConfirm={confirmDelete}
          onCancel={() => { setShowDeleteModal(false); setDeleteTarget(null); }}
        />
      )}

      {/* BULK DELETE MODAL */}
      {showBulkDeleteModal && (
        <DeleteConfirmModal
          title={`Xóa ${selectedIds.size} tài khoản`}
          message={
            <>
              Bạn có chắc muốn xóa <b>{selectedIds.size} tài khoản</b> đã chọn?
              <br />
              <span style={{ color:"#e57373", fontSize:13 }}>Hành động này không thể hoàn tác.</span>
              {/* Danh sách preview tên */}
              <div style={{
                marginTop:12, maxHeight:140, overflowY:"auto",
                background:"#fafafa", borderRadius:8, padding:"8px 12px",
                border:"1px solid #eee", textAlign:"left"
              }}>
                {users.filter(u => selectedIds.has(u.MaNguoiDung)).map(u => (
                  <div key={u.MaNguoiDung} style={{ fontSize:13, color:"#555", padding:"2px 0", display:"flex", alignItems:"center", gap:6 }}>
                    <span style={{ color:"#ef5350" }}>●</span> {u.HoTen} <span style={{ color:"#aaa" }}>({u.TenDangNhap})</span>
                  </div>
                ))}
              </div>
            </>
          }
          onConfirm={confirmBulkDelete}
          onCancel={() => setShowBulkDeleteModal(false)}
        />
      )}

      {/* TOAST */}
      {toast.msg && (
        <div style={{
          position:"fixed", bottom:24, right:24,
          background: toast.type === "error" ? "#c62828" : "#2e7d32",
          color:"#fff",
          padding:"12px 20px", borderRadius:10, fontSize:14, zIndex:9999,
          boxShadow:"0 4px 12px rgba(0,0,0,0.2)",
          display:"flex", alignItems:"center", gap:8
        }}>
          {toast.type === "error" ? "✕" : "✓"} {toast.msg}
        </div>
      )}
    </div>
  );
}

// ── Reusable delete confirm modal ─────────────────────────────────────────────
function DeleteConfirmModal({
  title, message, onConfirm, onCancel
}: {
  title: string;
  message: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      style={{
        position:"fixed", inset:0, background:"rgba(0,0,0,0.45)",
        display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999
      }}
      onClick={onCancel}
    >
      <div
        style={{
          background:"#fff", borderRadius:16, padding:"36px 32px",
          minWidth:360, maxWidth:480, textAlign:"center",
          boxShadow:"0 8px 32px rgba(0,0,0,0.18)"
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{
          width:52, height:52, borderRadius:"50%",
          border:"2px solid #e57373",
          display:"flex", alignItems:"center", justifyContent:"center",
          margin:"0 auto 16px", color:"#e57373", fontSize:24, fontWeight:700
        }}>!</div>
        <h3 style={{ marginBottom:8, fontSize:18, fontWeight:700, color:"#222" }}>{title}</h3>
        <div style={{ color:"#777", marginBottom:24, fontSize:14 }}>{message}</div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <button
            onClick={onConfirm}
            style={{
              padding:"12px", borderRadius:8, border:"none",
              background:"#ef5350", color:"#fff",
              cursor:"pointer", fontWeight:600, fontSize:15
            }}
          >
            Xác nhận xóa
          </button>
          <button
            onClick={onCancel}
            style={{
              padding:"12px", borderRadius:8,
              border:"none", background:"#f5f5f5",
              color:"#555", cursor:"pointer", fontWeight:500, fontSize:15
            }}
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  );
}