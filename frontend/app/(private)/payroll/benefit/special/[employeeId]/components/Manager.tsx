
"use client";

import { useState } from "react";
import { Gift, Plus, UserRound } from "lucide-react";

import EmployeeSpecificBenefitList from "./EmployeeSpecificBenefitList";
import EmployeeSpecificBenefitPagination from "./EmployeeSpecificBenefitPagination";
import AssignEmployeeBenefitModal from "./AssignEmployeeBenefitModal";

import type {
    BenefitResume,
    EmployeeBenefitPaginationData,
    AvailableEmployeeBenefitRule,
    AvailableEmployeeBenefitRuleFilters,
    AssignBenefitRuleData,
} from "@/types/worksheet/benefit/EmployeeBenefit";

type ManagerProps = {
    employeeId: number;

    benefits: BenefitResume[];
    pagination: EmployeeBenefitPaginationData;
    loading: boolean;
    error: string | null;

    refresh: () => void;
    setPage: (page: number) => void;

    availableRules: AvailableEmployeeBenefitRule[];
    searchingRules: boolean;
    searchError: string | null;

    searchAvailableRules: (
        filters?: AvailableEmployeeBenefitRuleFilters
    ) => Promise<AvailableEmployeeBenefitRule[]>;

    clearAvailableRules: () => void;

    assigning: boolean;
    assignError: string | null;

    assignBenefit: (
        payload: Omit<AssignBenefitRuleData, "employee_id">
    ) => Promise<any>;
};

export default function Manager({
    employeeId,
    benefits,
    pagination,
    loading,
    error,
    refresh,
    setPage,
    availableRules,
    searchingRules,
    searchError,
    searchAvailableRules,
    clearAvailableRules,
    assigning,
    assignError,
    assignBenefit,
}: ManagerProps) {

    const [modalOpen, setModalOpen] = useState(false);

    const handleOpenModal = () => {
        clearAvailableRules();
        setModalOpen(true);
    };

    const handleCloseModal = () => {
        if (assigning) return;

        setModalOpen(false);
        clearAvailableRules();
    };

    const handleAssign = async (
        payload: Omit<AssignBenefitRuleData, "employee_id">
    ) => {
        const result = await assignBenefit(payload);

        setModalOpen(false);
        clearAvailableRules();

        return result;
    };

    return (
        <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-b from-slate-50/50 to-white p-6 shadow-sm md:p-5">

            {/* Background decoration */}
            <div className="pointer-events-none absolute -left-40 -top-40 h-80 w-80 rounded-full bg-emerald-100/60 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-40 -right-40 h-80 w-80 rounded-full bg-teal-100/60 blur-3xl" />

            <div className="relative z-10 space-y-8">

                {/* Header */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                    <div>
                        <h1 className="flex items-center gap-3 text-3xl font-extrabold tracking-tight text-slate-900">

                            <div className="rounded-2xl bg-emerald-600 p-2.5 text-white shadow-md shadow-emerald-500/20">
                                <Gift className="h-6 w-6" />
                            </div>

                            Beneficios individuales
                        </h1>

                        <p className="mt-1 max-w-2xl text-sm text-slate-500">
                            Gestiona los beneficios asignados específicamente
                            a este empleado, independientemente de los
                            beneficios generales de la empresa.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenModal}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition-colors hover:bg-emerald-700"
                    >
                        <Plus className="h-5 w-5" />
                        Asignar beneficio
                    </button>
                </div>

                {/* Employee context */}
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-5 py-4">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                        <UserRound className="h-5 w-5" />
                    </div>

                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                            Empleado
                        </p>

                        <p className="text-sm font-bold text-slate-800">
                            ID #{employeeId}
                        </p>
                    </div>

                    <div className="ml-auto text-right">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Beneficios individuales
                        </p>

                        <p className="text-lg font-extrabold text-slate-800">
                            {pagination.total}
                        </p>
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div
                        role="alert"
                        className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700"
                    >
                        {error}
                    </div>
                )}

                {/* Benefit list */}
                <EmployeeSpecificBenefitList
                    benefits={benefits}
                    loading={loading}
                    error={error}
                    onRefresh={refresh}
                />

                {/* Pagination */}
                {!loading && !error && pagination.totalPages > 0 && (
                    <EmployeeSpecificBenefitPagination
                        pagination={pagination}
                        onPageChange={setPage}
                    />
                )}
            </div>

            <AssignEmployeeBenefitModal
                open={modalOpen}
                availableRules={availableRules}
                loading={searchingRules}
                searchError={searchError}
                assigning={assigning}
                error={assignError}
                onSearch={searchAvailableRules}
                onClose={handleCloseModal}
                onAssign={handleAssign}
            />
        </section>
    );
}