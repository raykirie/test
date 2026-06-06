import { useEffect } from 'react'

type Props = {
  open: boolean
  taskTitle: string
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteTaskConfirmDialog({ open, taskTitle, onConfirm, onCancel }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      className="modal-backdrop modal-backdrop--confirm"
      role="presentation"
      onClick={onCancel}
    >
      <div
        className="modal modal--confirm scroll-reveal"
        role="alertdialog"
        aria-modal
        aria-labelledby="delete-task-confirm-title"
        aria-describedby="delete-task-confirm-desc"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="delete-task-confirm-title">Удаление задачи</h2>
        <p id="delete-task-confirm-desc" className="modal-confirm__text">
          Вы действительно хотите удалить задачу?
        </p>
        <p className="modal-confirm__task-title">{taskTitle}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel}>
            Отмена
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm}>
            Удалить
          </button>
        </div>
      </div>
    </div>
  )
}
