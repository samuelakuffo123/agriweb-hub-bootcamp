import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md panel p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Use your boot camp account to access the platform.</p>
        </div>
        <Suspense fallback={<div className="text-sm text-muted">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
