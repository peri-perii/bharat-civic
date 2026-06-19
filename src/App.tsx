/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import LandingView from "./components/LandingView";
import DashboardView from "./components/DashboardView";
import MapView from "./components/MapView";
import AboutView from "./components/AboutView";
import ReportIssueModal from "./components/ReportIssueModal";
import { Issue, IssueStatus } from "./types";
import { AlertCircle, Plus, Info, CheckCircle2 } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("landing");
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssueForMap, setSelectedIssueForMap] = useState<Issue | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Fetch reported issues from SQLite server on mount
  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    setIsLoading(true);
    setErrorText(null);
    try {
      const response = await fetch("/api/issues?limit=100");
      if (!response.ok) {
        throw new Error("Unable to contact the Bharat Civic AI backend.");
      }
      const data = await response.json();
      // FastAPI returns { issues: [...], total, page, limit }
      const issueList = Array.isArray(data) ? data : (data.issues || []);
      const enrichedData = issueList.map((item: any) => ({
        ...item,
        hasUpvoted: false,
      }));
      setIssues(enrichedData);
    } catch (err: any) {
      console.error(err);
      setErrorText("Backend offline. Ensure FastAPI server is running on port 8000.");
    } finally {
      setIsLoading(false);
    }
  };

  // Status updates (Pending -> In Progress -> Resolved)
  const handleUpdateIssueStatus = async (id: string, nextStatus: IssueStatus) => {
    try {
      const response = await fetch(`/api/issues/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });

      if (!response.ok) {
        throw new Error("Failure updating status.");
      }

      const updated = await response.json();
      setIssues(prev => prev.map(issue => issue.id === id ? { ...issue, status: updated.status } : issue));
    } catch (err: any) {
      alert("Error: " + err.message);
    }
  };

  // Upvoting is client-side only (optimistic UI) — Firestore schema does not track votes
  const handleUpvoteIssue = (id: string) => {
    setIssues(prev => prev.map(issue => {
      if (issue.id !== id) return issue;
      const alreadyUpvoted = issue.hasUpvoted ?? false;
      return {
        ...issue,
        upvotes: alreadyUpvoted ? Math.max(0, (issue.upvotes || 0) - 1) : (issue.upvotes || 0) + 1,
        hasUpvoted: !alreadyUpvoted,
      };
    }));
  };

  // Reset = re-fetch latest data from Firestore (no server-side reset endpoint needed with real DB)
  const handleResetDB = async () => {
    if (!window.confirm("Refresh the dashboard with the latest data from the database?")) return;
    await fetchIssues();
  };

  // Called when a new issue starts reporting successfully from ReportIssueModal
  const handleIssueReported = (newIssue: Issue) => {
    setIssues(prev => [newIssue, ...prev]);
    // Redirect to telemetry dashboard instantly so the user views the newly created card
    setActiveTab("dashboard");
    setIsReportModalOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111111]">
      
      {/* Top Navbar Header banner */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onOpenReport={() => setIsReportModalOpen(true)} 
      />

      {/* Main app body spaces */}
      <main className="flex-grow mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Offline DB banner fallback */}
        {errorText && (
          <div className="mb-6 flex items-center justify-between rounded-xl bg-orange-50 border border-orange-100 p-4 text-sm text-orange-800 shadow-xs">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="font-semibold">{errorText}</span>
            </div>
            <button 
              onClick={fetchIssues}
              className="rounded-lg bg-orange-600 px-3.5 py-1 text-xs font-bold text-white hover:bg-orange-700 transition-colors"
            >
              Reconnect Node
            </button>
          </div>
        )}

        {/* Global Loading screen */}
        {isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center text-center space-y-4">
            <span className="h-10 w-10 border-4 border-t-[#2563EB] border-slate-200 rounded-full animate-spin"></span>
            <p className="text-xs font-semibold text-gray-500 font-mono tracking-wider uppercase">Loading administrative database layers...</p>
          </div>
        ) : (
          <div className="animate-fade-in duration-300">
            {activeTab === "landing" && (
              <LandingView 
                onOpenReport={() => setIsReportModalOpen(true)} 
                setActiveTab={setActiveTab} 
              />
            )}
            
            {activeTab === "dashboard" && (
              <DashboardView 
                issues={issues} 
                onUpdateIssueStatus={handleUpdateIssueStatus} 
                onUpvoteIssue={handleUpvoteIssue} 
                onResetDB={handleResetDB}
                setActiveTab={setActiveTab}
                setSelectedIssueForMap={setSelectedIssueForMap}
              />
            )}

            {activeTab === "map" && (
              <MapView 
                issues={issues} 
                selectedIssueForMap={selectedIssueForMap} 
              />
            )}

            {activeTab === "about" && (
              <AboutView />
            )}
          </div>
        )}
      </main>

      {/* Float lodger trigger strictly for mobile ease */}
      <div className="fixed bottom-6 right-6 z-40 md:hidden">
        <button
          onClick={() => setIsReportModalOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-lg active:scale-95 transition-transform"
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>

      {/* Sticky footer parameters */}
      <footer className="border-t border-[#E5E7EB] bg-white py-6 mt-12 text-center text-xs text-gray-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-1.5 font-sans font-bold text-[#111111]">
            <span>Bharat Civic AI</span>
            <span className="text-[10px] font-normal text-gray-400 font-mono">• Startup Hackathon MVP v1.0</span>
          </div>
          <p className="text-gray-400">Deployed securely under local state PWD authority grids.</p>
        </div>
      </footer>

      {/* Floating report modal overlay */}
      <ReportIssueModal 
        isOpen={isReportModalOpen} 
        onClose={() => setIsReportModalOpen(false)} 
        onIssueReported={handleIssueReported} 
      />

    </div>
  );
}
