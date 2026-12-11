import { NavLink, useLocation } from "react-router-dom";

import { useAppSelector } from "../../store/hooks";
import { getUserRole } from "../../config/roles";
import { getNavigation, isNavGroup } from "../../config/navigation";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

// Short labels for the icon rail.
const SHORT: Record<string, string> = {
  "Manage agents": "Agents",
  "Knowledge base": "Knowledge",
  Configuration: "Settings",
};

/** The slim icon rail: one tile per page, the label under the icon. */
export default function Sidebar({ open, onClose }: SidebarProps) {
  const user = useAppSelector((state) => state.auth.user);
  const { pathname } = useLocation();
  const navigation = getNavigation(getUserRole(user));

  // A group with one page becomes a single tile for that page.
  const items = navigation.flatMap((item) =>
    isNavGroup(item)
      ? item.children.map((child) => ({ label: child.label, path: child.path, icon: item.icon }))
      : [item]
  );

  return (
    <aside className={`md-sidebar md-rail ${open ? "md-sidebar-open" : ""}`}>
      <div className="md-rail-logo" title="MetaMate">
        M
      </div>

      <nav className="md-rail-nav">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`md-rail-item ${active ? "md-rail-active" : ""}`}
            >
              <span className="md-rail-icon">
                <Icon />
              </span>
              <span className="md-rail-label">{SHORT[item.label] ?? item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="md-rail-foot" title="An innovation by Metayb">
        <small>by</small>
        Metayb<span>.</span>
      </div>
    </aside>
  );
}
