import { useState, useEffect } from 'react'
import * as metricsService from '../services/metrics'
import type { MonthlyMetric, StatusMetric } from '../services/metrics'

export function useMetrics() {
  const [monthly, setMonthly] = useState<MonthlyMetric[]>([])
  const [byStatus, setByStatus] = useState<StatusMetric[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([metricsService.getMonthlyMetrics(), metricsService.getStatusMetrics()])
      .then(([m, s]) => { setMonthly(m); setByStatus(s) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return { monthly, byStatus, loading }
}
