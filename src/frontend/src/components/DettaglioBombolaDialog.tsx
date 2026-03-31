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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatGas } from "@/lib/gasUtils";
import {
  ClipboardList,
  Download,
  Gauge,
  Loader2,
  Lock,
  RotateCcw,
  UserPlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useAssegnaBombola,
  useRegistraUtilizzo,
  useResaBombola,
} from "../hooks/useQueries";
import type { Bombola } from "../types";

// ─── CSV per bombola ──────────────────────────────────────────────────────────

function escapeCSVField(field: string) {
  return field.includes(",") || field.includes('"') || field.includes("\n")
    ? `"${field.replace(/"/g, '""')}"`
    : field;
}

function downloadCSVMovimenti(bombola: Bombola) {
  const fileDate = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const header = "Data,Luogo,Apparecchiatura,Quantità Usata (kg),Tecnico";
  const rows = bombola.storicoUtilizzi.map((u) =>
    [u.data, u.luogo, u.attrezzatura, u.quantitaUsata.toFixed(2), u.tecnico]
      .map(escapeCSVField)
      .join(","),
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `movimenti_${bombola.codice}_${fileDate}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Shared chip (mirrors App.tsx) ────────────────────────────────────────────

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

// ─── AssegnaDialog ────────────────────────────────────────────────────────────

interface AssegnaDialogProps {
  codice: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}

function AssegnaDialog({
  codice,
  open,
  onOpenChange,
  onSuccess,
}: AssegnaDialogProps) {
  const [tecnico, setTecnico] = useState("");
  const [tecnicoError, setTecnicoError] = useState("");
  const assegnaMutation = useAssegnaBombola();

  useEffect(() => {
    if (open) {
      setTecnico("");
      setTecnicoError("");
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tecnico.trim()) {
      setTecnicoError("Il nome del tecnico è obbligatorio");
      return;
    }
    try {
      await assegnaMutation.mutateAsync({ codice, tecnico: tecnico.trim() });
      toast.success(`Bombola ${codice} assegnata a "${tecnico.trim()}"`);
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Errore durante l'assegnazione: ${msg}`);
    }
  }

  function handleClose() {
    if (!assegnaMutation.isPending) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-sm" data-ocid="assegna.dialog">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            Assegna Bombola
          </DialogTitle>
          <DialogDescription>
            Bombola <span className="font-semibold text-primary">{codice}</span>{" "}
            — inserisci il tecnico a cui assegnarla.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-1" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="assegna-tecnico">
              Tecnico <span className="text-destructive">*</span>
            </Label>
            <Input
              id="assegna-tecnico"
              data-ocid="assegna.tecnico.input"
              placeholder="Es. Mario Rossi"
              value={tecnico}
              onChange={(e) => {
                setTecnico(e.target.value);
                setTecnicoError("");
              }}
              disabled={assegnaMutation.isPending}
              autoFocus
            />
            {tecnicoError && (
              <p
                className="text-xs text-destructive"
                data-ocid="assegna.tecnico_error"
              >
                {tecnicoError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={assegnaMutation.isPending}
              data-ocid="assegna.cancel_button"
            >
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={assegnaMutation.isPending}
              data-ocid="assegna.submit_button"
            >
              {assegnaMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Assegnazione...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  Assegna
                </span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── ResoDialog ───────────────────────────────────────────────────────────────

interface ResoDialogProps {
  codice: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}

function ResoDialog({
  codice,
  open,
  onOpenChange,
  onSuccess,
}: ResoDialogProps) {
  const resoMutation = useResaBombola();

  async function handleConfirm() {
    try {
      await resoMutation.mutateAsync(codice);
      toast.success(`Bombola ${codice} resa al magazzino`);
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Errore durante la resa: ${msg}`);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent data-ocid="reso.dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>Conferma Resa</AlertDialogTitle>
          <AlertDialogDescription>
            Confermi la resa della bombola{" "}
            <span className="font-semibold text-foreground">{codice}</span> al
            magazzino? La bombola tornerà disponibile per una nuova
            assegnazione.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            data-ocid="reso.cancel_button"
            disabled={resoMutation.isPending}
          >
            Annulla
          </AlertDialogCancel>
          <AlertDialogAction
            data-ocid="reso.confirm_button"
            onClick={handleConfirm}
            disabled={resoMutation.isPending}
          >
            {resoMutation.isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Resa...
              </span>
            ) : (
              "Conferma Resa"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── RegistraUtilizzoDialog ───────────────────────────────────────────────────

interface RegistraUtilizzoDialogProps {
  bombola: Bombola;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}

function freshForm() {
  return {
    data: new Date().toISOString().split("T")[0],
    luogo: "",
    attrezzatura: "",
    quantitaUsata: "",
  };
}

function RegistraUtilizzoDialog({
  bombola,
  open,
  onOpenChange,
  onSuccess,
}: RegistraUtilizzoDialogProps) {
  const [form, setForm] = useState(freshForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const utilizzoMutation = useRegistraUtilizzo();

  useEffect(() => {
    if (open) {
      setForm(freshForm());
      setErrors({});
    }
  }, [open]);

  function setField(key: string, val: string) {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function validate() {
    const errs: Record<string, string> = {};
    if (!form.data) errs.data = "La data è obbligatoria";
    if (!form.luogo.trim()) errs.luogo = "Il luogo è obbligatorio";
    if (!form.attrezzatura.trim())
      errs.attrezzatura = "L'apparecchiatura è obbligatoria";
    const qty = Number(form.quantitaUsata);
    if (!form.quantitaUsata || Number.isNaN(qty) || qty <= 0) {
      errs.quantitaUsata = "Inserisci una quantità valida";
    } else if (qty > bombola.gasResiduo) {
      errs.quantitaUsata = `Max disponibile: ${formatGas(bombola.gasResiduo)}`;
    }
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const qty = Number(form.quantitaUsata);
    const nuovoResiduo = Math.max(0, bombola.gasResiduo - qty);
    try {
      await utilizzoMutation.mutateAsync({
        codice: bombola.codice,
        utilizzo: {
          data: form.data,
          luogo: form.luogo.trim(),
          attrezzatura: form.attrezzatura.trim(),
          quantitaUsata: qty,
          tecnico: bombola.assegnazione,
        },
      });
      toast.success(
        `Utilizzo registrato · Gas residuo aggiornato: ${formatGas(nuovoResiduo)}`,
      );
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Errore durante la registrazione dell'utilizzo: ${msg}`);
    }
  }

  function handleClose() {
    if (!utilizzoMutation.isPending) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-lg overflow-y-auto max-h-[90dvh]"
        data-ocid="utilizzo.dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            Registra Utilizzo
          </DialogTitle>
          <DialogDescription>
            Bombola{" "}
            <span className="font-semibold text-primary">{bombola.codice}</span>{" "}
            · Gas disponibile:{" "}
            <span className="font-semibold">
              {formatGas(bombola.gasResiduo)}
            </span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-1" noValidate>
          {/* Data */}
          <div className="space-y-1.5">
            <Label htmlFor="utilizzo-data">
              Data <span className="text-destructive">*</span>
            </Label>
            <Input
              id="utilizzo-data"
              data-ocid="utilizzo.data.input"
              type="date"
              value={form.data}
              onChange={(e) => setField("data", e.target.value)}
              disabled={utilizzoMutation.isPending}
            />
            {errors.data && (
              <p
                className="text-xs text-destructive"
                data-ocid="utilizzo.data_error"
              >
                {errors.data}
              </p>
            )}
          </div>

          {/* Luogo + Apparecchiatura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="utilizzo-luogo">
                Luogo <span className="text-destructive">*</span>
              </Label>
              <Input
                id="utilizzo-luogo"
                data-ocid="utilizzo.luogo.input"
                placeholder="Es. Cantiere Nord"
                value={form.luogo}
                onChange={(e) => setField("luogo", e.target.value)}
                disabled={utilizzoMutation.isPending}
              />
              {errors.luogo && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="utilizzo.luogo_error"
                >
                  {errors.luogo}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="utilizzo-attrezzatura">
                Apparecchiatura <span className="text-destructive">*</span>
              </Label>
              <Input
                id="utilizzo-attrezzatura"
                data-ocid="utilizzo.attrezzatura.input"
                placeholder="Cdz Numero Modello"
                value={form.attrezzatura}
                onChange={(e) => setField("attrezzatura", e.target.value)}
                disabled={utilizzoMutation.isPending}
              />
              {errors.attrezzatura && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="utilizzo.attrezzatura_error"
                >
                  {errors.attrezzatura}
                </p>
              )}
            </div>
          </div>

          {/* Quantità + Tecnico */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="utilizzo-quantita">
                Quantità Usata (kg) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="utilizzo-quantita"
                data-ocid="utilizzo.quantita.input"
                type="number"
                min="0.01"
                max={bombola.gasResiduo}
                step="0.01"
                placeholder="0.00"
                value={form.quantitaUsata}
                onChange={(e) => setField("quantitaUsata", e.target.value)}
                disabled={utilizzoMutation.isPending}
              />
              {errors.quantitaUsata && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="utilizzo.quantita_error"
                >
                  {errors.quantitaUsata}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="utilizzo-tecnico"
                className="flex items-center gap-1.5"
              >
                Tecnico
                <Lock
                  className="w-3 h-3 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="text-xs text-muted-foreground font-normal">
                  (auto)
                </span>
              </Label>
              <Input
                id="utilizzo-tecnico"
                data-ocid="utilizzo.tecnico.input"
                value={bombola.assegnazione}
                disabled
                className="bg-muted/50 cursor-not-allowed"
              />
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={utilizzoMutation.isPending}
              data-ocid="utilizzo.cancel_button"
            >
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={utilizzoMutation.isPending}
              data-ocid="utilizzo.submit_button"
            >
              {utilizzoMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Registrazione...
                </span>
              ) : (
                "Registra Utilizzo"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main DettaglioBombolaDialog ──────────────────────────────────────────────

export interface DettaglioBombolaDialogProps {
  bombola: Bombola | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onBombolaUpdated: () => void;
}

export function DettaglioBombolaDialog({
  bombola,
  open,
  onOpenChange,
  onBombolaUpdated,
}: DettaglioBombolaDialogProps) {
  const [assegnaOpen, setAssegnaOpen] = useState(false);
  const [resoOpen, setResoOpen] = useState(false);
  const [utilizzoOpen, setUtilizzoOpen] = useState(false);

  if (!bombola) return null;

  const percentuale =
    bombola.gasTotale > 0
      ? Math.min(
          100,
          Math.round((bombola.gasResiduo / bombola.gasTotale) * 100),
        )
      : 0;
  const isVuota = bombola.gasResiduo <= bombola.gasTotale * 0.02;
  const isAssegnata = bombola.assegnazione !== "Magazzino";

  function handleMainClose(v: boolean) {
    if (!v) {
      setAssegnaOpen(false);
      setResoOpen(false);
      setUtilizzoOpen(false);
    }
    onOpenChange(v);
  }

  function handleActionSuccess() {
    onBombolaUpdated();
  }

  const progressColor =
    isVuota || percentuale <= 10
      ? "bg-destructive"
      : percentuale <= 30
        ? "bg-amber-400"
        : "bg-primary";

  const percentLabel =
    isVuota || percentuale <= 10
      ? "text-destructive"
      : percentuale <= 30
        ? "text-amber-600"
        : "text-status-in-use-foreground";

  return (
    <>
      {/* ── Main Detail Dialog ── */}
      <Dialog open={open} onOpenChange={handleMainClose}>
        <DialogContent
          className="w-full h-[100dvh] sm:h-auto sm:max-w-2xl sm:max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden rounded-none sm:rounded-lg"
          data-ocid="dettaglio.dialog"
        >
          {/* Header */}
          <DialogHeader className="flex-shrink-0 px-6 pt-6 pb-4 border-b border-border">
            <div className="flex items-start justify-between gap-4 pr-6">
              <div className="min-w-0">
                <DialogTitle className="text-xl font-bold text-primary flex items-center gap-2 flex-wrap">
                  {bombola.codice}
                  {isVuota && (
                    <Badge
                      variant="destructive"
                      className="text-xs font-semibold"
                    >
                      Vuota
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-sm mt-0.5">
                  {bombola.produttore} · {bombola.tipoGas}
                </DialogDescription>
              </div>
              <div className="flex-shrink-0 mt-0.5">
                <AssegnazioneChip assegnazione={bombola.assegnazione} />
              </div>
            </div>
          </DialogHeader>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Info Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    label: "Produttore",
                    value: bombola.produttore,
                    highlight: false,
                  },
                  {
                    label: "Tipo Gas",
                    value: bombola.tipoGas,
                    highlight: false,
                  },
                  {
                    label: "Tara",
                    value: `${bombola.tara.toFixed(1)} kg`,
                    highlight: false,
                  },
                  {
                    label: "Gas Totale",
                    value: `${bombola.gasTotale.toFixed(2)} kg`,
                    highlight: false,
                  },
                  {
                    label: "Gas Residuo",
                    value: `${formatGas(bombola.gasResiduo)}`,
                    highlight: isVuota,
                  },
                  {
                    label: "Assegnazione",
                    value: bombola.assegnazione,
                    highlight: false,
                  },
                ] as const
              ).map(({ label, value, highlight }) => (
                <div
                  key={label}
                  className={`bg-muted/40 rounded-lg p-3 ${
                    highlight ? "border border-destructive/40" : ""
                  }`}
                >
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {label}
                  </p>
                  <p
                    className={`text-sm font-semibold mt-0.5 ${
                      highlight ? "text-destructive" : "text-foreground"
                    }`}
                  >
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {/* Gas Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <Gauge className="w-4 h-4" aria-hidden="true" />
                  Livello Gas
                </span>
                <span className={`font-bold tabular-nums ${percentLabel}`}>
                  {formatGas(bombola.gasResiduo)}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                  style={{ width: `${percentuale}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {formatGas(bombola.gasResiduo)} rimanenti su{" "}
                {bombola.gasTotale.toFixed(2)} kg totali
              </p>
            </div>

            {/* Storico Utilizzi */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                  <ClipboardList
                    className="w-4 h-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  Storico Utilizzi
                  {bombola.storicoUtilizzi.length > 0 && (
                    <Badge variant="secondary" className="text-xs ml-1">
                      {bombola.storicoUtilizzi.length}
                    </Badge>
                  )}
                </h3>
                {bombola.storicoUtilizzi.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5"
                    onClick={() => downloadCSVMovimenti(bombola)}
                    data-ocid="dettaglio.export_movimenti.button"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    CSV Movimenti
                  </Button>
                )}
              </div>

              {bombola.storicoUtilizzi.length === 0 ? (
                <div
                  data-ocid="dettaglio.utilizzi.empty_state"
                  className="bg-muted/30 rounded-lg py-8 text-center"
                >
                  <ClipboardList
                    className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40"
                    aria-hidden="true"
                  />
                  <p className="text-sm text-muted-foreground">
                    Nessun utilizzo registrato
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile card list */}
                  <div className="sm:hidden space-y-2 max-h-52 overflow-y-auto rounded-lg border border-border p-2">
                    {[...bombola.storicoUtilizzi].reverse().map((u, idx) => (
                      <div
                        key={`${u.data}-${idx}`}
                        className="bg-muted/30 rounded-lg p-3 space-y-1"
                        data-ocid={`dettaglio.utilizzi.item.${idx + 1}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {new Date(`${u.data}T00:00:00`).toLocaleDateString(
                              "it-IT",
                            )}
                          </span>
                          <span className="text-xs font-bold text-primary tabular-nums">
                            {formatGas(u.quantitaUsata)}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {u.luogo}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {u.attrezzatura}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Tecnico: {u.tecnico}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <ScrollArea className="hidden sm:block h-52 rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Data
                          </TableHead>
                          <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Luogo
                          </TableHead>
                          <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Apparecchiatura
                          </TableHead>
                          <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
                            Qty (kg)
                          </TableHead>
                          <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Tecnico
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...bombola.storicoUtilizzi]
                          .reverse()
                          .map((u, idx) => (
                            <TableRow
                              key={`${u.data}-${idx}`}
                              className="hover:bg-muted/20"
                              data-ocid={`dettaglio.utilizzi.item.${idx + 1}`}
                            >
                              <TableCell className="text-sm font-medium whitespace-nowrap">
                                {new Date(
                                  `${u.data}T00:00:00`,
                                ).toLocaleDateString("it-IT")}
                              </TableCell>
                              <TableCell className="text-sm">
                                {u.luogo}
                              </TableCell>
                              <TableCell className="text-sm">
                                {u.attrezzatura}
                              </TableCell>
                              <TableCell className="text-sm text-right font-medium tabular-nums">
                                {formatGas(u.quantitaUsata)}
                              </TableCell>
                              <TableCell className="text-sm">
                                {u.tecnico}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </>
              )}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex-shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 px-6 py-4 border-t border-border bg-muted/20">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleMainClose(false)}
              data-ocid="dettaglio.close_button"
            >
              Chiudi
            </Button>

            <div className="flex items-center gap-2">
              {!isAssegnata && (
                <Button
                  type="button"
                  onClick={() => setAssegnaOpen(true)}
                  className="gap-1.5 flex-1 sm:flex-none"
                  data-ocid="dettaglio.assegna.button"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  Assegna
                </Button>
              )}

              {isAssegnata && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setResoOpen(true)}
                    className="gap-1.5 flex-1 sm:flex-none"
                    data-ocid="dettaglio.reso.button"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Reso
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setUtilizzoOpen(true)}
                    disabled={isVuota}
                    className="gap-1.5 flex-1 sm:flex-none"
                    data-ocid="dettaglio.utilizzo.button"
                    title={
                      isVuota
                        ? "Bombola vuota: utilizzo non disponibile"
                        : undefined
                    }
                  >
                    <Gauge className="w-4 h-4" aria-hidden="true" />
                    Registra Utilizzo
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sub-dialogs rendered as siblings to avoid Radix focus-trap conflicts */}
      <AssegnaDialog
        codice={bombola.codice}
        open={assegnaOpen && open}
        onOpenChange={setAssegnaOpen}
        onSuccess={handleActionSuccess}
      />

      <ResoDialog
        codice={bombola.codice}
        open={resoOpen && open}
        onOpenChange={setResoOpen}
        onSuccess={handleActionSuccess}
      />

      <RegistraUtilizzoDialog
        bombola={bombola}
        open={utilizzoOpen && open}
        onOpenChange={setUtilizzoOpen}
        onSuccess={handleActionSuccess}
      />
    </>
  );
}
