
import { useCallback, useEffect, useState } from "react";

import { getEmployeeBenefits, assignBenefitRuleToEmployee, getAvailableEmployeeBenefitRules } from "@/services/Worksheet/Benefit/EmployeeBenefitService";
import type {
    BenefitResume, EmployeeBenefitPaginationData, AvailableEmployeeBenefitRule, 
    AvailableEmployeeBenefitRuleFilters, AssignBenefitRuleData,
} from "@/types/worksheet/benefit/EmployeeBenefit";

interface UseEmployeeSpecificBenefitsProps {
    employeeId: number;
    autoFetch?: boolean;
    limit?: number;
}

export function useEmployeeSpecificBenefits({
    employeeId,
    autoFetch = true,
    limit = 10,
}: UseEmployeeSpecificBenefitsProps) {

    // Benefits
    const [benefits, setBenefits] = useState<BenefitResume[]>([]);
    const [pagination, setPagination] =
        useState<EmployeeBenefitPaginationData>({
            total: 0,
            page: 1,
            limit,
            totalPages: 0,
        });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Available rules / autocomplete
    const [availableRules, setAvailableRules] =
        useState<AvailableEmployeeBenefitRule[]>([]);

    const [searchingRules, setSearchingRules] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);

    // Assignment
    const [assigning, setAssigning] = useState(false);
    const [assignError, setAssignError] = useState<string | null>(null);

    /**
     * Obtener beneficios específicos del empleado
     */
    const fetchBenefits = useCallback(async (
        page = 1
    ) => {
        if (!employeeId) return;

        try {
            setLoading(true);
            setError(null);

            const result = await getEmployeeBenefits(employeeId, {
                page,
                limit,
                scope: "EMPLOYEE",
            });

            setBenefits(result.data);
            setPagination(result.pagination);

        } catch (err: any) {
            setError(err.message || "Error al obtener los beneficios");
        } finally {
            setLoading(false);
        }
    }, [employeeId, limit]);

    /**
     * Buscar reglas disponibles para el autocomplete
     */
    const searchAvailableRules = useCallback(async (
        filters?: AvailableEmployeeBenefitRuleFilters
    ) => {
        try {
            setSearchingRules(true);
            setSearchError(null);

            const result = await getAvailableEmployeeBenefitRules(
                filters
            );

            setAvailableRules(result);

            return result;

        } catch (err: any) {
            setSearchError(
                err.message || "Error al buscar beneficios disponibles"
            );

            setAvailableRules([]);

            return [];
        } finally {
            setSearchingRules(false);
        }
    }, []);

    /**
     * Limpiar resultados del autocomplete
     */
    const clearAvailableRules = useCallback(() => {
        setAvailableRules([]);
        setSearchError(null);
    }, []);

    /**
     * Asignar una regla de beneficio al empleado
     */
    const assignBenefit = useCallback(async (
        payload: Omit<AssignBenefitRuleData, "employee_id">
    ) => {
        if (!employeeId) {
            throw new Error("Empleado inválido");
        }

        try {
            setAssigning(true);
            setAssignError(null);

            const result = await assignBenefitRuleToEmployee({
                ...payload,
                employee_id: employeeId,
            });

            // Actualizar el listado después de asignar
            await fetchBenefits(1);

            return result;

        } catch (err: any) {
            const message =
                err.message || "Error al asignar el beneficio";

            setAssignError(message);

            throw err;
        } finally {
            setAssigning(false);
        }
    }, [employeeId, fetchBenefits]);

    /**
     * Cambiar página
     */
    const changePage = useCallback((page: number) => {
        fetchBenefits(page);
    }, [fetchBenefits]);

    /**
     * Carga inicial
     */
    useEffect(() => {
        if (autoFetch && employeeId) {
            fetchBenefits(1);
        }
    }, [autoFetch, employeeId, fetchBenefits]);

    return {
        benefits,
        pagination,
        loading,
        error,
        fetchBenefits,
        changePage,

        availableRules,
        searchingRules,
        searchError,
        searchAvailableRules,
        clearAvailableRules,

        assigning,
        assignError,
        assignBenefit,
    };
}
