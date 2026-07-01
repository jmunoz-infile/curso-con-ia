import api from './api'

export interface MonthlyMetric {
  mes: string
  total: number
}

export interface StatusMetric {
  estado: string
  total: number
}

export async function getMonthlyMetrics(): Promise<MonthlyMetric[]> {
  const res = await api.get('/metrics/monthly')
  return res.data.data
}

export async function getStatusMetrics(): Promise<StatusMetric[]> {
  const res = await api.get('/metrics/by-status')
  return res.data.data
}
