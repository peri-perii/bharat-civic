/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Shield, Rocket, Terminal, Database, Sparkles, BrainCircuit, 
  HelpCircle, Eye, ArrowUpRight, Github, Landmark, Cpu, ArrowRight
} from "lucide-react";

export default function AboutView() {
  const [showFutureModal, setShowFutureModal] = useState(false);

  const keyTechComponents = [
    {
      title: "Google Gemini 3.5 Flash",
      desc: "Analyzes raw citizen photos server-side on-demand to identify infrastructure failure types, generate regulatory language, and score confidence.",
      icon: BrainCircuit,
      badge: "Vision Engine"
    },
    {
      title: "Automatic Smart Dispatcher",
      desc: "Applies heuristic authority mappings (e.g. Potholes directed to PWD, garbage dumped to Municipal Corp) immediately upon visual identification.",
      icon: Cpu,
      badge: "Precision Router"
    },
    {
      title: "Interactive OpenStreetMap Map",
      desc: "Leaflet.js container displaying colored severities coordinates to help on-the-field municipal deployment crews locate repairs securely.",
      icon: Eye,
      badge: "Spatio-temporal Plot"
    },
    {
      title: "JSON Schema Guardrails",
      desc: "Ensures the Google GenAI payload conforms exactly to strict TypeScript interface requirements for flawless dashboard pipeline presentation.",
      icon: Terminal,
      badge: "Serialization"
    }
  ];

  const stepsTimeline = [
    { step: "01", label: "Upload Image", text: "Citizen uploads a geo-tagged street-level photo from browser or camera capture." },
    { step: "02", label: "Gemini Vision", text: "AI extracts defect details, categorizes risk, and assigns severity instantly under 2 seconds." },
    { step: "03", label: "Complaint Letter Drafted", text: "Generates professional public services compliant letters to officers." },
    { step: "04", label: "Officer Dispatch", text: "Auto-routes to the local target ward officer dashboard for real-time status updates." }
  ];

  return (
    <div className="space-y-10">

      {/* Hero Header bar */}
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB] ring-4 ring-blue-50/50">
          Tackling India's Civic Maintenance Obstacles
        </span>
        <h1 className="font-sans text-3xl font-extrabold text-[#111111] tracking-tight leading-tight">
          Pioneering Democratic Public Accountability with Gemini Vision
        </h1>
        <p className="text-sm text-[#6B7280]">
          Bharat Civic AI bridges the communication gulf between local corporate Municipal wards and on-the-go travelers. No complex bureaucratic complaint portals, simply capturing state repairs to fix roads immediately.
        </p>
      </div>

      {/* Visual Workflow diagrams */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-sm">
        <h3 className="font-sans text-sm font-bold text-[#111111] uppercase tracking-wider mb-6 text-center">
          Automated Remediation Loop
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
          {stepsTimeline.map((item, idx) => (
            <div key={idx} className="relative bg-slate-50 border border-slate-100 p-4.5 rounded-xl space-y-3">
              <span className="font-mono text-3xl font-black text-blue-200 block">{item.step}</span>
              <h4 className="font-sans text-sm font-bold text-[#111111]">{item.label}</h4>
              <p className="text-xs text-gray-500 leading-relaxed">{item.text}</p>
              {idx < 3 && (
                <div className="hidden md:block absolute top-1/2 -right-2 transform -translate-y-1/2 z-10 bg-white p-1 rounded-full border border-slate-100">
                  <ArrowRight className="h-4.5 w-4.5 text-blue-500" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Strategic Technical Cards Grid */}
      <div className="space-y-4">
        <h3 className="font-sans text-base font-bold text-[#111111]">Core Engine Components</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {keyTechComponents.map((tech, idx) => {
            const Icon = tech.icon;
            return (
              <div key={idx} className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex gap-4 shadow-xs">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-[#2563EB]">
                  <Icon className="h-5.5 w-5.5" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-sans text-sm font-bold text-[#111111]">{tech.title}</h4>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-gray-500 uppercase tracking-widest">{tech.badge}</span>
                  </div>
                  <p className="text-xs text-[#6B7280] leading-relaxed">{tech.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Extra Hackathon WOW Factor Section - Future Scope Trigger */}
      <div className="rounded-2xl bg-slate-900 text-white p-8 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Subtle background glow */}
        <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-blue-500/20 blur-3xl" />
        
        <div className="space-y-3 relative z-10 max-w-xl">
          <div className="flex items-center space-x-2">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-blue-500/20 text-blue-400">
              <Rocket className="h-3.5 w-3.5" />
            </span>
            <span className="text-[10px] font-bold text-blue-400 font-mono tracking-widest uppercase">
              HACKATHON FUTURE SCOPE & EXPANSION
            </span>
          </div>

          <h3 className="font-sans text-xl font-bold tracking-tight">
            Connecting National GIS data structures and WhatsApp Integrations
          </h3>

          <p className="text-xs text-gray-300 leading-relaxed">
            Discover how Bharat Civic AI plans to incorporate decentralized citizen incentivization, automatic SMS status updates, and predictive maintenance protocols across major metro stations.
          </p>
        </div>

        <button
          onClick={() => setShowFutureModal(true)}
          className="relative z-10 shrink-0 flex items-center space-x-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-600 px-5 py-3 text-xs font-bold text-white transition-all shadow-lg active:translate-y-0.5"
        >
          <span>Explore Future Scope Roadmap</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Future Scope Modal Dialog Overlay */}
      {showFutureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden border border-[#E5E7EB]">
            
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
              <div className="flex items-center space-x-2">
                <Rocket className="h-5 w-5 text-[#2563EB]" />
                <h2 className="font-sans text-base font-bold text-[#111111]">Strategic Innovation Pipeline</h2>
              </div>
              <button 
                onClick={() => setShowFutureModal(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 space-y-1">
                  <span className="text-[10px] font-bold text-[#2563EB] uppercase font-mono">Phase 1: WhatsApp Bot Support</span>
                  <p className="text-xs text-[#111111] font-semibold">Easy photo reporting via chat conversations</p>
                  <p className="text-[11px] text-[#6B7280]">Citizens can immediately send any defect photo directly to a verified Bharat Civic WhatsApp business account. AI instantly processes inside the chat context.</p>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 space-y-1">
                  <span className="text-[10px] font-bold text-amber-600 uppercase font-mono">Phase 2: Decentralized Upvoting</span>
                  <p className="text-xs text-[#111111] font-semibold">Incentivized community moderation mechanisms</p>
                  <p className="text-[11px] text-[#6B7280]">Locals can upvote and corroborate other neighbors' complaints. Issues with high community votes are instantly bumped on the municipal PWD dashboard queue.</p>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 space-y-1">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase font-mono">Phase 3: Automated PDF dispatch system</span>
                  <p className="text-xs text-[#111111] font-semibold">Legally binding, printable public filings</p>
                  <p className="text-[11px] text-[#6B7280]">A printable PDF complaint letter complete with GPS metadata timestamps, Google Vision confidence proofs, and legal department address headers can be downloaded instantly by citizens.</p>
                </div>
              </div>

              <div className="border-t border-[#E5E7EB] pt-4 flex justify-end">
                <button
                  onClick={() => setShowFutureModal(false)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Close Roadmap
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
