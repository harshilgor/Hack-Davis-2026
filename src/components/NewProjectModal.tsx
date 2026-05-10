"use client";

import {
  Button,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
} from "@heroui/react";
import { useApp, Project } from "@/store/useStore";
import { useState } from "react";
import * as api from "@/lib/api-client";

const PROJECT_TYPES = ["Solar", "Wind", "BESS", "Hybrid", "Data Center", "Other"];
const VOLTAGE_LEVELS = ["115 kV", "230 kV", "500 kV", "Other"];

export default function NewProjectModal() {
  const { state, dispatch } = useApp();
  const [form, setForm] = useState({
    name: "",
    type: "Solar",
    capacityMW: "",
    location: "",
    targetPOI: "",
    targetCOD: "",
    voltageLevel: "",
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!state.showNewProjectModal) return null;

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCreate() {
    if (!form.name.trim() || !form.location.trim()) return;
    setCreating(true);
    setError(null);

    try {
      const backendProject = await api.createProject({
        name: form.name,
        type: form.type,
        capacityMW: Number(form.capacityMW) || undefined,
        location: form.location,
        targetPOI: form.targetPOI || undefined,
        targetCOD: form.targetCOD || undefined,
        voltageLevel: form.voltageLevel || undefined,
      });

      const legacyProject: Project = {
        id: backendProject.id,
        name: backendProject.name,
        type: backendProject.type,
        capacityMW: backendProject.capacityMW ?? 0,
        location: backendProject.location ?? "",
        targetPOI: backendProject.targetPOI,
        targetCOD: backendProject.targetCOD,
        voltageLevel: backendProject.voltageLevel,
        status: "Draft",
        createdAt: backendProject.createdAt,
      };

      dispatch({ type: "ADD_PROJECT", project: legacyProject });
      dispatch({ type: "SET_AGENTIC_PROJECT", project: backendProject });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setCreating(false);
    }
  }

  function handleClose() {
    dispatch({ type: "TOGGLE_MODAL", show: false });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85">
      <div className="w-full max-w-lg bg-black border border-white p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-base text-white mb-6">New Project</h2>

        {error && (
          <div className="border border-red-900 bg-red-950/30 px-3 py-2 text-xs text-red-400 mb-4">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-4 mb-6">
          <TextField className="w-full">
            <Label>Project Name</Label>
            <Input
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </TextField>

          <Select
            className="w-full"
            placeholder="Select type"
            selectedKey={form.type}
            onSelectionChange={(key) => update("type", String(key))}
          >
            <Label>Project Type</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {PROJECT_TYPES.map((t) => (
                  <ListBox.Item key={t} id={t} textValue={t}>
                    {t}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          <TextField className="w-full">
            <Label>Capacity (MW)</Label>
            <Input
              type="number"
              value={form.capacityMW}
              onChange={(e) => update("capacityMW", e.target.value)}
            />
          </TextField>

          <TextField className="w-full">
            <Label>Location</Label>
            <Input
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
              placeholder="Address or coordinates"
            />
          </TextField>

          <TextField className="w-full">
            <Label>
              Target POI <span className="text-[#555]">Optional</span>
            </Label>
            <Input
              value={form.targetPOI}
              onChange={(e) => update("targetPOI", e.target.value)}
            />
          </TextField>

          <TextField className="w-full">
            <Label>
              Target COD <span className="text-[#555]">Optional</span>
            </Label>
            <Input
              type="number"
              value={form.targetCOD}
              onChange={(e) => update("targetCOD", e.target.value)}
              placeholder="e.g. 2028"
            />
          </TextField>

          <Select
            className="w-full"
            placeholder="Select..."
            selectedKey={form.voltageLevel || null}
            onSelectionChange={(key) => update("voltageLevel", String(key))}
          >
            <Label>
              Voltage Level <span className="text-[#555]">Optional</span>
            </Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {VOLTAGE_LEVELS.map((v) => (
                  <ListBox.Item key={v} id={v} textValue={v}>
                    {v}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>

        <Button
          variant="primary"
          fullWidth
          onPress={handleCreate}
          className="mb-3"
          isDisabled={creating || !form.name.trim() || !form.location.trim()}
          isPending={creating}
        >
          {creating ? "Creating..." : "Create Project"}
        </Button>
        <Button variant="ghost" size="sm" onPress={handleClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
