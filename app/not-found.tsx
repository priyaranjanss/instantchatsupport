import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SiteFrame } from "@/components/site/blocks";

export default function NotFound() {
  return (
    <SiteFrame>
      <section className="site-container flex min-h-[60vh] flex-col justify-center py-24">
        <p className="text-sm font-medium tabular-nums text-primary">404</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">This page doesn&apos;t exist</h1>
        <p className="mt-4 max-w-md text-base leading-7 text-muted-foreground">
          The link may be broken or the page may have moved. Try one of these instead.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/">Go to homepage</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/dashboard">Open dashboard</Link>
          </Button>
        </div>
      </section>
    </SiteFrame>
  );
}
