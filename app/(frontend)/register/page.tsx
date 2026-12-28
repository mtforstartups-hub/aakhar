import { Suspense } from "react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full flex items-center justify-center px-4 py-14">
        <Suspense fallback={<div className="text-ink-muted">लोड हो रहल बा…</div>}>
          <AuthForm mode="register" />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
