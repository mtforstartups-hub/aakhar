"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  async function handleLogout() {
    await fetch("/api/reader/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-pure px-3.5 py-2 text-xs font-medium text-ink-secondary hover:border-breaking hover:text-breaking cursor-pointer"
    >
      <LogOut className="h-3.5 w-3.5" />
      <span>लॉगआउट</span>
    </button>
  );
}
