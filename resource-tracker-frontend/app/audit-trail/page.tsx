import AuditPage from './AuditPage';

export const metadata = { title: 'Audit Trail | Resource Tracker' };

export default function AuditTrailPage() {
  return (
    <div className="min-h-screen bg-stone-100">
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Audit Trail
        </h1>
        <p className="mt-2 text-sm text-stone-600">New events first.</p>
        <AuditPage />
      </div>
    </div>
  );
} 