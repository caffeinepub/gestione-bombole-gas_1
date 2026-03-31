import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Database, Download, Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useEsportaBombole, useImportaBombole } from "../hooks/useQueries";
import type { Bombola } from "../types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function downloadJSON(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fileDate() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, "");
}

// ─── BackupPanel ──────────────────────────────────────────────────────────────

export interface BackupPanelProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function BackupPanel({ open, onOpenChange }: BackupPanelProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [pendingData, setPendingData] = useState<[string, Bombola][] | null>(
    null,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const esportaBombole = useEsportaBombole();
  const importaMutation = useImportaBombole();

  async function handleExport() {
    setIsExporting(true);
    try {
      const data = await esportaBombole();
      downloadJSON(data, `backup_bombole_${fileDate()}.json`);
      toast.success("Backup esportato con successo");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Errore durante l'esportazione del backup: ${msg}`);
    } finally {
      setIsExporting(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string) as [
          string,
          Bombola,
        ][];
        if (!Array.isArray(parsed)) {
          toast.error("File JSON non valido: deve essere un array");
          return;
        }
        setPendingData(parsed);
        setConfirmOpen(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error(`File JSON non valido o corrotto: ${msg}`);
      } finally {
        // Reset the file input so the same file can be re-selected
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  }

  async function handleConfirmImport() {
    if (!pendingData) return;
    setConfirmOpen(false);
    setIsImporting(true);
    try {
      await importaMutation.mutateAsync(pendingData);
      toast.success(
        `Importazione completata · ${pendingData.length} bombole importate`,
      );
      setPendingData(null);
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Errore durante l'importazione del backup: ${msg}`);
    } finally {
      setIsImporting(false);
    }
  }

  function handleCancelImport() {
    setConfirmOpen(false);
    setPendingData(null);
  }

  const isBusy = isExporting || isImporting;

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!isBusy) onOpenChange(v);
        }}
      >
        <DialogContent className="sm:max-w-md" data-ocid="backup.dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Database className="w-5 h-5 text-primary" aria-hidden="true" />
              Backup Database
            </DialogTitle>
            <DialogDescription>
              Esporta o importa tutti i dati dell'inventario in formato JSON.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 mt-1">
            {/* Export Section */}
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Esporta Backup
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Scarica una copia completa del database in formato JSON.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={handleExport}
                disabled={isBusy}
                data-ocid="backup.export.button"
              >
                {isExporting ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Download className="w-4 h-4" aria-hidden="true" />
                )}
                {isExporting ? "Esportazione..." : "Esporta Backup JSON"}
              </Button>
            </div>

            <Separator />

            {/* Import Section */}
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Importa Backup
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Sostituisce tutti i dati esistenti con quelli del file JSON
                  selezionato.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full gap-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50 border-amber-200 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                data-ocid="backup.import.button"
              >
                {isImporting ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="w-4 h-4" aria-hidden="true" />
                )}
                {isImporting ? "Importazione..." : "Importa Backup JSON"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileSelect}
                data-ocid="backup.import.dropzone"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmation AlertDialog */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(v) => {
          if (!v) handleCancelImport();
        }}
      >
        <AlertDialogContent data-ocid="backup.confirm.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-amber-500" aria-hidden="true" />
              Conferma Importazione
            </AlertDialogTitle>
            <AlertDialogDescription>
              Stai per importare{" "}
              <span className="font-semibold text-foreground">
                {pendingData?.length ?? 0} bombole
              </span>
              . Questa operazione{" "}
              <strong>sostituirà tutti i dati esistenti</strong> nel database.
              L'azione è irreversibile. Sei sicuro di voler procedere?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid="backup.confirm.cancel_button"
              onClick={handleCancelImport}
            >
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="backup.confirm.confirm_button"
              onClick={handleConfirmImport}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              Importa e Sostituisci
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
