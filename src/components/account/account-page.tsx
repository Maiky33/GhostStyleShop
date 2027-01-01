import type { ReactNode } from "react";
import Link from "next/link";

import { AccountSidebar } from "@/components/account/account-sidebar";

type AccountPageProps = {
  title: string;
  children: ReactNode;
};

export function AccountPage({ title, children }: AccountPageProps) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="transition-colors hover:text-black">
              Inicio
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li>
            <Link href="/account" className="transition-colors hover:text-black">
              Mi cuenta
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li className="text-black">{title}</li>
        </ol>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <AccountSidebar />
        {children}
      </div>
    </section>
  );
}
