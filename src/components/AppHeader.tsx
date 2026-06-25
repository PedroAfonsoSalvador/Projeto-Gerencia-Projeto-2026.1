import { Link } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";

export function AppHeader() {
  return (
    <header className="border-b bg-card">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 font-semibold">
          <span className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <ScanLine className="w-4 h-4" />
          </span>
          <span className="text-lg tracking-tight">Prense</span>
        </Link>
      </div>
    </header>
  );
}
