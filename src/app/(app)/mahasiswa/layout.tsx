import { RoleGate } from "@/components/layout/role-gate";

export default function Layout({ children }: LayoutProps<"/mahasiswa">) {
  return <RoleGate allow="mahasiswa">{children}</RoleGate>;
}
