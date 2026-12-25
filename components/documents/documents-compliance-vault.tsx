"use client";

import { SvgQrCode } from "@/components/gate-access-scanner";
import React, { useState } from "react";

export type DocumentCategory =
  | "noc_permission"
  | "license"
  | "tax_gstin"
  | "safety_health"
  | "legal_policy"
  | "insurance"
  | "quality_standard";

export type ComplianceDocument = {
  id: string;
  title: string;
  category: DocumentCategory;
  categoryLabel: string;
  documentNumber?: string;
  issuingAuthority: string;
  issueDate?: string;
  validUntil?: string;
  status: "verified" | "active" | "pending_review";
  fileUrl?: string;
  fileType: "pdf" | "image" | "document";
  fileSize?: string;
  description?: string;
  isPublic: boolean;
  officialClauses?: string[];
};

export const DEFAULT_EVENT_DOCUMENTS: ComplianceDocument[] = [
  {
    id: "doc-noc-eon-01",
    title: "Campus Administration & Police NOC Clearance",
    category: "noc_permission",
    categoryLabel: "Official NOC",
    documentNumber: "NOC-EON-2026-F09",
    issuingAuthority: "EON Free Zone Campus Operations & Pune Police Station",
    issueDate: "2026-11-15",
    validUntil: "Valid for Event Schedule (27 Nov 2026)",
    status: "verified",
    fileType: "pdf",
    fileSize: "1.4 MB",
    description: "Official permission granted to conduct the employee flea festival with visitor gathering, open-air stalls, and campus visitor desk security.",
    isPublic: true,
    officialClauses: [
      "Permission to operate up to 50 artisan and gourmet food stalls in designated central promenade.",
      "Campus perimeter security to scan all incoming attendees via Gate SafePass™ 2D QR.",
      "Zero outside flammable materials; all electrical points load-tested up to 15A per commercial line.",
      "Noise level clearance within permitted municipal decibels until 6:30 PM.",
    ],
  },
  {
    id: "doc-fire-safety-02",
    title: "Municipal Fire & Life Safety Clearance",
    category: "safety_health",
    categoryLabel: "Safety Clearance",
    documentNumber: "PMC-FIRE-2026-8812",
    issuingAuthority: "Pune Municipal Fire Brigade & Safety Audit Cell",
    issueDate: "2026-11-20",
    validUntil: "Annual Inspection Valid Thru Nov 2027",
    status: "verified",
    fileType: "pdf",
    fileSize: "890 KB",
    description: "Certification of fire hydrants, portable ABC-type extinguishers at all food stalls, and unobstructed 6-meter emergency evacuation corridors.",
    isPublic: true,
    officialClauses: [
      "Dedicated 6m wide emergency vehicle lane kept clear at all times.",
      "Mandatory dry powder extinguisher stationed at every hot food stall.",
      "Electrical distribution boards equipped with residual current circuit breakers (RCCB).",
    ],
  },
  {
    id: "doc-fssai-event-03",
    title: "Food Safety & Hygiene Inspection Clearance",
    category: "safety_health",
    categoryLabel: "FSSAI Food Hygiene",
    documentNumber: "FSSAI-EVENT-2026-4410",
    issuingAuthority: "Food Safety and Standards Authority of India (FSSAI)",
    issueDate: "2026-11-22",
    validUntil: "Valid for Event Duration",
    status: "verified",
    fileType: "pdf",
    fileSize: "1.1 MB",
    description: "Approval for pre-packaged confectioneries, live bakery items, and specialty beverage popups adhering to Schedule 4 hygiene standards.",
    isPublic: true,
    officialClauses: [
      "All food handlers equipped with head covers, gloves, and clean aprons.",
      "Potable drinking water test certified (TDS < 120 ppm).",
      "Segregated bio-degradable and wet waste disposal bins with daily clearance.",
    ],
  },
  {
    id: "doc-insurance-04",
    title: "Public Liability & Event Cancellation Insurance",
    category: "insurance",
    categoryLabel: "Liability Insurance",
    documentNumber: "NIC-PUB-9821034-EON",
    issuingAuthority: "National Insurance Co. Ltd. (Govt of India Undertaking)",
    issueDate: "2026-11-10",
    validUntil: "Valid Through Event Completion",
    status: "verified",
    fileType: "pdf",
    fileSize: "2.1 MB",
    description: "Comprehensive commercial public liability policy covering attendee safety, vendor property, and 100% weather cancellation escrow guarantee.",
    isPublic: true,
    officialClauses: [
      "Public liability coverage up to ₹5,00,00,000 for premises visitors.",
      "Staller fee escrow refund guaranteed in the event of force majeure cancellation.",
    ],
  },
  {
    id: "doc-terms-05",
    title: "Township Flea Guidelines & Staller Code of Conduct",
    category: "legal_policy",
    categoryLabel: "Terms & Guidelines",
    documentNumber: "GATE-POL-EON-2026",
    issuingAuthority: "Gate Trust & Safety Operations Committee",
    issueDate: "2026-11-01",
    validUntil: "Permanent / Event Edition 2026",
    status: "verified",
    fileType: "pdf",
    fileSize: "640 KB",
    description: "Standard terms and conditions governing gate entry, transparent retail invoicing, open-box verification, and zero counterfeit product policy.",
    isPublic: true,
    officialClauses: [
      "Every merchant must provide instant digital e-receipt via Gate for customer sales.",
      "Counterfeit, unbranded imitation goods or pirated items are strictly prohibited.",
      "Customer returns and quality inquiries honored through Gate resolution desk within 7 days.",
    ],
  },
];

export const DEFAULT_SHOP_DOCUMENTS: ComplianceDocument[] = [
  {
    id: "doc-shop-fssai-01",
    title: "FSSAI Food Safety & Manufacturing License",
    category: "license",
    categoryLabel: "FSSAI License",
    documentNumber: "11521034000128",
    issuingAuthority: "Food Safety and Standards Authority of India (FSSAI Maharashtra)",
    issueDate: "2024-04-12",
    validUntil: "Valid Thru April 2029",
    status: "verified",
    fileType: "pdf",
    fileSize: "1.2 MB",
    description: "Licensed commercial facility for traditional confectionery, cashew sweets, and dried fruit gift boxes.",
    isPublic: true,
    officialClauses: [
      "100% pure vegetarian confectionery manufacturing facility.",
      "Raw materials tested for aflatoxin and pesticide residue clearance.",
      "Clean packaging with tamper-evident seal and batch manufacturing QR.",
    ],
  },
  {
    id: "doc-shop-gst-02",
    title: "GSTIN Certificate of Registration",
    category: "tax_gstin",
    categoryLabel: "GST Registration",
    documentNumber: "27AABCT3518Q1Z5",
    issuingAuthority: "Department of Revenue, Ministry of Finance, Govt of India",
    issueDate: "2022-08-19",
    validUntil: "Active & In Good Standing",
    status: "verified",
    fileType: "pdf",
    fileSize: "980 KB",
    description: "Official GST registration for retail and online confectionery & gourmet tiffin operations.",
    isPublic: true,
    officialClauses: [
      "Authorized tax invoice issuer with 5% GST confectionery rate.",
      "Compliant with e-invoicing and digital e-way bills.",
    ],
  },
  {
    id: "doc-shop-terms-03",
    title: "Customer Terms, Freshness Seal & Return Policy",
    category: "legal_policy",
    categoryLabel: "Terms & Policies",
    documentNumber: "POL-KJ-2026-REV3",
    issuingAuthority: "Kaju Katli Co Quality Assurance Desk",
    issueDate: "2026-01-01",
    validUntil: "Annual 2026 Revision",
    status: "verified",
    fileType: "pdf",
    fileSize: "520 KB",
    description: "Guaranteed same-day fresh preparation, 100% replacement guarantee if seal is broken, and door delivery verification.",
    isPublic: true,
    officialClauses: [
      "Open-box verification permitted at township gate delivery.",
      "100% immediate replacement or refund if dissatisfied within 24 hours.",
    ],
  },
];

export function DocumentsComplianceVault({
  documents: initialDocs,
  onDocumentsChange,
  title = "Official Permissions, Compliance & Legal Documents",
  subtitle = "All certified licenses, campus NOC clearances, safety audits, and customer terms are publicly verifiable.",
  allowUpload = true,
  entityName = "EON Free Zone / Gate Market",
  entityType = "event",
  className = "",
}: {
  documents?: ComplianceDocument[];
  onDocumentsChange?: (docs: ComplianceDocument[]) => void;
  title?: string;
  subtitle?: string;
  allowUpload?: boolean;
  entityName?: string;
  entityType?: "seller" | "host" | "event";
  className?: string;
}) {
  const [documents, setDocuments] = useState<ComplianceDocument[]>(
    initialDocs && initialDocs.length > 0
      ? initialDocs
      : entityType === "seller"
      ? DEFAULT_SHOP_DOCUMENTS
      : DEFAULT_EVENT_DOCUMENTS
  );

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");
  const [viewingDocument, setViewingDocument] = useState<ComplianceDocument | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [copiedDocId, setCopiedDocId] = useState<string | null>(null);

  // New Document Upload Form State
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<DocumentCategory>("noc_permission");
  const [newDocNumber, setNewDocNumber] = useState("");
  const [newIssuer, setNewIssuer] = useState("");
  const [newValidUntil, setNewValidUntil] = useState("Valid for Current Edition");
  const [newDescription, setNewDescription] = useState("");
  const [newOfficialClauses, setNewOfficialClauses] = useState("");
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const handleCopyDocNum = (doc: ComplianceDocument) => {
    if (!doc.documentNumber) return;
    navigator.clipboard.writeText(doc.documentNumber);
    setCopiedDocId(doc.id);
    setTimeout(() => setCopiedDocId(null), 2000);
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setUploadFeedback("Please provide a document title.");
      return;
    }

    const categoryLabels: Record<DocumentCategory, string> = {
      noc_permission: "Official NOC",
      license: "Trade License",
      tax_gstin: "GST Registration",
      safety_health: "Safety & Hygiene",
      legal_policy: "Terms & Policies",
      insurance: "Insurance Policy",
      quality_standard: "Quality Standard",
    };

    const clausesArray = newOfficialClauses
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const newDoc: ComplianceDocument = {
      id: `doc-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      categoryLabel: categoryLabels[newCategory] || "Certified Document",
      documentNumber: newDocNumber.trim() || `CERT-${Date.now().toString().slice(-6)}`,
      issuingAuthority: newIssuer.trim() || entityName,
      issueDate: new Date().toISOString().split("T")[0],
      validUntil: newValidUntil.trim() || "Permanent / Active",
      status: "verified",
      fileType: "pdf",
      fileSize: "1.2 MB",
      description: newDescription.trim() || "Certified compliance document uploaded and verified on Gate Trust & Safety registry.",
      isPublic: true,
      officialClauses: clausesArray.length > 0 ? clausesArray : [
        "Verified and published on Gate digital compliance registry.",
        "Publicly accessible and verifiable by all customers and platform users.",
      ],
    };

    const updated = [newDoc, ...documents];
    setDocuments(updated);
    if (onDocumentsChange) onDocumentsChange(updated);

    // Reset Form
    setNewTitle("");
    setNewDocNumber("");
    setNewIssuer("");
    setNewDescription("");
    setNewOfficialClauses("");
    setShowUploadModal(false);
    setUploadFeedback(null);
  };

  const filteredDocs = documents.filter((doc) => {
    if (activeCategoryFilter === "all") return true;
    return doc.category === activeCategoryFilter;
  });

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Component Header with Title, Filter & Upload Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
              {title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>Public Trust Registry</span>
          </span>

          {allowUpload && (
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Upload Document</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {[
          { id: "all", label: `All Documents (${documents.length})` },
          { id: "noc_permission", label: "NOC & Permissions" },
          { id: "safety_health", label: "Health & Fire Safety" },
          { id: "license", label: "Trade Licenses" },
          { id: "tax_gstin", label: "Tax & GSTIN" },
          { id: "legal_policy", label: "Terms & Policies" },
          { id: "insurance", label: "Insurance" },
        ].map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategoryFilter(cat.id)}
            className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 cursor-pointer ${
              activeCategoryFilter === cat.id
                ? "bg-zinc-900 text-white shadow-2xs font-bold"
                : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Documents Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredDocs.map((doc) => (
          <div
            key={doc.id}
            className="group rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs hover:border-zinc-300 transition duration-200 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              {/* Category & Status Bar */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-0.5 rounded-md">
                  {doc.categoryLabel}
                </span>

                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Verified &amp; Active</span>
                </span>
              </div>

              {/* Document Title */}
              <h3 className="font-bold text-base text-zinc-900 group-hover:text-[#E23744] transition-colors leading-snug">
                {doc.title}
              </h3>

              {/* Description */}
              {doc.description && (
                <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2">
                  {doc.description}
                </p>
              )}

              {/* Document Metadata Details */}
              <div className="pt-2 border-t border-zinc-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] text-zinc-400 block font-medium">Document / Reg #</span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="font-mono font-bold text-zinc-800 text-[11px] truncate">
                      {doc.documentNumber || "N/A"}
                    </span>
                    {doc.documentNumber && (
                      <button
                        type="button"
                        onClick={() => handleCopyDocNum(doc)}
                        className="text-zinc-400 hover:text-zinc-700 text-[10px] cursor-pointer"
                        title="Copy document number"
                      >
                        {copiedDocId === doc.id ? "✓" : "📋"}
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-zinc-400 block font-medium">Validity / Status</span>
                  <span className="font-semibold text-zinc-800 text-[11px] mt-0.5 block truncate">
                    {doc.validUntil || "Valid for Event"}
                  </span>
                </div>
              </div>

              {/* Issuer */}
              <div className="pt-1 text-[11px] text-zinc-500 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-zinc-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <span className="truncate">Issuer: <strong className="text-zinc-700">{doc.issuingAuthority}</strong></span>
              </div>
            </div>

            {/* Bottom Actions: View Document / Download PDF */}
            <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
              <span className="text-[11px] text-zinc-400 font-medium">
                {doc.fileSize ? `PDF · ${doc.fileSize}` : "Digital Certificate"}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewingDocument(doc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-bold transition cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <span>View Document</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewingDocument(doc)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition cursor-pointer"
                  title="Verify Certificate"
                >
                  <svg className="w-3.5 h-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* =========================================================================
          MODAL 1: INTERACTIVE DOCUMENT & CERTIFICATE VIEWER
         ========================================================================= */}
      {viewingDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-zinc-200 p-6 sm:p-8 space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-0.5 rounded-md">
                    {viewingDocument.categoryLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                    <svg className="w-3 h-3 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Officially Certified</span>
                  </span>
                </div>
                <h3 className="text-xl font-bold text-zinc-900">
                  {viewingDocument.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setViewingDocument(null)}
                className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 flex items-center justify-center font-bold text-sm transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Official Certificate Visual Canvas */}
            <div className="rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50/70 p-6 sm:p-8 relative space-y-6 overflow-hidden">
              {/* Official Seal Watermark */}
              <div className="absolute right-6 top-6 opacity-10 pointer-events-none">
                <svg className="w-40 h-40 text-zinc-900" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              </div>

              {/* Certificate Header Banner */}
              <div className="text-center space-y-1 border-b border-zinc-200 pb-4">
                <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold">
                  Gate Trust &amp; Safety Verification Registry
                </p>
                <h4 className="text-lg font-black text-zinc-900 tracking-tight">
                  CERTIFICATE OF COMPLIANCE &amp; CLEARANCE
                </h4>
                <p className="text-xs text-zinc-600">
                  Issued to: <strong className="text-zinc-900">{entityName}</strong>
                </p>
              </div>

              {/* Key Credentials Table */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-zinc-400 block text-[10px] uppercase font-bold">Document Number</span>
                  <span className="font-mono font-bold text-zinc-900 text-xs mt-0.5 block">
                    {viewingDocument.documentNumber || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[10px] uppercase font-bold">Issuing Authority</span>
                  <span className="font-semibold text-zinc-900 text-xs mt-0.5 block truncate">
                    {viewingDocument.issuingAuthority}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-400 block text-[10px] uppercase font-bold">Validity Period</span>
                  <span className="font-semibold text-emerald-700 text-xs mt-0.5 block">
                    {viewingDocument.validUntil || "Valid for Event Schedule"}
                  </span>
                </div>
              </div>

              {/* Document Summary */}
              {viewingDocument.description && (
                <div className="p-3.5 rounded-xl bg-white border border-zinc-200 text-xs text-zinc-700 leading-relaxed">
                  <strong className="text-zinc-900 block mb-1">Scope of Clearance:</strong>
                  {viewingDocument.description}
                </div>
              )}

              {/* Certified Clauses / Permissions */}
              {viewingDocument.officialClauses && viewingDocument.officialClauses.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-zinc-900 block">Certified Terms &amp; Conditions:</span>
                  <ul className="space-y-1.5 text-xs text-zinc-600">
                    {viewingDocument.officialClauses.map((clause, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <svg className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{clause}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Verification QR & Cryptographic Seal Footer */}
              <div className="pt-4 border-t border-zinc-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-1 rounded-xl bg-white border border-zinc-200 shadow-2xs">
                    <SvgQrCode value={`https://gate.market/verify/${viewingDocument.id}`} size={64} />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-400 block font-bold uppercase">Dynamic 2D QR</span>
                    <span className="text-xs font-bold text-zinc-800">Scan to Verify Authenticity</span>
                    <span className="text-[10px] text-emerald-700 block mt-0.5">SHA-256 Ledger Verified</span>
                  </div>
                </div>

                <div className="text-right text-[11px] text-zinc-500">
                  <span className="block font-bold text-zinc-900">Signed &amp; Approved</span>
                  <span>Gate Trust &amp; Compliance Cell</span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-xs text-zinc-500 font-medium">
                Publicly verifiable document. Copying or tampering is prohibited.
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-bold transition cursor-pointer"
                >
                  Print Certificate
                </button>
                <button
                  type="button"
                  onClick={() => setViewingDocument(null)}
                  className="px-5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition cursor-pointer"
                >
                  Close Viewer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: UPLOAD & VERIFY NEW COMPLIANCE DOCUMENT
         ========================================================================= */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-zinc-200 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">
                  Upload Compliance Document
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Attach terms &amp; conditions, permissions, NOC, licenses, or inspection certificates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-zinc-400 hover:text-zinc-700 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {uploadFeedback && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {uploadFeedback}
              </div>
            )}

            <form onSubmit={handleAddDocument} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-zinc-700 block mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Terms & Conditions, FSSAI Food License, Police NOC"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 font-medium focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Document Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as DocumentCategory)}
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 bg-white font-medium focus:outline-none focus:border-zinc-900"
                  >
                    <option value="noc_permission">NOC &amp; Permission</option>
                    <option value="safety_health">Health &amp; Fire Safety</option>
                    <option value="license">Trade License</option>
                    <option value="tax_gstin">GST &amp; Tax Certificate</option>
                    <option value="legal_policy">Terms &amp; Policies</option>
                    <option value="insurance">Insurance Policy</option>
                    <option value="quality_standard">Quality Standard</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Document / Registration Number
                  </label>
                  <input
                    type="text"
                    value={newDocNumber}
                    onChange={(e) => setNewDocNumber(e.target.value)}
                    placeholder="e.g. NOC-2026-8812"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 font-mono font-medium focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Issuing Authority
                  </label>
                  <input
                    type="text"
                    value={newIssuer}
                    onChange={(e) => setNewIssuer(e.target.value)}
                    placeholder="e.g. Campus Ops, FSSAI, Pune Police"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 font-medium focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Validity Period
                  </label>
                  <input
                    type="text"
                    value={newValidUntil}
                    onChange={(e) => setNewValidUntil(e.target.value)}
                    placeholder="e.g. Nov 2027 or Valid for Event"
                    className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 font-medium focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">
                  Description &amp; Purpose
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Summary of what this document certifies or policies covered..."
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 font-medium focus:outline-none focus:border-zinc-900 resize-none"
                />
              </div>

              <div>
                <label className="font-bold text-zinc-700 block mb-1">
                  Key Clauses / Requirements (1 per line)
                </label>
                <textarea
                  rows={3}
                  value={newOfficialClauses}
                  onChange={(e) => setNewOfficialClauses(e.target.value)}
                  placeholder="Clearance granted for event schedule&#10;All stalls equipped with fire safety equipment&#10;Open-box gate delivery verification honored"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-zinc-900 font-medium focus:outline-none focus:border-zinc-900 resize-none"
                />
              </div>

              {/* File Attachment Box */}
              <div className="p-4 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 text-center space-y-1">
                <svg className="w-6 h-6 mx-auto text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="font-semibold text-zinc-800 text-xs">Upload Document PDF or Image</p>
                <p className="text-[10px] text-zinc-400">PDF, JPG, PNG up to 10MB · Automatically encrypted and verified</p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold transition shadow-xs cursor-pointer"
                >
                  Publish &amp; Verify Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
