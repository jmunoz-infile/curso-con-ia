import { useState } from 'react'
import * as commentsService from '../../../services/comments'
import { Button } from '../../ui/Button'
import { useUIStore } from '../../../stores/uiStore'

export function CommentForm({ ticketId }: { ticketId: string }) {
  const addToast = useUIStore((s) => s.addToast)
  const [cuerpo, setCuerpo] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cuerpo.trim()) return
    try {
      setLoading(true)
      await commentsService.createComment(ticketId, { cuerpo })
      setCuerpo('')
      addToast({ tipo: 'success', mensaje: 'Comentario publicado' })
    } catch {
      addToast({ tipo: 'error', mensaje: 'Error al publicar el comentario' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="relative">
        <textarea
          value={cuerpo}
          onChange={(e) => setCuerpo(e.target.value)}
          maxLength={2000}
          placeholder="Escribe un comentario..."
          rows={3}
          className="w-full rounded border border-outline-variant px-3 py-2 text-body-md text-on-surface bg-surface-container-lowest outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
        />
        <span className="absolute bottom-2 right-3 text-label-sm text-on-surface-variant">{cuerpo.length}/2000</span>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={!cuerpo.trim() || loading}>
          {loading ? 'Publicando...' : 'Publicar'}
        </Button>
      </div>
    </form>
  )
}
