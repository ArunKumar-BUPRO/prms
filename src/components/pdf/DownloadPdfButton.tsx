"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { PressReleaseRecord } from "@/types/frontend";
import { Button } from "@/components/ui/button";

export function DownloadPdfButton({
  release,
  label = "Download Official PDF",
  variant = "default",
  size = "sm",
  className,
}: {
  release: PressReleaseRecord;
  label?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const [generating, setGenerating] = React.useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const [{ pdf }, { PressReleasePdf }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./PressReleasePdf"),
      ]);

      const blob = await pdf(<PressReleasePdf release={release} />).toBlob();
      const url = URL.createObjectURL(blob);
      const safeRef = release.reference_number.replace(/[^a-zA-Z0-9_-]/g, "_");
      const link = document.createElement("a");
      link.href = url;
      link.download = `${safeRef}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Downloaded ${safeRef}.pdf`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate official PDF.";
      toast.error(message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleDownload}
      disabled={generating}
      className={className}
    >
      {generating ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Download className="size-4" />
      )}
      <span>{generating ? "Generating..." : label}</span>
    </Button>
  );
}
