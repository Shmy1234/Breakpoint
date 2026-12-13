"use client";

import React from "react";
import { Download } from "lucide-react";
import { MotionButton } from "@/components/ui/MotionButton";
import type { BreakpointRun } from "@/server/runs/types";

export function ReportExporter({ run }: { run: BreakpointRun }) {
  function downloadJson() {
    const blob = new Blob([JSON.stringify(run, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${run.id}-evidence.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <MotionButton
      onClick={downloadJson}
      variant="secondary"
      icon={<Download className="w-4 h-4" />}
    >
      Export evidence JSON
    </MotionButton>
  );
}
