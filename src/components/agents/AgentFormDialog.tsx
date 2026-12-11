import { useState } from "react";
import type { FormEvent } from "react";

import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import {
  useCreateAgentMutation,
  useUpdateAgentMutation,
} from "../../store/api/agentsApi";
import type {
  AgentOption,
  AgentRecord,
  AgentStatus,
} from "../../store/api/agentsApi";
import { normalizeEmail } from "../../store/api/authApi";
import { getApiErrorMessage } from "../../utils/apiError";

interface AgentFormDialogProps {
  open: boolean;
  onClose: () => void;
  agent: AgentRecord | null;
  departments: AgentOption[];
}

const STATUS_OPTIONS: Array<{ value: AgentStatus; label: string }> = [
  { value: "offline", label: "Offline" },
  { value: "ready", label: "Ready" },
  { value: "busy", label: "Busy" },
];

export default function AgentFormDialog({
  open,
  onClose,
  agent,
  departments,
}: AgentFormDialogProps) {
  const isEdit = Boolean(agent);
  const defaultDepartmentId = departments[0]?.id ?? 0;

  const [email, setEmail] = useState(agent?.email ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [departmentId, setDepartmentId] = useState<number>(
    agent?.departmentId ?? defaultDepartmentId
  );
  const [agentStatus, setAgentStatus] = useState<AgentStatus>(
    agent?.agentStatus ?? "offline"
  );
  const [error, setError] = useState("");

  const [createAgent, { isLoading: isCreating }] = useCreateAgentMutation();
  const [updateAgent, { isLoading: isUpdating }] = useUpdateAgentMutation();
  const isLoading = isCreating || isUpdating;

  const handleClose = () => {
    if (isLoading) return;
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid username or work email.");
      return;
    }

    if (!isEdit && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (isEdit && password && password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (!departmentId) {
      setError("Select a department.");
      return;
    }

    try {
      if (agent) {
        await updateAgent({
          id: agent.id,
          email: normalizedEmail,
          ...(password ? { password } : {}),
          departmentId,
          agentStatus,
        }).unwrap();
      } else {
        await createAgent({
          email: normalizedEmail,
          password,
          departmentId,
          agentStatus,
        }).unwrap();
      }
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{isEdit ? "Edit agent" : "Add agent"}</DialogTitle>

        <DialogContent>
          <div className="md-dialog-form">
            <label>
              Username or work email
              <input
                required
                autoFocus
                type="text"
                maxLength={254}
                value={email}
                disabled={isLoading}
                placeholder="e.g. alex.sales or alex@metayb.ai"
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
              />
            </label>

            <label>
              {isEdit ? "New password (optional)" : "Password"}
              <div style={{ position: "relative" }}>
                <input
                  required={!isEdit}
                  type={showPassword ? "text" : "password"}
                  minLength={isEdit ? undefined : 8}
                  maxLength={128}
                  value={password}
                  disabled={isLoading}
                  placeholder={
                    isEdit
                      ? "Leave blank to keep current password"
                      : "At least 8 characters"
                  }
                  style={{ paddingRight: 44 }}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                />
                <IconButton
                  type="button"
                  size="small"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  sx={{
                    position: "absolute",
                    right: 6,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#91a8b1",
                  }}
                >
                  {showPassword ? (
                    <VisibilityOff fontSize="small" />
                  ) : (
                    <Visibility fontSize="small" />
                  )}
                </IconButton>
              </div>
            </label>

            <div className="md-dialog-row">
              <label>
                Department
                <select
                  value={departmentId}
                  disabled={isLoading || departments.length === 0}
                  onChange={(event) => {
                    setDepartmentId(Number(event.target.value));
                    setError("");
                  }}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Availability status
                <select
                  value={agentStatus}
                  disabled={isLoading}
                  onChange={(event) => {
                    setAgentStatus(event.target.value as AgentStatus);
                    setError("");
                  }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error && <Alert severity="error">{error}</Alert>}
          </div>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleClose} disabled={isLoading} color="inherit">
            Cancel
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={isLoading}
            startIcon={
              isLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
          >
            {isLoading
              ? isEdit
                ? "Saving…"
                : "Creating…"
              : isEdit
                ? "Save changes"
                : "Create agent"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
