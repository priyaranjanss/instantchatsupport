import Link from "next/link";
import { DEMO_ACCOUNTS } from "@/lib/demo-credentials";

type DemoCredentialsInfoProps = {
  className?: string;
  showLoginLink?: boolean;
};

export function DemoCredentialsInfo({
  className = "",
  showLoginLink = false,
}: DemoCredentialsInfoProps) {
  return (
    <div className={`rounded-xl border border-brand-blue/15 bg-gradient-to-br from-brand-blue/5 to-brand-cyan/5 p-3 text-sm space-y-3 ${className}`}>
      <p className="font-semibold text-brand-teal">
        Demo accounts — enter these manually on the login page:
      </p>
      {DEMO_ACCOUNTS.map((account) => (
        <div key={account.email} className="space-y-0.5">
          <p className="font-medium">{account.label}</p>
          <p className="text-muted-foreground">
            Email: <span className="font-mono text-foreground">{account.email}</span>
          </p>
          <p className="text-muted-foreground">
            Password: <span className="font-mono text-foreground">{account.password}</span>
          </p>
        </div>
      ))}
      {showLoginLink && (
        <p className="text-muted-foreground pt-1">
          <Link href="/login" className="text-primary hover:underline font-medium">
            Go to login
          </Link>
        </p>
      )}
    </div>
  );
}
