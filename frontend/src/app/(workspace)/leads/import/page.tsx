"use client";

import { ArrowLeft, FileUp, FileSpreadsheet, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { Button } from "../../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../components/ui/card";

export default function LeadImportPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [notice, setNotice] = useState("");

  function validateFile(selected: File | null) {
    setFileError("");
    setNotice("");
    if (selected && !selected.name.toLowerCase().endsWith(".csv")) {
      setFileError("Choose a CSV file to continue.");
      setFile(null);
      return false;
    }
    if (selected && selected.size > 5 * 1024 * 1024) {
      setFileError("The file must be smaller than 5 MB.");
      setFile(null);
      return false;
    }
    setFile(selected);
    return true;
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    if (!validateFile(event.target.files?.[0] ?? null)) {
      event.currentTarget.value = "";
    }
  }

  function dropFile(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    validateFile(event.dataTransfer.files[0] ?? null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800" href="/leads">
        <ArrowLeft className="size-3.5" />
        Back to leads
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Import leads</h1>
        <p className="mt-1.5 text-sm text-slate-500">Prepare a CSV file to add contacts to your workspace.</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div>
            <CardTitle>Upload CSV file</CardTitle>
            <p className="mt-1 text-xs text-slate-500">CSV files up to 5 MB are supported.</p>
          </div>
        </CardHeader>
        <CardContent>
          <input accept=".csv,text/csv" className="sr-only" onChange={chooseFile} ref={inputRef} type="file" />
          <button
            className="flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-5 text-center transition hover:border-indigo-300 hover:bg-indigo-50/30"
            onDragOver={(event) => event.preventDefault()}
            onDrop={dropFile}
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><FileUp className="size-5" /></span>
            <span className="mt-4 text-sm font-semibold text-slate-800">{file ? file.name : "Choose a CSV file"}</span>
            <span className="mt-1.5 text-xs text-slate-500">{file ? `${(file.size / 1024).toFixed(1)} KB` : "or drag and drop it here"}</span>
            <span className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Browse files</span>
          </button>
          {fileError ? <p className="mt-3 text-xs text-rose-600" role="alert">{fileError}</p> : null}
          {file ? (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3">
              <span className="flex min-w-0 items-center gap-2.5">
                <FileSpreadsheet className="size-4 shrink-0 text-emerald-600" />
                <span className="truncate text-xs font-medium text-slate-700">{file.name}</span>
              </span>
              <button aria-label="Remove file" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = ""; }} type="button">
                <X className="size-4" />
              </button>
            </div>
          ) : null}
          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <p className="text-xs font-semibold text-indigo-900">Required columns</p>
            <p className="mt-1.5 text-xs leading-5 text-indigo-800/80">Include <code className="rounded bg-white/80 px-1 py-0.5">firstName</code> and <code className="rounded bg-white/80 px-1 py-0.5">lastName</code>. Optional columns include email, phone, company, designation, city, state, country, source, status, and priority.</p>
          </div>
          <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
            <Link className="text-xs font-medium text-indigo-600 hover:text-indigo-700" href="/leads">Cancel</Link>
            <Button disabled={!file} onClick={() => setNotice("CSV imports will be connected to the secure organization API in the next stage.")} type="button">
              Prepare import
            </Button>
          </div>
          {notice ? <p className="mt-3 text-xs text-indigo-700" role="status">{notice}</p> : null}
        </CardContent>
      </Card>
      <p className="text-center text-[11px] text-slate-400">File selection is a UI preview only. No data is uploaded or stored in this stage.</p>
    </div>
  );
}
