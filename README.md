# FitLogic - AI Personal Trainer (with Astra DB RAG)

FitLogic is a full-stack Next.js 15 AI personal trainer powered by **Google Gemini** (`gemini-2.5-flash`) and **Retrieval-Augmented Generation (RAG)** using **Gemini embeddings** (`gemini-embedding-001`) stored in **DataStax Astra DB**.

## Features

- **Real RAG Pipeline**: Curated fitness & nutrition markdown guides are chunked, embedded with `gemini-embedding-001`, and stored in Astra DB. Every user message retrieves the most relevant excerpts via cosine similarity search before Gemini generates its answer.
- **Visible Source Citations**: Assistant replies display the retrieved knowledge base sources and similarity scores directly below the response.
- **Conversational AI Trainer**: Uses recent conversation history plus retrieved context to give structured workout, nutrition, running, mobility, and recovery guidance.
- **Safety-First**: Every response ends with a reminder to consult a healthcare professional before starting a new fitness or diet plan.

## How RAG Works in This Project

```text
knowledge/*.md
   │  (npm run seed -> scripts/seed.mjs)
   ▼
RecursiveCharacterTextSplitter (chunkSize=900, overlap=150)
   ▼
Gemini gemini-embedding-001 (RETRIEVAL_DOCUMENT)
   ▼
DataStax Astra DB Vector Collection (cosine similarity)
   │
   ▼  (on POST /api/chat -> app/api/chat/route.ts)
User query → gemini-embedding-001 (RETRIEVAL_QUERY) → Astra DB top-k vector search
   ▼
Retrieved chunks injected into prompt → Gemini gemini-2.5-flash → { reply, sources }
```

## Project Structure

```text
/
├── app/
│   ├── api/chat/route.ts          # RAG chat API endpoint (retrieve + generate)
│   ├── components/                # Reusable React UI components (with source pills)
│   ├── global.css                 # Global styles
│   ├── layout.tsx                 # Main app layout
│   └── page.tsx                   # Chat interface
├── knowledge/                     # Curated fitness & nutrition markdown guides
├── lib/
│   └── rag.ts                     # Shared Gemini embedding & Astra DB retrieval helpers
├── scripts/
│   └── seed.mjs                   # Idempotent ingestion script to populate Astra DB
├── public/                        # Static assets
├── .env.example                   # Required environment variable template
└── package.json
```

## Getting Started

### 1. Install dependencies

On Windows PowerShell (skips downloading unused Puppeteer Chromium):

```powershell
$env:PUPPETEER_SKIP_DOWNLOAD="true"
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
GOOGLE_API_KEY=your_google_ai_studio_key
ASTRA_DB_API_ENDPOINT=https://<db-id>-<region>.apps.astra.datastax.com
ASTRA_DB_APPLICATION_TOKEN=AstraCS:...
ASTRA_DB_COLLECTION=fitlogic_knowledge
```

- **Google AI Studio:** Create a free key at [aistudio.google.com](https://aistudio.google.com/).
- **DataStax Astra DB:** Create a free **Serverless Vector** database at [astra.datastax.com](https://astra.datastax.com/), then copy the **API Endpoint** and generate an **Application Token** (with Database Administrator or Read/Write role).

### 3. Seed the Astra DB vector collection

Run the ingestion script once (and re-run anytime you add or edit files in `knowledge/`):

```powershell
npm run seed
```

`scripts/seed.mjs` automatically creates the collection with the exact embedding dimension returned by `gemini-embedding-001`, clears old documents so re-runs don't create duplicates, and uploads all embedded chunks.

### 4. Run locally

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and ask a question. You should see **Sources:** pills below each assistant reply showing which knowledge base documents were retrieved.

## Deploying on Netlify or Render (Free Tier)

Add these environment variables in your Netlify or Render dashboard **before** deploying:

- `GOOGLE_API_KEY`
- `ASTRA_DB_API_ENDPOINT`
- `ASTRA_DB_APPLICATION_TOKEN`
- `ASTRA_DB_COLLECTION` (optional, defaults to `fitlogic_knowledge`)
- `PUPPETEER_SKIP_DOWNLOAD=true`

> Note: Run `npm run seed` locally once against your Astra DB database so the cloud vector collection is populated before users chat with your deployed app.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run seed` — Chunk, embed, and upload `knowledge/*.md` into Astra DB
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run Next.js lint checks
