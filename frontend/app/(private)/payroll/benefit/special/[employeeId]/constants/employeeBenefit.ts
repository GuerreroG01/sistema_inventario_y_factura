import type { BenefitMode, BenefitType } from "@/types/worksheet/benefit/EmployeeBenefit";
import type { BenefitFrequency } from "@/types/worksheet/benefit/BenefitRule";

export const BENEFIT_TYPE_LABELS: Record<BenefitType, string> = {
    VACATION: "Vacaciones",
    THIRTEENTH_MONTH: "Décimo tercer mes",
    SEVERANCE: "Indemnización",
    TRANSPORT: "Transporte",
    FOOD: "Alimentación",
    OTHER: "Otro beneficio",
};

export const BENEFIT_FREQUENCY_LABELS: Record<BenefitFrequency, string> = {
    NONE: "Sin frecuencia",
    MONTHLY: "Mensual",
    BIWEEKLY: "Quincenal",
    YEARLY: "Anual",
    ON_DEMAND: "A demanda",
};

export const BENEFIT_MODE_LABELS: Record<BenefitMode, string> = {
    ONE_TIME: "Una sola vez",
    RECURRING: "Recurrente",
};

export function getBenefitTypeLabel(type: BenefitType): string {
    return BENEFIT_TYPE_LABELS[type] ?? type;
}

export function getBenefitFrequencyLabel(frequency?: BenefitFrequency | null): string | null {
    if (!frequency) return null;
    return BENEFIT_FREQUENCY_LABELS[frequency] ?? frequency;
}

export function getBenefitModeLabel(mode: BenefitMode): string {
    return BENEFIT_MODE_LABELS[mode] ?? mode;
}