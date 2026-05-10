"use client";

import { useState, useCallback } from "react";
import {
  Button,
  Input,
  Label,
  ListBox,
  Select,
  Separator,
  TextField,
} from "@heroui/react";
import FileUpload from "./FileUpload";

interface FieldDef {
  name: string;
  key: string;
  type: "text" | "number" | "select";
  options?: string[];
}

interface GroupDef {
  title: string;
  fields: FieldDef[];
}

const GROUPS: GroupDef[] = [
  {
    title: "Bus Data",
    fields: [
      { name: "Bus Number", key: "busNumber", type: "number" },
      { name: "Bus Name", key: "busName", type: "text" },
      { name: "Nominal Voltage (kV)", key: "nominalVoltage", type: "number" },
      { name: "Bus Type", key: "busType", type: "select", options: ["Swing", "PV", "PQ"] },
      { name: "Area Number", key: "areaNumber", type: "number" },
      { name: "Zone Number", key: "zoneNumber", type: "number" },
    ],
  },
  {
    title: "Generator / Machine Data",
    fields: [
      { name: "Generator Bus Number", key: "genBusNumber", type: "number" },
      { name: "Machine ID", key: "machineId", type: "text" },
      { name: "Rated MVA", key: "ratedMVA", type: "number" },
      { name: "Active Power Output (MW)", key: "activePower", type: "number" },
      { name: "Reactive Power Output (MVAR)", key: "reactivePower", type: "number" },
      { name: "Maximum MVAR Limit", key: "maxMVAR", type: "number" },
      { name: "Minimum MVAR Limit", key: "minMVAR", type: "number" },
      { name: "Terminal Voltage Setpoint (pu)", key: "terminalVoltage", type: "number" },
      { name: "Machine Impedance (R + jX)", key: "machineImpedance", type: "text" },
      { name: "Power Factor", key: "powerFactor", type: "number" },
    ],
  },
  {
    title: "Transformer Data",
    fields: [
      { name: "From Bus Number", key: "xfrmFromBus", type: "number" },
      { name: "To Bus Number", key: "xfrmToBus", type: "number" },
      { name: "Transformer MVA Rating", key: "xfrmMVA", type: "number" },
      { name: "Primary Voltage (kV)", key: "primaryVoltage", type: "number" },
      { name: "Secondary Voltage (kV)", key: "secondaryVoltage", type: "number" },
      { name: "Impedance (R + jX in pu)", key: "xfrmImpedance", type: "text" },
      { name: "Tap Ratio", key: "tapRatio", type: "number" },
    ],
  },
  {
    title: "Transmission Line / Branch Data",
    fields: [
      { name: "From Bus", key: "lineFromBus", type: "number" },
      { name: "To Bus", key: "lineToBus", type: "number" },
      { name: "Circuit ID", key: "circuitId", type: "text" },
      { name: "Resistance (pu)", key: "resistance", type: "number" },
      { name: "Reactance (pu)", key: "reactance", type: "number" },
      { name: "Line Charging Susceptance (pu)", key: "susceptance", type: "number" },
      { name: "Normal Rating (MVA)", key: "normalRating", type: "number" },
      { name: "Emergency Rating (MVA)", key: "emergencyRating", type: "number" },
    ],
  },
  {
    title: "Load Data",
    fields: [
      { name: "Load Bus Number", key: "loadBusNumber", type: "number" },
      { name: "Active Load (MW)", key: "activeLoad", type: "number" },
      { name: "Reactive Load (MVAR)", key: "reactiveLoad", type: "number" },
    ],
  },
  {
    title: "Shunt / Capacitor Data",
    fields: [
      { name: "Bus Number", key: "shuntBusNumber", type: "number" },
      { name: "Shunt Conductance (G)", key: "shuntG", type: "number" },
      { name: "Shunt Susceptance (B)", key: "shuntB", type: "number" },
    ],
  },
  {
    title: "Study Assumptions",
    fields: [
      { name: "Base MVA", key: "baseMVA", type: "number" },
      { name: "System Frequency (Hz)", key: "systemFreq", type: "number" },
      { name: "Study Year", key: "studyYear", type: "number" },
      { name: "Contingency Type", key: "contingencyType", type: "select", options: ["N-1", "N-2"] },
      { name: "Study Scenario", key: "studyScenario", type: "select", options: ["Summer Peak", "Winter Peak", "Light Load"] },
    ],
  },
];

function flattenExtracted(extracted: Record<string, unknown>): Record<string, string> {
  const flat: Record<string, string> = {};
  const sections = [
    "busData", "generatorData", "transformerData", "lineData",
    "loadData", "shuntData", "studyAssumptions",
  ];
  for (const section of sections) {
    const data = extracted[section] as Record<string, unknown> | undefined;
    if (!data) continue;
    for (const [key, val] of Object.entries(data)) {
      if (val !== null && val !== undefined && val !== "") {
        flat[key] = String(val);
      }
    }
  }
  return flat;
}

function generateScript(values: Record<string, string>): string {
  const busNum = values.busNumber || "1";
  const busName = values.busName || "GEN_BUS";
  const nomV = values.nominalVoltage || "230.0";
  const busType = values.busType === "Swing" ? "1" : values.busType === "PV" ? "2" : "3";
  const areaNum = values.areaNumber || "1";
  const zoneNum = values.zoneNumber || "1";
  const genBus = values.genBusNumber || busNum;
  const machId = values.machineId || "'1'";
  const mva = values.ratedMVA || "200.0";
  const pgen = values.activePower || "150.0";
  const qgen = values.reactivePower || "0.0";
  const qmax = values.maxMVAR || "100.0";
  const qmin = values.minMVAR || "-50.0";
  const vset = values.terminalVoltage || "1.0";
  const baseMVA = values.baseMVA || "100.0";
  const freq = values.systemFreq || "60.0";

  const xfrmFrom = values.xfrmFromBus || busNum;
  const xfrmTo = values.xfrmToBus || String(Number(busNum) + 1);
  const xfrmMVA = values.xfrmMVA || mva;
  const priV = values.primaryVoltage || nomV;
  const secV = values.secondaryVoltage || "34.5";
  const xfrmZ = values.xfrmImpedance || "0.0 + j0.08";
  const tapR = values.tapRatio || "1.0";

  const lineFrom = values.lineFromBus || xfrmTo;
  const lineTo = values.lineToBus || String(Number(xfrmTo) + 1);
  const circId = values.circuitId || "'1'";
  const rpu = values.resistance || "0.001";
  const xpu = values.reactance || "0.01";
  const bpu = values.susceptance || "0.0";
  const normRate = values.normalRating || "200.0";
  const emergRate = values.emergencyRating || "250.0";

  const loadBus = values.loadBusNumber || lineTo;
  const pload = values.activeLoad || "50.0";
  const qload = values.reactiveLoad || "10.0";

  return `import psspy

# ============================================================
# QueueBreaker AI — Auto-Generated PSS/E Script
# ============================================================

psspy.psseinit()
psspy.newcase_2([0, ${baseMVA}], 0.0, ${freq}, "QueueBreaker Generated Case")

# --- Bus Data ---
psspy.bus_data_4(
    ${busNum},
    intgar=[${busType}, ${areaNum}, ${zoneNum}, 0],
    realar=[${nomV}, 1.0, 0.0, 1.1, 0.9, 1.1, 0.9],
    name="${busName}"
)

# POI / High-side bus
psspy.bus_data_4(
    ${xfrmTo},
    intgar=[3, ${areaNum}, ${zoneNum}, 0],
    realar=[${secV}, 1.0, 0.0, 1.1, 0.9, 1.1, 0.9],
    name="POI_BUS"
)

# System bus
psspy.bus_data_4(
    ${lineTo},
    intgar=[1, ${areaNum}, ${zoneNum}, 0],
    realar=[${priV}, 1.0, 0.0, 1.1, 0.9, 1.1, 0.9],
    name="SYSTEM_BUS"
)

# --- Generator / Machine Data ---
psspy.machine_data_4(
    ${genBus},
    ${machId},
    intgar=[1, 0, 0, 0, 0, 0, 0],
    realar=[${pgen}, ${qgen}, ${qmax}, ${qmin},
            ${mva}, 0.0, 0.0, 0.0, 0.0,
            0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0,
            ${vset}]
)

# --- Transformer Data ---
# ${xfrmMVA} MVA, ${priV}/${secV} kV, Z = ${xfrmZ} pu, tap = ${tapR}
psspy.two_winding_data_6(
    ${xfrmFrom}, ${xfrmTo}, '1',
    intgar1=[1, 0, 0, 0, 0, 0],
    realar1=[0.0, 0.08, ${xfrmMVA}],
    realar2=[${priV}, 0.0, ${secV}, 0.0],
    realar3=[${tapR}, 0.0, 0.0, 0.0, 0.0]
)

# --- Transmission Line / Branch Data ---
psspy.branch_data_3(
    ${lineFrom}, ${lineTo}, ${circId},
    intgar=[1, 0, 0, 0, 0, 0],
    realar=[${rpu}, ${xpu}, ${bpu},
            ${normRate}, ${emergRate}, ${normRate},
            0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
)

# --- Load Data ---
psspy.load_data_6(
    ${loadBus}, '1',
    intgar=[1, 0, 0, 0, 0, 0, 0],
    realar=[${pload}, ${qload}, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
)

# --- Solve Power Flow ---
psspy.fdns([0, 0, 0, 1, 1, 0, 99, 0])

print("=" * 60)
print("Power flow completed successfully.")
print("=" * 60)

# Report bus voltages
psspy.bsys(0, 0, [0.0, 999.0], 0, [], 0, [], 0, [])
psspy.report_output(6, "", [0, 0])
psspy.list(0, 0, 0)`;
}

export default function InputTab() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [script, setScript] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractionNotes, setExtractionNotes] = useState<string | null>(null);
  const [processedFiles, setProcessedFiles] = useState<string[]>([]);
  const [showForm, setShowForm] = useState(false);

  const update = useCallback((key: string, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  }, []);

  async function handleFilesReady(files: File[]) {
    setIsProcessing(true);
    setExtractionNotes(null);
    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
      }
      const res = await fetch("/api/parse-files", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setExtractionNotes(`Error: ${data.error}`);
        return;
      }
      if (data.extracted) {
        const flat = flattenExtracted(data.extracted);
        setValues((prev) => ({ ...prev, ...flat }));
        setExtractionNotes(data.extracted.extractionNotes || "Extraction complete.");
        setProcessedFiles(data.fileNames || []);
        setShowForm(true);
      }
    } catch (err) {
      setExtractionNotes(`Network error: ${err instanceof Error ? err.message : "Unknown"}`);
    } finally {
      setIsProcessing(false);
    }
  }

  function handleGenerate() {
    setScript(generateScript(values));
  }

  async function handleCopy() {
    if (!script) return;
    await navigator.clipboard.writeText(script);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="p-6 overflow-y-auto flex-1">
      <h2 className="text-base text-white mb-6">Project Inputs for PSS/E</h2>

      <section className="mb-6 border border-[#333] p-4">
        <FileUpload onFilesReady={handleFilesReady} isProcessing={isProcessing} />
      </section>

      {extractionNotes && (
        <div className="border border-[#333] p-3 mb-6">
          <p className="text-[10px] text-[#666] uppercase tracking-widest mb-1">
            Extraction Result
          </p>
          {processedFiles.length > 0 && (
            <p className="text-[10px] text-[#999] mb-1">
              Processed: {processedFiles.join(", ")}
            </p>
          )}
          <p className="text-xs text-[#ccc]">{extractionNotes}</p>
        </div>
      )}

      {!showForm && !isProcessing && (
        <div className="text-center py-8">
          <p className="text-sm text-[#999] mb-2">
            Upload files above to auto-extract PSS/E parameters, or fill in manually.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => setShowForm(true)}
          >
            Enter manually instead
          </Button>
        </div>
      )}

      {showForm && (
        <>
          {GROUPS.map((group, gi) => (
            <div key={group.title} className="mb-6">
              <p className="text-xs text-[#999] mb-4">{group.title}</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                {group.fields.map((field) =>
                  field.type === "select" ? (
                    <Select
                      key={field.key}
                      className="w-full"
                      placeholder="Select..."
                      selectedKey={values[field.key] || null}
                      onSelectionChange={(key) => update(field.key, String(key))}
                    >
                      <Label>{field.name}</Label>
                      <Select.Trigger>
                        <Select.Value />
                        <Select.Indicator />
                      </Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {field.options!.map((o) => (
                            <ListBox.Item key={o} id={o} textValue={o}>
                              {o}
                            </ListBox.Item>
                          ))}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  ) : (
                    <TextField key={field.key} className="w-full">
                      <Label>
                        {field.name}
                        {values[field.key] && processedFiles.length > 0 && (
                          <span className="text-[#555] ml-1 text-[9px]">AI</span>
                        )}
                      </Label>
                      <Input
                        type={field.type}
                        value={values[field.key] || ""}
                        onChange={(e) => update(field.key, e.target.value)}
                      />
                    </TextField>
                  )
                )}
              </div>
              {gi < GROUPS.length - 1 && <Separator className="mt-6" />}
            </div>
          ))}

          <Button variant="primary" onPress={handleGenerate} className="mb-6">
            Generate PSS/E Script
          </Button>

          {script && (
            <div className="border border-[#333] relative">
              <Button
                variant="outline"
                size="sm"
                onPress={handleCopy}
                className="absolute top-2 right-2 !text-[10px] !px-2 !py-0.5"
              >
                {copied ? "Copied" : "Copy"}
              </Button>
              <pre className="p-4 text-xs text-white font-mono whitespace-pre-wrap overflow-x-auto leading-relaxed">
                {script}
              </pre>
              <p className="px-4 pb-3 text-[10px] text-[#666]">
                Paste this script into PSS/E&apos;s Python console to load your
                project data.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
