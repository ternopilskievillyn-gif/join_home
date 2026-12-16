export default function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="dialog">
        <p>{message}</p>
        <div className="actions">
          <button className="btn" onClick={onCancel}>Cancelar</button>
          <button className="btn danger" onClick={onConfirm}>Excluir</button>
        </div>
      </div>
    </div>
  )
}
