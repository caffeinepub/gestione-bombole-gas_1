import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { FileSpreadsheet, FileText } from "lucide-react";
import type { Bombola } from "../types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toLocaleDateString("it-IT");
}

function fileDate() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, "");
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeCSV(field: string) {
  return field.includes(",") || field.includes('"') || field.includes("\n")
    ? `"${field.replace(/"/g, '""')}"`
    : field;
}

// ─── ReportPanel ─────────────────────────────────────────────────────────────

export interface ReportPanelProps {
  bombole: Bombola[];
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ReportPanel({ bombole, open, onOpenChange }: ReportPanelProps) {
  const totale = bombole.length;
  const inUso = bombole.filter((b) => b.assegnazione !== "Magazzino").length;
  const vuote = bombole.filter(
    (b) => b.gasResiduo <= b.gasTotale * 0.02,
  ).length;
  const totalMovimenti = bombole.reduce(
    (acc, b) => acc + b.storicoUtilizzi.length,
    0,
  );

  function handleExportCSV() {
    const header =
      "Codice,Produttore,Tipo Gas,Tara (kg),Gas Totale (kg),Gas Residuo (kg),Assegnazione,N. Utilizzi";
    const rows = bombole.map((b) => {
      const fields = [
        b.codice,
        b.produttore,
        b.tipoGas,
        b.tara.toString(),
        b.gasTotale.toString(),
        b.gasResiduo.toFixed(2),
        b.assegnazione,
        b.storicoUtilizzi.length.toString(),
      ].map(escapeCSV);
      return fields.join(",");
    });
    const csv = [header, ...rows].join("\n");
    downloadFile(
      csv,
      `inventario_bombole_${fileDate()}.csv`,
      "text/csv;charset=utf-8;",
    );
  }

  function handleExportMovimentiCSV() {
    const header =
      "Codice Bombola,Data,Luogo,Apparecchiatura,Quantità Usata (kg),Tecnico";
    const rows: string[] = [];
    for (const b of bombole) {
      for (const u of b.storicoUtilizzi) {
        const fields = [
          b.codice,
          u.data,
          u.luogo,
          u.attrezzatura,
          u.quantitaUsata.toFixed(2),
          u.tecnico,
        ].map(escapeCSV);
        rows.push(fields.join(","));
      }
    }
    const csv = [header, ...rows].join("\n");
    downloadFile(
      csv,
      `movimenti_bombole_${fileDate()}.csv`,
      "text/csv;charset=utf-8;",
    );
  }

  function handleExportTXT() {
    const now = new Date();
    const dateTimeStr = now.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const lines: string[] = [];
    lines.push("REPORT INVENTARIO BOMBOLE GAS");
    lines.push(`Generato il: ${dateTimeStr}`);
    lines.push(
      `Totale bombole: ${totale} | In uso: ${inUso} | Vuote: ${vuote}`,
    );
    lines.push(
      "================================================================",
    );

    for (const b of bombole) {
      lines.push("");
      lines.push(`BOMBOLA: ${b.codice}`);
      lines.push(`Produttore: ${b.produttore} | Tipo gas: ${b.tipoGas}`);
      lines.push(
        `Tara: ${b.tara} kg | Gas totale: ${b.gasTotale} kg | Gas residuo: ${b.gasResiduo.toFixed(2)} kg`,
      );
      lines.push(`Assegnazione: ${b.assegnazione}`);

      const n = b.storicoUtilizzi.length;
      const utilizziLabel =
        n === 0 ? "Nessun utilizzo" : n === 1 ? "1 utilizzo" : `${n} utilizzi`;
      lines.push(`Storico utilizzi (${utilizziLabel})`);

      if (n === 0) {
        lines.push("  (Nessun utilizzo registrato)");
      } else {
        for (const u of b.storicoUtilizzi) {
          lines.push(
            `  - Data: ${u.data} | Luogo: ${u.luogo} | Apparecchiatura: ${u.attrezzatura} | Quantità: ${u.quantitaUsata} kg | Tecnico: ${u.tecnico}`,
          );
        }
      }
      lines.push("---");
    }

    if (bombole.length === 0) {
      lines.push("");
      lines.push("Nessuna bombola presente nel sistema.");
    }

    downloadFile(
      lines.join("\n"),
      `report_completo_${fileDate()}.txt`,
      "text/plain;charset=utf-8;",
    );
  }

  const movimentiLabel =
    totalMovimenti === 1
      ? "1 movimento registrato"
      : `${totalMovimenti} movimenti registrati`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-ocid="report.dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <FileText className="w-5 h-5 text-primary" aria-hidden="true" />
            Report & Export
          </DialogTitle>
          <DialogDescription>
            Esporta i dati dell'inventario in formato CSV o report testuale
            completo.
          </DialogDescription>
        </DialogHeader>

        {/* KPI Badges */}
        <div
          className="flex items-center gap-2 flex-wrap"
          data-ocid="report.kpi.section"
        >
          <Badge variant="secondary" className="text-sm px-3 py-1">
            Totale: {totale}
          </Badge>
          <Badge
            variant="secondary"
            className="text-sm px-3 py-1 bg-status-in-use text-status-in-use-foreground"
          >
            In uso: {inUso}
          </Badge>
          <Badge
            variant="secondary"
            className="text-sm px-3 py-1 bg-status-empty text-status-empty-foreground"
          >
            Vuote: {vuote}
          </Badge>
        </div>

        <div className="space-y-5 mt-1">
          {/* CSV Inventario */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Inventario CSV
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tabella sintetica con codice, tipo gas, livello residuo e
                assegnazione. Ideale per fogli di calcolo.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={handleExportCSV}
              disabled={totale === 0}
              data-ocid="report.export_csv.button"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              Esporta Inventario CSV
            </Button>
          </div>

          <Separator />

          {/* CSV Movimenti */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Movimenti CSV
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Tutti i movimenti di tutte le bombole in un unico file CSV.
                {totale > 0 && (
                  <span className="ml-1 font-medium text-foreground">
                    {movimentiLabel}.
                  </span>
                )}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={handleExportMovimentiCSV}
              disabled={totalMovimenti === 0}
              data-ocid="report.export_movimenti_csv.button"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              Esporta Movimenti CSV
            </Button>
          </div>

          <Separator />

          {/* TXT Full Report */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Report Completo TXT
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Report dettagliato per ogni bombola con storico completo degli
                utilizzi. Generato il {todayStr()}.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={handleExportTXT}
              disabled={totale === 0}
              data-ocid="report.export_txt.button"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Esporta Report Completo TXT
            </Button>
          </div>

          {totale === 0 && (
            <p
              className="text-xs text-muted-foreground text-center italic"
              data-ocid="report.empty_state"
            >
              Nessuna bombola presente — aggiungi dati per abilitare l'export.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
