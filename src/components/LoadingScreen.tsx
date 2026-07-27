export function LoadingScreen({ label = 'Loading Kyma Care CRM...' }: { label?: string }) {
  return (
    <div className="loading-screen">
      <div className="loading-logo">K</div>
      <div className="spinner" />
      <p>{label}</p>
    </div>
  );
}
