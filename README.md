# ZeroCloud Enterprise: Ephemeral Cloud Chat & Local AI

> **"Signal meets Local-First Enterprise Software"**  
> An ephemeral messaging architecture with **Zero Cloud Storage Retention**, **End-to-End Encryption (AES-GCM-256)**, **Local-First SQLite/IndexedDB Storage**, and **100% On-Device Local SLM Intelligence**.

---

## 🌟 Key Architecture & Features

1. **Zero-Retention Ephemeral Cloud Broker**:
   - Messages exist in transit memory strictly until the recipient acknowledges delivery (`POST /api/ack`).
   - Cloud broker purges message payloads immediately—retaining **0 bytes** of permanent chat history or media.
2. **Local-First Endpoint Storage**:
   - Conversations, attachment indices, and encryption keys are stored locally on client machines via IndexedDB / SQLite.
3. **100% Offline Local SLM AI**:
   - Thread Summarizer, Action Items Extractor, and Smart Semantic Search execute directly on client hardware (CPU/NPU).
   - **$0.00 OpenAI/Anthropic API bills** and **Zero prompt data leakage**.
4. **Offline Store-and-Forward & Sequence Sync**:
   - When a remote device (e.g. PC-2 working from home) disconnects, messages buffer ephemerally with TTL.
   - When reconnected, monotonic sequence sync queries missing deltas and issues ACK to purge cloud memory.
5. **Delete for Everyone & Tombstones**:
   - Dispatches monotonic deletion tombstones, purging local stores and transit queues.
6. **Live Multi-Device Simulator**:
   - Switch seamlessly between **PC-1 (Alice - Office)** and **PC-2 (Bob - Remote WFH)** to test offline delivery, reconnect sync, and live cloud memory purging.
7. **Live Cloud Broker Audit Dashboard**:
   - Real-time transparency console proving zero permanent bytes retained in the cloud.
8. **12-Slide Pitch Deck Included**:
   - Embedded interactive pitch deck and standalone `zerocloud_pitch_deck.html` presentation for investors and accelerators.

---

## 🚀 Quickstart & Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Desktop App in Development Mode (Electron + Vite)
```bash
npm run electron:dev
```
*Or run as a web app in the browser:*
```bash
npm run dev
```

### 3. Build Windows Executable (.exe / MSI)
```bash
npm run electron:build
```
The output installer will be packaged in the `dist-electron/` directory.

---

## ☁️ Deploying to GitHub & Vercel (Free Serverless Relay)

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "feat: ZeroCloud Enterprise MVP desktop & ephemeral relay"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/zerocloud-chat.git
git push -u origin main
```

### Step 2: Deploy to Vercel (100% Free Tier)
1. Go to [vercel.com](https://vercel.com) and click **"Add New Project"**.
2. Select your `zerocloud-chat` GitHub repository.
3. Click **"Deploy"** (Vercel automatically detects `vercel.json` and builds the static frontend and `/api` serverless endpoints).
4. In the desktop application **Settings**, enter your deployed URL (e.g. `https://zerocloud-chat.vercel.app`).

---

## 🏗️ Technical Stack

- **Desktop Shell**: Electron (with native context bridge and DirectML bridge)
- **Frontend UI**: React 19 + TypeScript + Tailwind CSS + Lucide Icons
- **Local Database**: Dexie (IndexedDB) with Monotonic Sequence Tracking
- **Encryption**: Web Crypto API (AES-GCM-256 + HMAC-SHA-256)
- **Local AI Engine**: Quantized SLM Inference (Llama-3.2 / Qwen pipeline + offline BM25 semantic ranker)
- **Cloud Relay**: Vercel Serverless Functions (`/api/relay`, `/api/ack`, `/api/sync`, `/api/inspector`)

---

## 📊 Investor Pitch Deck

Open `zerocloud_pitch_deck.html` in your browser or click **"Pitch Deck"** in the top navigation bar to view the 12-slide investor presentation document.
