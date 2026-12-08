# AquaCore AI — Render portfolio demo
The default Blueprint provisions a free Next.js web service and a new free PostgreSQL database in Singapore. It does not modify HumaX. The build runs migrations, initializes fictional data only if there are no existing accounts, and compiles the Next.js app. Authentication uses a Render-generated secret.
 
Demo accounts: coach@aquacore.ai, parent.rahul@aquacore.ai, student.rahul@aquacore.ai. All use the fictional seed password AquaCore@123.

PUBLIC_DEMO=true warns visitors against entering personal data and disables account changes plus spreadsheet and video uploads. The Python StrokeLab service is not necessary for this portfolio-only configuration; sample analysis records and simulated landmarks are explicitly fictional, and seed video URLs are placeholders. Optional live Claude AI is not configured; deterministic report templates remain available. The separate original Python service configuration is preserved as render-strokelab.yaml for future reviewed private deployments.

Render free services can sleep when idle; local files are ephemeral. Free PostgreSQL expires after 30 days, and multiple free web services share the workspace's free usage allocation. This configuration is not suitable for real athlete data or production use. For private deployment, provision durable private storage, protect all uploaded content, review security and consent, and configure the optional AI/video services separately.

The original SSH deployment workflow is retained for manual execution only; it does not run automatically on GitHub pushes.
