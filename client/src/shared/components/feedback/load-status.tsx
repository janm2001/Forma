/** Says that something is loading, or why it failed and how to try again. */
export function LoadStatus({
  loading,
  error,
  onRetry,
  className,
}: {
  loading: string;
  error: Error | null;
  onRetry: () => unknown;
  className?: string;
}) {
  return (
    <p role="status" className={className}>
      {error?.message ?? loading}{" "}
      {error && (
        <button type="button" onClick={() => void onRetry()}>
          Retry
        </button>
      )}
    </p>
  );
}
