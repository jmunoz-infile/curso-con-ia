import api from './api'
import type { Comentario, CrearComentarioPayload } from '../types'

export async function getComments(ticketId: string): Promise<Comentario[]> {
  const res = await api.get(`/tickets/${ticketId}/comments`)
  return res.data.data
}

export async function createComment(
  ticketId: string,
  payload: CrearComentarioPayload,
): Promise<Comentario> {
  const res = await api.post(`/tickets/${ticketId}/comments`, payload)
  return res.data.data
}

export async function deleteComment(ticketId: string, commentId: string): Promise<void> {
  await api.delete(`/tickets/${ticketId}/comments/${commentId}`)
}
