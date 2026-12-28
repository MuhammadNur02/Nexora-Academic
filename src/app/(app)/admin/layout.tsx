import { RoleGate } from "@/components/layout/role-gate";

export default function Layout({ children }: LayoutProps<"/admin">) {
  return <RoleGate allow="admin">{children}</RoleGate>;
}
