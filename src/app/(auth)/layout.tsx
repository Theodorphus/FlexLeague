import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <div className="h-8 w-8 rounded-md bg-primary" />
          <span className="text-xl font-bold tracking-tight">FlexLeague</span>
        </Link>
        {children}
      </div>
    </div>
  );
}
