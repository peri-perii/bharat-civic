/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from "react";
import { Issue } from "../types";
import { MapPin, Info, Users, ExternalLink, Calendar, AlertTriangle } from "lucide-react";

interface MapViewProps {
  issues: Issue[];
  selectedIssueForMap: Issue | null;
}

export default function MapView({ issues, selectedIssueForMap }: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [mapLoaded, setMapLoaded] = useState<boolean>(false);

  // If there's a selected issue sent from the dashboard, focus on it
  useEffect(() => {
    if (selectedIssueForMap) {
      setSelectedIssue(selectedIssueForMap);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([selectedIssueForMap.latitude, selectedIssueForMap.longitude], 13);
      }
    } else if (issues.length > 0 && !selectedIssue) {
      setSelectedIssue(issues[0]);
    }
  }, [selectedIssueForMap, issues]);

  useEffect(() => {
    // Check if Leaflet is globally available
    const L = (window as any).L;
    if (!L || !mapContainerRef.current) {
      console.warn("Leaflet library not loaded globally yet. Retrying in background.");
      return;
    }

    // Initialize map if not already present
    if (!mapInstanceRef.current) {
      // Default viewpoint center centered in India (approx Bangalore / Central hubs)
      const initialLat = selectedIssueForMap?.latitude || 12.9716;
      const initialLng = selectedIssueForMap?.longitude || 77.5946;
      const initialZoom = selectedIssueForMap ? 13 : 5;

      try {
        mapInstanceRef.current = L.map(mapContainerRef.current, {
          zoomControl: true,
          attributionControl: false
        }).setView([initialLat, initialLng], initialZoom);

        // Warm monochrome premium map style from CartoDB or default OpenStreetMap
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          maxZoom: 19
        }).addTo(mapInstanceRef.current);

        setMapLoaded(true);
      } catch (err) {
        console.error("Leaflet mount failed: ", err);
      }
    }

    return () => {
      // We keep the map view alive or cleanup if unmounted
    };
  }, []);

  // Sync markers count & details when issues change
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapInstanceRef.current || !mapLoaded) return;

    // Clear previous markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    // Map severities to pin badge hex colors
    const getColor = (issue: Issue) => {
      if (issue.status === 'Resolved') return '#10B981'; // Green
      if (issue.severity === 'Critical') return '#EF4444'; // Red
      if (issue.severity === 'High') return '#F97316'; // Orange
      if (issue.severity === 'Medium') return '#F59E0B'; // Yellow
      return '#3B82F6'; // Blue / Low
    };

    issues.forEach((issue) => {
      const pinColor = getColor(issue);
      
      // Make high quality visual HTML icon pins for leafmap
      const customHtmlIcon = L.divIcon({
        html: `
          <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            background: ${pinColor};
            border: 3px solid #FFFFFF;
            border-radius: 50%;
            box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            color: #ffffff;
            cursor: pointer;
            transition: transform 0.2s;
          ">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-map-pin"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.74a1.095 1.095 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          </div>
        `,
        className: 'custom-leaflet-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 32]
      });

      const marker = L.marker([issue.latitude, issue.longitude], { icon: customHtmlIcon })
        .addTo(mapInstanceRef.current);

      marker.on('click', () => {
        setSelectedIssue(issue);
        mapInstanceRef.current.setView([issue.latitude, issue.longitude], 13);
      });

      markersRef.current.push(marker);
    });

  }, [issues, mapLoaded]);

  return (
    <div className="space-y-4">
      
      {/* Top Banner header details */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-[#E5E7EB] pb-4 gap-2">
        <div>
          <h2 className="font-sans text-xl font-bold text-[#111111] tracking-tight">Interactive Civic Heatmap</h2>
          <p className="text-xs text-[#6B7280]">Live GPS telemetry coordinates plotted via OpenStreetMap telemetry anchors.</p>
        </div>
        <div className="flex items-center space-x-1.5 text-xs text-gray-500 font-semibold bg-white border border-[#E5E7EB] px-3 py-1.5 rounded-lg shadow-sm">
          <span className="flex h-2 w-2 rounded-full bg-[#EF4444]" />
          <span>🔴 Critical</span>
          <span className="flex h-2 w-2 rounded-full bg-[#F97316] ml-1.5" />
          <span>🟠 High</span>
          <span className="flex h-2 w-2 rounded-full bg-[#F59E0B] ml-1.5" />
          <span>🟡 Medium</span>
          <span className="flex h-2 w-2 rounded-full bg-[#10B981] ml-1.5" />
          <span>🟢 Resolved</span>
        </div>
      </div>

      {/* Main Split Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 h-[580px]">
        
        {/* Left Hand: Interactive Map Container */}
        <div className="lg:col-span-2 rounded-2xl border border-[#E5E7EB] overflow-hidden bg-[#FAFAFA] relative shadow-sm h-full flex flex-col justify-between">
          <div 
            ref={mapContainerRef} 
            className="w-full grow h-full z-10" 
            style={{ minHeight: '100%' }}
          />
          
          {/* Render an absolute loader state as fallback for slow tile fetching */}
          {!mapLoaded && (
            <div className="absolute inset-0 bg-slate-50 flex flex-col items-center justify-center p-6 text-center z-20">
              <span className="h-10 w-10 border-4 border-t-[#2563EB] border-slate-200 rounded-full animate-spin"></span>
              <p className="text-xs font-bold text-gray-700 mt-4">Initializing OpenStreetMap Engine Layers...</p>
              <p className="text-[10px] text-gray-400 mt-1">If map remains empty, verify internet network or bypass blocker extensions</p>
            </div>
          )}
        </div>

        {/* Right Hand Sidebar: Clicked issue card breakdown */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4.5 overflow-y-auto h-full space-y-4 shadow-sm flex flex-col justify-between">
          {selectedIssue ? (
            <div className="space-y-4">
              <div className="relative h-40 rounded-xl overflow-hidden bg-slate-100">
                <img 
                  src={selectedIssue.image_url} 
                  alt={selectedIssue.category} 
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2 left-2 rounded-md bg-slate-900/85 px-2 py-0.5 text-[10px] font-bold text-white tracking-wider uppercase">
                  {selectedIssue.category}
                </span>

                <span className={`absolute top-2 right-2 rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                  selectedIssue.status === 'Resolved' 
                    ? 'bg-emerald-50 border-emerald-200 text-[#10B981]' 
                    : selectedIssue.status === 'In Progress' 
                      ? 'bg-amber-50 border-amber-200 text-[#F59E0B]' 
                      : 'bg-rose-50 border-rose-200 text-rose-500'
                }`}>
                  {selectedIssue.status}
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <h3 className="font-sans text-base font-bold text-[#111111] leading-snug">
                    {selectedIssue.title}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-gray-500 border-y border-[#E5E7EB] py-2">
                  <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-md">
                    <Calendar className="h-3.5 w-3.5 text-gray-400" />
                    <span>{new Date(selectedIssue.created_at).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center gap-1 bg-blue-50/50 border border-blue-100/80 px-2.5 py-1 rounded-md text-blue-700">
                    <Users className="h-3.5 w-3.5" />
                    <span className="font-bold">{selectedIssue.upvotes || 0} Upvotes</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Routed Public Authority</span>
                  <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                    <span className="font-sans text-sm font-extrabold text-[#2563EB]">{selectedIssue.department} Division</span>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">Government-level routing verified automatically via Bharat Civic AI classifiers.</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Visual Classification Complaint Language</span>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-mono text-[11px] text-gray-600 max-h-36 overflow-y-auto leading-relaxed select-all">
                    {selectedIssue.description}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center h-full py-12 text-gray-400 space-y-2">
              <MapPin className="h-10 w-10 opacity-40 animate-bounce" />
              <p className="text-xs font-semibold">Select a plotted pin on the map</p>
              <p className="text-[10px] max-w-[200px]">Pin properties will render here with high-fidelity routing parameters.</p>
            </div>
          )}

          {selectedIssue && (
            <div className="mt-auto border-t border-[#E5E7EB] pt-3.5">
              <div className="flex items-center space-x-1.5 text-xs text-slate-500 bg-slate-50 p-2 rounded-lg">
                <Info className="h-4 w-4 text-blue-500 shrink-0" />
                <span className="font-mono text-[10px]">Telemetry node: {selectedIssue.latitude} , {selectedIssue.longitude}</span>
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
