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
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BarChart2,
  Cylinder,
  Database,
  Home,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BackupPanel } from "./components/BackupPanel";
import { CancellaVuotePanel } from "./components/CancellaVuotePanel";
import { DettaglioBombolaDialog } from "./components/DettaglioBombolaDialog";
import { ReportPanel } from "./components/ReportPanel";
import {
  BOMBOLE_QUERY_KEY,
  useAggiungiNuovaBombola,
  useEsisteBombola,
  useGetBombole,
} from "./hooks/useQueries";
import { formatGas } from "./lib/gasUtils";
import type { Bombola } from "./types";

// ─── KPI Card ──────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  loading?: boolean;
}

function KpiCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
  loading,
}: KpiCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="bg-card rounded-xl border border-border shadow-card p-3 sm:p-4 flex items-center gap-3"
    >
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: iconBg }}
      >
        <span style={{ color: iconColor }}>{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide leading-none mb-0.5 truncate">
          {label}
        </p>
        {loading ? (
          <Skeleton className="h-6 w-12 mt-1" />
        ) : (
          <p className="text-2xl font-extrabold text-foreground leading-tight">
            {value}
          </p>
        )}
      </div>
    </motion.div>
  );
}

// ─── Status Chips ─────────────────────────────────────────────────────────────────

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

function GasResiduoCell({
  gasResiduo,
  gasTotale,
}: { gasResiduo: number; gasTotale: number }) {
  const isEmpty = gasResiduo <= gasTotale * 0.02;
  return (
    <span className="flex items-center gap-2">
      <span className="font-medium">{formatGas(gasResiduo)}</span>
      {isEmpty && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-status-empty text-status-empty-foreground">
          Vuota
        </span>
      )}
    </span>
  );
}

// ─── Add Cylinder Dialog ──────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  codice: "",
  produttore: "",
  tara: "",
  gasTotale: "",
  gasResiduo: "",
  tipoGas: "",
  assegnazione: "Magazzino",
};

interface AddCylinderDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

function AddCylinderDialog({ open, onOpenChange }: AddCylinderDialogProps) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const addMutation = useAggiungiNuovaBombola();
  const esisteBombola = useEsisteBombola();

  function setField(key: string, val: string) {
    setForm((prev) => ({ ...prev, [key]: val }));
    setFieldErrors((prev) => ({ ...prev, [key]: "" }));
  }

  function validate() {
    const errors: Record<string, string> = {};
    if (!form.codice.trim()) errors.codice = "Il codice è obbligatorio";
    if (!form.produttore.trim())
      errors.produttore = "Il produttore è obbligatorio";
    if (
      !form.gasTotale ||
      Number.isNaN(Number(form.gasTotale)) ||
      Number(form.gasTotale) <= 0
    )
      errors.gasTotale = "Inserisci un valore valido";
    if (
      form.gasResiduo !== "" &&
      !Number.isNaN(Number(form.gasResiduo)) &&
      Number(form.gasResiduo) > Number(form.gasTotale)
    )
      errors.gasResiduo =
        "Il gas residuo non può superare la capienza della bombola";
    if (!form.tipoGas.trim()) errors.tipoGas = "Il tipo gas è obbligatorio";
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const exists = await esisteBombola(form.codice.trim());
      if (exists) {
        setFieldErrors({ codice: "Esiste già una bombola con questo codice" });
        setSubmitting(false);
        return;
      }

      const bombola: Bombola = {
        codice: form.codice.trim(),
        produttore: form.produttore.trim(),
        tara: Number(form.tara) || 0,
        gasTotale: Number(form.gasTotale),
        gasResiduo:
          form.gasResiduo !== ""
            ? Number(form.gasResiduo)
            : Number(form.gasTotale),
        tipoGas: form.tipoGas.trim(),
        assegnazione: form.assegnazione.trim() || "Magazzino",
        storicoUtilizzi: [],
      };

      await addMutation.mutateAsync(bombola);
      toast.success(`Bombola "${bombola.codice}" aggiunta con successo`);
      setForm({ ...EMPTY_FORM });
      setFieldErrors({});
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Errore durante l'aggiunta della bombola: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (!submitting) {
      setForm({ ...EMPTY_FORM });
      setFieldErrors({});
      onOpenChange(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="sm:max-w-lg overflow-y-auto max-h-[90dvh]"
        data-ocid="add_cylinder.dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Aggiungi Nuova Bombola
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Compila i dati della nuova bombola gas. I campi contrassegnati con{" "}
            <span className="text-destructive">*</span> sono obbligatori.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2" noValidate>
          {/* Codice + Tipo Gas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="codice">
                Codice <span className="text-destructive">*</span>
              </Label>
              <Input
                id="codice"
                data-ocid="add_cylinder.codice.input"
                placeholder="Es. BOM-001"
                value={form.codice}
                onChange={(e) => setField("codice", e.target.value)}
                disabled={submitting}
              />
              {fieldErrors.codice && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="add_cylinder.codice_error"
                >
                  {fieldErrors.codice}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tipoGas">
                Tipo Gas <span className="text-destructive">*</span>
              </Label>
              <Input
                id="tipoGas"
                data-ocid="add_cylinder.tipo_gas.input"
                placeholder="Es. R32, R410A"
                value={form.tipoGas}
                onChange={(e) => setField("tipoGas", e.target.value)}
                disabled={submitting}
              />
              {fieldErrors.tipoGas && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="add_cylinder.tipo_gas_error"
                >
                  {fieldErrors.tipoGas}
                </p>
              )}
            </div>
          </div>

          {/* Produttore */}
          <div className="space-y-1.5">
            <Label htmlFor="produttore">
              Produttore <span className="text-destructive">*</span>
            </Label>
            <Input
              id="produttore"
              data-ocid="add_cylinder.produttore.input"
              placeholder="Es. Linde, Air Liquide"
              value={form.produttore}
              onChange={(e) => setField("produttore", e.target.value)}
              disabled={submitting}
            />
            {fieldErrors.produttore && (
              <p
                className="text-xs text-destructive"
                data-ocid="add_cylinder.produttore_error"
              >
                {fieldErrors.produttore}
              </p>
            )}
          </div>

          {/* Gas Totale + Gas Residuo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="gasTotale">
                Capienza Bombola (kg){" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="gasTotale"
                data-ocid="add_cylinder.gas_totale.input"
                type="number"
                min="0"
                step="0.1"
                placeholder="0.00"
                value={form.gasTotale}
                onChange={(e) => setField("gasTotale", e.target.value)}
                disabled={submitting}
              />
              {fieldErrors.gasTotale && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="add_cylinder.gas_totale_error"
                >
                  {fieldErrors.gasTotale}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gasResiduo">Gas Residuo (kg)</Label>
              <Input
                id="gasResiduo"
                data-ocid="add_cylinder.gas_residuo.input"
                type="number"
                min="0"
                step="0.1"
                placeholder="0.00"
                value={form.gasResiduo}
                onChange={(e) => setField("gasResiduo", e.target.value)}
                disabled={submitting}
              />
              {fieldErrors.gasResiduo && (
                <p
                  className="text-xs text-destructive"
                  data-ocid="add_cylinder.gas_residuo_error"
                >
                  {fieldErrors.gasResiduo}
                </p>
              )}
            </div>
          </div>

          {/* Tara + Assegnazione */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="tara">Tara (kg)</Label>
              <Input
                id="tara"
                data-ocid="add_cylinder.tara.input"
                type="number"
                min="0"
                step="0.1"
                placeholder="0.00"
                value={form.tara}
                onChange={(e) => setField("tara", e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="assegnazione">Assegnazione</Label>
              <Input
                id="assegnazione"
                data-ocid="add_cylinder.assegnazione.input"
                placeholder="Magazzino"
                value={form.assegnazione}
                onChange={(e) => setField("assegnazione", e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
              data-ocid="add_cylinder.cancel_button"
            >
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              data-ocid="add_cylinder.submit_button"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Salvataggio...
                </span>
              ) : (
                "Aggiungi Bombola"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Skeleton Table Rows ─────────────────────────────────────────────────────────────────

function SkeletonRows() {
  return (
    <>
      {[1, 2, 3, 4, 5].map((i) => (
        <TableRow key={i}>
          <TableCell>
            <Skeleton className="h-4 w-24" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-28" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-6 w-24 rounded-full" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  // Detail view state
  const [selectedCodice, setSelectedCodice] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  // Cancella vuote panel
  const [cancellaVuoteOpen, setCancellaVuoteOpen] = useState(false);
  // Phase 3: Backup + Report panels
  const [backupOpen, setBackupOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const queryClient = useQueryClient();
  const { data: bombole = [], isLoading, isError, refetch } = useGetBombole();

  // Derive selectedBombola reactively — auto-updates after mutations invalidate the cache
  const selectedBombola = useMemo(
    () =>
      selectedCodice
        ? (bombole.find((b) => b.codice === selectedCodice) ?? null)
        : null,
    [selectedCodice, bombole],
  );

  const totale = bombole.length;
  const inUso = useMemo(
    () => bombole.filter((b) => b.assegnazione !== "Magazzino").length,
    [bombole],
  );
  const vuoteCount = useMemo(
    () => bombole.filter((b) => b.gasResiduo <= b.gasTotale * 0.02).length,
    [bombole],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bombole;
    return bombole.filter(
      (b) =>
        b.codice.toLowerCase().includes(q) ||
        b.tipoGas.toLowerCase().includes(q) ||
        b.assegnazione.toLowerCase().includes(q) ||
        b.produttore.toLowerCase().includes(q),
    );
  }, [bombole, search]);

  function handleRefresh() {
    queryClient.invalidateQueries({ queryKey: [BOMBOLE_QUERY_KEY] });
    refetch();
  }

  function handleBombolaUpdated() {
    refetch();
  }

  function openDetail(codice: string) {
    setSelectedCodice(codice);
    setDetailOpen(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Toaster position="top-right" richColors />

      {/* ── Top Header ── */}
      <header className="sticky top-0 z-40 bg-card border-b border-border h-16 flex items-center px-4 lg:px-6 gap-4">
        {/* Brand mark */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-xs">
            <Cylinder
              className="w-5 h-5 text-primary-foreground"
              aria-hidden="true"
            />
          </div>
          <div className="hidden sm:block leading-none">
            <span className="text-sm font-bold text-foreground">Gestione</span>
            <span className="block text-xs font-semibold text-primary">
              Bombole Gas
            </span>
          </div>
        </div>

        {/* Nav links (desktop) */}
        <nav
          className="hidden lg:flex items-center gap-1 ml-4"
          aria-label="Navigazione principale"
        >
          <span
            data-ocid="nav.dashboard.link"
            className="px-3 py-1.5 text-sm font-semibold text-primary border-b-2 border-primary cursor-default"
            aria-current="page"
          >
            Gestione Bombole Gas
          </span>
          <span
            data-ocid="nav.inventario.link"
            className="px-3 py-1.5 text-sm font-medium text-muted-foreground cursor-default"
          >
            Inventario
          </span>
          <button
            type="button"
            data-ocid="nav.report.link"
            onClick={() => setReportOpen(true)}
            className="px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            Report
          </button>
        </nav>

        <div className="flex-1" />

        {/* Header actions */}
        <div className="flex items-center gap-2">
          {/* Mobile-only icon refresh */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleRefresh}
            disabled={isLoading}
            data-ocid="dashboard.refresh.button"
            className="sm:hidden w-9 h-9"
            aria-label="Aggiorna"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading}
            data-ocid="dashboard.refresh.button"
            className="hidden sm:flex gap-1.5"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span className="hidden md:inline">Aggiorna</span>
          </Button>

          {/* Backup Database button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setBackupOpen(true)}
            data-ocid="dashboard.backup.button"
            title="Backup Database"
            className="w-9 h-9 text-muted-foreground hover:text-foreground"
          >
            <Database className="w-4 h-4" aria-hidden="true" />
          </Button>

          {/* Cancella Vuote button with badge */}
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCancellaVuoteOpen(true)}
              data-ocid="dashboard.cancella_vuote.button"
              className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Cancella Vuote</span>
            </Button>
            {vuoteCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold pointer-events-none">
                {vuoteCount}
              </span>
            )}
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => setDialogOpen(true)}
            data-ocid="dashboard.add_cylinder.button"
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Aggiungi Bombola</span>
            <span className="sm:hidden">Aggiungi</span>
          </Button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 px-4 lg:px-8 py-6 lg:py-8 pb-20 lg:pb-8 space-y-8">
        {/* Page heading */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground">
            Gestione Bombole Gas
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {new Date().toLocaleDateString("it-IT", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </motion.div>

        {/* KPI Cards */}
        <section aria-label="Statistiche" data-ocid="dashboard.kpi.section">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
            <div>
              <KpiCard
                label="Totale Bombole"
                value={totale}
                loading={isLoading}
                icon={<Package className="w-4 h-4" />}
                iconBg="oklch(0.92 0.04 263)"
                iconColor="oklch(0.546 0.225 263)"
              />
            </div>
            <div>
              <KpiCard
                label="In Uso"
                value={inUso}
                loading={isLoading}
                icon={<Users className="w-4 h-4" />}
                iconBg="oklch(0.95 0.055 152)"
                iconColor="oklch(0.525 0.135 154)"
              />
            </div>
            <div className="col-span-2 sm:col-span-1 flex justify-center">
              <div className="w-[calc(50%-4px)] sm:w-full">
                <KpiCard
                  label="Vuote"
                  value={vuoteCount}
                  loading={isLoading}
                  icon={<AlertTriangle className="w-4 h-4" />}
                  iconBg="oklch(0.94 0.035 18)"
                  iconColor="oklch(0.514 0.109 22)"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Inventory Section */}
        <section data-ocid="inventory.section">
          {/* Section header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Inventario Bombole
              </h2>
              <p className="text-sm text-muted-foreground">
                {isLoading
                  ? "Caricamento..."
                  : `${filtered.length} ${filtered.length !== 1 ? "bombole trovate" : "bombola trovata"}`}
              </p>
            </div>
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none"
                aria-hidden="true"
              />
              <Input
                data-ocid="inventory.search_input"
                placeholder="Cerca per codice, gas, tecnico..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-9 w-full sm:w-72"
                aria-label="Cerca bombole"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Cancella ricerca"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Error state */}
          {isError && (
            <div
              data-ocid="inventory.error_state"
              className="bg-card border border-destructive/30 rounded-xl p-8 text-center"
            >
              <AlertTriangle
                className="w-10 h-10 text-destructive mx-auto mb-3"
                aria-hidden="true"
              />
              <p className="font-semibold text-foreground">
                Errore nel caricamento
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Impossibile recuperare i dati dal backend.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="mt-4 gap-2"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" /> Riprova
              </Button>
            </div>
          )}

          {/* Table */}
          {!isError && (
            <>
              {/* Mobile card list */}
              <div className="sm:hidden space-y-2">
                {isLoading && (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="bg-card rounded-xl border border-border p-4 space-y-2"
                      >
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    ))}
                  </div>
                )}
                {!isLoading && filtered.length === 0 && (
                  <div
                    data-ocid="inventory.empty_state"
                    className="bg-card rounded-xl border border-border p-8 text-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                      <Database
                        className="w-6 h-6 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-semibold text-foreground">
                      {search
                        ? "Nessun risultato trovato"
                        : "Nessuna bombola nel sistema"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {search
                        ? `Nessuna bombola corrisponde a "${search}"`
                        : "Aggiungi la prima bombola per iniziare"}
                    </p>
                    {!search && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setDialogOpen(true)}
                        className="mt-3 gap-1.5"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" /> Aggiungi
                        Bombola
                      </Button>
                    )}
                  </div>
                )}
                {!isLoading &&
                  filtered.map((bombola, idx) => (
                    <motion.div
                      key={bombola.codice}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.04 }}
                      className="w-full text-left bg-card rounded-xl border border-border p-4 cursor-pointer active:bg-muted/40 transition-colors"
                      data-ocid={`inventory.item.${idx + 1}`}
                      onClick={() => openDetail(bombola.codice)}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="font-bold text-primary text-base">
                          {bombola.codice}
                        </span>
                        <AssegnazioneChip assegnazione={bombola.assegnazione} />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-muted-foreground">
                            {bombola.produttore}
                          </p>
                          <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded text-xs font-medium bg-accent text-accent-foreground">
                            {bombola.tipoGas}
                          </span>
                        </div>
                        <GasResiduoCell
                          gasResiduo={bombola.gasResiduo}
                          gasTotale={bombola.gasTotale}
                        />
                      </div>
                    </motion.div>
                  ))}
              </div>

              {/* Desktop table */}
              <div
                className="hidden sm:block bg-card rounded-xl border border-border shadow-card overflow-hidden"
                data-ocid="inventory.table"
              >
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide w-36">
                        Codice
                      </TableHead>
                      <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Produttore
                      </TableHead>
                      <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Tipo Gas
                      </TableHead>
                      <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Gas Residuo
                      </TableHead>
                      <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        Assegnazione
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* Loading skeleton */}
                    {isLoading && <SkeletonRows />}

                    {/* Empty state */}
                    {!isLoading && filtered.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-16">
                          <div
                            data-ocid="inventory.empty_state"
                            className="flex flex-col items-center gap-3"
                          >
                            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                              <Database
                                className="w-7 h-7 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">
                                {search
                                  ? "Nessun risultato trovato"
                                  : "Nessuna bombola nel sistema"}
                              </p>
                              <p className="text-sm text-muted-foreground mt-1">
                                {search
                                  ? `Nessuna bombola corrisponde a "${search}"`
                                  : "Aggiungi la prima bombola per iniziare a gestire l'inventario"}
                              </p>
                            </div>
                            {!search && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => setDialogOpen(true)}
                                data-ocid="inventory.add_first_cylinder.button"
                                className="mt-1 gap-1.5"
                              >
                                <Plus className="w-4 h-4" aria-hidden="true" />{" "}
                                Aggiungi Bombola
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}

                    {/* Data rows — clickable to open detail */}
                    {!isLoading &&
                      filtered.map((bombola, idx) => (
                        <TableRow
                          key={bombola.codice}
                          className="hover:bg-muted/30 transition-colors cursor-pointer"
                          data-ocid={`inventory.item.${idx + 1}`}
                          onClick={() => openDetail(bombola.codice)}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openDetail(bombola.codice);
                            }
                          }}
                        >
                          <TableCell>
                            <span className="font-semibold text-primary">
                              {bombola.codice}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-foreground">
                            {bombola.produttore}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-accent text-accent-foreground">
                              {bombola.tipoGas}
                            </span>
                          </TableCell>
                          <TableCell>
                            <GasResiduoCell
                              gasResiduo={bombola.gasResiduo}
                              gasTotale={bombola.gasTotale}
                            />
                          </TableCell>
                          <TableCell>
                            <AssegnazioneChip
                              assegnazione={bombola.assegnazione}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="bg-footer text-white mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-white/20 flex items-center justify-center">
              <Cylinder className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold opacity-90">
              Gestione Bombole Gas
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs opacity-60">
            <span>Privacy Policy</span>
            <span>Termini</span>
            <span>Supporto</span>
          </div>
          <p className="text-xs opacity-50">
            © {new Date().getFullYear()} · Realizzato con ❤️ usando{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:opacity-100 transition-opacity"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>

      {/* ── Add Cylinder Dialog ── */}
      <AddCylinderDialog open={dialogOpen} onOpenChange={setDialogOpen} />

      {/* ── Detail Dialog ── */}
      <DettaglioBombolaDialog
        bombola={selectedBombola}
        open={detailOpen}
        onOpenChange={(v) => {
          setDetailOpen(v);
          if (!v) setSelectedCodice(null);
        }}
        onBombolaUpdated={handleBombolaUpdated}
      />

      {/* ── Cancella Vuote Panel ── */}
      <CancellaVuotePanel
        bombole={bombole}
        open={cancellaVuoteOpen}
        onOpenChange={setCancellaVuoteOpen}
      />

      {/* ── Backup Panel ── */}
      <BackupPanel open={backupOpen} onOpenChange={setBackupOpen} />

      {/* ── Report Panel ── */}
      <ReportPanel
        bombole={bombole}
        open={reportOpen}
        onOpenChange={setReportOpen}
      />

      {/* ── Mobile Bottom Nav ── */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border flex items-center justify-around h-14 px-2 safe-area-bottom"
        aria-label="Navigazione mobile"
      >
        <button
          type="button"
          data-ocid="mobile_nav.home.link"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-primary"
          aria-label="Home"
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] font-semibold">Home</span>
        </button>
        <button
          type="button"
          data-ocid="mobile_nav.report.link"
          onClick={() => setReportOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Report"
        >
          <BarChart2 className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] font-semibold">Report</span>
        </button>
        <button
          type="button"
          data-ocid="mobile_nav.add.button"
          onClick={() => setDialogOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Aggiungi"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] font-semibold">Aggiungi</span>
        </button>
      </nav>
    </div>
  );
}
