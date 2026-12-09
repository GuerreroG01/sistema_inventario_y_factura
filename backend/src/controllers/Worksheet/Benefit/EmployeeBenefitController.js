import * as employeeBenefitService from "../../../services/Worksheet/Benefit/EmployeeBenefitService.js";
import { getEmployeeBenefitsPaidInPeriod } from "../../../services/Worksheet/Payroll/PayrollCalculationService.js";

const getBusinessId = (req) => {
    return req.businessId || req.user?.business_id;
};

export const createEmployeeBenefit = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const benefit = await employeeBenefitService.createEmployeeBenefit(
            req.body,
            businessId
        );

        return res.status(201).json({
            success: true,
            data: benefit,
        });
    } catch (error) {
        next(error);
    }
};

export const assignBenefitRuleToEmployee = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const {
            benefit_rule_id,
            employee_id,
            start_date = null,
            end_date = null,
            initial_balance = null,
        } = req.body;

        const benefit = await employeeBenefitService.assignBenefitRuleToEmployee({
            benefitRuleId: benefit_rule_id,
            employeeId: employee_id,
            businessId,
            startDate: start_date,
            endDate: end_date,
            initialBalance: initial_balance,
        });

        return res.status(201).json({
            success: true,
            data: benefit,
        });
    } catch (error) {
        next(error);
    }
};

export const bulkAssignBenefitRule = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const {
            benefit_rule_id,
            employee_ids = [],
            start_date = null,
            end_date = null,
            initial_balance = null,
        } = req.body;

        const results = await employeeBenefitService.bulkAssignBenefitRule({
            benefitRuleId: benefit_rule_id,
            employeeIds: employee_ids,
            businessId,
            startDate: start_date,
            endDate: end_date,
            initialBalance: initial_balance,
        });

        return res.status(200).json({
            success: true,
            data: results,
        });
    } catch (error) {
        next(error);
    }
};

export const getEmployeeBenefits = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const { employeeId } = req.params;
        const {
            page = 1,
            limit = 10,
            type,
            status,
            benefit_mode,
            unit,
            from,
            to,
            scope,
        } = req.query;

        const result = await employeeBenefitService.getEmployeeBenefits({
            employeeId,
            businessId,
            page,
            limit,
            type,
            status,
            benefitMode: benefit_mode,
            unit,
            from,
            to,
            scope,
        });

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        next(error);
    }
};

export const getEmployeeBenefitById = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const { id } = req.params;
        const { employee_id } = req.query; // opcional

        const benefit = await employeeBenefitService.getEmployeeBenefitById({
            id,
            businessId,
            employeeId: employee_id || null,
        });

        return res.status(200).json({
            success: true,
            data: benefit,
        });
    } catch (error) {
        next(error);
    }
};

export const updateEmployeeBenefit = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const { id } = req.params;

        const benefit = await employeeBenefitService.updateEmployeeBenefit(
            id,
            req.body,
            businessId
        );

        return res.status(200).json({
            success: true,
            data: benefit,
        });
    } catch (error) {
        next(error);
    }
};

export const changeEmployeeBenefitStatus = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const { id } = req.params;
        const { status } = req.body;

        const benefit = await employeeBenefitService.changeEmployeeBenefitStatus({
            id,
            businessId,
            status,
        });

        return res.status(200).json({
            success: true,
            data: benefit,
        });
    } catch (error) {
        next(error);
    }
};

export const getAvailableEmployeeBenefitRules = async (req, res, next) => {
    try {
        const businessId = getBusinessId(req);
        const { search, date } = req.query;

        const rules = await employeeBenefitService.getAvailableEmployeeBenefitRules({
            businessId,
            search,
            date,
        });

        return res.status(200).json({
            success: true,
            data: rules,
        });
    } catch (error) {
        next(error);
    }
};

export const getEmployeeBenefitsPaid = async (
    req,
    res,
    next
) => {
    try {
        const businessId = getBusinessId(req);

        const {
            employee_ids,
            start_date,
            end_date,
        } = req.body;

        if (!start_date || !end_date) {
            return res.status(400).json({
                success: false,
                message: "start_date y end_date son obligatorios.",
            });
        }

        if (start_date > end_date) {
            return res.status(400).json({
                success: false,
                message: "El rango de fechas no es válido.",
            });
        }

        if (!Array.isArray(employee_ids) || employee_ids.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Debes proporcionar al menos un empleado.",
            });
        }

        const employeeIds = employee_ids.map(Number);

        if (
            employeeIds.some(
                (id) => !Number.isInteger(id) || id <= 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Los IDs de empleados no son válidos.",
            });
        }

        const result = await getEmployeeBenefitsPaidInPeriod({
            employeeIds,
            businessId,
            startDate: start_date,
            endDate: end_date,
        });

        return res.status(200).json({
            success: true,
            period: {
                start_date,
                end_date,
            },
            totalEmployees: result.size,
            data: Object.fromEntries(result),
        });

    } catch (error) {
        next(error);
    }
};