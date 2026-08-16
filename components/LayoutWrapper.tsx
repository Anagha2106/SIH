"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Dna,
  Network,
  TrendingUp,
  Globe,
  HelpCircle,
  Menu,
  X,
  Bell,
  Settings,
  Waves,
  Search,
} from "lucide-react";

interface LayoutWrapperProps {
  children: React.ReactNode;
}

export default function LayoutWrapper({ children }: LayoutWrapperProps) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "New Analysis", href: "/new-analysis", icon: Dna },
    { name: "Taxonomy & Novel Taxa", href: "/taxonomy", icon: Network },
    { name: "Abundance & Biodiversity", href: "/abundance", icon: TrendingUp },
    { name: "Spatial & Temporal", href: "/spatial", icon: Globe },
  ];

  const getBreadcrumbs = () => {
    if (pathname === "/") return ["Dashboard"];
    const activeItem = navItems.find((item) => item.href === pathname);
    return activeItem ? ["Workspace", activeItem.name] : ["Workspace"];
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="min-h-screen flex bg-background text-on-background font-sans">
      {/* Overlay for mobile sidebar */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`w-[260px] fixed inset-y-0 left-0 bg-surface-container-lowest border-r border-outline-variant flex flex-col z-50 transition-transform duration-300 md:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-outline-variant">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary-container text-on-primary flex items-center justify-center shadow-sm">
              <Waves className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary leading-tight">DeepSea BioAI</h1>
              <p className="text-[9px] uppercase tracking-wider text-secondary font-semibold">eDNA Research Platform</p>
            </div>
          </div>
          <button className="md:hidden p-1 text-secondary hover:text-primary" onClick={() => setIsMobileOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 ${
                  isActive
                    ? "text-primary font-bold border-l-4 border-primary bg-secondary-container/30"
                    : "text-secondary hover:text-primary hover:bg-surface-container"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-secondary"}`} />
                <span className="text-sm font-medium">{item.name}</span>
              </Link>
            );
          })}

          <div className="pt-4 border-t border-outline-variant/50">
            <Link
              href="#"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-container transition-all duration-150"
            >
              <HelpCircle className="w-5 h-5 text-secondary" />
              <span className="text-sm font-medium">Help / How It Works</span>
            </Link>
          </div>
        </nav>

        {/* System Status Footer */}
        <div className="p-4 border-t border-outline-variant">
          <div className="flex items-center p-3 rounded bg-surface-container-low border border-outline-variant">
            <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse" />
            <span className="text-xs font-mono text-secondary">System Online</span>
          </div>
        </div>
      </aside>

      {/* Main Viewport Container */}
      <div className="flex-1 md:ml-[260px] flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-16 border-b border-outline-variant bg-surface flex items-center justify-between px-6 sticky top-0 z-30 shadow-sm">
          {/* Left: Hamburger + Breadcrumbs */}
          <div className="flex items-center gap-4">
            <button
              className="md:hidden text-on-surface-variant p-2 -ml-2 rounded-full hover:bg-surface-container"
              onClick={() => setIsMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center text-sm font-medium text-secondary">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb}>
                  {idx > 0 && <span className="mx-2 text-outline-variant text-[11px]">&gt;</span>}
                  <span className={idx === breadcrumbs.length - 1 ? "text-primary font-semibold" : "text-on-surface-variant"}>
                    {crumb}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Right: Search + Notifications + Settings + Profile */}
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
              <input
                type="text"
                placeholder="Search taxa, samples..."
                className="pl-9 pr-4 py-1.5 h-9 bg-surface-container-low border border-outline-variant rounded-full text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary w-48 lg:w-64 transition-all"
              />
            </div>

            <button className="relative p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full" />
            </button>

            <button className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors">
              <Settings className="w-5 h-5" />
            </button>

            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center border border-outline-variant overflow-hidden cursor-pointer">
              <span className="text-sm font-bold text-primary">R</span>
            </div>
          </div>
        </header>

        {/* Scrollable Page Content Container */}
        <main className="flex-grow p-4 md:p-6 bg-background overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
