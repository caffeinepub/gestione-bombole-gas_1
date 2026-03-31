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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatGas } from "@/lib/gasUtils";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useDeleteBombola, useGeneraReport } from "../hooks/useQueries";
import type { Bombola } from "../types";

// ─── Helper ───────────────────────────────────────────────────────────────────

function downloadReport(codice: string, text: string) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `report_${codice}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function AssegnazioneChip({ assegnazione }: { assegnazione: string }) {
  if (assegnazione === "Magazzino") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-status-neutral text-status-neutral-foreground">
        Magazzino
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-status-in-use text-status-in-use-foreground">
      <span className="w-1.5 h-1.5 rounded-full bg-status-in-use-foreground flex-shrink-0" />
      {assegnazione}
    </span>
  );
}

// ─── CancellaVuotePanel ───────────────────────────────────────────────────────

export interface CancellaVuotePanelProps {
  bombole: Bombola[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function CancellaVuotePanel({
  bombole,
  open,
  onOpenChange,
}: CancellaVuotePanelProps) {
  const vuote = bombole.filter((b) => b.gasResiduo <= b.gasTotale * 0.02);

  // confirmTarget: null = nothing pending; "all" = delete all; Bombola = delete one
  const [confirmTarget, setConfirmTarget] = useState<Bombola | "all" | null>(
    null,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const deleteMutation = useDeleteBombola();
  const generaReport = useGeneraReport();

  async function eseguiCancellazione(targets: Bombola[]) {
    setIsProcessing(true);
    setProgress({ current: 0, total: targets.length });
    let success = 0;
    let failed = 0;
    const errors: { codice: string; errore: string }[] = [];

    for (const b of targets) {
      try {
        const report = await generaReport(b.codice);
        if (report) {
          downloadReport(b.codice, report);
        }
        await deleteMutation.mutateAsync(b.codice);
        success++;
      } catch (err) {
        failed++;
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Errore eliminazione bombola ${b.codice}:`, err);
        errors.push({ codice: b.codice, errore: msg });
      }
      setProgress((prev) => ({ ...prev, current: prev.current + 1 }));
    }

    setIsProcessing(false);
    setProgress({ current: 0, total: 0 });

    if (failed === 0) {
      toast.success(
        `${success} ${success === 1 ? "bombola eliminata" : "bombole eliminate"} · ${
          success === 1 ? "report scaricato" : "report scaricati"
        }`,
      );
    } else {
      const errorDetails = errors
        .map((e) => `${e.codice}: ${e.errore}`)
        .join("; ");
      toast.warning(
        `${success} eliminate con successo, ${failed} ${failed === 1 ? "fallita" : "fallite"} · Errori: ${errorDetails}`,
      );
    }
  }

  function handleConfirmDelete() {
    const target = confirmTarget;
    setConfirmTarget(null);
    if (target === "all") {
      eseguiCancellazione([...vuote]);
    } else if (target !== null) {
      eseguiCancellazione([target]);
    }
  }

  // Descriptors for confirm dialog text
  const confirmCount =
    confirmTarget === "all" ? vuote.length : confirmTarget !== null ? 1 : 0;
  const confirmName =
    confirmTarget === "all"
      ? `${vuote.length} bombole vuote`
      : confirmTarget !== null
        ? `la bombola "${(confirmTarget as Bombola).codice}"`
        : "";

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!isProcessing) onOpenChange(v);
        }}
      >
        <DialogContent
          className="sm:max-w-xl"
          data-ocid="cancella_vuote.dialog"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <AlertTriangle
                className="w-5 h-5 text-destructive"
                aria-hidden="true"
              />
              Cancella Bombole Vuote
              <Badge variant="destructive" className="ml-1">
                {vuote.length}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              Bombole con gas residuo ≤ 2% della capienza. Prima
              dell'eliminazione il report verrà scaricato automaticamente.
            </DialogDescription>
          </DialogHeader>

          {/* Processing indicator */}
          {isProcessing && (
            <div
              data-ocid="cancella_vuote.loading_state"
              className="flex items-center gap-3 bg-muted/60 rounded-lg p-4"
            >
              <Loader2
                className="w-5 h-5 animate-spin text-primary flex-shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">
                  Eliminazione in corso...
                </p>
                <p className="text-xs text-muted-foreground">
                  {progress.current} di {progress.total}{" "}
                  {progress.total === 1
                    ? "bombola elaborata"
                    : "bombole elaborate"}
                </p>
              </div>
            </div>
          )}

          {/* Empty state */}
          {vuote.length === 0 && !isProcessing && (
            <div
              data-ocid="cancella_vuote.empty_state"
              className="py-10 text-center"
            >
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                <Trash2
                  className="w-7 h-7 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <p className="font-semibold text-foreground">
                Nessuna bombola vuota
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Tutte le bombole hanno ancora gas residuo sufficiente.
              </p>
            </div>
          )}

          {/* List */}
          {vuote.length > 0 && !isProcessing && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmTarget("all")}
                  data-ocid="cancella_vuote.elimina_tutte.button"
                  className="gap-1.5"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Elimina Tutte ({vuote.length})
                </Button>
              </div>

              <ScrollArea className="max-h-72 rounded-lg border border-border">
                <div className="divide-y divide-border">
                  {vuote.map((b, idx) => (
                    <div
                      key={b.codice}
                      className="flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors"
                      data-ocid={`cancella_vuote.item.${idx + 1}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-primary truncate">
                            {b.codice}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {b.tipoGas} · {formatGas(b.gasResiduo)} residui
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          <AssegnazioneChip assegnazione={b.assegnazione} />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmTarget(b)}
                        data-ocid={`cancella_vuote.delete_button.${idx + 1}`}
                        className="flex-shrink-0 ml-3 gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Elimina
                      </Button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmation AlertDialog */}
      <AlertDialog
        open={confirmTarget !== null}
        onOpenChange={(v) => {
          if (!v) setConfirmTarget(null);
        }}
      >
        <AlertDialogContent data-ocid="cancella_vuote.confirm.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle
                className="w-5 h-5 text-destructive"
                aria-hidden="true"
              />
              Conferma Eliminazione
            </AlertDialogTitle>
            <AlertDialogDescription>
              Stai per eliminare{" "}
              <span className="font-semibold text-foreground">
                {confirmName}
              </span>
              . Questa azione è <strong>irreversibile</strong>. Per{" "}
              {confirmCount === 1 ? "la bombola" : "ogni bombola"} verrà
              scaricato automaticamente il report prima dell'eliminazione.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid="cancella_vuote.confirm.cancel_button"
              onClick={() => setConfirmTarget(null)}
            >
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="cancella_vuote.confirm.confirm_button"
              onClick={handleConfirmDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Elimina e Scarica Report
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
