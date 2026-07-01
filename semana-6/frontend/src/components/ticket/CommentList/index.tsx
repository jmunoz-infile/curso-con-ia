import { useState, useEffect } from 'react'
import * as commentsService from '../../../services/comments'
import type { Comentario } from '../../../types'
import { Avatar } from '../../ui/Avatar'
import { formatDateTime } from '../../../utils/dateFormat'
import { useAuthStore } from '../../../stores/authStore'
import { Spinner } from '../../ui/Spinner'

export function CommentList({ ticketId }: { ticketId: string }) {
  const user = useAuthStore((s) => s.user)
  const [comments, setComments] = useState<Comentario[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    commentsService.getComments(ticketId)
      .then(setComments)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [ticketId])

  if (loading) return <Spinner />

  return (
    <div className="flex flex-col gap-3 mb-4">
      {comments.length === 0 && <p className="text-body-md text-on-surface-variant">Sin comentarios aún.</p>}
      {comments.map((c) => (
        <div key={c.id} className="flex gap-3">
          <Avatar nombre={c.autor?.nombre || 'U'} size="sm" />
          <div className="flex-1 bg-surface-container rounded p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-label-md font-medium text-on-surface">{c.autor?.nombre}</span>
              <span className="text-label-sm text-on-surface-variant">{formatDateTime(c.creado_en)}</span>
            </div>
            <p className="text-body-md text-on-surface">{c.cuerpo}</p>
            {user?.id === c.autor_id && (
              <button
                onClick={() => commentsService.deleteComment(ticketId, c.id).then(() => setComments((prev) => prev.filter((x) => x.id !== c.id)))}
                className="text-label-sm text-on-surface-variant hover:text-error mt-1 transition-colors"
              >
                Eliminar
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
