import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchRounded from "@mui/icons-material/SearchRounded";
import PlayCircleOutlineRounded from "@mui/icons-material/PlayCircleOutlineRounded";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";

import { useAppSelector } from "../../store/hooks";
import { getUserRole } from "../../config/roles";
import { getNavigation, isNavGroup } from "../../config/navigation";
import { useGetProductsQuery } from "../../store/api/productsApi";

interface Result {
  key: string;
  label: string;
  hint: string;
  kind: "page" | "demo";
  go: () => void;
}

/** Jump to a page, or start a product's live demo, by typing. */
export default function QuickSearch() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const { data: products } = useGetProductsQuery();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const all = useMemo<Result[]>(() => {
    const pages = getNavigation(getUserRole(user)).flatMap((item) =>
      isNavGroup(item) ? item.children.map((c) => ({ label: c.label, path: c.path })) : [{ label: item.label, path: item.path }]
    );
    return [
      ...pages.map((p) => ({ key: p.path, label: p.label, hint: "Page", kind: "page" as const, go: () => navigate(p.path) })),
      ...(products ?? []).map((p) => ({
        key: p.id,
        label: p.name,
        hint: "Start a live demo",
        kind: "demo" as const,
        go: () => window.open(`/video-meet?demo=${encodeURIComponent(p.demoToken)}`, "_blank", "noopener"),
      })),
    ];
  }, [navigate, products, user]);

  const q = query.trim().toLowerCase();
  const results = (q ? all.filter((r) => r.label.toLowerCase().includes(q)) : all).slice(0, 8);

  const pick = (r: Result) => {
    r.go();
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  };

  return (
    <div className="md-search">
      <SearchRounded className="md-search-icon" />
      <input
        ref={inputRef}
        value={query}
        placeholder="Search pages or start a demo…"
        aria-label="Search pages or start a product demo"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, results.length - 1));
          if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
          if (e.key === "Enter" && results[active]) pick(results[active]);
          if (e.key === "Escape") inputRef.current?.blur();
        }}
      />
      <kbd>/</kbd>
      {open && results.length > 0 && (
        <ul className="md-search-results" role="listbox">
          {results.map((r, i) => (
            <li
              key={r.key}
              role="option"
              aria-selected={i === active}
              className={i === active ? "md-search-on" : ""}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(r);
              }}
            >
              {r.kind === "demo" ? <PlayCircleOutlineRounded /> : <ArrowOutwardRounded />}
              <span>{r.label}</span>
              <small>{r.hint}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
