import Icon from "./Icons";

export function Skeleton({ height = 200, style }) {
  return <div className="skeleton" style={{ height, ...style }} role="status" aria-label="Loading" />;
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <Icon name="warn" size={28} />
      <p className="state-title">Something went wrong</p>
      <p className="state-msg">{message}</p>
      {onRetry && (
        <button className="btn btn-outline" onClick={onRetry}>
          <Icon name="refresh" size={16} /> Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ text = "No data for these filters." }) {
  return (
    <div className="state">
      <p className="state-title">Nothing to show</p>
      <p className="state-msg">{text}</p>
    </div>
  );
}

// wraps any card body so loading / error / empty look the same everywhere
export function Async({ loading, error, onRetry, empty, height, children }) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading) return <Skeleton height={height} />;
  if (empty) return <EmptyState />;
  return children;
}
