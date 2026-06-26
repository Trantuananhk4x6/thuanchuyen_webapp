"use client";
import { useEffect, useState } from "react";
import { signIn, getProviders } from "next-auth/react";
import dynamic from "next/dynamic";

const ThreeBackground = dynamic(() => import("@/components/ThreeBackground"), { ssr: false });

type Tab = "otp" | "password" | "register-customer" | "register-driver";
type OtpStep = "email" | "code";

const TAB_LABELS: Record<Tab, string> = {
  "otp":               "📧 OTP Email",
  "password":          "🔑 Mật khẩu",
  "register-customer": "👤 Đặt xe",
  "register-driver":   "🚗 Tài xế",
};

const LAST_TAB_KEY = "td_last_tab";

export default function LoginPage() {
  const [tab,     setTab]     = useState<Tab>("otp");
  const [otpStep, setOtpStep] = useState<OtpStep>("email");
  const [email,   setEmail]   = useState("");
  const [otp,     setOtp]     = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [msg,      setMsg]      = useState<{ ok: boolean; text: string } | null>(null);
  const [hasGoogle, setHasGoogle] = useState(false);

  // Restore last used tab from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(LAST_TAB_KEY) as Tab | null;
    if (saved && saved in TAB_LABELS) setTab(saved);
    getProviders().then((p) => setHasGoogle(!!p?.google));
  }, []);

  const switchTab = (t: Tab) => {
    setTab(t);
    setMsg(null);
    setOtpStep("email");
    localStorage.setItem(LAST_TAB_KEY, t);
  };

  const isDriver = tab === "register-driver";
  const goHome = () => { window.location.href = "/"; };
  const reset  = () => { setMsg(null); setOtp(""); };

  // ── OTP: send ───────────────────────────────────────────────────────────────
  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setMsg(null);
    try {
      const res  = await fetch("/api/v1/auth/email-otp/request", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Không gửi được OTP");
      setOtpStep("code");
      setMsg({ ok: true, text: `Mã 6 chữ số đã gửi tới ${email}` });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    finally { setLoading(false); }
  };

  // ── OTP: verify ─────────────────────────────────────────────────────────────
  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setMsg(null);
    const res = await signIn("email-otp", { email, otp, redirect: false });
    setLoading(false);
    if (res?.error) setMsg({ ok: false, text: res.error });
    else goHome();
  };

  // ── Password login ───────────────────────────────────────────────────────────
  const loginPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setMsg(null);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) setMsg({ ok: false, text: res.error === "CredentialsSignin" ? "Email hoặc mật khẩu không đúng" : res.error });
    else goHome();
  };

  // ── Register (customer or driver) ───────────────────────────────────────────
  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setMsg(null);
    const role = isDriver ? "DRIVER" : "CUSTOMER";
    try {
      const res  = await fetch("/api/v1/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, fullName, role }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message);
      await signIn("credentials", { email, password, redirect: false });
      goHome();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
    finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: "100vh", position: "relative",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px 16px", overflow: "hidden",
    }}>
      <ThreeBackground />

      {/* Ambient glows */}
      <div style={{ position:"absolute",top:"8%",left:"3%",width:500,height:500,borderRadius:"50%",
        background:"radial-gradient(circle,rgba(99,102,241,.12) 0%,transparent 70%)",
        animation:"pulse 5s ease-in-out infinite",pointerEvents:"none",zIndex:1 }} />
      <div style={{ position:"absolute",bottom:"8%",right:"3%",width:600,height:600,borderRadius:"50%",
        background:"radial-gradient(circle,rgba(6,182,212,.09) 0%,transparent 70%)",
        animation:"pulse 6s ease-in-out infinite reverse",pointerEvents:"none",zIndex:1 }} />

      {/* ── Hero panel (desktop) ─────────────────────────────────── */}
      <div className="login-hero" style={{
        flex:1, maxWidth:500, marginRight:48, zIndex:10,
        display:"none", flexDirection:"column",
      }}>
        <div style={{
          display:"inline-flex",alignItems:"center",gap:8,
          background:"rgba(99,102,241,.15)",border:"1px solid rgba(99,102,241,.3)",
          borderRadius:999,padding:"5px 14px",marginBottom:20,width:"fit-content",
        }}>
          <span style={{width:7,height:7,borderRadius:"50%",background:"#22d3ee",display:"inline-block",boxShadow:"0 0 8px #22d3ee"}}/>
          <span style={{color:"#94a3b8",fontSize:13}}>Nền tảng ghép xe thế hệ mới</span>
        </div>
        <h1 style={{fontSize:"clamp(32px,4vw,50px)",fontWeight:800,lineHeight:1.1,color:"#f8fafc",marginBottom:16}}>
          Thuận Đường{" "}
          <span style={{background:"linear-gradient(90deg,#6366f1,#22d3ee)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
            AI Routing
          </span>
        </h1>
        <p style={{color:"#94a3b8",fontSize:15,lineHeight:1.7,marginBottom:32}}>
          Hệ thống ghép nhiều khách vào 1 cuốc, tối ưu lộ trình bằng AI.
          Tài xế tăng thu nhập, khách giảm chi phí.
        </p>
        {[
          {icon:"🗺️",title:"AI tối ưu lộ trình",desc:"Thuật toán TSP ghép hành khách tốt nhất"},
          {icon:"⚡",title:"Real-time tracking",desc:"Theo dõi xe và vị trí trực tiếp"},
          {icon:"💰",title:"Thanh toán an toàn",desc:"VNPay · MoMo · Ví điện tử"},
          {icon:"🔔",title:"Thông báo tức thì",desc:"Email & Zalo khi có chuyến mới"},
        ].map((f)=>(
          <div key={f.title} style={{display:"flex",gap:14,alignItems:"flex-start",marginBottom:18}}>
            <div style={{width:40,height:40,borderRadius:10,flexShrink:0,
              background:"rgba(99,102,241,.2)",border:"1px solid rgba(99,102,241,.3)",
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>{f.icon}</div>
            <div>
              <div style={{color:"#e2e8f0",fontWeight:600,marginBottom:2}}>{f.title}</div>
              <div style={{color:"#64748b",fontSize:13}}>{f.desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Login card ───────────────────────────────────────────── */}
      <div style={{
        width:"100%",maxWidth:420,zIndex:10,position:"relative",
        background:"rgba(15,23,42,.85)",backdropFilter:"blur(24px)",
        border:"1px solid rgba(99,102,241,.25)",borderRadius:20,
        padding:"32px 28px",
        boxShadow:"0 0 0 1px rgba(99,102,241,.1),0 20px 60px rgba(0,0,0,.5),0 0 80px rgba(99,102,241,.06)",
      }}>
        {/* Top neon line */}
        <div style={{position:"absolute",top:0,left:"20%",right:"20%",height:2,
          background:"linear-gradient(90deg,transparent,#6366f1,#22d3ee,transparent)",
          borderRadius:"0 0 4px 4px"}}/>

        {/* Header */}
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:38,marginBottom:8,filter:"drop-shadow(0 0 12px rgba(99,102,241,.8))",
            animation:"floatIcon 3s ease-in-out infinite"}}>🚌</div>
          <h2 style={{fontSize:20,fontWeight:700,color:"#f1f5f9",marginBottom:3}}>Thuận Đường</h2>
          <p style={{color:"#475569",fontSize:12}}>Đăng nhập để tiếp tục</p>
        </div>

        {/* Google */}
        {hasGoogle && (
          <>
            <button
              onClick={() => { localStorage.setItem(LAST_TAB_KEY, tab); signIn("google",{callbackUrl:"/"}); }}
              disabled={loading}
              style={{
                width:"100%",padding:"11px 16px",
                border:"1px solid rgba(255,255,255,.1)",borderRadius:10,
                background:"rgba(255,255,255,.05)",cursor:"pointer",
                display:"flex",alignItems:"center",justifyContent:"center",
                gap:10,fontSize:14,fontWeight:500,color:"#e2e8f0",transition:"all .2s",
              }}
              onMouseEnter={(e)=>{e.currentTarget.style.background="rgba(255,255,255,.1)";e.currentTarget.style.borderColor="rgba(99,102,241,.4)";}}
              onMouseLeave={(e)=>{e.currentTarget.style.background="rgba(255,255,255,.05)";e.currentTarget.style.borderColor="rgba(255,255,255,.1)";}}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Tiếp tục với Google
            </button>
            <div style={{display:"flex",alignItems:"center",gap:12,margin:"14px 0",color:"#1e293b",fontSize:12}}>
              <div style={{flex:1,height:1,background:"rgba(255,255,255,.06)"}}/>
              <span style={{color:"#334155"}}>hoặc</span>
              <div style={{flex:1,height:1,background:"rgba(255,255,255,.06)"}}/>
            </div>
          </>
        )}

        {/* Tabs - 2 rows */}
        <div style={{marginBottom:18}}>
          {/* Row 1: đăng nhập */}
          <div style={{fontSize:10,fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>
            Đăng nhập
          </div>
          <div style={{display:"flex",gap:4,background:"rgba(0,0,0,.3)",borderRadius:10,padding:4,marginBottom:10}}>
            {(["otp","password"] as Tab[]).map((t)=>(
              <TabBtn key={t} active={tab===t} onClick={()=>switchTab(t)}>{TAB_LABELS[t]}</TabBtn>
            ))}
          </div>
          {/* Row 2: đăng ký */}
          <div style={{fontSize:10,fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:1,marginBottom:6}}>
            Đăng ký tài khoản mới
          </div>
          <div style={{display:"flex",gap:4,background:"rgba(0,0,0,.3)",borderRadius:10,padding:4}}>
            <TabBtn active={tab==="register-customer"} onClick={()=>switchTab("register-customer")} color="#22d3ee">
              👤 Đặt xe (Khách)
            </TabBtn>
            <TabBtn active={tab==="register-driver"} onClick={()=>switchTab("register-driver")} color="#f472b6">
              🚗 Chạy xe (Tài xế)
            </TabBtn>
          </div>
        </div>

        {/* Alert */}
        {msg && (
          <div style={{
            padding:"10px 14px",borderRadius:8,fontSize:13,marginBottom:14,
            background:msg.ok?"rgba(34,197,94,.1)":"rgba(239,68,68,.1)",
            border:`1px solid ${msg.ok?"rgba(34,197,94,.3)":"rgba(239,68,68,.3)"}`,
            color:msg.ok?"#4ade80":"#f87171",
          }}>
            {msg.ok?"✅":"⚠️"} {msg.text}
          </div>
        )}

        {/* ── Tab content ─────────────────────────────── */}

        {/* OTP - email input */}
        {tab==="otp" && otpStep==="email" && (
          <form onSubmit={sendOtp} style={{display:"flex",flexDirection:"column",gap:12}}>
            <NeonInput type="email" placeholder="your@email.com" value={email} onChange={setEmail} label="Địa chỉ Email" autoFocus />
            <NeonBtn loading={loading} label="Gửi mã OTP →"/>
          </form>
        )}

        {/* OTP - code input */}
        {tab==="otp" && otpStep==="code" && (
          <form onSubmit={verifyOtp} style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{textAlign:"center",padding:"10px",borderRadius:8,
              background:"rgba(6,182,212,.08)",border:"1px solid rgba(6,182,212,.2)",
              color:"#67e8f9",fontSize:13}}>
              📬 Mã đã gửi tới <strong>{email}</strong>
            </div>
            <NeonInput
              type="text" placeholder="• • • • • •" value={otp}
              onChange={(v)=>setOtp(v.replace(/\D/g,""))}
              label="Mã OTP (6 chữ số)" maxLength={6} autoFocus
              style={{fontSize:28,letterSpacing:14,textAlign:"center",fontWeight:700}}
            />
            <NeonBtn loading={loading} label="Xác nhận đăng nhập" disabled={otp.length<6}/>
            <button type="button" onClick={()=>{setOtpStep("email");reset();}}
              style={{background:"none",border:"none",color:"#475569",cursor:"pointer",fontSize:12,paddingTop:4}}>
              ← Đổi email / Gửi lại
            </button>
          </form>
        )}

        {/* Password login */}
        {tab==="password" && (
          <form onSubmit={loginPassword} style={{display:"flex",flexDirection:"column",gap:12}}>
            <NeonInput type="email" placeholder="your@email.com" value={email} onChange={setEmail} label="Email"/>
            <NeonInput type="password" placeholder="••••••••" value={password} onChange={setPassword} label="Mật khẩu"/>
            <NeonBtn loading={loading} label="Đăng nhập"/>
          </form>
        )}

        {/* Register - customer or driver */}
        {(tab==="register-customer"||tab==="register-driver") && (
          <form onSubmit={register} style={{display:"flex",flexDirection:"column",gap:12}}>
            {/* Role banner */}
            <div style={{
              display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:10,
              background:isDriver?"rgba(244,114,182,.1)":"rgba(34,211,238,.1)",
              border:`1px solid ${isDriver?"rgba(244,114,182,.3)":"rgba(34,211,238,.3)"}`,
            }}>
              <span style={{fontSize:22}}>{isDriver?"🚗":"👤"}</span>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:isDriver?"#f472b6":"#22d3ee"}}>
                  {isDriver?"Đăng ký Tài xế":"Đăng ký Khách hàng"}
                </div>
                <div style={{fontSize:11,color:"#64748b"}}>
                  {isDriver
                    ? "Kiếm thu nhập · Chạy tuyến cố định · Ví an toàn"
                    : "Đặt chuyến · Theo dõi xe · Thanh toán tiện lợi"}
                </div>
              </div>
            </div>

            <NeonInput type="text" placeholder="Nguyễn Văn A" value={fullName} onChange={setFullName} label="Họ và tên"/>
            <NeonInput type="email" placeholder="your@email.com" value={email} onChange={setEmail} label="Email"/>
            <NeonInput type="password" placeholder="Tối thiểu 8 ký tự" value={password} onChange={setPassword} label="Mật khẩu"/>
            <NeonBtn loading={loading} label={isDriver?"Đăng ký làm Tài xế 🚗":"Đăng ký đặt xe 👤"} color={isDriver?"#f472b6":undefined}/>
            {isDriver && (
              <p style={{fontSize:11,color:"#475569",textAlign:"center",lineHeight:1.5}}>
                Sau đăng ký, hoàn thành <strong style={{color:"#94a3b8"}}>KYC</strong> để bắt đầu nhận chuyến.
              </p>
            )}
          </form>
        )}

        <p style={{textAlign:"center",marginTop:18,fontSize:12}}>
          <a href="/guide" style={{color:"#4f46e5",textDecoration:"none"}}>📖 Xem hướng dẫn sử dụng</a>
        </p>
      </div>

      <style>{`
        @keyframes pulse    { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.05);opacity:.7} }
        @keyframes floatIcon{ 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @media(min-width:900px){ .login-hero{display:flex!important} }
      `}</style>
    </div>
  );
}

/* ── Reusable components ──────────────────────────────────────────────────── */
function TabBtn({ active, onClick, children, color }: {
  active:boolean; onClick:()=>void; children:React.ReactNode; color?:string;
}) {
  const c = color ?? "#6366f1";
  return (
    <button onClick={onClick} type="button" style={{
      flex:1,padding:"8px 4px",border:"none",cursor:"pointer",borderRadius:8,
      fontSize:11,fontWeight:600,transition:"all .2s",
      background: active ? `linear-gradient(135deg,${c}cc,${c}99)` : "transparent",
      color: active?"#fff":"#4b5563",
      boxShadow: active ? `0 0 16px ${c}55` : "none",
    }}>
      {children}
    </button>
  );
}

function NeonInput({ type, placeholder, value, onChange, label, autoFocus, maxLength, style: extra }:{
  type:string; placeholder:string; value:string;
  onChange:(v:string)=>void; label:string;
  autoFocus?:boolean; maxLength?:number; style?:React.CSSProperties;
}) {
  return (
    <div>
      <label style={{display:"block",color:"#64748b",fontSize:11,fontWeight:600,marginBottom:5,textTransform:"uppercase",letterSpacing:.5}}>
        {label}
      </label>
      <input
        type={type} placeholder={placeholder} value={value} required
        onChange={(e)=>onChange(e.target.value)}
        autoFocus={autoFocus} maxLength={maxLength}
        style={{
          width:"100%",padding:"11px 14px",
          background:"rgba(255,255,255,.04)",
          border:"1px solid rgba(99,102,241,.25)",
          borderRadius:10,color:"#f1f5f9",fontSize:14,outline:"none",
          transition:"all .2s",boxSizing:"border-box",...extra,
        }}
        onFocus={(e)=>{e.target.style.borderColor="#6366f1";e.target.style.boxShadow="0 0 0 3px rgba(99,102,241,.15)";}}
        onBlur={(e)=>{e.target.style.borderColor="rgba(99,102,241,.25)";e.target.style.boxShadow="none";}}
      />
    </div>
  );
}

function NeonBtn({ loading, label, disabled, color }:{
  loading:boolean; label:string; disabled?:boolean; color?:string;
}) {
  const c = color??"#6366f1";
  return (
    <button type="submit" disabled={loading||disabled} style={{
      width:"100%",padding:"12px",
      background:`linear-gradient(135deg,${c}ee,${c}99)`,
      border:"none",borderRadius:10,color:"#fff",fontSize:15,fontWeight:600,
      cursor:loading||disabled?"not-allowed":"pointer",
      opacity:disabled?.5:1,transition:"all .2s",
      boxShadow:`0 0 20px ${c}55`,marginTop:4,
    }}
      onMouseEnter={(e)=>{if(!loading&&!disabled)e.currentTarget.style.boxShadow=`0 0 30px ${c}88`;}}
      onMouseLeave={(e)=>{e.currentTarget.style.boxShadow=`0 0 20px ${c}55`;}}
    >
      {loading?(
        <span style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <span style={{width:16,height:16,border:"2px solid rgba(255,255,255,.3)",borderTopColor:"#fff",
            borderRadius:"50%",display:"inline-block",animation:"spin .7s linear infinite"}}/>
          Đang xử lý...
        </span>
      ):label}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </button>
  );
}
