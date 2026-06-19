/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenReport: () => void;
}

export default function Navbar({ activeTab, setActiveTab, onOpenReport }: NavbarProps) {
  const navItems = [
    { id: "landing", label: "Features" },
    { id: "dashboard", label: "Dashboard" },
    { id: "map", label: "Map" },
    { id: "about", label: "About" },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-[#F3F4F6] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Mockup Logo Branding */}
        <div 
          onClick={() => setActiveTab("landing")}
          className="flex cursor-pointer items-center space-x-3 transition-opacity hover:opacity-90"
        >
          {/* Custom vector shield branding matching the mockup shape */}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm shadow-blue-200">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M12 8v8" />
              <path d="M8 12h8" />
            </svg>
          </div>
          <div>
            <span className="font-sans text-xl font-extrabold tracking-tight text-[#111111]">
              Bharat Civic AI
            </span>
          </div>
        </div>

        {/* Mid-navigation links - minimalist styled without heavy noise icons */}
        <div className="hidden md:flex items-center space-x-8">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`text-sm font-semibold transition-colors duration-200 ${
                  isActive
                    ? "text-[#2563EB]"
                    : "text-[#4B5563] hover:text-[#111111]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Right CTA pill button exactly styled like the mockup */}
        <div className="flex items-center">
          <button
            onClick={onOpenReport}
            className="rounded-full bg-[#2563EB] px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-100 hover:bg-blue-700 hover:shadow-lg transition-all active:scale-[0.98]"
          >
            Report Issue
          </button>
        </div>

      </div>
    </nav>
  );
}
