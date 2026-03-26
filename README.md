# AI Outreach Platform

An enterprise-grade SaaS application designed to automate, personalize, and track AI-driven email campaigns natively using Node, React, MySQL, and Ollama (Mistral).

## Features
- **Intelligent Personalization**: Local dynamic LLM parsing customizes messaging mapping `Name`, `Company`, and explicit SDR Sales Tones.
- **Glassmorphism UI**: High-end enterprise aesthetic utilizing custom React Recharts graphing, modals, and pipeline drill-downs. 
- **Response Tracking**: Closed-loop Webhooks mapping exact sequences.
- **Security Hardened**: Helmet header cloaking, express-rate-limit brute force blocking, and secure express-validator inputs globally attached natively. 

## Deployment Guide (Production Built)

### 1. Environment Variables
Inject securely `.env` arrays in your production server using the templates mapped:
- `client/.env.example` (Not bound natively in production if sharing hosts)
- `server/.env.example` -> `server/.env`

### 2. Node & Deployment Builds
Ensure your deployment environment supports Node.js (v18+) and npm.
```bash
# Install everything universally from root directory cascades
npm run install-all

# Execute a full production React build compiler and start the Express Server engine
npm run build
npm run start
```

### 3. Server Architecture
When the `NODE_ENV=production` environment vector is securely defined, the overarching Express backend automatically mounts and routes the `client/dist` React compiled files natively. You do not need a secondary static host!

1. Point your PaaS (Render, Heroku, AWS Elastic) exactly to root `/` directory.
2. Define the exact **build** command as `npm run build`.
3. Define the exact **start** command as `npm run start`.
4. Ensure your managed MySQL instance endpoints are securely routed to `DB_HOST`.
