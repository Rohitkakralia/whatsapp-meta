"use client";
import { useState } from "react";

import Contact from "@/components/Contact";
import Integrations from "@/components/Integration";
import Campaign from "@/components/Campaign";
import Templates from "@/components/Templates";
import Inbox from "@/components/Inbox";
import Settings from "@/components/Settings";

// ─── Nav Config ─────────────────────────────────────────────

const TABS = [
  { id: "inbox", label: "Inbox", icon: "▣", component: Inbox },
  { id: "contacts", label: "Contacts", icon: "◎", component: Contact },
  { id: "integrations", label: "Integrations", icon: "△", component: Integrations },
  { id: "templates", label: "Templates", icon: "📄", component: Templates },
  { id: "campaign", label: "Campaign", icon: "▤", component: Campaign },
  { id: "settings", label: "Settings", icon: "⊙", component: Settings },
];

// ─── Main App ───────────────────────────────────────────────

export default function AdminPanel() {
  const [active, setActive] = useState("inbox"); // ✅ FIXED
  const [collapsed, setCollapsed] = useState(false);

  const ActiveComponent =
    TABS.find((t) => t.id === active)?.component || Inbox;

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    document.cookie = "access_token=; path=/; max-age=0";
    window.location.href = "/login";
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 overflow-hidden">
      
      {/* Sidebar */}
      <aside
        className={`flex flex-col bg-gray-800 border-r border-gray-700 transition-all duration-300 ${
          collapsed ? "w-16" : "w-56"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-700">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center font-bold">
            M
          </div>

          {!collapsed && (
            <span className="font-bold text-sm text-violet-400">
              META
            </span>
          )}

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto text-xs border px-2 rounded"
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 px-2 py-4 space-y-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded ${
                active === tab.id
                  ? "bg-gray-700 text-violet-400"
                  : "text-gray-400 hover:bg-gray-700"
              }`}
            >
              <span>{tab.icon}</span>
              {!collapsed && <span>{tab.label}</span>}
            </button>
          ))}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-gray-700 text-sm">
          {!collapsed && <p>Arjun Kumar</p>}
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1">
        
        {/* Topbar */}
        <header className="h-14 flex items-center px-6 bg-gray-800 border-b border-gray-700">
          <span className="text-gray-400 text-sm">
            admin / <span className="text-white">{active}</span>
          </span>

          <button
            onClick={handleLogout}
            className="ml-auto px-3 py-1 bg-gray-700 rounded"
          >
            Logout
          </button>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-6">
          {/* ✅ SAFE RENDER */}
          {ActiveComponent && <ActiveComponent />}
        </main>
      </div>
    </div>
  );
}