import { Op, Sequelize } from "sequelize";
import { getActiveEmployeesInPeriod } from "../Employee/EmployeeService.js";
import { getCurrentSalaryByEmployeeId, getMonthlySalary } from "../Employee/SalaryService.js";
import { getActivePayrollRulesInPeriod } from "./PayrollRuleService.js";
import { getActiveEmploymentsInPeriod } from "../Employee/EmploymentService.js";
import { calculateIR } from "../Employee/NicaraguaPayrollDeductionService.js";
import BenefitRule from "../../../models/Worksheet/Benefits/BenefitRule.js";
import EmployeeBenefit from "../../../models/Worksheet/Benefits/EmployeeBenefits.js";
import EmployeeBenefitTransaction from "../../../models/Worksheet/Benefits/EmployeeBenefitTransaction.js";

//Orquestador principal de cálculo de nómina
export const calculatePayrollForPeriod = async ({ 
    businessId, startDate, endDate, branchId = null
 } = {}) => {
    if (!businessId) {
        throw new Error("business_id_required");
    }

    if (!startDate || !endDate) {
        throw new Error("date_range_required");
    }

    const employeeIds = await getActiveEmployeesInPeriod({
        businessId,
        startDate,
        endDate,
        branchId,
    });

    const employments = await getActiveEmploymentsInPeriod({
        businessId,
        startDate,
        endDate,
        branchId,
    });

    if (employeeIds.length === 0) {
        return {
            period: { startDate, endDate, branchId },
            totalEmployees: 0,
            employees: [],
        };
    }

    const employmentByEmployeeId = new Map();

    for (const employment of employments) {
        employmentByEmployeeId.set(
            Number(employment.employee_id),
            employment.employment_id
        );
    }

    const payrollRules = await getActivePayrollRulesInPeriod({
        businessId,
        startDate,
        endDate,
        branchId,
    });

    const benefitsPaidByEmployee =
        await getEmployeeBenefitsPaidInPeriod({
            employeeIds,
            businessId,
            startDate,
            endDate,
        });

    const results = [];

    for (const employeeId of employeeIds) {
        try {
            const employmentId = employmentByEmployeeId.get(
                Number(employeeId)
            );

            if (employmentId === undefined) {
                throw new Error("active_employment_not_found");
            }

            const salaryData = await getCurrentSalaryByEmployeeId(
                employeeId,
                businessId
            );

            const grossSalary = getMonthlySalary(
                salaryData.salary,
                salaryData.salary_type
            );

            const calculation = calculateEmployeePayroll(
                grossSalary,
                payrollRules
            );
            const employeeBenefits =
                benefitsPaidByEmployee.get(
                    Number(employeeId)
                ) || [];

            const benefitItems = employeeBenefits.map(benefit => ({
                payroll_rule_id: benefit.payroll_rule_id,
                concept: benefit.concept,
                type: "EARNING",
                amount: Number(benefit.amount),
                calculation_base: null,
                applied_percentage: null,
                description: benefit.description,
                employee_benefit_id: benefit.employee_benefit_id,
                benefit_rule_id: benefit.benefit_rule_id,
                benefit_type: benefit.benefit_type,
                benefit_transaction_ids:
                    benefit.benefit_transaction_ids,
                transaction_dates: benefit.transaction_dates,
            }));

            const benefitsTotal = benefitItems.reduce(
                (total, item) => total + Number(item.amount),
                0
            );

            const totalEarnings = calculation.totalEarnings + benefitsTotal;
            const totalDeductions = calculation.totalDeductions;

            const netSalary = grossSalary + totalEarnings - totalDeductions;

            const allItems = [
                ...calculation.items,
                ...benefitItems,
            ];

            results.push({
                employee_id: employeeId,
                employment_id: employmentId,
                gross_salary: Number(grossSalary.toFixed(2)),
                total_earnings: Number(
                    totalEarnings.toFixed(2)
                ),
                total_deductions: Number(
                    totalDeductions.toFixed(2)
                ),
                net_salary: Number(
                    netSalary.toFixed(2)
                ),
                employer_cost: Number(
                    calculation.employerCost.toFixed(2)
                ),
                status: "CALCULATED",
                items: allItems,
            });
        } catch (error) {
            results.push({
                employee_id: employeeId,
                error: error.message,
                status: "ERROR",
            });
        }
    }

    return {
        period: {
            startDate,
            endDate,
            branchId,
        },
        totalEmployees: results.length,
        employees: results,
    };
};

const calculateEmployeePayroll = (grossSalary, rules) => {
    let totalEarnings = 0;
    let totalDeductions = 0;
    let employerCost = 0;
    const items = [];

    // Las reglas EARNING por ahora no están siendo tomadas en cuenta.
    //Se necesita la forma de establecer como reconocer las horas extras de los empleados.
    const earningRules = rules.filter(
        (r) => r.type === "EARNING"
    );

    const deductionRules = rules.filter(
        (r) => r.type === "DEDUCTION"
    );

    const employerCostRules = rules.filter(
        (r) => r.type === "EMPLOYER_COST"
    );

    for (const rule of earningRules) {
        const calc = applyRule(rule, grossSalary);

        if (calc.amount > 0) {
            totalEarnings += calc.amount;

            items.push({
                payroll_rule_id: rule.id,
                concept: rule.name || rule.code,
                type: "EARNING",
                amount: Number(calc.amount.toFixed(2)),
                calculation_base: calc.base,
                applied_percentage: calc.percentage,
                description: rule.code,
            });
        }
    }

    const baseForDeductions = grossSalary + totalEarnings;

    // 2. CALCULA LAS DEDUCCIONES DISTINTAS DEL IR
    const nonIRRules = deductionRules.filter(
        (r) => r.code !== "IR"
    );

    const irRules = deductionRules.filter(
        (r) => r.code === "IR"
    );

    let inssLaboralAmount = 0;

    for (const rule of nonIRRules) {
        const calc = applyRule(rule, baseForDeductions);

        if (calc.amount > 0) {
            totalDeductions += calc.amount;

            items.push({
                payroll_rule_id: rule.id,
                concept: rule.name || rule.code,
                type: "DEDUCTION",
                amount: Number(calc.amount.toFixed(2)),
                calculation_base: calc.base,
                applied_percentage: calc.percentage,
                description: rule.code,
            });
        }

        // Conserva el importe real del INSS laboral calculado
        if (rule.code === "INSS_LABORAL") {
            inssLaboralAmount = calc.amount;
        }
    }

    // 3. CALCULA IR DESPUÉS DEL INSS LABORAL
    const netMonthlyAfterINSS =
        baseForDeductions - inssLaboralAmount;

    for (const rule of irRules) {
        const calc = applyRule(
            rule,
            baseForDeductions,
            { netMonthlyAfterINSS }
        );

        if (calc.amount > 0) {
            totalDeductions += calc.amount;

            items.push({
                payroll_rule_id: rule.id,
                concept: rule.name || rule.code,
                type: "DEDUCTION",
                amount: Number(calc.amount.toFixed(2)),
                calculation_base:
                    calc.irDetails?.annual_base ?? calc.base,
                applied_percentage: calc.percentage,
                description: rule.code,
            });
        }
    }

    // 4. COSTOS PATRONALES
    for (const rule of employerCostRules) {
        const calc = applyRule(rule, baseForDeductions);

        if (calc.amount > 0) {
            employerCost += calc.amount;

            items.push({
                payroll_rule_id: rule.id,
                concept: rule.name || rule.code,
                type: "EMPLOYER_COST",
                amount: Number(calc.amount.toFixed(2)),
                calculation_base: calc.base,
                applied_percentage: calc.percentage,
                description: rule.code,
            });
        }
    }

    // 5. SALARIO NETO
    const netSalary = baseForDeductions - totalDeductions;

    return {
        totalEarnings,
        totalDeductions,
        netSalary,
        employerCost,
        items,
    };
};

//Aplica una regla individual (FIXED, PERCENTAGE o PROGRESSIVE)
const applyRule = (rule, baseAmount, context = {}) => {
    let amount = 0;
    let appliedPercentage = null;
    let usedBase = baseAmount;
    let irDetails = null;

    if (rule.code === "IR") {
        const netMonthlyAfterINSS =
            context.netMonthlyAfterINSS;

        if (!Number.isFinite(netMonthlyAfterINSS)) {
            throw new Error(
                `[APPLY_RULE] IR requiere netMonthlyAfterINSS válido. ` +
                `Regla: ${rule.id}`
            );
        }

        irDetails = calculateIR({
            netMonthlyAfterINSS,
            rule,
        });

        amount = Number(irDetails.amount);
        appliedPercentage = irDetails.tier?.percentage ?? null;

        usedBase = irDetails.annual_base;

    } else {
        // RESTO DE LAS REGLAS
        switch (rule.calculation_type) {
            case "FIXED":
                amount = Number(rule.value || 0);
                break;

            case "PERCENTAGE":
                appliedPercentage = Number(rule.percentage || 0);
                amount = (baseAmount * appliedPercentage) / 100;
                break;

            case "PROGRESSIVE":
                if (rule.tiers && rule.tiers.length > 0) {
                    const result = calculateProgressive(
                        rule.tiers,
                        baseAmount
                    );

                    amount = result.amount;
                    appliedPercentage = result.percentage;
                    usedBase = result.base;
                } else {
                    console.warn(
                        "[APPLY_RULE] Regla progresiva sin tramos",
                        {
                            ruleId: rule.id,
                            code: rule.code,
                        }
                    );
                }
                break;

            default:
                console.warn("[APPLY_RULE] Tipo desconocido", {
                    ruleId: rule.id,
                    code: rule.code,
                    calculation_type: rule.calculation_type,
                });
        }
    }

    if (!Number.isFinite(amount)) {
        throw new Error(
            `[APPLY_RULE] Importe inválido para regla ${rule.code}`
        );
    }

    const result = {
        amount: Number(amount.toFixed(2)),
        percentage: appliedPercentage,
        base: Number(usedBase.toFixed(2)),
        ...(irDetails ? { irDetails } : {}),
    };

    return result;
};

//Cálculo progresivo por tramos
const calculateProgressive = (tiers, amount) => {
    const sortedTiers = [...tiers].sort(
        (a, b) => Number(a.min_amount) - Number(b.min_amount)
    );

    let total = 0;
    let lastPercentage = 0;

    for (const tier of sortedTiers) {
        const min = Number(tier.min_amount);
        const max = tier.max_amount !== null ? Number(tier.max_amount) : Infinity;

        if (amount > min) {
            const taxable = Math.min(amount, max) - min;
            const fixed = Number(tier.fixed_amount || 0);
            const percentage = Number(tier.percentage || 0);

            total += fixed + (taxable * percentage) / 100;
            lastPercentage = percentage;
        }
    }

    return {
        amount: total,
        percentage: lastPercentage,
        base: amount,
    };
};

export const getEmployeeBenefitsPaidInPeriod = async ({
    employeeIds,
    businessId,
    startDate,
    endDate,
}) => {
    if (!employeeIds?.length) {
        return new Map();
    }

    if (!businessId || !startDate || !endDate) {
        throw new Error("business_id_start_date_end_date_required");
    }

    // 1. Obtener beneficios monetarios de los empleados.
    const benefits = await EmployeeBenefit.findAll({
        where: {
            employee_id: {
                [Op.in]: employeeIds,
            },
            business_id: businessId,
            unit: "CURRENCY",
        },
        attributes: [
            "id",
            "employee_id",
            "benefit_rule_id",
            "type",
            "benefit_mode",
            "unit",
        ],
        include: [
            {
                model: BenefitRule,
                as: "rule",
                attributes: [
                    "id",
                    "name",
                    "type",
                    "unit",
                ],
                required: false,
            },
        ],
    });

    if (!benefits.length) {
        return new Map();
    }

    // 2. Indexar beneficios por ID.
    const benefitById = new Map(
        benefits.map((benefit) => [
            Number(benefit.id),
            benefit,
        ])
    );

    const benefitIds = benefits.map((benefit) => benefit.id);

    // 3. Obtener movimientos del período.
    const transactions = await EmployeeBenefitTransaction.findAll({
        where: {
            employee_benefit_id: {
                [Op.in]: benefitIds,
            },
            transaction_type: {
                [Op.in]: ["USAGE", "PAYMENT"],
            },
            date: {
                [Op.between]: [startDate, endDate],
            },
        },
        attributes: [
            "id",
            "employee_benefit_id",
            "transaction_type",
            "amount",
            "date",
            "description",
        ],
        order: [
            ["date", "ASC"],
            ["id", "ASC"],
        ],
        raw: true,
    });

    // 4. Identificar transacciones que fueron revertidas.
    let validTransactions = transactions;

    if (transactions.length > 0) {
        const transactionIds = transactions.map(tx => tx.id);

        const reversals = await EmployeeBenefitTransaction.findAll({
            where: {
                reverses_transaction_id: {
                    [Op.in]: transactionIds,
                },
                transaction_type: "REVERSAL",
            },
            attributes: [
                "reverses_transaction_id",
            ],
            raw: true,
        });

        const reversedTransactionIds = new Set(
            reversals.map(tx => Number(tx.reverses_transaction_id))
        );

        // Excluir movimientos que tienen una reversión.
        validTransactions = transactions.filter(
            tx => !reversedTransactionIds.has(Number(tx.id))
        );
    }

    // 4. Agrupar por empleado y beneficio.
    const benefitsByEmployee = new Map();

    for (const tx of validTransactions) {
        const benefit = benefitById.get(
            Number(tx.employee_benefit_id)
        );

        if (!benefit) continue;

        const amount = Math.abs(Number(tx.amount));

        if (!Number.isFinite(amount) || amount <= 0) {
            continue;
        }

        const employeeId = Number(benefit.employee_id);
        const benefitId = Number(benefit.id);

        if (!benefitsByEmployee.has(employeeId)) {
            benefitsByEmployee.set(employeeId, new Map());
        }

        const employeeBenefits = benefitsByEmployee.get(employeeId);

        // Identificar si ya existe ese beneficio.
        if (!employeeBenefits.has(benefitId)) {
            const concept =
                benefit.rule?.name ||
                benefit.type.replaceAll("_", " ");

            employeeBenefits.set(benefitId, {
                employee_benefit_id: benefit.id,
                benefit_rule_id: benefit.benefit_rule_id,
                benefit_type: benefit.type,

                payroll_rule_id: null,
                concept,
                type: "EARNING",

                amount: 0,

                calculation_base: null,
                applied_percentage: null,

                description: null,

                // Trazabilidad de los movimientos.
                benefit_transaction_ids: [],
                transaction_dates: [],
            });
        }

        const item = employeeBenefits.get(benefitId);

        // Sumar importes.
        item.amount += amount;

        // Conservar IDs de las transacciones.
        item.benefit_transaction_ids.push(tx.id);

        // Conservar fechas.
        item.transaction_dates.push(tx.date);

        // Conservar descripciones.
        if (tx.description) {
            item.description = item.description
                ? `${item.description}; ${tx.description}`
                : tx.description;
        }
    }

    // 5. Convertir los Map internos en arreglos.
    const result = new Map();

    for (const [employeeId, employeeBenefits] of benefitsByEmployee) {
        const items = Array.from(employeeBenefits.values());

        result.set(
            employeeId,
            items.map((item) => ({
                ...item,
                amount: Number(item.amount.toFixed(2)),
            }))
        );
    }

    return result;
};
/*Hay que ver si la respuesta se adapta al modelo PayrollItem pero también hay que ver si la 
respuesta es correcta sobre todo en los beneficios que han sido revertidos para que no sean tomados 
en cuenta y solamente se registre los que no han sido revertidos pero también unifique pagos sobre un
mismo beneficio en caso de haberlos, por ejemplo si el pago del aguinaldo se hizo en partes dentro del 
mismo periodo lo correcto es sumarlo y convertirlo en un solo item y si hay que poner fecha que se ponga
la fecha del último pago registrado para no tener tantos items de un solo beneficio.*/