"use client";

import { DownloadIcon } from "./icons";

/** Opens the browser's print dialog; "Save as PDF" there gives the report (print styles hide the menus). */
export function PrintButton() {
  return (
    <button type="button" className="admin-btn admin-btn-primary an-no-print" onClick={() => window.print()}>
      <DownloadIcon aria-hidden width={15} height={15} />
      Download PDF report
    </button>
  );
}
