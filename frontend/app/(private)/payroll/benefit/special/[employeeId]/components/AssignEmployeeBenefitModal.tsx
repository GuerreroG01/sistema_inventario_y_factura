import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import type {
    AssignBenefitRuleData, AvailableEmployeeBenefitRule, AvailableEmployeeBenefitRuleFilters
} from "@/types/worksheet/benefit/EmployeeBenefit";
import { getBenefitFrequencyLabel, getBenefitModeLabel, getBenefitTypeLabel } from "../constants/employeeBenefit";

interface AssignEmployeeBenefitModalProps {
    open: boolean;
    availableRules: AvailableEmployeeBenefitRule[];
    loading: boolean;
    searchError: string | null;
    assigning: boolean;
    error: string | null;
    onSearch: (filters?: AvailableEmployeeBenefitRuleFilters) => Promise<AvailableEmployeeBenefitRule[]> | void;
    onClose: () => void;
    onAssign: (payload: Omit<AssignBenefitRuleData, "employee_id">) => Promise<unknown> | void;
    employeeName?: string;
}

export default function AssignEmployeeBenefitModal({
    open, availableRules, loading, searchError, assigning, error, onSearch, onClose, onAssign, employeeName
}: AssignEmployeeBenefitModalProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedRule, setSelectedRule] = useState<AvailableEmployeeBenefitRule | null>(null);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [initialBalance, setInitialBalance] = useState("");
    const [localError, setLocalError] = useState<string | null>(null);
    const [isDebouncing, setIsDebouncing] = useState(false);

    useEffect(() => {
        if (!open) {
            setIsDebouncing(false);
            return;
        }

        const trimmed = searchTerm.trim();

        if (!trimmed) {
            setIsDebouncing(false);
            return;
        }

        setIsDebouncing(true);

        const timer = setTimeout(() => {
            setIsDebouncing(false);
            onSearch({ search: trimmed });
        }, 500);

        return () => clearTimeout(timer);
    }, [open, searchTerm, onSearch]);

    // Resetear estado local al cerrar
    useEffect(() => {
        if (!open) {
            setSearchTerm("");
            setSelectedRule(null);
            setStartDate("");
            setEndDate("");
            setInitialBalance("");
            setLocalError(null);
            setIsDebouncing(false);
        }
    }, [open]);

    if (!open) return null;

    const handleSelectRule = (rule: AvailableEmployeeBenefitRule) => {
        setSelectedRule(rule);
        setLocalError(null);
        console.log("Selected rule:", rule);
        if (rule.benefit_mode === "ONE_TIME" && rule.amount != null) {
            setInitialBalance(String(rule.amount));
        } else {
            setInitialBalance("");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!selectedRule) {
            setLocalError("Selecciona un beneficio de la lista.");
            return;
        }

        if (startDate && endDate && endDate < startDate) {
            setLocalError("La fecha de fin no puede ser menor a la fecha de inicio.");
            return;
        }

        let parsedInitialBalance: number | null = null;
        if (initialBalance.trim() !== "") {
            const num = Number(initialBalance);
            if (!Number.isFinite(num) || num < 0) {
                setLocalError("El saldo inicial debe ser un número mayor o igual a 0.");
                return;
            }
            parsedInitialBalance = num;
        }

        try {
            await onAssign({
                benefit_rule_id: selectedRule.id,
                start_date: startDate || null,
                end_date: endDate || null,
                initial_balance: parsedInitialBalance,
            });
        } catch {
        }
    };
    const calculateEndDate = (start: string, days: string | number) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return "";

        const [year, month, day] = start.split("-").map(Number);

        if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) {
            return "";
        }

        const date = new Date(year, month - 1, day, 12);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return "";
        }

        const totalDays = Number(days);

        if (!Number.isFinite(totalDays) || totalDays <= 0) return "";

        date.setDate(date.getDate() + Math.ceil(totalDays) - 1);

        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");

        return `${y}-${m}-${d}`;
    };

    const isSearchEmpty = searchTerm.trim() === "";
    const isSearchingOrWaiting = !isSearchEmpty && (isDebouncing || loading);
    const isDaysUnit = selectedRule?.unit === "DAYS";

    const calculatedEndDate =
        isDaysUnit && selectedRule?.amount != null && startDate
            ? calculateEndDate(startDate, selectedRule.amount)
            : "";

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-benefit-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
            <div className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between border-b pb-3">
                    <div>
                        <h2 id="assign-benefit-modal-title" className="text-lg font-semibold text-gray-900">
                            Asignar beneficio
                        </h2>
                        {employeeName && (
                            <p className="text-sm text-gray-500">Empleado: {employeeName}</p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={assigning}
                        className="rounded-lg px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    {/* 1. Buscador Autocomplete */}
                    <div>
                        <label htmlFor="benefit-search" className="block text-sm font-medium text-gray-700">
                            Buscar regla de beneficio
                        </label>
                        <div className="relative mt-1">
                            <input
                                id="benefit-search"
                                type="text"
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    if (selectedRule) setSelectedRule(null);
                                }}
                                placeholder="Escribe para buscar un beneficio..."
                                disabled={assigning}
                                className="w-full rounded-lg border border-gray-300 py-2 pl-3 pr-9 text-sm focus:border-blue-500 focus:outline-none"
                                autoComplete="off"
                            />
                            {isSearchingOrWaiting && (
                                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-blue-600" />
                            )}
                        </div>
                    </div>

                    {/* 2. Resultados de Autocomplete */}
                    <div>
                        <div className="flex items-center justify-between">
                            <span className="block text-xs font-medium uppercase tracking-wide text-gray-500">
                                Resultados de búsqueda
                            </span>
                            {isSearchingOrWaiting && (
                                <span className="inline-flex items-center gap-1.5 text-xs text-blue-600">
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    Buscando...
                                </span>
                            )}
                        </div>

                        {isSearchEmpty && (
                            <p className="mt-2 text-sm italic text-gray-400">
                                Ingresa el nombre de un beneficio en el buscador superior.
                            </p>
                        )}

                        {isSearchingOrWaiting && (
                            <div className="mt-2 flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/70 p-3 text-sm text-gray-500">
                                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                                <span>Buscando beneficios...</span>
                            </div>
                        )}

                        {searchError && (
                            <p className="mt-2 text-sm text-red-600">{searchError}</p>
                        )}

                        {!isSearchEmpty && !isSearchingOrWaiting && !searchError && availableRules.length === 0 && (
                            <p className="mt-2 rounded-lg border border-dashed p-3 text-sm text-gray-500">
                                No se encontraron reglas con ese nombre.
                            </p>
                        )}

                        {!isSearchEmpty && !isSearchingOrWaiting && !searchError && availableRules.length > 0 && (
                            <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto pr-1">
                                {availableRules.map((rule) => {
                                    const isSelected = selectedRule?.id === rule.id;
                                    const frequencyLabel = getBenefitFrequencyLabel(rule.frequency);

                                    return (
                                        <li key={rule.id}>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectRule(rule)}
                                                disabled={assigning}
                                                className={`w-full rounded-lg border p-3 text-left transition ${
                                                    isSelected
                                                        ? "border-blue-600 bg-blue-50 ring-1 ring-blue-500"
                                                        : "border-gray-200 hover:bg-gray-50"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-medium text-gray-900">{rule.name}</span>
                                                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                                                        {getBenefitModeLabel(rule.benefit_mode)}
                                                    </span>
                                                </div>
                                                {rule.description && (
                                                    <p className="mt-1 text-xs text-gray-600">{rule.description}</p>
                                                )}
                                                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-medium text-gray-400">Tipo:</span>
                                                        <span className="font-medium text-gray-700">
                                                            {getBenefitTypeLabel(rule.type)}
                                                        </span>
                                                    </div>

                                                    {frequencyLabel && (
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-medium text-gray-400">Frecuencia:</span>
                                                            <span className="font-medium text-gray-700">
                                                                {frequencyLabel}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {rule.amount != null && (
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-medium text-gray-400">
                                                                {rule.unit === "DAYS" ? "Duración:" : "Monto:"}
                                                            </span>
                                                            <span className="font-semibold text-gray-800">
                                                                {rule.unit === "DAYS"
                                                                    ? `${rule.amount} días`
                                                                    : rule.unit === "CURRENCY"
                                                                        ? new Intl.NumberFormat("es-NI", {
                                                                            style: "currency",
                                                                            currency: "NIO",
                                                                        }).format(Number(rule.amount))
                                                                        : `${rule.amount} ${rule.unit || ""}`}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    {selectedRule && isDaysUnit && (
                        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-3">
                            <div>
                                <h3 className="text-sm font-semibold text-gray-800">
                                    Período del beneficio
                                </h3>
                                <p className="mt-0.5 text-xs text-gray-500">
                                    Este beneficio otorga {selectedRule.amount} días.
                                    La fecha de finalización se calculará automáticamente.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {/* Fecha de inicio */}
                                <div>
                                    <label
                                        htmlFor="start-date"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Fecha de inicio
                                    </label>
                                    <input
                                        id="start-date"
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        disabled={assigning}
                                        className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2.5 py-2 text-sm"
                                    />
                                </div>

                                {/* Fecha de finalización calculada */}
                                <div>
                                    <label
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Fecha de finalización
                                    </label>

                                    <div className="mt-1 flex min-h-[38px] items-center rounded-md border border-gray-200 bg-gray-100 px-3 text-sm">
                                        {calculatedEndDate ? (
                                            <span className="font-semibold text-gray-800">
                                                {new Date(`${calculatedEndDate}T12:00:00`).toLocaleDateString("es-NI", {
                                                    day: "2-digit",
                                                    month: "long",
                                                    year: "numeric",
                                                })}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400">
                                                Esperando fecha
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {(localError || error) && (
                        <p className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">
                            {localError || error}
                        </p>
                    )}

                    {/* 4. Acciones */}
                    <div className="flex justify-end gap-2 border-t pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={assigning}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={assigning || !selectedRule}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {assigning ? "Asignando..." : "Asignar beneficio"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}