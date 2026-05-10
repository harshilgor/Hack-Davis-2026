"use client";

import { useState } from "react";
import { Button, Table, TextArea } from "@heroui/react";

const PLACEHOLDER_SUMMARY = `The PSS/E output indicates two thermal overloads and one voltage violation under N-1 contingency conditions. Line segment BUS-1042 to BUS-1087 is loaded at 118% of its normal rating, which constitutes a critical thermal violation. A secondary overload was detected on the 230/115 kV transformer at 104% loading. Bus 1087 shows a voltage of 0.91 pu, below the 0.95 pu minimum threshold. These violations suggest that network upgrades will be required before the project can achieve full output under contingency conditions.`;

const VIOLATIONS = [
  { id: "1", element: "Line 1042-1087", type: "Thermal Overload", severity: "Critical", value: "118%", threshold: "100%" },
  { id: "2", element: "XFMR 230/115 kV", type: "Thermal Overload", severity: "Moderate", value: "104%", threshold: "100%" },
  { id: "3", element: "Bus 1087", type: "Voltage Violation", severity: "Moderate", value: "0.91 pu", threshold: "0.95 pu" },
  { id: "4", element: "Gen Unit 1", type: "Stability Issue", severity: "Minor", value: "12.3 deg", threshold: "15.0 deg" },
];

const UPGRADES = [
  "Line reconductoring or rebuild of the 1042-1087 segment (estimated $15M\u2013$25M).",
  "Transformer replacement or addition of parallel unit at the 230/115 kV station.",
  "Capacitor bank installation at Bus 1087 for voltage support.",
  "Possible SVC or STATCOM for dynamic reactive compensation.",
];

const ACTIONS = [
  "Request a detailed facilities study from the ISO to confirm upgrade scope and cost allocation.",
  "Evaluate whether reducing project capacity below 180 MW eliminates the thermal violations.",
  "Coordinate with adjacent queue projects to explore shared upgrade cost arrangements.",
  "Commission an independent power flow study to validate findings before the next study phase.",
];

export default function OutputTab() {
  const [rawOutput, setRawOutput] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleAnalyze() {
    if (!rawOutput.trim()) return;
    setAnalyzed(true);
  }

  async function handleCopySummary() {
    const text = `Output Summary\n\n${PLACEHOLDER_SUMMARY}\n\nDetected Violations\n${VIOLATIONS.map(
      (v) => `${v.element}: ${v.type} (${v.severity}) - ${v.value} vs ${v.threshold}`
    ).join("\n")}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!analyzed) {
    return (
      <div className="p-6 flex-1 flex flex-col">
        <p className="text-sm text-[#999] mb-6 text-center pt-12">
          Paste your PSS/E output below to generate a summary.
        </p>
        <TextArea
          value={rawOutput}
          onChange={(e) => setRawOutput(e.target.value)}
          placeholder="Paste raw PSS/E output here..."
          className="w-full flex-1 min-h-[300px] font-mono text-xs !resize-none"
        />
        <div className="mt-4">
          <Button variant="primary" onPress={handleAnalyze}>
            Analyze Output
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 overflow-y-auto flex-1">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-base text-white">Analysis Results</h2>
        <Button
          variant="ghost"
          size="sm"
          onPress={() => setShowRaw(!showRaw)}
        >
          {showRaw ? "Hide Raw Output" : "View Raw Output"}
        </Button>
      </div>

      {showRaw && (
        <div className="border border-[#333] mb-6">
          <pre className="p-4 text-xs text-[#999] font-mono whitespace-pre-wrap max-h-[200px] overflow-y-auto">
            {rawOutput}
          </pre>
        </div>
      )}

      <div className="border border-[#333] p-4 mb-6">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Output Summary
        </p>
        <p className="text-sm text-[#ccc] leading-relaxed">
          {PLACEHOLDER_SUMMARY}
        </p>
      </div>

      <section className="mb-6">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Detected Violations
        </p>
        <Table variant="secondary" className="border border-[#333]">
          <Table.ScrollContainer>
            <Table.Content aria-label="Detected Violations">
              <Table.Header>
                <Table.Column isRowHeader>Element Name</Table.Column>
                <Table.Column>Type</Table.Column>
                <Table.Column>Severity</Table.Column>
                <Table.Column>Value</Table.Column>
                <Table.Column>Threshold</Table.Column>
              </Table.Header>
              <Table.Body>
                {VIOLATIONS.map((v) => {
                  const dim = v.severity === "Minor";
                  const cls = dim ? "text-[#666]" : "text-white";
                  return (
                    <Table.Row key={v.id} className={cls}>
                      <Table.Cell className={cls}>{v.element}</Table.Cell>
                      <Table.Cell className={cls}>{v.type}</Table.Cell>
                      <Table.Cell className={cls}>{v.severity}</Table.Cell>
                      <Table.Cell className={cls}>{v.value}</Table.Cell>
                      <Table.Cell className={cls}>{v.threshold}</Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </section>

      <section className="mb-6">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Likely Upgrades
        </p>
        <ul className="space-y-1.5">
          {UPGRADES.map((u, i) => (
            <li key={i} className="text-sm text-white flex gap-2">
              <span className="text-[#666] shrink-0">&bull;</span>
              {u}
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-8">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Recommended Actions
        </p>
        <ol className="list-decimal list-inside space-y-1.5">
          {ACTIONS.map((a, i) => (
            <li key={i} className="text-sm text-white">
              {a}
            </li>
          ))}
        </ol>
      </section>

      <div className="flex gap-3">
        <Button variant="outline" size="sm" onPress={handleCopySummary}>
          {copied ? "Copied" : "Copy Summary"}
        </Button>
        <Button variant="outline" size="sm" onPress={() => window.print()}>
          Download as PDF
        </Button>
      </div>
    </div>
  );
}
