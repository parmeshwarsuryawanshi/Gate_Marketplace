"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import type { FullEventPlanData, BookingOrder } from "@/lib/event-planner/types";
import { playSuccessChime, playDuplicateBuzzer, playInvalidTone } from "@/lib/event-planner/gate-audio";
import { SuiteIcon } from "./suite-icons";

interface CameraGateScannerProps {
  planData: FullEventPlanData;
  onCheckInSuccess?: (booking: BookingOrder) => void;
}

interface ScanLogEntry {
  id: string;
  ticketNo: string;
  buyerName: string;
  passName: string;
  gate: string;
  status: "success" | "duplicate" | "invalid";
  timestamp: string;
  message: string;
}

export function CameraGateScanner({ planData, onCheckInSuccess }: CameraGateScannerProps) {
  const { plan, passes, bookings } = planData;

  // Video & Stream State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCamera, setHasCamera] = useState<boolean>(true);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Scanner Operational State
  const [selectedGate, setSelectedGate] = useState<string>("Gate 1 - North Main Arch");
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [manualCode, setManualCode] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Scan Result Banner State
  const [lastScanResult, setLastScanResult] = useState<{
    status: "valid" | "duplicate" | "invalid";
    ticketNo: string;
    buyerName?: string;
    passName?: string;
    message: string;
    admittedInfo?: string;
    timestamp: string;
  } | null>(null);

  // Live Activity Audit Log
  const [scanLogs, setScanLogs] = useState<ScanLogEntry[]>([]);

  // Prevent duplicate triggers within 2.5s for same code
  const lastScannedRef = useRef<{ code: string; time: number }>({ code: "", time: 0 });

  // Gate list
  const gateOptions = [
    "Gate 1 - North Main Arch",
    "Gate 2 - VIP Skybridge",
    "Gate 3 - East Promenade",
    "Emergency Gate 4",
  ];

  // Start Camera Stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCamera(false);
        setCameraError("Camera API not available on this browser. Use manual entry.");
        return;
      }

      // Stop previous tracks
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        await videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err: any) {
      console.warn("Camera init error", err);
      setIsCameraActive(false);
      setCameraError(
        err.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access or use manual check-in."
          : `Camera unavailable: ${err.message || "Device in use"}`
      );
    }
  }, [facingMode]);

  // Stop Camera
  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  // Flashlight / Torch Toggle
  const toggleTorch = async () => {
    if (!videoRef.current || !videoRef.current.srcObject) return;
    const stream = videoRef.current.srcObject as MediaStream;
    const track = stream.getVideoTracks()[0];
    if (track && (track.getCapabilities as any)?.()?.torch) {
      try {
        const next = !torchOn;
        await track.applyConstraints({
          advanced: [{ torch: next } as any],
        });
        setTorchOn(next);
      } catch (e) {
        console.warn("Torch failed", e);
      }
    } else {
      setCameraError("Flashlight not supported on this device/camera.");
    }
  };

  // Flip Camera
  const flipCamera = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  // Process a scanned or typed ticket code
  const handleProcessTicket = useCallback(
    async (rawCode: string) => {
      const cleanCode = rawCode.trim();
      if (!cleanCode || isProcessing) return;

      // Extract ticket number from JSON, URL, pipe-delimited, or GATE-TICKET colon QR payloads
      let ticketNo = cleanCode;
      if (cleanCode.startsWith("{") && cleanCode.endsWith("}")) {
        try {
          const parsed = JSON.parse(cleanCode);
          ticketNo = parsed.ticketNo || parsed.ticket || cleanCode;
        } catch (e) {
          // ignore
        }
      } else if (cleanCode.startsWith("GATE-TICKET:")) {
        const parts = cleanCode.split(":");
        ticketNo = parts[1] || cleanCode;
      } else if (cleanCode.includes("|")) {
        const parts = cleanCode.split("|");
        ticketNo = parts[0] || cleanCode;
      } else if (cleanCode.includes("/")) {
        const parts = cleanCode.split("/");
        ticketNo = parts[parts.length - 1] || cleanCode;
      }

      // Debounce duplicate scans
      const now = Date.now();
      if (lastScannedRef.current.code.toLowerCase() === ticketNo.toLowerCase() && now - lastScannedRef.current.time < 2500) {
        return;
      }
      lastScannedRef.current = { code: ticketNo, time: now };

      setIsProcessing(true);
      const nowIso = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      try {
        const res = await fetch("/api/event-planner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "checkInTicket",
            planId: plan.id,
            ticketNoOrId: ticketNo,
          }),
        });
        const data = await res.json();

        if (data.ok && data.data?.booking) {
          // 🟢 SUCCESS: Valid pass checked in!
          if (audioEnabled) playSuccessChime();
          const booking: BookingOrder = data.data.booking;
          const pass = passes.find((p) => p.id === booking.passId);
          const passName = pass ? pass.name : "Event Pass";
          const admittedInfo = `Admitted: ${data.data.checkedInCount} of ${booking.quantity}`;

          setLastScanResult({
            status: "valid",
            ticketNo: booking.ticketNo,
            buyerName: booking.buyerName,
            passName,
            admittedInfo,
            message: "ACCESS GRANTED · PASS VALIDATED",
            timestamp: nowIso,
          });

          setScanLogs((prev) => [
            {
              id: `log-${Date.now()}`,
              ticketNo: booking.ticketNo,
              buyerName: booking.buyerName,
              passName,
              gate: selectedGate,
              status: "success",
              timestamp: nowIso,
              message: admittedInfo,
            },
            ...prev.slice(0, 19),
          ]);

          if (onCheckInSuccess) onCheckInSuccess(booking);
        } else if (data.message && data.message.includes("already fully checked-in")) {
          // 🔴 DUPLICATE ENTRY: Already scanned
          if (audioEnabled) playDuplicateBuzzer();
          const booking = bookings.find(
            (b) => b.ticketNo.toLowerCase() === ticketNo.toLowerCase() || b.id === ticketNo
          );
          const pass = booking ? passes.find((p) => p.id === booking.passId) : null;

          setLastScanResult({
            status: "duplicate",
            ticketNo: ticketNo.toUpperCase(),
            buyerName: booking?.buyerName || "Attendee",
            passName: pass ? pass.name : "Pass",
            message: "DUPLICATE ENTRY DETECTED · ALREADY ADMITTED",
            admittedInfo: "All allotted entries for this ticket are exhausted.",
            timestamp: nowIso,
          });

          setScanLogs((prev) => [
            {
              id: `log-${Date.now()}`,
              ticketNo: ticketNo.toUpperCase(),
              buyerName: booking?.buyerName || "Attendee",
              passName: pass?.name || "Pass",
              gate: selectedGate,
              status: "duplicate",
              timestamp: nowIso,
              message: "Duplicate entry rejected",
            },
            ...prev.slice(0, 19),
          ]);
        } else {
          // ⚠️ INVALID TICKET
          if (audioEnabled) playInvalidTone();
          setLastScanResult({
            status: "invalid",
            ticketNo: ticketNo.toUpperCase(),
            message: data.message || "TICKET NOT FOUND FOR THIS EVENT",
            timestamp: nowIso,
          });

          setScanLogs((prev) => [
            {
              id: `log-${Date.now()}`,
              ticketNo: ticketNo.toUpperCase(),
              buyerName: "Unknown",
              passName: "—",
              gate: selectedGate,
              status: "invalid",
              timestamp: nowIso,
              message: "Invalid or unrecognized pass",
            },
            ...prev.slice(0, 19),
          ]);
        }
      } catch (err: any) {
        if (audioEnabled) playInvalidTone();
        setLastScanResult({
          status: "invalid",
          ticketNo: ticketNo.toUpperCase(),
          message: "Network verification error: " + err.message,
          timestamp: nowIso,
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [isProcessing, audioEnabled, plan.id, passes, bookings, selectedGate, onCheckInSuccess]
  );

  // Throttled Barcode Detection Loop (Zero Main-Thread Freezes, 60fps UI)
  useEffect(() => {
    let detector: any = null;
    let isDetecting = false;
    let timer: any = null;

    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      try {
        detector = new (window as any).BarcodeDetector({
          formats: ["qr_code", "code_128", "code_39", "ean_13"],
        });
      } catch (e) {
        console.warn("BarcodeDetector instantiation failed", e);
      }
    }

    const checkFrame = async () => {
      if (isDetecting || !videoRef.current || videoRef.current.readyState < 2 || !detector) {
        return;
      }
      isDetecting = true;
      try {
        const barcodes = await detector.detect(videoRef.current);
        if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
          handleProcessTicket(barcodes[0].rawValue);
        }
      } catch (e) {
        // detection frame error
      } finally {
        isDetecting = false;
      }
    };

    if (isCameraActive && detector) {
      timer = setInterval(checkFrame, 200);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isCameraActive, handleProcessTicket]);

  // Overall Gate Stats
  const totalTicketsIssued = bookings.reduce((sum, b) => sum + b.quantity, 0);
  const totalCheckedIn = bookings.reduce((sum, b) => sum + (b.checkedInCount || 0), 0);
  const checkInRate = totalTicketsIssued > 0 ? Math.round((totalCheckedIn / totalTicketsIssued) * 100) : 0;

  return (
    <div className="bg-white text-slate-900 rounded-3xl border border-[#ECE5D8] shadow-xs overflow-hidden font-sans flex flex-col">
      {/* ---------------- 1. GATE CONTROL BAR ---------------- */}
      <div className="bg-[#FCF7EF] border-b border-[#ECE5D8] px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Gate Station Selector */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#FFF0F1] border border-[#E23744]/20 flex items-center justify-center text-[#E23744] font-bold shadow-xs">
            <SuiteIcon name="gate" className="w-4 h-4" />
          </div>
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Active Turnstile Station
            </label>
            <select
              value={selectedGate}
              onChange={(e) => setSelectedGate(e.target.value)}
              className="bg-transparent text-slate-900 font-bold text-xs focus:outline-none cursor-pointer"
            >
              {gateOptions.map((g) => (
                <option key={g} value={g} className="bg-white text-slate-900">
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center: Live Gate Admitted Counter */}
        <div className="flex items-center gap-4 bg-white border border-[#ECE5D8] px-3.5 py-1.5 rounded-2xl text-xs shadow-2xs">
          <div>
            <span className="text-[10px] text-slate-500 block leading-tight">Admitted</span>
            <span className="font-mono font-black text-emerald-700 text-sm">
              {totalCheckedIn} / {totalTicketsIssued}
            </span>
          </div>
          <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${checkInRate}%` }}
            />
          </div>
          <span className="font-mono text-slate-700 font-bold text-xs">{checkInRate}%</span>
        </div>

        {/* Right: Sound & Camera Quick Toggles */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAudioEnabled(!audioEnabled)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
              audioEnabled
                ? "bg-white border-[#E23744]/30 text-[#E23744] shadow-2xs"
                : "bg-slate-100 border-slate-200 text-slate-500"
            }`}
            title="Toggle audio chimes and buzzers"
          >
            <SuiteIcon name={audioEnabled ? "volumeOn" : "volumeOff"} className="w-3.5 h-3.5" />
            <span>{audioEnabled ? "Sound: ON" : "Sound: OFF"}</span>
          </button>

          {isCameraActive && (
            <>
              <button
                type="button"
                onClick={toggleTorch}
                className={`p-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  torchOn
                    ? "bg-amber-100 text-amber-800 border-amber-300"
                    : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                }`}
                title="Toggle flashlight"
              >
                <SuiteIcon name="flash" className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={flipCamera}
                className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs transition cursor-pointer"
                title="Switch front/rear camera"
              >
                <SuiteIcon name="flip" className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ---------------- 2. SCANNER WORKSPACE: CAMERA & RESULT BANNER ---------------- */}
      <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Camera Viewfinder */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-4/3 sm:aspect-16/10 rounded-3xl overflow-hidden bg-[#FCF7EF] border border-[#ECE5D8] shadow-xs flex items-center justify-center">
            {/* Live Video Element */}
            <video
              ref={videoRef}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                isCameraActive ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Viewfinder Overlay Targeting Reticle */}
            {isCameraActive && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                {/* Soft Vignette Mask */}
                <div className="absolute inset-0 border-[36px] sm:border-[48px] border-slate-900/35 backdrop-blur-[1px]" />

                {/* Laser Targeting Box */}
                <div className="relative w-64 h-64 sm:w-72 sm:h-72 border-2 border-emerald-400/80 rounded-3xl shadow-[0_0_25px_rgba(52,211,153,0.35)] flex items-center justify-center overflow-hidden">
                  {/* Corner Brackets */}
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl" />
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl" />
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl" />
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-xl" />

                  {/* Animated Sweeping Laser Line */}
                  <div className="absolute w-full h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34D399] animate-[bounce_2s_infinite]" />

                  {/* Center Target Reticle */}
                  <span className="text-[10px] font-mono font-bold tracking-widest text-white uppercase bg-slate-900/70 px-2.5 py-0.5 rounded-full border border-emerald-400/40">
                    Align QR Code
                  </span>
                </div>
              </div>
            )}

            {/* Fallback Screen when Camera is Disabled / Blocked */}
            {!isCameraActive && (
              <div className="absolute inset-0 p-6 flex flex-col items-center justify-center text-center space-y-3 bg-[#FCF7EF]">
                <div className="w-16 h-16 rounded-2xl bg-white border border-[#ECE5D8] flex items-center justify-center text-slate-700 shadow-xs">
                  <SuiteIcon name="camera" className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Camera Viewfinder Paused</h4>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    {cameraError || "Camera is offline or permission needed. You can use instant manual code check-in."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-5 py-2 rounded-xl bg-[#E23744] hover:bg-[#C62834] text-white font-bold text-xs transition cursor-pointer shadow-xs"
                >
                  Restart Camera Feed
                </button>
              </div>
            )}
          </div>

          {/* Quick Manual Code Input */}
          <div className="bg-[#FCF7EF] border border-[#ECE5D8] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <SuiteIcon name="keyboard" className="w-3.5 h-3.5 text-slate-500" />
                <span>Manual Ticket Verification</span>
              </label>
              <span className="text-[10px] text-slate-500 font-mono">Format: T-0001</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (manualCode.trim()) {
                  handleProcessTicket(manualCode);
                  setManualCode("");
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Type or paste ticket # (e.g. T-0001)"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                className="flex-1 px-4 py-2.5 text-sm font-mono font-bold rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#E23744] uppercase"
              />
              <button
                type="submit"
                disabled={isProcessing || !manualCode.trim()}
                className="px-6 py-2.5 bg-[#E23744] hover:bg-[#C62834] text-white font-bold rounded-xl text-xs transition shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isProcessing ? "Checking..." : "Verify & Admit"}
              </button>
            </form>

            {/* Quick Demo Pre-fill Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-slate-500 font-semibold">Quick Test:</span>
              {(bookings.slice(0, 4)).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleProcessTicket(b.ticketNo)}
                  className="px-2 py-0.5 rounded-md bg-white hover:bg-slate-50 border border-[#ECE5D8] font-mono text-[10px] text-slate-700 font-bold transition cursor-pointer"
                >
                  {b.ticketNo} ({b.buyerName.split(" ")[0]})
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Live Scan Result Card & Activity Feed */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active Result Status Card */}
          {lastScanResult ? (
            <div
              className={`p-5 rounded-3xl border-2 transition-all shadow-sm animate-in zoom-in-95 space-y-3 ${
                lastScanResult.status === "valid"
                  ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                  : lastScanResult.status === "duplicate"
                  ? "bg-rose-50 border-rose-400 text-rose-950"
                  : "bg-amber-50 border-amber-400 text-amber-950"
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-black/10">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white border border-black/10 text-slate-700">
                  {lastScanResult.timestamp} · {selectedGate}
                </span>
                <span
                  className={
                    lastScanResult.status === "valid"
                      ? "text-emerald-600"
                      : lastScanResult.status === "duplicate"
                      ? "text-rose-600"
                      : "text-amber-600"
                  }
                >
                  <SuiteIcon
                    name={
                      lastScanResult.status === "valid"
                        ? "check"
                        : lastScanResult.status === "duplicate"
                        ? "ban"
                        : "alert"
                    }
                    className="w-5 h-5"
                  />
                </span>
              </div>

              <div>
                <span className="font-mono text-2xl font-black tracking-tight text-slate-900 block">
                  {lastScanResult.ticketNo}
                </span>
                <h3 className="text-lg font-black leading-tight text-slate-900 mt-1">
                  {lastScanResult.message}
                </h3>
              </div>

              {lastScanResult.buyerName && (
                <div className="bg-white/90 rounded-2xl p-3 text-xs space-y-1.5 border border-black/10">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Attendee:</span>
                    <span className="font-bold text-slate-900">{lastScanResult.buyerName}</span>
                  </div>
                  {lastScanResult.passName && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pass Tier:</span>
                      <span className="font-bold text-slate-900">{lastScanResult.passName}</span>
                    </div>
                  )}
                  {lastScanResult.admittedInfo && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Admission:</span>
                      <span className="font-bold text-slate-900 font-mono">{lastScanResult.admittedInfo}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="p-6 rounded-3xl border border-[#ECE5D8] bg-[#FCF7EF] text-center space-y-2 text-slate-500">
              <div className="w-10 h-10 mx-auto rounded-xl bg-white border border-[#ECE5D8] flex items-center justify-center text-[#E23744]">
                <SuiteIcon name="target" className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">Ready to Scan</h4>
              <p className="text-xs max-w-xs mx-auto">
                Point the camera at an attendee&apos;s ticket QR code or type their ticket number below.
              </p>
            </div>
          )}

          {/* Live Recent Scans Log */}
          <div className="bg-[#FCF7EF] border border-[#ECE5D8] rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600">
                Turnstile Activity Log
              </h4>
              <span className="font-mono text-[10px] text-slate-500">
                {scanLogs.length} scans logged
              </span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {scanLogs.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-6">
                  No tickets scanned yet this session.
                </p>
              ) : (
                scanLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-xl bg-white border border-[#ECE5D8] flex items-center justify-between text-xs transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          log.status === "success"
                            ? "bg-emerald-500"
                            : log.status === "duplicate"
                            ? "bg-rose-500"
                            : "bg-amber-500"
                        }`}
                      />
                      <div>
                        <div className="flex items-center gap-1.5 leading-none">
                          <span className="font-mono font-bold text-slate-900">{log.ticketNo}</span>
                          <span className="text-[10px] text-slate-500">· {log.buyerName}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">{log.message}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[9px] text-slate-400 shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
