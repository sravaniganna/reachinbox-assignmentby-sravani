# ReachInbox — Final (clean, ready-to-push)

This is a cleaned, GitHub-ready project containing a backend (Node + TypeScript) and a minimal frontend (React + Vite).
It includes:
- IMAP sync with optional Gmail OAuth2 support
- Demo email dataset and script to index into Elasticsearch
- .gitignore to keep the repo lightweight

## Quick start (demo mode)
1. Start Elasticsearch:
   ```bash
   docker-compose up -d
   ```
2. Backend:
   ```bash
   cd backend
   npm install
   npm run index-demo
   npm run dev
   ```
3. Frontend (optional):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
