import "./register.css";
import banner from "../assets/register.png";
import Navbar from "../components/Navbar";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const API = "http://localhost:5000";

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "", name: "", password: "", confirmPassword: "",
    loaiTaiKhoan: "tu_do", maSinhVien: "",
  });
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otpInput, setOtpInput] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  // Bước 1: validate + gửi OTP
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.username)) {
      setError("Vui lòng nhập đúng định dạng email (VD: example@gmail.com)!"); return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Mật khẩu nhập lại không khớp!"); return;
    }
    if (form.loaiTaiKhoan === "sinh_vien" && !form.maSinhVien.trim()) {
      setError("Vui lòng nhập mã sinh viên!"); return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.username }),
      });
      if (!res.ok) throw new Error();
      setStep("otp");
      setError("");
    } catch { setError("Không gửi được OTP, kiểm tra lại email!"); }
    finally { setLoading(false); }
  };

  // Bước 2: xác minh OTP + tạo tài khoản
  const handleVerifyOtp = async () => {
    if (otpInput.length !== 6) { setError("Nhập đủ 6 số OTP!"); return; }
    setLoading(true);
    try {
      // Xác minh OTP
      const verifyRes = await fetch(`${API}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.username, otp: otpInput }),
      });
      if (!verifyRes.ok) {
        const msg = await verifyRes.json();
        setError(msg.message); return;
      }

      // Tạo tài khoản
      const registerRes = await fetch(`${API}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username, password: form.password,
          name: form.name, email: form.username,
          loaiTaiKhoan: form.loaiTaiKhoan,
          maSinhVien: form.loaiTaiKhoan === "sinh_vien" ? form.maSinhVien : null,
        }),
      });
      if (!registerRes.ok) {
        const msg = await registerRes.text();
        setError(msg || "Đăng ký thất bại!"); return;
      }

      setSuccess("Đăng ký thành công! Đang chuyển sang trang đăng nhập...");
      setTimeout(() => navigate("/login"), 2000);
    } catch { setError("Lỗi kết nối server!"); }
    finally { setLoading(false); }
  };

  // Gửi lại OTP
  const handleResendOtp = async () => {
    setError(""); setOtpInput("");
    setLoading(true);
    try {
      await fetch(`${API}/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.username }),
      });
      setSuccess("Đã gửi lại OTP!");
      setTimeout(() => setSuccess(""), 3000);
    } catch { setError("Không gửi được, thử lại!"); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <Navbar />
      <div className="register-page">
        <div className="form">
          <h2>{step === "otp" ? "XÁC MINH EMAIL" : "ĐĂNG KÝ TÀI KHOẢN"}</h2>

          {error   && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {step === "otp" ? (
            /* ── MÀN HÌNH NHẬP OTP ── */
            <div>
              <p style={{ textAlign:"center", color:"#555", marginBottom:6 }}>
                Mã OTP đã gửi đến
              </p>
              <p style={{ textAlign:"center", fontWeight:700, color:"#e87722", marginBottom:20 }}>
                {form.username}
              </p>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="_ _ _ _ _ _"
                value={otpInput}
                onChange={e => { setOtpInput(e.target.value.replace(/\D/g, "")); setError(""); }}
                style={{
                  fontSize:28, letterSpacing:12, textAlign:"center",
                  width:"100%", padding:"14px", borderRadius:10,
                  border:"1px solid #e0d4c3", background:"#fdf8f3",
                  outline:"none", boxSizing:"border-box"
                }}
              />

              <button
                onClick={handleVerifyOtp}
                disabled={loading}
                style={{ marginTop:16, width:"100%" }}
              >
                {loading ? "Đang xác minh..." : "Xác nhận OTP"}
              </button>

              <div style={{ display:"flex", justifyContent:"space-between", marginTop:14, fontSize:13 }}>
                <span
                  style={{ color:"#888", cursor:"pointer" }}
                  onClick={() => { setStep("form"); setOtpInput(""); setError(""); }}
                >
                  ← Quay lại
                </span>
                <span
                  style={{ color:"#e87722", cursor:"pointer", fontWeight:600 }}
                  onClick={handleResendOtp}
                >
                  Gửi lại OTP
                </span>
              </div>
            </div>
          ) : (
            /* ── FORM ĐĂNG KÝ (giữ nguyên) ── */
            <form onSubmit={handleSubmit}>
              <p>Email *</p>
              <input type="email" name="username" value={form.username} onChange={handleChange} placeholder="example@gmail.com" required />

              <p>Họ và tên *</p>
              <input type="text" name="name" value={form.name} onChange={handleChange} required />

              <p>Mật khẩu *</p>
              <input type="password" name="password" value={form.password} onChange={handleChange} required />

              <p>Nhập lại mật khẩu *</p>
              <input type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} required />

              <p>Loại tài khoản *</p>
              <div className="loai-tai-khoan">
                <label className={`loai-option ${form.loaiTaiKhoan === "tu_do" ? "active" : ""}`}>
                  <input type="radio" name="loaiTaiKhoan" value="tu_do"
                    checked={form.loaiTaiKhoan === "tu_do"} onChange={handleChange} />
                  🙋 Người học tự do
                </label>
                <label className={`loai-option ${form.loaiTaiKhoan === "sinh_vien" ? "active" : ""}`}>
                  <input type="radio" name="loaiTaiKhoan" value="sinh_vien"
                    checked={form.loaiTaiKhoan === "sinh_vien"} onChange={handleChange} />
                  🎓 Sinh viên (có MSSV)
                </label>
              </div>

              {form.loaiTaiKhoan === "sinh_vien" && (
                <>
                  <p>Mã số sinh viên *</p>
                  <input type="text" name="maSinhVien" value={form.maSinhVien}
                    onChange={handleChange} placeholder="VD: 221121521101" />
                </>
              )}

              <button type="submit" disabled={loading}>
                {loading ? "Đang gửi mã..." : "Đăng ký"}
              </button>
            </form>
          )}
        </div>

        <div className="image">
          <img src={banner} alt="banner" />
        </div>
      </div>
    </div>
  );
};

export default Register;