import { useMetrics } from '../../hooks/useMetrics'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { Spinner } from '../../components/ui/Spinner'

const STATUS_COLORS: Record<string, string> = {
  por_hacer: '#8E8E93',
  en_progreso: '#007AFF',
  review: '#FFB340',
  listo: '#34C759',
}

const STATUS_LABELS: Record<string, string> = {
  por_hacer: 'Por Hacer',
  en_progreso: 'En Progreso',
  review: 'Review',
  listo: 'Listo',
}

export function DashboardPage() {
  const { monthly, byStatus, loading } = useMetrics()

  if (loading) return <Spinner />

  const pieData = byStatus.map((s) => ({
    name: STATUS_LABELS[s.estado] || s.estado,
    value: s.total,
    color: STATUS_COLORS[s.estado] || '#8E8E93',
  }))

  return (
    <div className="max-w-container mx-auto">
      <h1 className="text-headline-lg text-on-surface mb-6">Métricas del equipo</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-6">
          <h2 className="text-headline-md text-on-surface mb-1">Tickets cerrados por mes</h2>
          <p className="text-label-md text-on-surface-variant mb-4">Últimos 6 meses</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthly}>
              <XAxis dataKey="mes" tick={{ fontSize: 12, fill: '#414755' }} />
              <YAxis tick={{ fontSize: 12, fill: '#414755' }} />
              <Tooltip />
              <Bar dataKey="total" fill="#0058bc" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-6">
          <h2 className="text-headline-md text-on-surface mb-1">Distribución por estado</h2>
          <p className="text-label-md text-on-surface-variant mb-4">Tickets activos actuales</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                {pieData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
