import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'

// ─── Icons ────────────────────────────────────────────────────
const Icon = ({ d, size = 18, stroke = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const EyeOpen = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
)
const EyeClosed = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
)
const Check = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)
const AlertCircle = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
)
const ChartBars = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
  </svg>
)

// ─── Styles ───────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body { background: #0f172a; font-family: 'DM Sans', sans-serif; }

  .auth-root {
    min-height: 100vh;
    display: flex;
    background: #0f172a;
    font-family: 'DM Sans', sans-serif;
    overflow: hidden;
  }

  /* ── Left hero panel ── */
  .auth-hero {
    flex: 0 0 44%;
    background: linear-gradient(150deg, #1e1b4b 0%, #0f172a 65%);
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 56px 60px;
    position: relative;
    overflow: hidden;
    border-right: 1px solid rgba(255,255,255,0.05);
  }

  .hero-bars {
    position: absolute;
    bottom: 0; left: 0; right: 0;
    height: 200px;
    display: flex;
    align-items: flex-end;
    gap: 10px;
    padding: 0 40px;
    opacity: 0.11;
    pointer-events: none;
  }
  .hero-bar {
    flex: 1;
    border-radius: 4px 4px 0 0;
    background: linear-gradient(to top, #6366f1, transparent);
    animation: barPulse 3s ease-in-out infinite alternate;
  }

  .hero-logo {
    display: flex;
    align-items: center;
    gap: 11px;
    margin-bottom: 56px;
    position: relative; z-index: 1;
  }
  .logo-icon {
    width: 38px; height: 38px;
    border-radius: 10px;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 4px 18px rgba(99,102,241,0.45);
  }
  .logo-text {
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    font-size: 16px;
    color: #f1f5f9;
    letter-spacing: -0.01em;
  }

  .hero-content { position: relative; z-index: 1; }
  .hero-headline {
    font-family: 'Syne', sans-serif;
    font-weight: 800;
    font-size: 36px;
    line-height: 1.15;
    color: #f1f5f9;
    letter-spacing: -0.03em;
    margin-bottom: 14px;
  }
  .hero-gradient-text {
    background: linear-gradient(90deg, #818cf8, #c084fc);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .hero-sub {
    color: #64748b;
    font-size: 14px;
    line-height: 1.75;
    max-width: 320px;
    margin-bottom: 40px;
  }
  .hero-feature {
    display: flex; align-items: center; gap: 10px;
    margin-bottom: 13px;
  }
  .hero-feature-dot {
    width: 20px; height: 20px; border-radius: 50%;
    background: rgba(99,102,241,0.12);
    border: 1px solid rgba(99,102,241,0.3);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; color: #818cf8;
  }
  .hero-feature span { color: #94a3b8; font-size: 13px; }

  /* ── Right form panel ── */
  .auth-form-panel {
    flex: 1;
    display: flex; align-items: center; justify-content: center;
    padding: 48px 40px;
    overflow-y: auto;
  }
  .auth-form-wrap { width: 100%; max-width: 420px; }

  /* ── Tab switcher ── */
  .auth-tabs {
    display: flex;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 12px;
    padding: 4px;
    margin-bottom: 32px;
  }
  .auth-tab {
    flex: 1; padding: 10px;
    border-radius: 9px;
    font-size: 13px; font-weight: 600;
    cursor: pointer; transition: all 0.22s;
    font-family: 'DM Sans', sans-serif;
    border: 1px solid transparent;
  }
  .auth-tab.active {
    background: rgba(99,102,241,0.14);
    border-color: rgba(99,102,241,0.3);
    color: #818cf8;
  }
  .auth-tab.inactive { background: transparent; color: #475569; }

  /* ── Form heading ── */
  .form-heading { text-align: center; margin-bottom: 28px; }
  .form-heading h2 {
    font-family: 'Syne', sans-serif; font-weight: 700;
    font-size: 22px; color: #f1f5f9; margin-bottom: 4px;
  }
  .form-heading p { color: '#64748b'; font-size: 13px; color: #64748b; }

  /* ── Input ── */
  .field { margin-bottom: 18px; }
  .field label {
    display: block; margin-bottom: 6px;
    font-size: 11px; font-weight: 600;
    letter-spacing: 0.09em; text-transform: uppercase;
    transition: color 0.2s;
  }
  .field label.focused { color: #818cf8; }
  .field label.idle    { color: #94a3b8; }
  .input-wrap { position: relative; }
  .input-wrap input {
    width: 100%; padding: 12px 15px;
    border-radius: 10px;
    font-size: 14px; font-family: 'DM Sans', sans-serif;
    color: #f1f5f9; outline: none;
    transition: all 0.2s;
  }
  .input-wrap input::placeholder { color: #334155; }
  .input-wrap input.has-suffix { padding-right: 46px; }
  .input-suffix {
    position: absolute; right: 14px; top: 50%;
    transform: translateY(-50%);
    color: #475569; cursor: pointer; display: flex;
  }
  .field-error {
    display: flex; align-items: center; gap: 5px;
    margin-top: 5px; font-size: 11.5px; color: #f87171;
    animation: fadeIn 0.2s ease;
  }

  /* ── Password strength ── */
  .pw-strength { margin-top: -10px; margin-bottom: 18px; }
  .pw-bars { display: flex; gap: 5px; margin-bottom: 7px; }
  .pw-bar { flex: 1; height: 3px; border-radius: 2px; transition: background 0.3s; }
  .pw-checks { display: flex; gap: 10px; flex-wrap: wrap; }
  .pw-check { display: flex; align-items: center; gap: 4px; font-size: 11px; transition: color 0.2s; }

  /* ── Role pills ── */
  .role-pills { display: flex; gap: 8px; }
  .role-pill {
    flex: 1; padding: 10px 6px;
    border-radius: 8px; font-size: 11px; font-weight: 600;
    cursor: pointer; transition: all 0.2s;
    font-family: 'DM Sans', sans-serif;
  }

  /* ── Submit button ── */
  .submit-btn {
    width: 100%; padding: 13px;
    border: none; border-radius: 10px;
    font-size: 14px; font-weight: 600;
    font-family: 'DM Sans', sans-serif;
    letter-spacing: 0.04em;
    cursor: pointer; transition: all 0.2s;
    display: flex; align-items: center; justify-content: center; gap: 9px;
  }
  .submit-btn:disabled { cursor: not-allowed; }

  /* ── Global alert ── */
  .global-error {
    display: flex; align-items: flex-start; gap: 9px;
    background: rgba(248,113,113,0.08);
    border: 1px solid rgba(248,113,113,0.25);
    border-radius: 10px; padding: 11px 14px;
    margin-bottom: 20px; color: #fca5a5; font-size: 13px;
    animation: fadeSlideUp 0.3s ease;
  }

  /* ── Demo hint ── */
  .demo-hint {
    display: flex; align-items: center; gap: 8px;
    background: rgba(99,102,241,0.07);
    border: 1px solid rgba(99,102,241,0.18);
    border-radius: 10px; padding: 10px 13px;
    margin-bottom: 22px; font-size: 12px; color: #818cf8;
  }

  /* ── Switch link ── */
  .switch-text { text-align: center; margin-top: 22px; font-size: 13px; color: #64748b; }
  .switch-link { color: #818cf8; cursor: pointer; font-weight: 600; }

  /* ── Spinner ── */
  .spinner {
    width: 16px; height: 16px;
    border: 2px solid rgba(255,255,255,0.25);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
  }

  /* ── Remember me / checkbox ── */
  .row-between { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
  .checkbox-label { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 13px; color: #64748b; }
  .custom-checkbox {
    width: 16px; height: 16px; border-radius: 4px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: all 0.2s; cursor: pointer;
  }
  .forgot-link { font-size: 13px; color: #6366f1; cursor: pointer; font-weight: 500; }

  /* ── Success screen ── */
  .success-screen {
    text-align: center; padding: 44px 0;
    animation: fadeSlideUp 0.5s ease forwards;
  }
  .success-icon {
    width: 64px; height: 64px; border-radius: 50%;
    background: linear-gradient(135deg, #10b981, #059669);
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 18px;
    box-shadow: 0 0 36px rgba(16,185,129,0.4);
  }

  /* ── Keyframes ── */
  @keyframes barPulse  { from { opacity:.4; transform:scaleY(.85) } to { opacity:1; transform:scaleY(1) } }
  @keyframes fadeSlideUp { from { opacity:0; transform:translateY(20px) } to { opacity:1; transform:translateY(0) } }
  @keyframes fadeIn    { from { opacity:0 } to { opacity:1 } }
  @keyframes spin      { to { transform:rotate(360deg) } }
  @keyframes shake     { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-6px)} 40%{transform:translateX(6px)} 60%{transform:translateX(-3px)} 80%{transform:translateX(3px)} }
  @keyframes formSlide { from { opacity:0; transform:translateX(12px) } to { opacity:1; transform:translateX(0) } }

  /* ── Responsive ── */
  @media (max-width: 768px) {
    .auth-hero { display: none; }
    .auth-form-panel { padding: 32px 20px; }
  }
`

// ─── Field component ──────────────────────────────────────────
function Field({ label, type = 'text', value, onChange, placeholder, error, suffix }) {
  const [focused, setFocused] = useState(false)
  return (
    <div className="field">
      <label className={`field-label ${focused ? 'focused' : 'idle'}`}
        style={{ color: focused ? '#818cf8' : '#94a3b8' }}>
        {label}
      </label>
      <div className="input-wrap">
        <input
          type={type} value={value} onChange={onChange} placeholder={placeholder}
          className={suffix ? 'has-suffix' : ''}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            background: focused ? 'rgba(99,102,241,0.07)' : 'rgba(255,255,255,0.04)',
            border: `1.5px solid ${error ? '#f87171' : focused ? '#6366f1' : 'rgba(255,255,255,0.09)'}`,
          }}
        />
        {suffix && <div className="input-suffix">{suffix}</div>}
      </div>
      {error && (
        <div className="field-error">
          <AlertCircle />{error}
        </div>
      )}
    </div>
  )
}

// ─── Password strength ────────────────────────────────────────
function PwStrength({ pw }) {
  const checks = [
    { label: '8+ chars',  ok: pw.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(pw) },
    { label: 'Number',    ok: /\d/.test(pw) },
    { label: 'Symbol',    ok: /[^a-zA-Z0-9]/.test(pw) },
  ]
  const score = checks.filter(c => c.ok).length
  const COLORS = ['#f87171', '#fb923c', '#facc15', '#34d399']
  if (!pw) return null
  return (
    <div className="pw-strength" style={{ animation: 'fadeIn 0.3s ease' }}>
      <div className="pw-bars">
        {[0,1,2,3].map(i => (
          <div key={i} className="pw-bar"
            style={{ background: i < score ? COLORS[score-1] : 'rgba(255,255,255,0.09)' }}/>
        ))}
      </div>
      <div className="pw-checks">
        {checks.map(c => (
          <span key={c.label} className="pw-check"
            style={{ color: c.ok ? '#34d399' : '#475569' }}>
            {c.ok && <Check size={11} />}{c.label}
          </span>
        ))}
      </div>
    </div>
  )
}

// ─── Login form ───────────────────────────────────────────────
function LoginForm({ onSwitch }) {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const from      = location.state?.from?.pathname || '/dashboard'

  const [email, setEmail]       = useState('')
  const [pw, setPw]             = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [remember, setRemember] = useState(false)
  const [errors, setErrors]     = useState({})
  const [apiErr, setApiErr]     = useState('')
  const [loading, setLoading]   = useState(false)
  const [shake, setShake]       = useState(false)

  const validate = () => {
    const e = {}
    if (!email)                        e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email'
    if (!pw)                           e.pw = 'Password is required'
    return e
  }

  const handleSubmit = async () => {
    const e = validate()
    if (Object.keys(e).length) {
      setErrors(e); setShake(true); setTimeout(() => setShake(false), 500); return
    }
    setLoading(true); setApiErr('')
    try {
      await login(email, pw, remember)
      navigate(from, { replace: true })
    } catch (err) {
      setApiErr(err.message)
      setShake(true); setTimeout(() => setShake(false), 500)
    } finally { setLoading(false) }
  }

  const handleKey = (e) => { if (e.key === 'Enter') handleSubmit() }

  return (
    <div style={{ animation: 'formSlide 0.35s ease forwards' }}>
      <div className="form-heading">
        <h2>Welcome back</h2>
        <p>Sign in to your dashboard</p>
      </div>

      <div className="demo-hint">
        <AlertCircle size={14} />
        Demo — <strong>admin@salesforecast.io</strong> / <strong>Demo@1234</strong>
      </div>

      {apiErr && (
        <div className="global-error">
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          {apiErr}
        </div>
      )}

      <div style={{ animation: shake ? 'shake 0.4s ease' : 'none' }} onKeyDown={handleKey}>
        <Field label="Email" type="email" value={email}
          onChange={e => { setEmail(e.target.value); setErrors(p => ({...p, email:''})) }}
          placeholder="you@company.com" error={errors.email} />
        <Field label="Password" type={showPw ? 'text' : 'password'} value={pw}
          onChange={e => { setPw(e.target.value); setErrors(p => ({...p, pw:''})) }}
          placeholder="Your password" error={errors.pw}
          suffix={
            <span onClick={() => setShowPw(v => !v)}>
              {showPw ? <EyeClosed /> : <EyeOpen />}
            </span>
          }
        />
      </div>

      <div className="row-between">
        <label className="checkbox-label">
          <div className="custom-checkbox" onClick={() => setRemember(v => !v)}
            style={{
              border: `1.5px solid ${remember ? '#6366f1' : 'rgba(255,255,255,0.18)'}`,
              background: remember ? '#6366f1' : 'transparent',
              color: '#fff',
            }}>
            {remember && <Check size={10} />}
          </div>
          Remember me
        </label>
        <span className="forgot-link">Forgot password?</span>
      </div>

      <button className="submit-btn" onClick={handleSubmit} disabled={loading}
        style={{
          background: loading ? 'rgba(99,102,241,0.4)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
          color: '#fff',
          boxShadow: loading ? 'none' : '0 4px 22px rgba(99,102,241,0.35)',
        }}>
        {loading ? <><div className="spinner"/>Signing in…</> : 'Sign In'}
      </button>

      <p className="switch-text">
        No account yet? <span className="switch-link" onClick={onSwitch}>Create one</span>
      </p>
    </div>
  )
}

// ─── Register form ────────────────────────────────────────────
function RegisterForm({ onSwitch }) {
  const { register } = useAuth()
  const navigate = useNavigate()

  const ROLES = [
    { value: 'analyst',  label: 'Analyst' },
    { value: 'manager',  label: 'Manager' },
    { value: 'admin',    label: 'Admin' },
  ]

  const [f, setF] = useState({ name:'', email:'', pw:'', confirm:'', role:'analyst' })
  const set = (k, v) => { setF(p => ({...p, [k]:v})); setErrors(p => ({...p, [k]:''})) }

  const [showPw, setShowPw]   = useState(false)
  const [errors, setErrors]   = useState({})
  const [apiErr, setApiErr]   = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const validate = () => {
    const e = {}
    if (!f.name.trim())              e.name    = 'Full name is required'
    if (!f.email)                    e.email   = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(f.email)) e.email = 'Enter a valid email'
    if (f.pw.length < 8)             e.pw      = 'Minimum 8 characters'
    if (f.pw !== f.confirm)          e.confirm = 'Passwords do not match'
    return e
  }

  const handleSubmit = async () => {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setLoading(true); setApiErr('')
    try {
      await register(f.name, f.email, f.pw, f.role)
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1400)
    } catch (err) {
      if (err.fieldErrors) {
        setErrors({
          name:    err.fieldErrors.name    || '',
          email:   err.fieldErrors.email   || '',
          pw:      err.fieldErrors.password|| '',
          confirm: err.fieldErrors.confirm || '',
        })
      } else {
        setApiErr(err.message || 'Registration failed')
      }
    } finally { setLoading(false) }
  }

  if (success) return (
    <div className="success-screen">
      <div className="success-icon">
        <Check size={28} />
      </div>
      <h3 style={{ color:'#f1f5f9', fontSize:'20px', fontWeight:700, marginBottom:'8px' }}>
        Account Created!
      </h3>
      <p style={{ color:'#64748b', fontSize:'13px' }}>Redirecting to your dashboard…</p>
    </div>
  )

  return (
    <div style={{ animation: 'formSlide 0.35s ease forwards' }}>
      <div className="form-heading">
        <h2>Create account</h2>
        <p>Start forecasting your sales today</p>
      </div>

      {apiErr && (
        <div className="global-error">
          <AlertCircle size={15} style={{ flexShrink:0, marginTop:1 }} />{apiErr}
        </div>
      )}

      <Field label="Full Name" value={f.name}
        onChange={e => set('name', e.target.value)}
        placeholder="Jane Smith" error={errors.name} />
      <Field label="Work Email" type="email" value={f.email}
        onChange={e => set('email', e.target.value)}
        placeholder="jane@company.com" error={errors.email} />

      {/* Role selector */}
      <div className="field">
        <label style={{ display:'block', marginBottom:'7px', fontSize:'11px', fontWeight:600,
          letterSpacing:'0.09em', textTransform:'uppercase', color:'#94a3b8' }}>
          Role
        </label>
        <div className="role-pills">
          {ROLES.map(r => (
            <button key={r.value} className="role-pill" onClick={() => set('role', r.value)}
              style={{
                background: f.role===r.value ? 'rgba(99,102,241,0.14)' : 'rgba(255,255,255,0.04)',
                border: `1.5px solid ${f.role===r.value ? '#6366f1' : 'rgba(255,255,255,0.09)'}`,
                color: f.role===r.value ? '#818cf8' : '#64748b',
              }}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Password" type={showPw ? 'text' : 'password'} value={f.pw}
        onChange={e => set('pw', e.target.value)}
        placeholder="Create a strong password" error={errors.pw}
        suffix={<span onClick={() => setShowPw(v=>!v)}>{showPw ? <EyeClosed/> : <EyeOpen/>}</span>}
      />
      <PwStrength pw={f.pw} />

      <Field label="Confirm Password" type="password" value={f.confirm}
        onChange={e => set('confirm', e.target.value)}
        placeholder="Repeat your password" error={errors.confirm} />

      <button className="submit-btn" onClick={handleSubmit} disabled={loading}
        style={{
          background: loading ? 'rgba(99,102,241,0.4)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
          color: '#fff',
          boxShadow: loading ? 'none' : '0 4px 22px rgba(99,102,241,0.35)',
        }}>
        {loading ? <><div className="spinner"/>Creating account…</> : 'Create Account'}
      </button>

      <p className="switch-text">
        Already have an account? <span className="switch-link" onClick={onSwitch}>Sign in</span>
      </p>
    </div>
  )
}

// ─── Hero panel ───────────────────────────────────────────────
const HERO_BARS = [55,72,40,88,62,45,78,35,65,92,50,70,38,82,58]

function HeroPanel() {
  return (
    <div className="auth-hero">
      <div className="hero-bars">
        {HERO_BARS.map((h, i) => (
          <div key={i} className="hero-bar"
            style={{ height:`${h}%`, animationDelay:`${i*0.18}s` }}/>
        ))}
      </div>

      <div className="hero-logo">
        <div className="logo-icon"><ChartBars /></div>
        <span className="logo-text">SalesForecast</span>
      </div>

      <div className="hero-content">
        <h1 className="hero-headline">
          Predict tomorrow's<br />
          <span className="hero-gradient-text">revenue, today.</span>
        </h1>
        <p className="hero-sub">
          ML-powered forecasting with Random Forest, Gradient Boosting,
          and real-time analytics across all your sales channels.
        </p>
        {[
          'Multi-model ML training & comparison',
          'Seasonal trend analysis with promotions',
          '30-day confidence-interval forecasts',
          'Role-based access for your whole team',
        ].map(f => (
          <div key={f} className="hero-feature">
            <div className="hero-feature-dot"><Check size={11} /></div>
            <span>{f}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Main export ──────────────────────────────────────────────
export default function AuthPage() {
  const [tab, setTab] = useState('login')
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true })
  }, [isAuthenticated, navigate])

  return (
    <>
      <style>{CSS}</style>
      <div className="auth-root">
        <HeroPanel />

        <div className="auth-form-panel">
          <div className="auth-form-wrap">

            {/* Tab switcher */}
            <div className="auth-tabs">
              {['login','register'].map(t => (
                <button key={t} className={`auth-tab ${tab===t ? 'active' : 'inactive'}`}
                  onClick={() => setTab(t)}>
                  {t === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
            </div>

            {tab === 'login'
              ? <LoginForm    key="login"    onSwitch={() => setTab('register')} />
              : <RegisterForm key="register" onSwitch={() => setTab('login')} />
            }
          </div>
        </div>
      </div>
    </>
  )
}
