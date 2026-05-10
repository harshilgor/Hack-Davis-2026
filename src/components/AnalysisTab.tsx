"use client";

import { Card, Table } from "@heroui/react";
import { useApp } from "@/store/useStore";

const STATS = [
  {
    value: "82 / 100",
    label: "Queue Risk",
    severity: "High Risk",
    detail: "847 MW active ahead \u00b7 71% withdrawal rate",
  },
  {
    value: "61 / 100",
    label: "Readiness",
    severity: "Needs Work",
    detail: "3 critical items missing",
  },
  {
    value: "5.2 years",
    label: "Timeline",
    severity: "Most Likely",
    detail: "Best 3.8 \u00b7 Worst 8.1 years",
  },
  {
    value: "High",
    label: "Upgrade Exposure",
    severity: "$45M\u2013$90M estimated",
    detail: "Based on similar nearby projects",
  },
];

const NEXT_STEPS = [
  "Secure site control documentation and submit to the ISO as soon as possible.",
  "Engage a transmission consultant to review the preliminary system impact study.",
  "File interconnection application amendments to reflect updated capacity and POI.",
  "Model the project in PSS/E and run N-1 contingency analysis against the local network.",
  "Monitor withdrawal activity in the queue cluster \u2014 positions may improve within 6 months.",
];

const NEARBY_PROJECTS = [
  { id: "1", name: "Desert Sun 300", mw: 300, type: "Solar", status: "Active", distance: "4.2 mi", stage: "Phase 2" },
  { id: "2", name: "Mesa Wind 120", mw: 120, type: "Wind", status: "Withdrawn", distance: "7.8 mi", stage: "Phase 1" },
  { id: "3", name: "Cactus BESS 80", mw: 80, type: "BESS", status: "Active", distance: "11.3 mi", stage: "Phase 3" },
  { id: "4", name: "Ironwood Solar 250", mw: 250, type: "Solar", status: "Active", distance: "15.1 mi", stage: "Phase 2" },
  { id: "5", name: "Ridgeline Wind 180", mw: 180, type: "Wind", status: "Withdrawn", distance: "18.6 mi", stage: "Phase 1" },
  { id: "6", name: "Valley Storage 60", mw: 60, type: "BESS", status: "Active", distance: "22.0 mi", stage: "Phase 2" },
];

export default function AnalysisTab() {
  const { state } = useApp();
  const p = state.currentProject!;

  return (
    <div className="p-6 overflow-y-auto flex-1">
      <div className="mb-6">
        <h2 className="text-base text-white">
          {p.name} &mdash; {p.location}
        </h2>
        <p className="text-xs text-[#999] mt-0.5">
          {p.type} &middot; {p.capacityMW} MW
          {p.targetCOD ? ` \u00b7 COD ${p.targetCOD}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-8">
        {STATS.map((s) => (
          <Card key={s.label} className="p-4 !rounded-none">
            <p className="text-xl text-white font-normal">{s.value}</p>
            <p className="text-xs text-[#999] mt-1">{s.label}</p>
            <p className="text-xs text-[#999] mt-0.5">{s.severity}</p>
            <p className="text-[10px] text-[#666] mt-1">{s.detail}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4 !rounded-none mb-6">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Summary
        </p>
        <p className="text-sm text-[#ccc] leading-relaxed">
          This project faces elevated queue risk due to high congestion at the
          target point of interconnection. There are approximately 847 MW of
          active capacity ahead in the queue, with a historical withdrawal rate
          of 71% in this cluster. While withdrawals may eventually free up
          capacity, the timeline to commercial operation is estimated at 5.2
          years under the most likely scenario. Network upgrade costs in this
          area have historically ranged from $45M to $90M for projects of similar
          size and voltage class. Critical readiness items remain outstanding,
          including site control and a finalized system impact study.
        </p>
      </Card>

      <section className="mb-6">
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Next Steps
        </p>
        <ol className="list-decimal list-inside space-y-1.5">
          {NEXT_STEPS.map((step, i) => (
            <li key={i} className="text-sm text-white">
              {step}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <p className="text-[10px] text-[#666] uppercase tracking-widest mb-3">
          Nearby Queue Projects
        </p>
        <Table variant="secondary" className="border border-[#333]">
          <Table.ScrollContainer>
            <Table.Content aria-label="Nearby Queue Projects">
              <Table.Header>
                <Table.Column isRowHeader>Project Name</Table.Column>
                <Table.Column>MW</Table.Column>
                <Table.Column>Type</Table.Column>
                <Table.Column>Status</Table.Column>
                <Table.Column>Distance</Table.Column>
                <Table.Column>Queue Stage</Table.Column>
              </Table.Header>
              <Table.Body>
                {NEARBY_PROJECTS.map((row) => {
                  const dim = row.status === "Withdrawn";
                  const cls = dim ? "text-[#666]" : "text-white";
                  return (
                    <Table.Row key={row.id} className={cls}>
                      <Table.Cell className={cls}>{row.name}</Table.Cell>
                      <Table.Cell className={cls}>{row.mw}</Table.Cell>
                      <Table.Cell className={cls}>{row.type}</Table.Cell>
                      <Table.Cell className={cls}>{row.status}</Table.Cell>
                      <Table.Cell className={cls}>{row.distance}</Table.Cell>
                      <Table.Cell className={cls}>{row.stage}</Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </section>
    </div>
  );
}
