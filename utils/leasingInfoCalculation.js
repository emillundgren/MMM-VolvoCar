const leasingInfo = {
    calculate: function (config, odometer, now = new Date()) {
        const startDate = new Date(`${config.leasingStartDate}T00:00:00Z`)
        const returnDate = new Date(`${config.leasingEndDate}T00:00:00Z`)
        const currentDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))

        const allowedKm = config.leasingKmLimit
        const startOdometer = config.leasingStartOdometer
        const overageKmCost = config.leasingCostPerOverageKm

        const MS_PER_DAY = 86400000

        // Validate required configuration
        if (
            !config.leasingCar ||
            !config.leasingStartDate ||
            !config.leasingEndDate ||
            !Number.isFinite(allowedKm) ||
            allowedKm <= 0 ||
            !Number.isFinite(startOdometer) ||
            startOdometer < 0 ||
            !Number.isFinite(odometer) ||
            odometer < startOdometer
        ) {
            return null
        }

        // Validate leasing dates
        if (
            !Number.isFinite(startDate.getTime()) ||
            !Number.isFinite(returnDate.getTime()) ||
            !Number.isFinite(currentDate.getTime()) ||
            returnDate <= startDate ||
            startDate.toISOString().slice(0, 10) !== config.leasingStartDate ||
            returnDate.toISOString().slice(0, 10) !== config.leasingEndDate
        ) {
            return null
        }

        // Calculate Leasing Period
        const totalLeasingDays = (returnDate - startDate) / MS_PER_DAY
        const elapsedLeasingDays = Math.min(totalLeasingDays, Math.max(0, (currentDate - startDate) / MS_PER_DAY))
        const remainingLeasingDays = totalLeasingDays - elapsedLeasingDays

        // Calculate Mileage
        const drivenKm = odometer - startOdometer
        const remainingKm = allowedKm - drivenKm
        const overageKm = Math.max(0, drivenKm - allowedKm)

        // Calculate Percentages
        const elapsedLeasingDaysPercentage = (elapsedLeasingDays / totalLeasingDays) * 100
        const usedKmPercentage = (drivenKm / allowedKm) * 100

        // Calculate Mileage Budget
        const expectedDrivenKm = allowedKm * (elapsedLeasingDays / totalLeasingDays)
        const mileageBalance = expectedDrivenKm - drivenKm
        const mileageDeviationPercentage = expectedDrivenKm > 0 ? ((drivenKm - expectedDrivenKm) / expectedDrivenKm) * 100 : null

        // Calculate Daily Driven Km
        const budgetedDailyDrivenKm = allowedKm / totalLeasingDays
        const actualDailyDrivenKm = elapsedLeasingDays > 0 ? drivenKm / elapsedLeasingDays : null
        const remainingDailyDrivenKm = remainingLeasingDays > 0 ? Math.max(0, remainingKm) / remainingLeasingDays : null

        // Calculate Projected Mileage
        const projectedDrivenKm = actualDailyDrivenKm !== null ? actualDailyDrivenKm * totalLeasingDays : null
        const projectedKmBalance = projectedDrivenKm !== null ? allowedKm - projectedDrivenKm : null
        const projectedOverageKm = projectedDrivenKm !== null ? Math.max(0, projectedDrivenKm - allowedKm) : null

        // Calculate Overage Cost
        const hasOverageCost = Number.isFinite(overageKmCost) && overageKmCost >= 0
        const projectedOverageCost = hasOverageCost && projectedOverageKm !== null ? projectedOverageKm * overageKmCost : null
        const actualOverageCost = hasOverageCost ? overageKm * overageKmCost : null


        // Return calculated data
        return {
            // Leasing Period
            totalLeasingDays,
            elapsedLeasingDays,
            remainingLeasingDays,

            // Mileage
            allowedKm,
            drivenKm,
            remainingKm,
            overageKm,

            // Percentages
            elapsedLeasingDaysPercentage,
            usedKmPercentage,

            // Mileage Budget
            expectedDrivenKm,
            mileageBalance,
            mileageDeviationPercentage,

            // Daily Driven Budget
            budgetedDailyDrivenKm,
            actualDailyDrivenKm,
            remainingDailyDrivenKm,

            // Projected Mileage
            projectedDrivenKm,
            projectedKmBalance,
            projectedOverageKm,

            // Overage Cost
            projectedOverageCost,
            actualOverageCost,
        }
    },
}