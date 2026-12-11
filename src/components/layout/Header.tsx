import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Avatar, Badge, Divider, IconButton, ListItemIcon, Menu, MenuItem, Tooltip } from "@mui/material";

import MenuOutlined from "@mui/icons-material/MenuOutlined";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import NotificationsNoneRounded from "@mui/icons-material/NotificationsNoneRounded";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import HeadsetMicOutlined from "@mui/icons-material/HeadsetMicOutlined";

import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { clearAuth } from "../../store/slices/authSlice";
import { baseApi } from "../../store/api/baseApi";
import { useLogoutMutation } from "../../store/api/authApi";
import { useGetIncomingCallsQuery } from "../../store/api/liveApi";
import { getUserRole } from "../../config/roles";
import { getNavigation, isNavGroup } from "../../config/navigation";
import AvailabilityPill from "./AvailabilityPill";
import QuickSearch from "./QuickSearch";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const refreshToken = useAppSelector((state) => state.auth.refreshToken);
  const [logout] = useLogoutMutation();
  // Shares the popup's polling cache: no extra requests.
  const { data: incoming } = useGetIncomingCallsQuery();
  const [menu, setMenu] = useState<HTMLElement | null>(null);

  const role = getUserRole(user);
  const email = user?.email || "";
  const name = email.split("@")[0].replace(/[._-]/g, " ");
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  const waiting = incoming?.sessions.length ?? 0;

  const pages = getNavigation(role).flatMap((item) =>
    isNavGroup(item) ? item.children.map((c) => ({ label: c.label, path: c.path })) : [{ label: item.label, path: item.path }]
  );
  const title = pages.find((p) => pathname.startsWith(p.path))?.label ?? "Workspace";

  // "/" focuses the search, like most workspaces.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key !== "/" || /input|textarea|select/i.test(target.tagName) || target.isContentEditable) return;
      e.preventDefault();
      document.querySelector<HTMLInputElement>(".md-search input")?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = async () => {
    setMenu(null);
    try {
      // Revoke the tokens on the server; sign out locally even if this fails.
      await logout({ refreshToken }).unwrap();
    } catch {
      // Ignore: the local session is cleared below.
    }
    dispatch(clearAuth());
    dispatch(baseApi.util.resetApiState());
    sessionStorage.removeItem("demoSession");
    navigate("/login", { replace: true });
  };

  return (
    <header className="md-header">
      <div className="md-header-left">
        <button className="md-mobile-toggle" onClick={onMenuClick} aria-label="Open navigation">
          <MenuOutlined />
        </button>
        <div className="md-header-title">
          <small>Metayb workspace</small>
          <strong>{title}</strong>
        </div>
        <QuickSearch />
      </div>

      <div className="md-header-right">
        <AvailabilityPill />

        <Tooltip title={waiting ? `${waiting} ${waiting === 1 ? "visitor is" : "visitors are"} waiting for a specialist` : "No one waiting"}>
          <IconButton className="md-header-icon" aria-label="Live calls waiting" onClick={() => navigate("/escalations")}>
            <Badge badgeContent={waiting} color="warning" overlap="circular">
              <NotificationsNoneRounded />
            </Badge>
          </IconButton>
        </Tooltip>

        <button type="button" className="md-avatar-btn" aria-label="Your profile" onClick={(e) => setMenu(e.currentTarget)}>
          <Avatar className="md-avatar">{initials || "M"}</Avatar>
        </button>

        <Menu
          anchorEl={menu}
          open={Boolean(menu)}
          onClose={() => setMenu(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{ paper: { className: "md-profile-menu" } }}
        >
          <div className="md-profile-card">
            <Avatar className="md-avatar md-avatar-lg">{initials || "M"}</Avatar>
            <strong>{name || "Teammate"}</strong>
            <small>{email}</small>
            <span className="md-profile-role">
              {role === "ADMIN" ? "Administrator" : "Specialist"}
              {user?.department ? ` · ${user.department}` : ""}
            </span>
          </div>
          <Divider />
          <MenuItem onClick={() => (setMenu(null), navigate("/escalations"))}>
            <ListItemIcon>
              <HeadsetMicOutlined fontSize="small" />
            </ListItemIcon>
            Live calls
          </MenuItem>
          <MenuItem onClick={() => (setMenu(null), navigate("/analytics"))}>
            <ListItemIcon>
              <InsightsOutlined fontSize="small" />
            </ListItemIcon>
            Analytics
          </MenuItem>
          <Divider />
          <MenuItem onClick={handleLogout} className="md-signout">
            <ListItemIcon>
              <LogoutOutlined fontSize="small" />
            </ListItemIcon>
            Sign out
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
}
