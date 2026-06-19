/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  ArrowRight, Camera, Cpu, Sparkles, MapPin, ShieldCheck, 
  CheckCircle2, Check, AlertTriangle, Users, Clock, Globe
} from "lucide-react";

interface LandingViewProps {
  onOpenReport: () => void;
  setActiveTab: (tab: string) => void;
}

export default function LandingView({ onOpenReport, setActiveTab }: LandingViewProps) {
  return (
    <div className="space-y-16 py-4">

      {/* Hero Banner Grid Layout reproducing the uploaded mockup exactly */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left Side: Editorial Typography Content */}
        <div className="lg:col-span-7 space-y-8 text-left">
          <div className="inline-flex items-center space-x-2 rounded-full bg-[#EFF6FF] px-3.5 py-1 text-xs font-bold text-[#2563EB]">
            <span>PRODUCTION-READY AI PLATFORM</span>
          </div>

          <h1 className="font-sans text-5xl sm:text-6xl md:text-[64px] font-black tracking-tight text-[#111111] leading-[1.08] select-none">
            Report Civic<br />Problems In<br />Seconds.
          </h1>

          <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-xl">
            Upload a photo. AI identifies the issue, generates the official complaint, and routes it to the correct department automatically.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={onOpenReport}
              className="flex items-center justify-center space-x-2 rounded-xl bg-[#111111] hover:bg-black px-8 py-4 font-bold text-white shadow-lg shadow-gray-200 transition-all active:translate-y-0.5"
            >
              <span>Report Now</span>
            </button>
            
            <button
              onClick={() => setActiveTab("dashboard")}
              className="flex items-center justify-center space-x-2 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 px-8 py-4 font-bold text-[#111111] transition-all"
            >
              <span>View Dashboard</span>
            </button>
          </div>
        </div>

        {/* Right Side: Bento Visual Mockup Representation from the upload */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Main AI Analysis Result Card */}
          <div className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 font-mono uppercase tracking-wider">AI Analysis Result</span>
              <span className="rounded-full bg-[#EF4444] px-2.5 py-1 text-[10px] font-black text-white uppercase tracking-wider">
                CRITICAL
              </span>
            </div>

            {/* Thumbnail Row */}
            <div className="flex items-center gap-4 p-3 bg-slate-50 border border-slate-100 rounded-2xl">
              <div className="h-16 w-16 bg-slate-200 rounded-xl flex items-center justify-center shrink-0 border border-slate-300 relative overflow-hidden">
                {/* Subtle visual grid placeholder inside image */}
                <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:8px_8px]"></div>
                <span className="text-[9px] font-bold text-gray-400 font-mono select-none uppercase">IMAGE_PREVIEW</span>
              </div>
              <div className="space-y-1">
                <h4 className="font-sans text-sm font-bold text-[#111111]">Major Pothole Detected</h4>
                <p className="text-[11px] text-[#6B7280] leading-snug">
                  Detected on Mahatma Gandhi Rd, Sector 4. Risk of vehicle damage high.
                </p>
              </div>
            </div>

            {/* Metrics block */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4.5">
                <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CATEGORY</span>
                <span className="block font-sans text-sm font-bold text-[#111111] mt-1">Road Damage</span>
              </div>

              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4.5">
                <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">CONFIDENCE</span>
                <span className="block font-sans text-sm font-bold text-[#10B981] mt-1">98.4%</span>
              </div>
            </div>

            {/* Routing Indicator Banner */}
            <div className="flex items-center justify-between bg-[#EFF6FF] border border-blue-100 rounded-2xl p-4 text-[#2563EB] text-xs font-semibold">
              <span>Routing to: Public Works Dept (PWD)</span>
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white shadow-xs">
                <Check className="h-3 w-3 stroke-[3]" />
              </div>
            </div>
          </div>

          {/* Bottom Side-by-Side Bento Grid Block from mockup */}
          <div className="grid grid-cols-2 gap-4">
            
            {/* Bento Card 1 */}
            <div className="bg-white border border-[#E5E7EB] rounded-3xl p-5 space-y-4 shadow-sm text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-sans text-xs font-bold text-[#111111]">Civic Heatmap</h4>
                <p className="text-[10px] text-gray-400 mt-1 leading-normal">
                  Live tracking of issues across the city.
                </p>
              </div>
            </div>

            {/* Bento Card 2 */}
            <div className="bg-white border border-[#E5E7EB] rounded-3xl p-5 space-y-4 shadow-sm text-left">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#10B981]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-sans text-xs font-bold text-[#111111]">Direct Routing</h4>
                <p className="text-[10px] text-gray-400 mt-1 leading-normal">
                  Automated department assignments.
                </p>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Production Dark Status bar exactly replicating the bottom of the mockup */}
      <div className="w-full bg-[#111111] dark:bg-black rounded-3xl px-8 py-6.5 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="grid grid-cols-3 gap-8 md:gap-14 w-full md:w-auto">
          
          <div className="text-left space-y-1 border-r border-[#222222] pr-6 last:border-none">
            <span className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none">
              TOTAL ISSUES REPORTED
            </span>
            <span className="block text-2xl font-black text-white font-sans tracking-tight">
              14,292
            </span>
          </div>

          <div className="text-left space-y-1 border-r border-[#222222] pr-6 last:border-none">
            <span className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none">
              RESOLVED THIS MONTH
            </span>
            <span className="block text-2xl font-black text-white font-sans tracking-tight">
              864
            </span>
          </div>

          <div className="text-left space-y-1">
            <span className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none">
              AVG. RESPONSE TIME
            </span>
            <span className="block text-2xl font-black text-white font-sans tracking-tight">
              14.2h
            </span>
          </div>

        </div>

        {/* Live System Operational Indicator */}
        <div className="flex items-center space-x-2 bg-[#1B1B1B] border border-[#262626] rounded-full px-4.5 py-1.5 text-xs font-semibold text-[#10B981] shadow-inner shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]"></span>
          </span>
          <span>AI Systems Operational</span>
        </div>
      </div>

    </div>
  );
}
