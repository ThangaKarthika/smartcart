const dotenv = require("dotenv");

// Load environment variables from .env before importing app config
dotenv.config();

const app = require("./app");

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`SmartCart AI backend running at http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
