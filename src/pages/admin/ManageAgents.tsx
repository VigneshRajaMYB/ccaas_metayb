import { useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
} from "@mui/material";
import AddOutlined from "@mui/icons-material/AddOutlined";
import DeleteOutlineOutlined from "@mui/icons-material/DeleteOutlineOutlined";
import EditOutlined from "@mui/icons-material/EditOutlined";
import HeadsetMicOutlined from "@mui/icons-material/HeadsetMicOutlined";
import PauseCircleOutlineOutlined from "@mui/icons-material/PauseCircleOutlineOutlined";
import PeopleOutlineOutlined from "@mui/icons-material/PeopleOutlineOutlined";
import RadioButtonCheckedOutlined from "@mui/icons-material/RadioButtonCheckedOutlined";
import RefreshOutlined from "@mui/icons-material/RefreshOutlined";

import AgentFormDialog from "../../components/agents/AgentFormDialog";
import StatCard from "../../components/dashboard/StatCard";
import {
  useDeleteAgentMutation,
  useGetAgentOptionsQuery,
  useGetAgentsQuery,
} from "../../store/api/agentsApi";
import type { AgentRecord, AgentStatus } from "../../store/api/agentsApi";
import { getApiErrorMessage } from "../../utils/apiError";
import { formatDateTime } from "../../utils/date";

function displayNameFromEmail(email: string) {
  const local = email.split("@")[0] || "Agent";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function initialsFromName(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "A"
  );
}

const STATUS_LABEL: Record<AgentStatus, string> = {
  ready: "Ready",
  busy: "Busy",
  offline: "Offline",
};

export default function ManageAgents() {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentRecord | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<AgentRecord | null>(null);
  const [actionError, setActionError] = useState("");

  const {
    data: agents = [],
    isLoading,
    isError,
    error: loadError,
    refetch,
  } = useGetAgentsQuery();

  const { data: options } = useGetAgentOptionsQuery();
  const departments = options?.departments ?? [];

  const [deleteAgent, { isLoading: isDeleting }] = useDeleteAgentMutation();

  const counts = useMemo(() => {
    let ready = 0;
    let busy = 0;
    let offline = 0;
    for (const a of agents) {
      if (a.agentStatus === "ready") ready += 1;
      else if (a.agentStatus === "busy") busy += 1;
      else offline += 1;
    }
    return { total: agents.length, ready, busy, offline };
  }, [agents]);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agents.filter((agent) => {
      if (q) {
        const name = displayNameFromEmail(agent.email).toLowerCase();
        if (!agent.email.toLowerCase().includes(q) && !name.includes(q)) {
          return false;
        }
      }
      if (deptFilter !== "all" && String(agent.departmentId) !== deptFilter) {
        return false;
      }
      if (statusFilter !== "all" && agent.agentStatus !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [agents, search, deptFilter, statusFilter]);

  const openCreate = () => {
    setActionError("");
    setEditingAgent(null);
    setFormOpen(true);
  };

  const openEdit = (agent: AgentRecord) => {
    setActionError("");
    setEditingAgent(agent);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingAgent) return;
    setActionError("");
    try {
      await deleteAgent(deletingAgent.id).unwrap();
      setDeletingAgent(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    }
  };

  return (
    <>
      <div className="md-heading">
        <h1>Manage agents</h1>
        <p>
          Create and update support agents, assign departments, and monitor live
          call availability.
        </p>
      </div>

      <div className="md-stats">
        <StatCard
          title="Total agents"
          value={counts.total}
          icon={<PeopleOutlineOutlined />}
          description="Human specialists in workspace"
        />

        <StatCard
          title="Ready for calls"
          value={counts.ready}
          icon={<RadioButtonCheckedOutlined />}
          description="Available for live escalations"
          color="#1cbbe3"
        />

        <StatCard
          title="In live call / busy"
          value={counts.busy}
          icon={<HeadsetMicOutlined />}
          description="Currently handling or busy"
          color="#E8C77B"
        />

        <StatCard
          title="Offline"
          value={counts.offline}
          icon={<PauseCircleOutlineOutlined />}
          description="Not accepting live calls"
          color="#91a8b1"
        />
      </div>

      <section className="md-panel">
        <div className="md-section-header">
          <div>
            <h3>Agent directory</h3>
            <p className="md-hint" style={{ marginTop: 4 }}>
              Showing {filteredAgents.length} of {agents.length} agents.
            </p>
          </div>

          <div className="md-table-actions">
            <Tooltip title="Refresh">
              <IconButton onClick={() => refetch()}>
                <RefreshOutlined />
              </IconButton>
            </Tooltip>

            <Button
              variant="contained"
              startIcon={<AddOutlined />}
              onClick={openCreate}
            >
              Add agent
            </Button>
          </div>
        </div>

        <div className="md-filter-bar md-filter-bar-3">
          <input
            type="search"
            value={search}
            placeholder="Search by name or email…"
            aria-label="Search agents"
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(event) => setDeptFilter(event.target.value)}
          >
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by availability"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="ready">Ready</option>
            <option value="busy">Busy</option>
            <option value="offline">Offline</option>
          </select>
        </div>

        {actionError && !deletingAgent && (
          <Alert
            severity="error"
            onClose={() => setActionError("")}
            sx={{ mt: 2 }}
          >
            {actionError}
          </Alert>
        )}

        {isLoading ? (
          <div className="md-empty">
            <CircularProgress size={24} />
          </div>
        ) : isError ? (
          <Alert severity="error" sx={{ mt: 2 }}>
            {getApiErrorMessage(loadError)}
          </Alert>
        ) : filteredAgents.length === 0 ? (
          <div className="md-empty">
            <h3>
              {agents.length === 0
                ? "No agents yet"
                : "No matching agents"}
            </h3>
            <p>
              {agents.length === 0
                ? "Add an agent to assign departments for live call escalations."
                : "Try clearing or changing your search and filter selections."}
            </p>
          </div>
        ) : (
          <div className="md-table-wrap">
            <table className="md-table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Department</th>
                  <th>Availability</th>
                  <th>Created</th>
                  <th className="md-th-actions">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAgents.map((agent) => {
                  const displayName = displayNameFromEmail(agent.email);

                  return (
                    <tr key={agent.id}>
                      <td>
                        <div className="md-agent-cell">
                          <Avatar
                            sx={{
                              bgcolor: "#214957",
                              color: "#36c3e6",
                              width: 34,
                              height: 34,
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {initialsFromName(displayName)}
                          </Avatar>

                          <div>
                            <strong>{displayName}</strong>
                            <small>{agent.email}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {agent.department ? (
                          <span className="md-dept-tag">
                            {agent.department}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td>
                        <span
                          className={`md-status md-status-${agent.agentStatus}`}
                        >
                          <i />
                          {STATUS_LABEL[agent.agentStatus]}
                        </span>
                      </td>

                      <td>{formatDateTime(agent.createdAt)}</td>

                      <td>
                        <div className="md-table-actions">
                          <Tooltip title="Edit agent">
                            <IconButton
                              size="small"
                              onClick={() => openEdit(agent)}
                              aria-label={`Edit ${agent.email}`}
                            >
                              <EditOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Delete agent">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => {
                                setActionError("");
                                setDeletingAgent(agent);
                              }}
                              aria-label={`Delete ${agent.email}`}
                            >
                              <DeleteOutlineOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <AgentFormDialog
          key={editingAgent?.id ?? "new"}
          open
          onClose={() => setFormOpen(false)}
          agent={editingAgent}
          departments={departments}
        />
      )}

      <Dialog
        open={Boolean(deletingAgent)}
        onClose={() => {
          if (!isDeleting) {
            setDeletingAgent(null);
            setActionError("");
          }
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Delete agent</DialogTitle>
        <DialogContent>
          <p style={{ marginTop: 0, color: "#91a8b1", fontSize: 14 }}>
            Are you sure you want to remove{" "}
            <strong style={{ color: "#eef2fb" }}>
              {deletingAgent?.email}
            </strong>
            ? They will no longer be able to sign in or receive escalated calls.
          </p>
          {actionError && <Alert severity="error">{actionError}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            color="inherit"
            disabled={isDeleting}
            onClick={() => {
              setDeletingAgent(null);
              setActionError("");
            }}
          >
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            disabled={isDeleting}
            startIcon={
              isDeleting ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
            onClick={confirmDelete}
          >
            {isDeleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
