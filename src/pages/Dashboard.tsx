
import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    sessionStorage.removeItem("demoSession");
    navigate("/login", { replace: true });
  };

  return (
    <Box
      sx={{
        p: 4,
        minHeight: "100dvh",
        backgroundColor: "#f8fbfc",
      }}
    >
      <Typography
        variant="h4"
        sx={{
          fontWeight: 700,
          color: "#09252f",
        }}
      >
        Welcome to MetaMate
      </Typography>

      <Typography
        sx={{
          mt: 2,
          mb: 3,
          color: "#5e8391",
        }}
      >
        Your AI-powered product demo workspace.
      </Typography>

      <Button
        variant="contained"
        color="error"
        onClick={handleLogout}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          borderRadius: 2,
          px: 3,
          py: 1,
        }}
      >
        Logout
      </Button>
    </Box>
  );
}
