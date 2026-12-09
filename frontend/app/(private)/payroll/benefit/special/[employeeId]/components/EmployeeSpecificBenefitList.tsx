"use client";

import { useRouter } from "next/navigation";
import {
    CalendarDays,
    Wallet,
    Plane,
    Gift,
    ShieldCheck,
    Bus,
    Utensils,
    Sparkles,
    RefreshCw,
    CheckCircle2,
    PauseCircle,
    XCircle,
    Repeat,
    CalendarCheck,
    DollarSign,
    ExternalLink,
} from "lucide-react";

import type {
    BenefitResume,
    BenefitType,
} from "@/types/worksheet/benefit/EmployeeBenefit";

type EmployeeSpecificBenefitListProps = {
    benefits: BenefitResume[];
    loading: boolean;
    error: string | null;
    employeeId?: number;
    onRefresh?: () => void;
};

const typeConfig: Record<
    BenefitType,
    {
        label: string;
        icon: typeof Wallet;
        color: string;
        bg: string;
        border: string;
        dot: string;
    }
> = {
    VACATION: {
        label: "Vacaciones",
        icon: Plane,
        color: "text-blue-600",
        bg: "bg-blue-50",
        border: "border-blue-100",
        dot: "bg-blue-500",
    },
    THIRTEENTH_MONTH: {
        label: "Décimo tercer mes",
        icon: Gift,
        color: "text-violet-600",
        bg: "bg-violet-50",
        border: "border-violet-100",
        dot: "bg-violet-500",
    },
    SEVERANCE: {
        label: "Indemnización",
        icon: ShieldCheck,
        color: "text-amber-600",
        bg: "bg-amber-50",
        border: "border-amber-100",
        dot: "bg-amber-500",
    },
    TRANSPORT: {
        label: "Transporte",
        icon: Bus,
        color: "text-cyan-600",
        bg: "bg-cyan-50",
        border: "border-cyan-100",
        dot: "bg-cyan-500",
    },
    FOOD: {
        label: "Alimentación",
        icon: Utensils,
        color: "text-orange-600",
        bg: "bg-orange-50",
        border: "border-orange-100",
        dot: "bg-orange-500",
    },
    OTHER: {
        label: "Otro beneficio",
        icon: Sparkles,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        border: "border-emerald-100",
        dot: "bg-emerald-500",
    },
};

function formatDate(date: string | null) {
    if (!date) return "Sin fecha";

    const parsedDate = new Date(`${date.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Fecha inválida";
    }

    return parsedDate.toLocaleDateString("es-NI", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatAmount(amount: number | string) {
    const parsed = Number(amount);

    if (!Number.isFinite(parsed)) {
        return String(amount);
    }

    return parsed.toLocaleString("es-NI", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}

function getStatusConfig(status: BenefitResume["status"]) {
    switch (status) {
        case "ACTIVE":
            return {
                label: "Activo",
                icon: CheckCircle2,
                color: "text-emerald-600",
                bg: "bg-emerald-50",
                dot: "bg-emerald-500",
            };

        case "PAUSED":
            return {
                label: "Pausado",
                icon: PauseCircle,
                color: "text-amber-600",
                bg: "bg-amber-50",
                dot: "bg-amber-500",
            };

        case "CLOSED":
            return {
                label: "Cerrado",
                icon: XCircle,
                color: "text-rose-600",
                bg: "bg-rose-50",
                dot: "bg-rose-500",
            };

        default:
            return {
                label: status,
                icon: CheckCircle2,
                color: "text-slate-600",
                bg: "bg-slate-100",
                dot: "bg-slate-400",
            };
    }
}

function getModeLabel(mode: BenefitResume["benefit_mode"]) {
    return mode === "RECURRING"
        ? "Recurrente"
        : "Una sola vez";
}

export default function EmployeeSpecificBenefitList({
    benefits,
    loading,
    error,
    onRefresh,
}: EmployeeSpecificBenefitListProps) {
    const router = useRouter();

    if (error) {
        return (
            <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"
            >
                {error}
            </div>
        );
    }

    if (loading) {
        return (
            <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                    <div
                        key={n}
                        className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/60"
                    />
                ))}
            </div>
        );
    }

    if (benefits.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 p-12 text-center">

                <div className="mb-3 rounded-full bg-slate-100 p-4 text-slate-400">
                    <Wallet className="h-8 w-8" />
                </div>

                <h3 className="text-base font-semibold text-slate-800">
                    No hay beneficios individuales
                </h3>

                <p className="mt-1 max-w-md text-sm text-slate-500">
                    Este empleado todavía no tiene beneficios asignados
                    mediante reglas específicas. Puedes asignarle uno
                    utilizando el botón superior.
                </p>

                {onRefresh && (
                    <button
                        type="button"
                        onClick={onRefresh}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Actualizar
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {benefits.map((benefit) => {
                const config = typeConfig[benefit.type];
                const TypeIcon = config.icon;
                const status = getStatusConfig(benefit.status);
                const isDays = benefit.unit === "DAYS";

                return (
                    <article
                        key={benefit.id}
                        className="group relative rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:border-emerald-200 hover:shadow-md"
                    >
                        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center">

                            {/* Name and icon */}
                            <div className="flex min-w-0 flex-1 items-center gap-3 lg:min-w-[200px]">
                                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${config.bg} ${config.color} shadow-sm`}>
                                    <TypeIcon className="h-5 w-5" />
                                </div>

                                <div className="min-w-0">
                                    <h2 className="truncate text-sm font-bold text-slate-900 transition-colors group-hover:text-emerald-600">
                                        {benefit.name || config.label}
                                    </h2>

                                    <p className="mt-0.5 text-xs text-slate-500">
                                        ID de beneficio #{benefit.id}
                                    </p>
                                </div>
                            </div>

                            {/* Type */}
                            <div className="lg:w-[155px]">
                                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 lg:hidden">
                                    Tipo de beneficio
                                </p>

                                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${config.bg} ${config.color} ${config.border}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
                                    {config.label}
                                </span>
                            </div>

                            {/* Balance */}
                            <div className="flex items-center gap-2 lg:w-[150px]">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                                    {isDays ? (
                                        <CalendarDays className="h-4 w-4" />
                                    ) : (
                                        <DollarSign className="h-4 w-4" />
                                    )}
                                </div>

                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                        Saldo disponible
                                    </p>

                                    <p className="text-sm font-extrabold text-slate-800">
                                        {formatAmount(benefit.balance)}
                                        {isDays ? " días" : ""}
                                    </p>

                                    <p className="text-[10px] text-slate-400">
                                        {isDays ? "Unidad de tiempo" : "Unidad monetaria"}
                                    </p>
                                </div>
                            </div>

                            {/* Mode */}
                            <div className="flex items-center gap-2 lg:w-[145px]">
                                {benefit.benefit_mode === "RECURRING" ? (
                                    <Repeat className="h-4 w-4 shrink-0 text-slate-400" />
                                ) : (
                                    <CalendarCheck className="h-4 w-4 shrink-0 text-slate-400" />
                                )}

                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                        Modalidad
                                    </p>

                                    <p className="text-xs font-semibold text-slate-700">
                                        {getModeLabel(benefit.benefit_mode)}
                                    </p>
                                </div>
                            </div>

                            {/* Dates */}
                            <div className="flex min-w-0 items-center gap-2 lg:w-[165px]">
                                <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />

                                <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                        Vigencia
                                    </p>

                                    <p className="truncate text-xs font-semibold text-slate-700">
                                        Desde {formatDate(benefit.start_date)}
                                    </p>

                                    <p className="truncate text-[10px] text-slate-400">
                                        {benefit.end_date
                                            ? `Hasta ${formatDate(benefit.end_date)}`
                                            : "Sin fecha de finalización"}
                                    </p>
                                </div>
                            </div>

                            {/* Status */}
                            <div className="lg:w-[110px]">
                                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                    Estado
                                </p>

                                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${status.bg} ${status.color}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                                    {status.label}
                                </span>
                            </div>

                            {/* Action Button */}
                            <div className="flex items-center justify-end lg:ml-auto">
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.push(
                                            `/payroll/benefit/employee/${benefit.id}`
                                        )
                                    }
                                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 transition-colors hover:bg-violet-100"
                                >
                                    <Gift className="h-4 w-4" />

                                    <span className="hidden sm:inline">
                                        Administrar
                                    </span>
                                    <ExternalLink className="h-3.5 w-3.5" />
                                </button>
                            </div>

                        </div>
                    </article>
                );
            })}
        </div>
    );
}