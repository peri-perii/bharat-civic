/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { 
  X, Camera, Upload, MapPin, Sparkles, CheckCircle2, 
  AlertTriangle, HelpCircle, Loader2, RefreshCw, Send, ArrowRight
} from "lucide-react";
import { Issue, AnalyzeResponse } from "../types";

interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIssueReported: (newIssue: Issue) => void;
}

export default function ReportIssueModal({ isOpen, onClose, onIssueReported }: ReportIssueModalProps) {
  // Navigation steps: 'upload' -> 'analyzing' -> 'result' -> 'completed'
  const [step, setStep] = useState<'upload' | 'analyzing' | 'result' | 'completed'>('upload');
  
  const [image, setImage] = useState<string | null>(null);       // base64 preview for local display
  const [imageFile, setImageFile] = useState<File | null>(null); // actual File for multipart upload
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Geolocation states
  const [latitude, setLatitude] = useState<number>(12.9716); // default Bangalore
  const [longitude, setLongitude] = useState<number>(77.5946);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'detecting' | 'success' | 'error'>('idle');
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string>("");

  // Analysis result states
  const [categoryHint, setCategoryHint] = useState<string>("Pothole");
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);
  const [isSimulated, setIsSimulated] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Dynamic status text states for AI Processing Animation
  const [currentStepText, setCurrentStepText] = useState<string>("Analyzing image...");

  // Capture user GPS coordinates on first mount if modal is open
  useEffect(() => {
    if (isOpen) {
      detectLocation();
    }
  }, [isOpen]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === 'analyzing') {
      const phrases = [
        "Analyzing uploaded visual artifacts...",
        "Identifying specific civic defect category...",
        "Extracting severity profile and dimension estimate...",
        "Generating professional government-style complaint layout...",
        "Correctly routing issue to the responsible public department...",
        "Finalizing smart metadata payload..."
      ];
      let idx = 0;
      setCurrentStepText(phrases[0]);
      interval = setInterval(() => {
        idx = (idx + 1) % phrases.length;
        setCurrentStepText(phrases[idx]);
      }, 3500);
    }
    return () => clearInterval(interval);
  }, [step]);

  if (!isOpen) return null;

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsErrorMsg("Geolocation is not supported by your browser");
      return;
    }

    setGpsStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(parseFloat(position.coords.latitude.toFixed(6)));
        setLongitude(parseFloat(position.coords.longitude.toFixed(6)));
        setGpsStatus('success');
      },
      (error) => {
        setGpsStatus('error');
        setGpsErrorMsg("Access denied or timeout. Using fallback inputs.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      readFile(file);
    }
  };

  const readFile = (file: File) => {
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setImage(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      readFile(e.dataTransfer.files[0]);
    }
  };

  // Send image to FastAPI backend for Gemini Vision analysis
  const handleAnalyze = async () => {
    if (!image || !imageFile) return;
    setStep('analyzing');
    setErrorMessage(null);

    try {
      // Use multipart FormData — avoids base64 overhead and matches FastAPI UploadFile
      const formData = new FormData();
      formData.append('file', imageFile);
      formData.append('latitude', String(latitude));
      formData.append('longitude', String(longitude));
      formData.append('categoryHint', categoryHint);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
        // Do NOT set Content-Type header — browser sets it with boundary automatically
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || 'Analysis failed. Server returned status ' + response.status);
      }

      const result = await response.json();
      setAnalysisResult(result);
      setIsSimulated(result.demoMode || false);
      setStep('result');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Something went wrong during Gemini image analysis.');
      setStep('upload');
    }
  };

  // Submit confirmed AI analysis to Firestore via FastAPI
  const handleSubmitReport = async () => {
    if (!analysisResult) return;

    try {
      const response = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: analysisResult.imageUrl,  // URL returned by /api/analyze (Firebase Storage or local)
          category: analysisResult.category,
          severity: analysisResult.severity,
          confidence: analysisResult.confidence,
          title: analysisResult.title,
          description: analysisResult.description,
          department: analysisResult.department,
          needsReview: analysisResult.needsReview,
          latitude,
          longitude,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || 'Unable to save your reported complaint.');
      }

      const savedIssue = await response.json();
      onIssueReported(savedIssue);
      setStep('completed');
    } catch (err: any) {
      alert('Error submitting: ' + err.message);
    }
  };

  const resetForm = () => {
    setImage(null);
    setImageFile(null);
    setAnalysisResult(null);
    setErrorMessage(null);
    setStep('upload');
    detectLocation();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm transition-all">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl transition-all overflow-hidden border border-[#E5E7EB]">
        
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div className="flex items-center space-x-2">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-blue-50 text-[#2563EB]">
              <Sparkles className="h-4 w-4" />
            </span>
            <h2 className="font-sans text-lg font-bold text-[#111111]">
              {step === 'upload' && "File Civic Grievance"}
              {step === 'analyzing' && "AI Pipeline Executing"}
              {step === 'result' && "AI Generated Complaint Draft"}
              {step === 'completed' && "Issue Lodged Successfully"}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-slate-100 hover:text-gray-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content workflow panels */}
        <div className="p-6">
          {errorMessage && (
            <div className="mb-4 flex items-start space-x-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-100">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: Upload and Tag Details */}
          {step === 'upload' && (
            <div className="space-y-5">
              
              {/* Drag/Drop Image area */}
              <div 
                className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-all ${
                  isDragActive 
                    ? "border-[#2563EB] bg-blue-50/50" 
                    : image 
                      ? "border-[#E5E7EB] bg-slate-50" 
                      : "border-[#E5E7EB] hover:border-gray-300"
                }`}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
              >
                {image ? (
                  <div className="relative w-full max-h-60 overflow-hidden rounded-lg flex items-center justify-center bg-black">
                    <img src={image} alt="Report preview" className="max-h-60 max-w-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white blur-none hover:bg-black/90 transition-all shadow-md"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-gray-500">
                      <Upload className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#111111]">
                        Drag and drop your image, or{" "}
                        <button 
                          type="button" 
                          onClick={() => fileInputRef.current?.click()}
                          className="text-[#2563EB] hover:underline"
                        >
                          browse files
                        </button>
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Supports JPEG, PNG up to 10MB</p>
                    </div>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Geo Coordinates Capture */}
              <div className="rounded-xl border border-[#E5E7EB] p-4 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-sm font-semibold text-[#111111]">
                    <MapPin className="h-4.5 w-4.5 text-[#2563EB]" />
                    <span>Incident Location Metadata</span>
                  </div>
                  <button
                    type="button"
                    onClick={detectLocation}
                    className="text-xs font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className={`h-3 w-3 ${gpsStatus === 'detecting' ? "animate-spin" : ""}`} />
                    Accurate GPS
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={latitude}
                      onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#E5E7EB] bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={longitude}
                      onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-[#E5E7EB] bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="text-xs flex items-center justify-between">
                  {gpsStatus === 'detecting' && <span className="text-gray-400">Querying browser GPS coordinates...</span>}
                  {gpsStatus === 'success' && <span className="text-[#10B981] font-medium font-mono">✓ High precision GPS acquired</span>}
                  {gpsStatus === 'error' && <span className="text-[#F97316] font-medium">{gpsErrorMsg}</span>}
                  <span className="text-gray-400 font-mono text-[10px]">India Grid Node</span>
                </div>
              </div>

              {/* Fallback category helper so mock or analysis is faster */}
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <span>Target Defect Category Preset (For fallback analysis)</span>
                  <HelpCircle className="h-3.5 w-3.5 text-gray-400" />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["Pothole", "Garbage", "Broken Streetlight", "Water Leakage", "Illegal Dumping", "Drain Blockage"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryHint(cat)}
                      className={`rounded-lg py-2 px-1 text-xs font-semibold text-center border transition-all ${
                        categoryHint === cat 
                          ? "bg-slate-900 border-slate-950 text-white" 
                          : "bg-white border-[#E5E7EB] text-[#6B7280] hover:bg-slate-50 hover:text-[#111111]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="border-t border-[#E5E7EB] pt-4 flex justify-between items-center">
                <span className="text-xs text-gray-400">Pressing Analyze launches dynamic server-side Gemini 3.5 AI</span>
                <button
                  onClick={handleAnalyze}
                  disabled={!image}
                  className="flex items-center space-x-2 rounded-xl bg-[#2563EB] px-6 py-3 font-semibold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>Analyze Issue</span>
                  <Sparkles className="h-4.5 w-4.5" />
                </button>
              </div>

            </div>
          )}

          {/* STEP 2: AI Loading steps */}
          {step === 'analyzing' && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-6">
              
              {/* Dynamic aesthetic visual loader */}
              <div className="relative flex items-center justify-center">
                <div className="absolute h-20 w-20 animate-ping rounded-full bg-blue-100 opacity-75"></div>
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-lg">
                  <Sparkles className="h-8 w-8 animate-pulse" />
                </div>
              </div>

              <div className="space-y-2 max-w-sm">
                <h3 className="font-sans text-base font-bold text-[#111111]">
                  Processing Pipeline Active
                </h3>
                <p className="text-sm font-mono text-[#2563EB] min-h-[20px] transition-all font-medium">
                  {currentStepText}
                </p>
                <div className="flex items-center justify-center space-x-1.5 text-xs text-gray-400 pt-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Contacting secondary AI Vision module</span>
                </div>
              </div>

              <div className="w-full max-w-md bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#2563EB] h-full rounded-full animate-[shimmer_1.5s_infinite]" style={{ width: '70%', backgroundImage: 'linear-gradient(90deg, #2563EB, #60a5fa, #2563EB)' }}></div>
              </div>
            </div>
          )}

          {/* STEP 3: Beautiful AI Result Card with structured routing details */}
          {step === 'result' && analysisResult && (
            <div className="space-y-5">
              
              {/* Top Meta Attributes row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                
                {/* Category badge */}
                <div className="bg-slate-50 border border-[#E5E7EB] rounded-xl p-3">
                  <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Category</span>
                  <span className="font-sans font-bold text-sm text-[#111111]">{analysisResult.category}</span>
                </div>

                {/* Severity indicator with specific colors */}
                <div className="bg-slate-50 border border-[#E5E7EB] rounded-xl p-3">
                  <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">AI Severity</span>
                  <div className="flex items-center space-x-1.5 mt-0.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      analysisResult.severity === 'Critical' ? 'bg-[#EF4444]' :
                      analysisResult.severity === 'High' ? 'bg-[#F97316]' :
                      analysisResult.severity === 'Medium' ? 'bg-[#F59E0B]' :
                      'bg-[#10B981]'
                    }`} />
                    <span className="font-sans font-extrabold text-sm text-[#111111]">{analysisResult.severity}</span>
                  </div>
                </div>

                {/* Confidence bar */}
                <div className="bg-slate-50 border border-[#E5E7EB] rounded-xl p-3">
                  <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">Confidence</span>
                  <span className="font-mono text-xs font-bold text-[#2563EB]">{analysisResult.confidence}% match</span>
                </div>

                {/* Routed authority */}
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                  <span className="block text-[10px] font-bold text-blue-500 uppercase tracking-widest">Routed Dept</span>
                  <span className="font-sans font-bold text-sm text-[#2563EB]">{analysisResult.department}</span>
                </div>

              </div>

              {/* Status Alert for Demo validation */}
              {isSimulated && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                  <span className="font-bold">✓ Demo Mode Active:</span> Gemini API bypassed — loaded from fixture file. Set <code className="bg-amber-100 py-0.5 px-1 rounded font-mono">ENABLE_DEMO_MODE=false</code> and add a real <code className="bg-amber-100 py-0.5 px-1 rounded font-mono">GEMINI_API_KEY</code> in <code className="bg-amber-100 py-0.5 px-1 rounded font-mono">backend/.env</code> to use live Vision API.
                </div>
              )}

              {/* Draft Complaint Section */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white text-left overflow-hidden">
                <div className="bg-slate-50 border-b border-[#E5E7EB] px-4 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Lodging Draft Details</span>
                  <span className="text-[11px] font-mono font-medium text-gray-400">Gov-compliant format ready</span>
                </div>
                
                <div className="p-4 space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Subject Heading</label>
                    <input
                      type="text"
                      value={analysisResult.title}
                      onChange={(e) => setAnalysisResult({ ...analysisResult, title: e.target.value })}
                      className="w-full text-sm font-semibold text-[#111111] border-b border-transparent hover:border-gray-300 focus:border-[#2563EB] focus:outline-none py-1"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Official Written Content</label>
                    <textarea
                      rows={6}
                      value={analysisResult.description}
                      onChange={(e) => setAnalysisResult({ ...analysisResult, description: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E7EB] p-3 text-xs font-mono text-gray-700 focus:border-[#2563EB] focus:outline-none resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom control buttons */}
              <div className="border-t border-[#E5E7EB] pt-4 flex items-center justify-between">
                <button
                  onClick={resetForm}
                  className="flex items-center space-x-1.5 rounded-lg border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#6B7280] hover:bg-slate-50 hover:text-[#111111] transition-all"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Start Over</span>
                </button>

                <div className="flex space-x-2">
                  <button
                    onClick={onClose}
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-[#6B7280] hover:bg-slate-50 hover:text-[#111111]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitReport}
                    className="flex items-center space-x-1.5 rounded-xl bg-[#2563EB] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md"
                  >
                    <span>Lodge Official Report</span>
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* STEP 4: Success Lodged state */}
          {step === 'completed' && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-5">
              
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#10B981] text-white shadow-lg shadow-green-100 animate-bounce">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div className="space-y-2 max-w-sm">
                <h3 className="font-sans text-lg font-bold text-[#111111]">
                  Complaint Lodged Safely
                </h3>
                <p className="text-sm text-[#6B7280]">
                  Your reported civic issue has been cataloged, routed to the correct officers list, and marked visible on the city telemetry dashboard.
                </p>
              </div>

              <div className="pt-4 flex space-x-3">
                <button
                  onClick={resetForm}
                  className="rounded-lg border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#6B7280] hover:bg-slate-50 hover:text-[#111111]"
                >
                  Report Another
                </button>
                <button
                  onClick={onClose}
                  className="flex items-center space-x-1 rounded-xl bg-[#111111] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
