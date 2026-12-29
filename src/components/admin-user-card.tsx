import type { ReactNode } from "react";
import { UserRound, ArrowUpRight } from "lucide-react";
import { ProfileDialog } from "./profile-dialog";

export function AdminUserCard({ title, subtitle, status, metrics, tone = 0, children }: { title: string; subtitle: string; status: string; metrics: { label: string; value: string | number }[]; tone?: number; children: ReactNode }) {
  return <article className={"admin-user-card admin-user-tone-" + tone % 4}>
    <ProfileDialog title={title} subtitle={subtitle} status={status} triggerClassName="admin-user-open" trigger={<>
      <span className="admin-user-cover"><span className="admin-avatar"><UserRound size={24} /></span><span className="admin-user-heading"><small>{subtitle}</small><strong>{title}</strong></span><span className="admin-user-status">{status}</span></span>
      <span className="admin-user-body"><span className="admin-user-numbers">{metrics.map(metric => <span key={metric.label}><b>{metric.value}</b><small>{metric.label}</small></span>)}</span><span className="admin-profile-link">View profile <ArrowUpRight size={16} /></span></span>
    </>}>{children}</ProfileDialog>
  </article>;
}
