import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="text-center">
        <p className="text-headline-lg text-on-surface-variant mb-2">404</p>
        <h1 className="text-headline-md text-on-surface mb-4">Página no encontrada</h1>
        <Link to="/board">
          <Button>Ir al Board</Button>
        </Link>
      </div>
    </div>
  )
}
