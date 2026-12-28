import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { siteConfig } from "@/config/site";
import { AuthHero } from "@/features/auth";

/** Halaman auth (desain "01/02 Login"): kartu foto carousel di kiri (atas di mobile) + panel form. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh bg-background lg:h-dvh lg:min-h-[720px] lg:grid-cols-[minmax(0,805fr)_minmax(480px,603fr)]">
      <AuthHero variant="desktop" />
      <div className="flex min-h-dvh flex-col lg:min-h-0">
        <AuthHero variant="mobile" />
        <div className="relative -mt-8 flex flex-1 flex-col rounded-t-[28px] bg-background px-6 pt-6 pb-8 lg:mt-0 lg:overflow-y-auto lg:rounded-none lg:px-14 lg:pt-10 lg:pb-10">
          <header className="flex items-center justify-between gap-4">
            <BrandLogo size={44} subtitle={<SubTitle />} />
            <ThemeToggle className="size-10 rounded-full border border-border-strong bg-surface shadow-[0_2px_6px_rgba(12,13,16,0.06)]" />
          </header>
          <main className="flex flex-1 items-center py-8 lg:py-10">
            <div className="mx-auto w-full max-w-[440px] lg:pl-[34px]">{children}</div>
          </main>
          <footer className="text-[12px] leading-normal text-muted-foreground">
            © {siteConfig.university} · Butuh bantuan? Hubungi BAAK.
          </footer>
        </div>
      </div>
    </div>
  );
}

function SubTitle() {
  return (
    <>
      <span className="lg:hidden">{siteConfig.university}</span>
      <span className="hidden lg:inline">Portal Akademik {siteConfig.university}</span>
    </>
  );
}
