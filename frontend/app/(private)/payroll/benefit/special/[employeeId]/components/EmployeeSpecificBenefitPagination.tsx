
"use client";

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import type {
    EmployeeBenefitPaginationData,
} from "@/types/worksheet/benefit/EmployeeBenefit";

type EmployeeSpecificBenefitPaginationProps = {
    pagination: EmployeeBenefitPaginationData;
    onPageChange: (page: number) => void;
};

export default function EmployeeSpecificBenefitPagination({
    pagination,
    onPageChange,
}: EmployeeSpecificBenefitPaginationProps) {

    const {
        total,
        page,
        limit,
        totalPages,
    } = pagination;

    const start = total === 0
        ? 0
        : (page - 1) * limit + 1;

    const end = Math.min(page * limit, total);

    if (totalPages <= 1) {
        return (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <p className="text-xs text-slate-500">
                    Mostrando <span className="font-semibold text-slate-700">{total}</span> beneficios
                </p>
            </div>
        );
    }

    const buttonClass =
        "flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-500";

    return (
        <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">

            {/* Information */}
            <p className="text-xs text-slate-500">
                Mostrando{" "}
                <span className="font-bold text-slate-700">
                    {start}-{end}
                </span>{" "}
                de{" "}
                <span className="font-bold text-slate-700">
                    {total}
                </span>{" "}
                beneficios
            </p>

            {/* Navigation */}
            <div className="flex items-center justify-between gap-2 sm:justify-end">

                <div className="flex items-center gap-1">

                    <button
                        type="button"
                        aria-label="Primera página"
                        disabled={page <= 1}
                        onClick={() => onPageChange(1)}
                        className={buttonClass}
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </button>

                    <button
                        type="button"
                        aria-label="Página anterior"
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                        className={buttonClass}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                </div>

                <div className="flex items-center gap-1.5 px-2">

                    <span className="flex h-9 min-w-9 items-center justify-center rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-sm shadow-emerald-600/20">
                        {page}
                    </span>

                    <span className="text-xs text-slate-400">
                        de {totalPages}
                    </span>
                </div>

                <div className="flex items-center gap-1">

                    <button
                        type="button"
                        aria-label="Página siguiente"
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(page + 1)}
                        className={buttonClass}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>

                    <button
                        type="button"
                        aria-label="Última página"
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(totalPages)}
                        className={buttonClass}
                    >
                        <ChevronsRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
