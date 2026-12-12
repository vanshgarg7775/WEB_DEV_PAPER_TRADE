export default function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div key={toast.id} className={`toast toast-${toast.type}`} data-testid="toast" role="status">
      {toast.message}
    </div>
  );
}
