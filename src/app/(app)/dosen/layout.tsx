import { RoleGate } from "@/components/layout/role-gate";

export default function Layout({ children }: LayoutProps<"/dosen">) {
  return <RoleGate allow="dosen">{children}</RoleGate>;
}
