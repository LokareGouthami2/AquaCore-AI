// PM2 process list for the no-Docker deployment path. PM2 is a process
// manager: it starts both the Next.js app and the Python StrokeLab service,
// restarts either one automatically if it crashes, and can be told to
// re-launch both after a server reboot (see DEPLOYMENT.md "pm2 startup").
//
// Usage: pm2 start ecosystem.config.js
//        pm2 reload ecosystem.config.js --update-env   (used on every deploy)
module.exports = {
  apps: [
    {
      name: "aquacore-app",
      cwd: __dirname,
      script: "node_modules/.bin/next",
      args: "start",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
    },
    {
      name: "aquacore-strokelab",
      cwd: __dirname + "/stroke-lab-service",
      // .venv/bin/uvicorn is itself an executable script (shebang points at
      // the venv's own Python), so PM2 can run it directly without going
      // through a separate interpreter.
      script: ".venv/bin/uvicorn",
      args: "main:app --host 0.0.0.0 --port 8000",
      interpreter: "none",
    },
  ],
};
