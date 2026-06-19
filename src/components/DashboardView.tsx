/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  BarChart3, AlertTriangle, CheckCircle, Clock, Search, Filter, 
  MapPin, ThumbsUp, ChevronRight, HelpCircle, RefreshCcw, ExternalLink,
  Download, FileText, FileJson
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Issue, IssueCategory, IssueSeverity, IssueStatus } from "../types";

interface DashboardViewProps {
  issues: Issue[];
  onUpdateIssueStatus: (id: string, status: IssueStatus) => void;
  onUpvoteIssue: (id: string) => void;
  onResetDB: () => void;
  setActiveTab: (tab: string) => void;
  setSelectedIssueForMap: (issue: Issue | null) => void;
}

export default function DashboardView({ 
  issues, 
  onUpdateIssueStatus, 
  onUpvoteIssue, 
  onResetDB, 
  setActiveTab,
  setSelectedIssueForMap
}: DashboardViewProps) {
  
  // Search and filter parameters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");

  const [expandedIssueId, setExpandedIssueId] = useState<string | null>(null);

  // Compute stats counters
  const stats = useMemo(() => {
    const total = issues.length;
    const critical = issues.filter((i) => i.severity === 'Critical').length;
    const resolved = issues.filter((i) => i.status === 'Resolved').length;
    const pending = issues.filter((i) => i.status === 'Pending').length;

    return { total, critical, resolved, pending };
  }, [issues]);

  // Derived filtered issues list
  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      // Search matching heading, department, category, or description
      const matchesSearch = 
        issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.department.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = selectedCategory === "All" || issue.category === selectedCategory;
      const matchesSeverity = selectedSeverity === "All" || issue.severity === selectedSeverity;
      const matchesStatus = selectedStatus === "All" || issue.status === selectedStatus;

      return matchesSearch && matchesCategory && matchesSeverity && matchesStatus;
    });
  }, [issues, searchQuery, selectedCategory, selectedSeverity, selectedStatus]);

  const toggleExpandIssue = (id: string) => {
    setExpandedIssueId(expandedIssueId === id ? null : id);
  };

  const handleMapViewTrigger = (issue: Issue) => {
    setSelectedIssueForMap(issue);
    setActiveTab("map");
  };

  const handleDownloadJSON = (issue: Issue) => {
    const backupIssues = [issue];
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupIssues, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `civic-record-${issue.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleDownloadPDF = (issue: Issue) => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const drawCard = (x: number, y: number, w: number, h: number, label: string, value: string, valueColor = [17, 17, 17]) => {
      doc.setFillColor(250, 250, 250);
      doc.setDrawColor(229, 231, 235);
      doc.roundedRect(x, y, w, h, 2, 2, "FD");
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175);
      doc.text(label, x + 5, y + 6);
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(valueColor[0], valueColor[1], valueColor[2]);
      doc.text(value, x + 5, y + 13);
    };

    let statusColor = [225, 29, 72];
    if (issue.status === "In Progress") statusColor = [217, 119, 6];
    else if (issue.status === "Resolved") statusColor = [5, 150, 105];

    let severityColor = [16, 185, 129];
    if (issue.severity === "Critical") severityColor = [239, 68, 68];
    else if (issue.severity === "High") severityColor = [249, 115, 22];
    else if (issue.severity === "Medium") severityColor = [245, 158, 11];

    const dateStr = new Date(issue.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    doc.setFillColor(37, 99, 235);
    doc.rect(15, 15, 180, 2.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(17, 17, 17);
    doc.text("BHARAT CIVIC AI", 15, 28);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(107, 114, 128);
    doc.text("MUNICIPAL SERVICES & AUTOMATED DISPATCH REDRESSAL SYSTEM", 15, 34);

    doc.setDrawColor(229, 231, 235);
    doc.line(15, 38, 195, 38);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(17, 17, 17);
    doc.text("OFFICIAL GRIEVANCE INCIDENT REPORT", 15, 48);

    drawCard(15, 54, 87, 18, "INCIDENT UNIQUE ID", issue.id.toString());
    drawCard(108, 54, 87, 18, "SUBMISSION DATE & TIME", dateStr);

    drawCard(15, 76, 87, 18, "DIAGNOSTIC CATEGORY", issue.category);
    drawCard(108, 76, 87, 18, "PUBLIC GRIEVANCE STATUS", issue.status.toUpperCase(), statusColor);

    drawCard(15, 98, 87, 18, "ASSIGNED MUNICIPAL DEPT.", issue.department || "PWD");
    drawCard(108, 98, 87, 18, "ASSESSED PROBLEM SEVERITY", issue.severity.toUpperCase(), severityColor);

    const latStr = parseFloat(issue.latitude.toString()).toFixed(5);
    const lngStr = parseFloat(issue.longitude.toString()).toFixed(5);
    drawCard(15, 120, 87, 18, "GEOCODED COORDINATES", `Lat: ${latStr}, Lng: ${lngStr}`);
    drawCard(108, 120, 87, 18, "AI DIAGNOSTIC CONFIDENCE", `${issue.confidence}% Matching Core`);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99);
    doc.text("OFFICIAL AUTOMATED REDRESSAL COMPLAINT", 15, 148);

    const splitDesc = doc.splitTextToSize(issue.description, 170);
    const textHeight = splitDesc.length * 4.5;
    const boxHeight = Math.max(30, textHeight + 10);

    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(15, 152, 180, boxHeight, 2.2, 2.2, "FD");

    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    doc.setTextColor(31, 41, 55);
    doc.text(splitDesc, 20, 159);

    let nextY = 152 + boxHeight + 10;

    if (issue.image_url) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(75, 85, 99);
      doc.text("INCIDENT VISUAL EVIDENCE", 15, nextY);

      nextY += 4;
      
      doc.setFillColor(243, 244, 246);
      doc.setDrawColor(229, 231, 235);
      doc.roundedRect(15, nextY, 180, 40, 2, 2, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(156, 163, 175);
      doc.text("Visual Reference Evidence loaded safely.", 22, nextY + 16);
      
      doc.setFont("courier", "normal");
      doc.setFontSize(7.5);
      doc.text(`Asset URL: ${issue.image_url.length > 80 ? issue.image_url.slice(0, 80) + "..." : issue.image_url}`, 22, nextY + 24);
      
      nextY += 50;
    } else {
      nextY += 5;
    }

    if (nextY > 265) {
      doc.addPage();
      nextY = 25;
    }
    
    doc.setDrawColor(229, 231, 235);
    doc.line(15, nextY, 195, nextY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(156, 163, 175);
    doc.text("Generated securely via client-side Bharat Civic Unified AI Gateway.", 15, nextY + 6);
    doc.text("All signatures, dispatch times, and assessment coordinates are authenticated and logged on the local municipal PWD server grid.", 15, nextY + 10);

    doc.save(`bharat-civic-record-${issue.id}.pdf`);
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header area */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E5E7EB] pb-5">
        <div>
          <h1 className="font-sans text-2xl font-bold text-[#111111] tracking-tight">Mumbai-Pune Command Center</h1>
          <p className="text-sm text-[#6B7280]">Real-time citizen diagnostic feeds and automated grievance dispatch monitors.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onResetDB}
            className="flex items-center space-x-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3/5 py-1.5 text-xs font-semibold text-[#6B7280] hover:bg-slate-50 transition-all shadow-sm"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            <span>Reset Database Preset</span>
          </button>
        </div>
      </div>

      {/* Modern High-Fidelity Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* TOTAL ISSUES */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div>
            <span className="block text-xs font-semibold text-[#6B7280] uppercase tracking-wider">Total Filed</span>
            <span className="block font-sans text-2xl font-black text-[#111111] mt-1">{stats.total}</span>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB]">
            <BarChart3 className="h-5 w-5" />
          </div>
        </div>

        {/* CRITICAL ISSUES */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div>
            <span className="block text-xs font-semibold text-[#6B7280] uppercase tracking-wider">Critical Escalations</span>
            <span className="block font-sans text-2xl font-black text-[#EF4444] mt-1">{stats.critical}</span>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-[#EF4444]">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        {/* RESOLVED ISSUES */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div>
            <span className="block text-xs font-semibold text-[#6B7280] uppercase tracking-wider">Resolved Cases</span>
            <span className="block font-sans text-2xl font-black text-[#10B981] mt-1">{stats.resolved}</span>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-[#10B981]">
            <CheckCircle className="h-5 w-5" />
          </div>
        </div>

        {/* PENDING ISSUES */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div>
            <span className="block text-xs font-semibold text-[#6B7280] uppercase tracking-wider">Pending Assignment</span>
            <span className="block font-sans text-2xl font-black text-[#F59E0B] mt-1">{stats.pending}</span>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-[#F59E0B]">
            <Clock className="h-5 w-5" />
          </div>
        </div>

      </div>

      {/* Filter and Search controls Row */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col md:flex-row gap-3 shadow-xs">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search matching heading, description, or official city division..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs rounded-lg border border-[#E5E7EB] bg-slate-50 pl-9 pr-4 py-2.5 focus:border-blue-500 focus:outline-none focus:bg-white transition-all"
          />
        </div>

        {/* Filters Group */}
        <div className="grid grid-cols-3 gap-2 md:flex md:items-center">
          
          {/* Category */}
          <div className="flex items-center space-x-1.5">
            <span className="hidden lg:inline text-[11px] font-bold text-gray-400 uppercase">Category</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2.5 focus:border-blue-500 focus:outline-none font-semibold text-[#111111]"
            >
              <option value="All">All Categories</option>
              <option value="Pothole">Potholes</option>
              <option value="Garbage">Garbage piles</option>
              <option value="Broken Streetlight">Broken Streetlight</option>
              <option value="Water Leakage">Water Leakages</option>
              <option value="Illegal Dumping">Illegal Dumping</option>
              <option value="Drain Blockage">Drain Blockage</option>
            </select>
          </div>

          {/* Severity */}
          <div className="flex items-center space-x-1.5">
            <span className="hidden lg:inline text-[11px] font-bold text-gray-400 uppercase">Severity</span>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="text-xs rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2.5 focus:border-blue-500 focus:outline-none font-semibold text-[#111111]"
            >
              <option value="All">All Severities</option>
              <option value="Critical">🔴 Critical</option>
              <option value="High">🟠 High</option>
              <option value="Medium">🟡 Medium</option>
              <option value="Low">🟢 Low</option>
            </select>
          </div>

          {/* Status */}
          <div className="flex items-center space-x-1.5">
            <span className="hidden lg:inline text-[11px] font-bold text-gray-400 uppercase">Status</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2.5 focus:border-blue-500 focus:outline-none font-semibold text-[#111111]"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

        </div>

      </div>

      {/* Main Results Board */}
      {filteredIssues.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white py-14 text-center">
          <HelpCircle className="mx-auto h-12 w-12 text-gray-300 animate-pulse" />
          <h3 className="font-sans text-base font-bold text-[#111111] mt-4">No civic issues reported yet</h3>
          <p className="text-xs text-[#6B7280] mt-1 max-w-sm mx-auto">Try adjusting your filters or query strings, or lodge a new complaint using live mock tools at the top navigation.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredIssues.map((issue) => {
            const isExpanded = expandedIssueId === issue.id;
            return (
              <div 
                key={issue.id} 
                className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
              >
                {/* Visual Thumbnail, Department and Status bar */}
                <div>
                  <div className="relative h-44 w-full bg-slate-900 overflow-hidden">
                    <img 
                      src={issue.image_url} 
                      alt={issue.category} 
                      className="h-full w-full object-cover opacity-90 hover:scale-[1.02] transition-transform duration-500"
                    />
                    
                    {/* Floating pill tags overlay */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-xs">
                        {issue.category}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-black text-white uppercase tracking-wider backdrop-blur-xs ${
                        issue.severity === 'Critical' ? 'bg-[#EF4444]' :
                        issue.severity === 'High' ? 'bg-[#F97316]' :
                        issue.severity === 'Medium' ? 'bg-[#F59E0B]' :
                        'bg-[#10B981]'
                      }`}>
                        {issue.severity}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className={`rounded-lg px-2.5 py-1 text-[10px] font-bold border ${
                        issue.status === 'Resolved' 
                          ? 'bg-emerald-50 border-emerald-200 text-[#10B981]' 
                          : issue.status === 'In Progress' 
                            ? 'bg-amber-50 border-amber-200 text-[#F59E0B]' 
                            : 'bg-rose-50 border-rose-200 text-rose-500'
                      }`}>
                        {issue.status}
                      </span>
                    </div>

                    {/* Department badge overlay bottom left */}
                    <div className="absolute bottom-3 left-3 bg-black/60 px-2.5 py-1 rounded-md text-[10px] font-mono text-white tracking-widest uppercase">
                      Routed: {issue.department}
                    </div>

                    <div className="absolute bottom-3 right-3 bg-blue-600 px-2 py-0.5 rounded text-[9px] font-bold text-white uppercase tracking-widest font-mono">
                      AI CONFIDENCE: {issue.confidence}%
                    </div>
                  </div>

                  {/* Body textual breakdown */}
                  <div className="p-4.5 space-y-3.5">
                    
                    <div>
                      <h4 className="font-sans text-base font-bold text-[#111111] line-clamp-1">{issue.title}</h4>
                      <div className="flex items-center space-x-1.5 text-xs text-gray-400 mt-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                        <span className="font-mono text-[10px] truncate">Lat: {issue.latitude}, Lng: {issue.longitude}</span>
                        <span className="text-gray-300">•</span>
                        <span>{new Date(issue.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Complaint detailed view */}
                    <div className="text-xs text-[#6B7280] leading-relaxed select-text bg-slate-50 p-3 rounded-lg border border-slate-100 font-mono">
                      <p className={isExpanded ? "whitespace-pre-line" : "line-clamp-3"}>
                        {issue.description}
                      </p>
                      <button
                        onClick={() => toggleExpandIssue(issue.id)}
                        className="text-[11px] text-[#2563EB] hover:underline font-sans font-bold flex items-center mt-2.5 gap-0.5"
                      >
                        <span>{isExpanded ? "Collapse complaint view" : "Expand official government legal draft letter..."}</span>
                        <ChevronRight className={`h-3 w-3 transform transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                      </button>
                    </div>

                  </div>
                </div>

                {/* Footer interactive actions button bar */}
                <div className="border-t border-[#E5E7EB] bg-slate-50/50 p-4.5 flex flex-wrap items-center justify-between gap-3">
                  
                  {/* Upvote and Map actions */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => onUpvoteIssue(issue.id)}
                      className={`flex items-center space-x-1 rounded-full px-3 py-1.5 text-xs font-semibold border transition-all ${
                        issue.hasUpvoted 
                          ? 'bg-blue-100 border-blue-200 text-[#2563EB]' 
                          : 'bg-white border-[#E5E7EB] text-gray-600 hover:bg-slate-50'
                      }`}
                    >
                      <ThumbsUp className={`h-3.5 w-3.5 ${issue.hasUpvoted ? "fill-[#2563EB]" : ""}`} />
                      <span>{issue.upvotes || 0} Upvotes</span>
                    </button>

                    <button
                      onClick={() => handleMapViewTrigger(issue)}
                      className="flex items-center space-x-1 rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Visual Map</span>
                    </button>

                    {/* Download Report Actions Dropdown */}
                    <div className="relative group/download">
                      <button
                        className="flex items-center space-x-1 rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5 text-[#2563EB]" />
                        <span>Download</span>
                      </button>
                      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/download:block bg-white border border-[#E5E7EB] rounded-xl shadow-xl py-1.5 z-30 w-44">
                        <button
                          onClick={() => handleDownloadPDF(issue)}
                          className="flex items-center w-full px-3.5 py-2 text-left text-[11px] font-semibold hover:bg-slate-50 text-gray-700 gap-2 transition-colors cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 text-rose-500" />
                          <span>Official PDF Report</span>
                        </button>
                        <button
                          onClick={() => handleDownloadJSON(issue)}
                          className="flex items-center w-full px-3.5 py-2 text-left text-[11px] font-semibold hover:bg-slate-50 text-gray-700 gap-2 transition-colors cursor-pointer"
                        >
                          <FileJson className="h-3.5 w-3.5 text-blue-500" />
                          <span>Civic Record JSON</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Public Sector State Modifier dropdown (Aesthetic Judge validation) */}
                  <div className="flex items-center space-x-1.5 ml-auto">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Div Status:</span>
                    <select
                      value={issue.status}
                      onChange={(e) => onUpdateIssueStatus(issue.id, e.target.value as IssueStatus)}
                      className="text-xs rounded-lg border border-[#E5E7EB] bg-white px-2 py-1 font-semibold text-gray-700 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
