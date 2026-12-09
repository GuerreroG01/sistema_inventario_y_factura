
"use client";

import { useParams } from "next/navigation";

import EmployeeSpecificBenefitManager from "./components/Manager";
import { useEmployeeSpecificBenefits } from "./hooks/useEmployeeSpecificBenefits";

export default function EmployeeBenefitsPage() {
    const params = useParams<{ employeeId: string }>();
    const employeeId = Number(params.employeeId);

    const {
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
    } = useEmployeeSpecificBenefits({
        employeeId,
        limit: 10,
    });

    return (
        <EmployeeSpecificBenefitManager
            employeeId={employeeId}
            benefits={benefits}
            pagination={pagination}
            loading={loading}
            error={error}
            refresh={() => fetchBenefits(1)}
            setPage={changePage}

            availableRules={availableRules}
            searchingRules={searchingRules}
            searchError={searchError}
            searchAvailableRules={searchAvailableRules}
            clearAvailableRules={clearAvailableRules}

            assigning={assigning}
            assignError={assignError}
            assignBenefit={assignBenefit}
        />
    );
}