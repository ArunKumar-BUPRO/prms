import { cn } from "cn";
import type { ReleaseStatus } from "@/generated/prisma/enums";
import { formatOfficialDate } from "@/lib/format";
import { InstitutionalSeal } from "./institutional-seal";
import { ReferenceBadge } from "./status-badge";

export interface LetterheadPreviewProps {
  referenceNumber?: string;
  title?: string;
  content?: string;
  releaseDate?: string | Date;
  categoryName?: string;
  departmentName?: string;
  districtName?: string;
  language?: string;
  status?: ReleaseStatus;
  className?: string;
}

export function PressReleaseLetterhead({
  referenceNumber,
  title,
  content,
  releaseDate,
  categoryName,
  departmentName,
  districtName,
  language = "English",
  status,
  className,
}: LetterheadPreviewProps) {
  const displayRef = referenceNumber || "DRAFT";
  const displayTitle = title?.trim() || "Untitled Official Press Release";
  const displayContent =
    content?.trim() ||
    "Begin drafting the official statement in the editor pane. Paragraphs and structured notices will appear here exactly as typeset on the university letterhead.";

  const paragraphs = displayContent
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article
      className={cn(
        "overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)]",
        className
      )}
    >
      {/* Oxford Navy Top Masthead Band */}
      <div className="h-1.5 w-full bg-[#0F172A]" />
      <div className="h-0.5 w-full bg-[#B45309]/70" />

      <div className="p-6 sm:p-8 lg:p-10">
        {/* Institutional Header */}
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <InstitutionalSeal className="mt-0.5 size-12 shrink-0" />
            <div>
              <h2 className="font-serif text-lg leading-tight font-semibold tracking-tight text-[#0F172A] sm:text-xl">
                Office of the Public Relations Officer
              </h2>
              <p className="mt-0.5 text-xs font-medium tracking-wide text-slate-600 uppercase">
                Public Relations &amp; Media Cell · University Directorate
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {departmentName || "Department pending"}
                {districtName ? ` · ${districtName} Campus` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <ReferenceBadge referenceNumber={displayRef} />
            <span className="text-xs text-slate-600 tabular-nums">
              {formatOfficialDate(releaseDate)}
            </span>
          </div>
        </header>

        {/* Release Classification Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          <span>Official Press Note · For Immediate Release</span>
          <div className="flex items-center gap-2">
            {categoryName ? (
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 normal-case tracking-normal font-medium">
                {categoryName}
              </span>
            ) : null}
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 normal-case tracking-normal font-medium">
              {language}
            </span>
            {status ? (
              <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600 font-medium">
                {status.replace("_", " ")}
              </span>
            ) : null}
          </div>
        </div>

        {/* Serif Headline */}
        <h1 className="mt-6 font-serif text-2xl leading-[1.22] font-semibold tracking-tight text-balance text-[#0F172A] sm:text-[26px]">
          {displayTitle}
        </h1>

        {/* Dateline */}
        {districtName ? (
          <p className="mt-4 font-serif text-sm font-medium text-slate-700">
            <span className="tracking-wide uppercase">{districtName}</span>
            {releaseDate ? `, ${formatOfficialDate(releaseDate)} —` : " —"}
          </p>
        ) : null}

        {/* Body Copy */}
        <div className="mt-4 max-w-[68ch] space-y-4 font-serif text-[15px] leading-[1.72] text-slate-800">
          {paragraphs.map((paragraph, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
        </div>

        {/* Signatory Footer */}
        <footer className="mt-10 border-t border-slate-200 pt-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="text-xs leading-relaxed text-slate-500">
              <p className="font-medium text-slate-700">Media Enquiries</p>
              <p>Public Relations &amp; Media Cell</p>
              <p>{districtName || "University Headquarters"}</p>
            </div>
            <div className="sm:text-right">
              <div className="mb-1.5 h-px w-40 bg-slate-300 sm:ml-auto" />
              <p className="font-serif text-sm font-semibold text-[#0F172A]">
                Public Relations Officer
              </p>
              <p className="text-xs text-slate-500">
                {departmentName || "Office of the Registrar"}
              </p>
              <p className="mt-1 font-mono text-[10px] tracking-wide text-[#B45309] tabular-nums">
                Ref: {displayRef}
              </p>
            </div>
          </div>
        </footer>
      </div>
    </article>
  );
}
