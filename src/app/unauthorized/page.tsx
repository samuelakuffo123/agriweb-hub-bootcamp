export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="panel max-w-md p-6 text-center">
        <h1 className="text-xl font-semibold">Unauthorized</h1>
        <p className="mt-2 text-sm text-muted">You do not have permission to access this page.</p>
      </div>
    </main>
  );
}
