"use client";
import { useState } from "react";

const META_FIELDS = [
  { key: "META_WEBHOOK_VERIFY_TOKEN", label: "Webhook Verify Token", icon: "🔗", hint: "Token used to verify your webhook endpoint" },
  { key: "FACEBOOK_CLIENT_ID",        label: "Facebook Client ID",    icon: "🆔", hint: "Your Meta app's client ID" },
  { key: "FACEBOOK_CLIENT_SECRET",    label: "Facebook Client Secret",icon: "🔑", hint: "Your Meta app's client secret" },
  { key: "PHONE_NUMBER_ID",           label: "Phone Number ID",       icon: "📱", hint: "WhatsApp Business phone number ID" },
  { key: "WABA_ID",                   label: "WABA ID",               icon: "💼", hint: "WhatsApp Business Account ID" },
  { key: "ACCESS_TOKEN",              label: "Access Token",          icon: "🎟️", hint: "Meta API access token" },
  { key: "FACEBOOK_ACCESS_TOKEN",     label: "Facebook Access Token", icon: "🔐", hint: "Facebook-specific access token" },
];

function getUserFromStorage() {
  try { return JSON.parse(localStorage.getItem("user") || "{}"); } catch { return {}; }
}

function SectionCard({ title, subtitle, icon, children }) {
  return (
    <div className="bg-[#111a16] border border-white/6 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-white/6 flex items-center gap-3">
        <span className="text-lg">{icon}</span>
        <div>
          <h2 className="text-white font-semibold text-sm">{title}</h2>
          {subtitle && <p className="text-white/35 text-xs mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function InputField({ label, hint, value, onChange, type = "text", masked }) {
  const [show, setShow] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between items-center">
        <label className="text-white/50 text-xs font-medium tracking-widest uppercase">{label}</label>
        {hint && <span className="text-white/20 text-[10px]">{hint}</span>}
      </div>
      <div className="relative">
        <input
          type={masked && !show ? "password" : type}
          value={value}
          onChange={onChange}
          placeholder={`Enter ${label}`}
          className="w-full bg-white/4 border border-white/8 hover:border-white/15 focus:border-green-500/40 text-white/80 placeholder-white/15 text-sm rounded-xl px-4 py-2.5 outline-none transition-all duration-200 font-mono"
        />
        {masked && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors text-xs"
          >
            {show ? "hide" : "show"}
          </button>
        )}
      </div>
    </div>
  );
}

function Badge({ status }) {
  const map = {
    demo:     { label: "Demo",     cls: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
    active:   { label: "Active",   cls: "bg-green-500/10 text-green-400 border-green-500/20" },
    expired:  { label: "Expired",  cls: "bg-red-500/10   text-red-400   border-red-500/20"   },
  };
  const b = map[status] || map.demo;
  return (
    <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${b.cls}`}>
      {b.label}
    </span>
  );
}

export default function Settings() {
  const user = getUserFromStorage();
  const isSubscribed = user.subscription_status === "subscribed";

  // Meta config state
  const [metaConfig, setMetaConfig] = useState(
    Object.fromEntries(META_FIELDS.map((f) => [f.key, ""]))
  );
  const [metaSaved, setMetaSaved]   = useState(false);
  const [metaSaving, setMetaSaving] = useState(false);

  // Password state
  const [pwForm, setPwForm]   = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg]     = useState(null);
  const [pwSaving, setPwSaving] = useState(false);

  // Active tab
  const [tab, setTab] = useState("profile");

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleMetaSave = async () => {
  setMetaSaving(true);
  try {
    const token = localStorage.getItem("access_token");

    
    const response = await fetch("/api/setting/update_meta_Ids", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({
        user_id: user.user_id,
        email: user.email,
        ...metaConfig,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || `Request failed (${response.status})`);
    }

    setMetaSaved(true);
    setTimeout(() => setMetaSaved(false), 3000);
  } catch (error) {
    console.error("Meta config save failed:", error);
    // Optional: surface error to user via a toast/state
  } finally {
    setMetaSaving(false);
  }
};

  const handlePasswordChange = async (e) => {
  e.preventDefault();

  // Frontend validation
  if (pwForm.next !== pwForm.confirm) {
    setPwMsg({ type: "error", text: "New passwords do not match." });
    return;
  }
  if (pwForm.next.length < 6) {
    setPwMsg({ type: "error", text: "Password must be at least 6 characters." });
    return;
  }
  if (pwForm.current === pwForm.next) {
    setPwMsg({ type: "error", text: "New password must be different from current." });
    return;
  }

  setPwSaving(true);
  try {
    const token = localStorage.getItem("access_token");

    const response = await fetch("/api/setting/change_password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({
        current: pwForm.current,
        next:    pwForm.next,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      setPwMsg({ type: "error", text: result.message || "Something went wrong." });
      return;
    }

    setPwMsg({ type: "success", text: result.message });
    setPwForm({ current: "", next: "", confirm: "" });
    setTimeout(() => setPwMsg(null), 4000);

  } catch (err) {
    console.error("[change_password]", err);
    setPwMsg({ type: "error", text: "Network error. Please try again." });
  } finally {
    setPwSaving(false);
  }
};

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    document.cookie = "access_token=; path=/; max-age=0";
    window.location.href = "/login";
  };

  // ── Tabs config ───────────────────────────────────────────────────────────
  const tabs = [
    { id: "profile",  label: "Profile",      icon: "👤" },
    { id: "meta",     label: "Meta Config",  icon: "⚙️" },
    ...(isSubscribed ? [{ id: "password", label: "Password", icon: "🔒" }] : []),
  ];

  return (
    <div className="min-h-screen  text-white">
      <div className="max-w-3xl mx-auto px-4 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            <p className="text-white/30 text-sm mt-0.5">Manage your account and integrations</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-red-400/80 hover:text-red-400 hover:bg-red-500/8 border border-red-500/20 hover:border-red-500/40 text-xs font-medium px-4 py-2 rounded-xl transition-all duration-200"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-3.5 h-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"/>
            </svg>
            Logout
          </button>
        </div>

        {/* Tab nav */}
        <div className="flex gap-1 bg-white/4 border border-white/6 rounded-xl p-1 mb-6 w-fit">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all duration-200 ${
                tab === t.id
                  ? "bg-green-500/15 text-green-400 border border-green-500/25"
                  : "text-white/35 hover:text-white/60"
              }`}
            >
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── PROFILE TAB ── */}
        {tab === "profile" && (
          <SectionCard title="User Details" subtitle="Your account information" icon="👤">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-green-500/15 border border-green-500/20 flex items-center justify-center text-2xl font-bold text-green-400">
                {(user.email?.[0] || "U").toUpperCase()}
              </div>
              <div>
                <p className="text-white font-semibold">{user.email || "user@example.com"}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge status={user.subscription_status || "demo"} />
                  <span className="text-white/20 text-xs">#{user.user_id || "—"}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white/3 border border-white/6 rounded-xl px-4 py-3">
                <p className="text-white/30 text-xs mb-1">Email</p>
                <p className="text-white/80 text-sm font-mono">{user.email || "—"}</p>
              </div>
              <div className="bg-white/3 border border-white/6 rounded-xl px-4 py-3">
                <p className="text-white/30 text-xs mb-1">Subscription</p>
                <p className="text-white/80 text-sm capitalize">{user.subscription_status || "demo"}</p>
              </div>
              <div className="bg-white/3 border border-white/6 rounded-xl px-4 py-3">
                <p className="text-white/30 text-xs mb-1">User ID</p>
                <p className="text-white/80 text-sm font-mono">{user.user_id || "—"}</p>
              </div>
              <div className="bg-white/3 border border-white/6 rounded-xl px-4 py-3">
                <p className="text-white/30 text-xs mb-1">Account Type</p>
                <p className="text-white/80 text-sm">{isSubscribed ? "Premium" : "Free / Demo"}</p>
              </div>
            </div>

            {!isSubscribed && (
              <div className="mt-5 flex items-center gap-3 bg-amber-500/6 border border-amber-500/15 rounded-xl px-4 py-3">
                <span className="text-amber-400 text-lg">⚡</span>
                <div>
                  <p className="text-amber-300/90 text-xs font-medium">Upgrade to unlock all features</p>
                  <p className="text-amber-400/40 text-[11px] mt-0.5">Change password, advanced integrations & more</p>
                </div>
                <button className="ml-auto text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/25 px-3 py-1.5 rounded-lg transition-colors">
                  Upgrade
                </button>
              </div>
            )}
          </SectionCard>
        )}

        {/* ── META CONFIG TAB ── */}
        {tab === "meta" && (
          <SectionCard
            title="Meta / WhatsApp Config"
            subtitle="Connect your WhatsApp Business API credentials"
            icon="⚙️"
          >
            <div className="grid grid-cols-1 gap-4">
              {META_FIELDS.map((field) => (
                <InputField
                  key={field.key}
                  label={field.label}
                  hint={field.hint}
                  value={metaConfig[field.key]}
                  masked={["FACEBOOK_CLIENT_SECRET","ACCESS_TOKEN","FACEBOOK_ACCESS_TOKEN","META_WEBHOOK_VERIFY_TOKEN"].includes(field.key)}
                  onChange={(e) => setMetaConfig((prev) => ({ ...prev, [field.key]: e.target.value }))}
                />
              ))}
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                onClick={handleMetaSave}
                disabled={metaSaving}
                className="flex items-center gap-2 bg-green-500 hover:bg-green-400 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 shadow-lg shadow-green-500/20"
              >
                {metaSaving ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Saving...
                  </>
                ) : "Save Configuration"}
              </button>
              {metaSaved && (
                <span className="flex items-center gap-1.5 text-green-400 text-xs">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                  Saved successfully
                </span>
              )}
            </div>
          </SectionCard>
        )}

        {/* ── PASSWORD TAB (subscribed only) ── */}
        {tab === "password" && isSubscribed && (
          <SectionCard
            title="Change Password"
            subtitle="Update your login password"
            icon="🔒"
          >
            <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
              <InputField
                label="Current Password"
                value={pwForm.current}
                masked
                onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
              />
              <InputField
                label="New Password"
                value={pwForm.next}
                masked
                onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
              />
              <InputField
                label="Confirm New Password"
                value={pwForm.confirm}
                masked
                onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
              />

              {pwMsg && (
                <div className={`flex items-center gap-2 text-xs px-3 py-2.5 rounded-xl border ${
                  pwMsg.type === "error"
                    ? "bg-red-500/8 border-red-500/20 text-red-400"
                    : "bg-green-500/8 border-green-500/20 text-green-400"
                }`}>
                  {pwMsg.type === "error" ? "⚠️" : "✅"} {pwMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={pwSaving}
                className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 shadow-lg shadow-green-500/20 mt-1"
              >
                {pwSaving ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Updating...
                  </>
                ) : "Update Password"}
              </button>
            </form>
          </SectionCard>
        )}
      </div>
    </div>
  );
}