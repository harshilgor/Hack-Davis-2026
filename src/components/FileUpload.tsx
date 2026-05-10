"use client";

import { Button } from "@heroui/react";
import { useCallback, useRef, useState } from "react";

export interface FileSlot {
  id: string;
  label: string;
  accept: string;
  required: boolean;
  description: string;
}

export const REQUIRED_FILES: FileSlot[] = [
  {
    id: "application-form",
    label: "Application / Project Form",
    accept: ".pdf,.doc,.docx",
    required: true,
    description: "Interconnection application with project details, capacity, POI",
  },
  {
    id: "one-line-diagram",
    label: "One-Line Diagram",
    accept: ".pdf,.png,.jpg,.jpeg,.svg,.dxf",
    required: true,
    description: "Single-line diagram showing bus topology and connections",
  },
  {
    id: "equipment-data",
    label: "Equipment Data Sheets",
    accept: ".pdf,.xlsx,.csv",
    required: true,
    description: "Generator, transformer, and inverter specifications",
  },
  {
    id: "reactive-curve",
    label: "Reactive Capability Curve",
    accept: ".pdf,.png,.jpg,.jpeg,.csv",
    required: true,
    description: "P-Q capability curve with MVAR limits",
  },
  {
    id: "dymac-model",
    label: "Dynamic Model (.dymac)",
    accept: ".dymac,.dyr,.txt",
    required: true,
    description: "Machine dynamic model parameters for stability studies",
  },
];

export const OPTIONAL_FILES: FileSlot[] = [
  {
    id: "raw-file",
    label: "PSS/E Raw File (.raw)",
    accept: ".raw,.RAW,.txt",
    required: false,
    description: "PSS/E raw data file with bus/branch/gen records",
  },
  {
    id: "sav-file",
    label: "PSS/E Saved Case (.sav)",
    accept: ".sav,.SAV",
    required: false,
    description: "PSS/E saved case file",
  },
  {
    id: "idp-models",
    label: "IDP Project Models",
    accept: ".pdf,.xlsx,.csv,.txt",
    required: false,
    description: "Independent Developer project model files",
  },
  {
    id: "weather-data",
    label: "Weather Data",
    accept: ".csv,.xlsx,.json,.txt",
    required: false,
    description: "Site weather data for generation profiles",
  },
  {
    id: "pspy-templates",
    label: "PSPY Templates & Mappings",
    accept: ".json,.csv,.xlsx,.yaml,.txt",
    required: false,
    description: "File checklist, PSC field mappings, model type mappings, rules, report templates",
  },
];

interface FileUploadProps {
  onFilesReady: (files: File[]) => void;
  isProcessing: boolean;
}

export default function FileUpload({ onFilesReady, isProcessing }: FileUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFileSelect = useCallback((slotId: string, file: File | null) => {
    setUploadedFiles((prev) => {
      if (!file) {
        const next = { ...prev };
        delete next[slotId];
        return next;
      }
      return { ...prev, [slotId]: file };
    });
  }, []);

  const requiredCount = REQUIRED_FILES.filter((s) => uploadedFiles[s.id]).length;
  const totalFiles = Object.keys(uploadedFiles).length;
  const allRequiredUploaded = requiredCount === REQUIRED_FILES.length;

  function handleProcess() {
    const files = Object.values(uploadedFiles);
    if (files.length === 0) return;
    onFilesReady(files);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm text-white">Upload Project Files</h3>
          <p className="text-[10px] text-[#666] mt-0.5">
            {totalFiles} file{totalFiles !== 1 ? "s" : ""} selected
            {" \u00b7 "}
            {requiredCount}/{REQUIRED_FILES.length} required
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          isDisabled={totalFiles === 0 || isProcessing}
          isPending={isProcessing}
          onPress={handleProcess}
        >
          {isProcessing ? "Processing..." : "Extract with AI"}
        </Button>
      </div>

      <section className="mb-5">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-2">
          Required Files
        </p>
        <div className="grid grid-cols-1 gap-2">
          {REQUIRED_FILES.map((slot) => (
            <FileSlotRow
              key={slot.id}
              slot={slot}
              file={uploadedFiles[slot.id] || null}
              onSelect={(f) => handleFileSelect(slot.id, f)}
              inputRef={(el) => { inputRefs.current[slot.id] = el; }}
            />
          ))}
        </div>
      </section>

      <section>
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-2">
          Optional Files
        </p>
        <div className="grid grid-cols-1 gap-2">
          {OPTIONAL_FILES.map((slot) => (
            <FileSlotRow
              key={slot.id}
              slot={slot}
              file={uploadedFiles[slot.id] || null}
              onSelect={(f) => handleFileSelect(slot.id, f)}
              inputRef={(el) => { inputRefs.current[slot.id] = el; }}
            />
          ))}
        </div>
      </section>

      {!allRequiredUploaded && totalFiles > 0 && (
        <p className="text-[10px] text-[#999] mt-3">
          Missing required files will reduce extraction accuracy. You can still process with what you have.
        </p>
      )}
    </div>
  );
}

function FileSlotRow({
  slot,
  file,
  onSelect,
  inputRef,
}: {
  slot: FileSlot;
  file: File | null;
  onSelect: (f: File | null) => void;
  inputRef: (el: HTMLInputElement | null) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex items-center gap-3 border border-[#333] px-3 py-2 group hover:border-[#555]">
      <div className="flex-1 min-w-0">
        <p className="text-xs text-white truncate">
          {slot.label}
          {slot.required && <span className="text-[#666] ml-1">*</span>}
        </p>
        {file ? (
          <p className="text-[10px] text-[#999] truncate">
            {file.name} ({(file.size / 1024).toFixed(0)} KB)
          </p>
        ) : (
          <p className="text-[10px] text-[#555]">{slot.description}</p>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {file && (
          <button
            onClick={() => onSelect(null)}
            className="text-[10px] text-[#666] hover:text-white cursor-pointer"
          >
            Remove
          </button>
        )}
        <button
          onClick={() => fileInputRef.current?.click()}
          className={`text-[10px] px-2 py-0.5 cursor-pointer border ${
            file
              ? "text-[#999] border-[#555] hover:border-white hover:text-white"
              : "text-white border-white bg-transparent"
          }`}
        >
          {file ? "Replace" : "Choose"}
        </button>
        <input
          ref={(el) => {
            fileInputRef.current = el;
            inputRef(el);
          }}
          type="file"
          accept={slot.accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] || null;
            onSelect(f);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
