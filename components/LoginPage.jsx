"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const FloatingBubble = ({ size, top, left, delay, opacity }) => (
  <div
    className="absolute rounded-full border border-green-500/20 animate-pulse"
    style={{
      width: size,
      height: size,
      top,
      left,
      animationDelay: delay,
      opacity,
      background: "radial-gradient(circle at 30% 30%, rgba(37,211,102,0.06), transparent 70%)",
    }}
  />
);

const MessageBubble = ({ text, time, isOut, delay }) => (
  <div
    className={`flex ${isOut ? "justify-end" : "justify-start"} animate-fade-in`}
    style={{ animationDelay: delay }}
  >
    <div
      className={`max-w-[75%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
        isOut
          ? "bg-green-600/80 text-white rounded-br-sm"
          : "bg-white/10 text-green-100 rounded-bl-sm"
      }`}
    >
      <p>{text}</p>
      <p className={`text-[10px] mt-1 ${isOut ? "text-green-200/70" : "text-white/40"} text-right`}>
        {time} {isOut && "✓✓"}
      </p>
    </div>
  </div>
);

const StatCard = ({ icon, label, value }) => (
  <div className="flex items-center gap-3 bg-white/5 border border-green-500/10 rounded-xl px-4 py-3">
    <span className="text-xl">{icon}</span>
    <div>
      <p className="text-green-300 font-bold text-sm leading-none">{value}</p>
      <p className="text-white/40 text-[11px] mt-0.5">{label}</p>
    </div>
  </div>
);

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/user-dashboard';
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setError("");

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      // Server returned 401 / 400 / 500 etc.
      setError(data.message || "Invalid email or password.");
      setLoading(false);
      return;
    }

    // Store access token (use httpOnly cookie in production via backend)
    localStorage.setItem("access_token", data.access_token);
    document.cookie = `access_token=${data.access_token}; path=/; max-age=${7 * 24 * 60 * 60}`;

    // Optionally store user info
    if (data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
    }

    console.log("Login successful:", data);
    // Redirect to the intended page or dashboard
    router.push(redirectTo);

  } catch (err) {
    setError("Something went wrong. Please try again.");
    setLoading(false);
  }
};
  const messages = [
    { text: "Hey! Your order #4521 has been shipped 📦", time: "09:41", isOut: true },
    { text: "Great! When will it arrive?", time: "09:42", isOut: false },
    { text: "Expected delivery by tomorrow 🚀", time: "09:42", isOut: true },
    { text: "Track here: track.io/4521", time: "09:43", isOut: true },
    { text: "Thanks! You're the best 🙌", time: "09:44", isOut: false },
  ];

  return (
    <div className="min-h-screen w-full flex bg-[#0a0f0d] font-sans overflow-hidden" suppressHydrationWarning>

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 overflow-hidden bg-[#0d1410]">

        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-green-500/5 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-green-400/5 blur-3xl" />
          <FloatingBubble size="180px" top="10%" left="60%" delay="0s" opacity={0.4} />
          <FloatingBubble size="120px" top="60%" left="5%" delay="1s" opacity={0.3} />
          <FloatingBubble size="60px" top="80%" left="70%" delay="0.5s" opacity={0.5} />
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-green-500 flex items-center justify-center shadow-lg shadow-green-500/30">
            <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.533 5.858L0 24l6.335-1.524A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 01-5.032-1.388l-.36-.214-3.733.898.938-3.64-.234-.374A9.786 9.786 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182c5.43 0 9.818 4.388 9.818 9.818 0 5.43-4.388 9.818-9.818 9.818z"/>
            </svg>
          </div>
          <div>
            <p className="text-white font-semibold text-sm tracking-wide">MetaConnect</p>
            <p className="text-green-500/60 text-[10px] tracking-widest uppercase">WhatsApp Business</p>
          </div>
        </div>

        {/* Main content */}
        <div className="relative z-10 flex flex-col gap-8">
          <div>
            <h1 className="text-4xl font-bold text-white leading-tight tracking-tight">
              Connect. Message.<br />
              <span className="text-green-400">Convert.</span>
            </h1>
            <p className="text-white/40 text-sm mt-3 leading-relaxed max-w-xs">
              Manage all your WhatsApp Business conversations in one powerful platform. Automate, broadcast, and grow.
            </p>
          </div>

          {/* Mock phone chat UI */}
          <div className="relative">
            <div className="bg-[#0e1a15] border border-green-500/10 rounded-2xl overflow-hidden w-72 shadow-2xl shadow-black/50">
              {/* Chat header */}
              <div className="bg-green-700/30 border-b border-green-500/10 px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center text-xs">🛍️</div>
                <div>
                  <p className="text-white text-xs font-medium">MyStore Support</p>
                  <p className="text-green-400/60 text-[10px]">● Online</p>
                </div>
                <div className="ml-auto flex gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                </div>
              </div>
              {/* Messages */}
              <div className="px-3 py-3 flex flex-col gap-2 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIvPjwvc3ZnPg==')]">
                {messages.map((msg, i) => (
                  <MessageBubble key={i} {...msg} delay={`${i * 0.15}s`} />
                ))}
              </div>
              {/* Input bar */}
              <div className="bg-[#0e1a15] border-t border-green-500/10 px-3 py-2 flex items-center gap-2">
                <div className="flex-1 bg-white/5 rounded-full px-3 py-1.5 text-[11px] text-white/20">Type a message...</div>
                <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="white" className="w-3.5 h-3.5 translate-x-0.5">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                  </svg>
                </div>
              </div>
            </div>

            {/* Floating badge */}
            <div className="absolute -top-3 -right-4 bg-green-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg shadow-green-500/40 animate-bounce">
              Live ✓
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 max-w-xs">
            <StatCard icon="💬" label="Messages sent" value="2.4M+" />
            <StatCard icon="⚡" label="Avg response" value="< 2 min" />
            <StatCard icon="🤖" label="Automations" value="500+" />
            <StatCard icon="📈" label="Open rate" value="98%" />
          </div>
        </div>

        {/* Bottom trust badge */}
        <div className="relative z-10 flex items-center gap-2 text-white/25 text-xs">
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-green-500/50">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
          </svg>
          Meta Business Partner · End-to-end encrypted · GDPR compliant
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[#0a0f0d] relative">

        {/* Subtle bg glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-green-500/3 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-sm">

          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-green-500 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="white" className="w-4 h-4">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.533 5.858L0 24l6.335-1.524A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 01-5.032-1.388l-.36-.214-3.733.898.938-3.64-.234-.374A9.786 9.786 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182c5.43 0 9.818 4.388 9.818 9.818 0 5.43-4.388 9.818-9.818 9.818z"/>
              </svg>
            </div>
            <span className="text-white font-semibold text-sm">MetaConnect</span>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white tracking-tight">Welcome back</h2>
            <p className="text-white/40 text-sm mt-1">Sign in to your dashboard</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-white/50 text-xs font-medium tracking-wide uppercase">Email</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
                    <path strokeLinecap="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"/>
                  </svg>
                </div>
                <input
                  type="email"
                  key="login-email-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  autoComplete="email"
                  className="w-full bg-white/5 border border-white/10 text-white placeholder-white/20 text-sm rounded-xl pl-10 pr-4 py-3 outline-none focus:border-green-500/50 focus:bg-white/8 transition-all duration-200"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-white/50 text-xs font-medium tracking-wide uppercase">Password</label>
                <a href="#" className="text-green-400/70 text-xs hover:text-green-400 transition-colors">Forgot?</a>
              </div>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
                    <path strokeLinecap="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"/>
                  </svg>
                </div>
                <input
                  type={showPass ? "text" : "password"}
                  key="login-password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/10 text-white placeholder-white/20 text-sm rounded-xl pl-10 pr-12 py-3 outline-none focus:border-green-500/50 focus:bg-white/8 transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors"
                >
                  {showPass ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
                      <path strokeLinecap="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
                      <path strokeLinecap="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/>
                      <path strokeLinecap="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded border border-white/20 bg-white/5 flex items-center justify-center cursor-pointer hover:border-green-500/50 transition-colors">
                <div className="w-2 h-2 rounded-sm bg-green-500 opacity-0 hover:opacity-100 transition-opacity" />
              </div>
              <span className="text-white/35 text-xs">Keep me signed in</span>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-green-500 hover:bg-green-400 active:scale-[0.98] disabled:opacity-70 text-white font-semibold text-sm py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-green-500/25 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"/>
                  </svg>
                </>
              )}
            </button>
          </form>{error && (
  <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
    {error}
  </p>
)}

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-white/8" />
            <span className="text-white/20 text-xs">or</span>
            <div className="flex-1 h-px bg-white/8" />
          </div>

          {/* Meta SSO */}
          <button className="w-full flex items-center justify-center gap-2.5 border border-white/10 bg-white/4 hover:bg-white/8 text-white/70 hover:text-white text-sm py-3 rounded-xl transition-all duration-200">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-blue-400">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
            Continue with Meta
          </button>

          {/* Sign up link */}
          <p className="text-center text-white/25 text-xs mt-6">
            New to MetaConnect?{" "}
            <a href="#" className="text-green-400/80 hover:text-green-400 transition-colors font-medium">
              Create an account
            </a>
          </p>

          {/* Trust indicators */}
          <div className="flex items-center justify-center gap-4 mt-8 pt-6 border-t border-white/5">
            <div className="flex items-center gap-1.5 text-white/20 text-[10px]">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 text-green-500/40">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
              </svg>
              SSL Secured
            </div>
            <div className="flex items-center gap-1.5 text-white/20 text-[10px]">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 text-green-500/40">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.533 5.858L0 24l6.335-1.524A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 01-5.032-1.388l-.36-.214-3.733.898.938-3.64-.234-.374A9.786 9.786 0 012.182 12C2.182 6.57 6.57 2.182 12 2.182c5.43 0 9.818 4.388 9.818 9.818 0 5.43-4.388 9.818-9.818 9.818z"/>
              </svg>
              Meta Verified
            </div>
            <div className="flex items-center gap-1.5 text-white/20 text-[10px]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3 text-green-500/40">
                <path strokeLinecap="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/>
              </svg>
              GDPR Ready
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}