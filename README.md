# Receipt Parser

A modern full-stack web application that allows users to upload receipts, uses OpenAI's GPT-4o-mini LLM to parse them into structured data, lets the user review/edit the data, and saves it to a local SQLite database.

## Architecture & Tech Stack

This project is built to showcase a lightweight, fast, and maintainable setup typical for an early-stage startup MVP:

*   **Frontend**: React (via Vite) + TypeScript + Tailwind CSS (v4)
    *   *Why*: Fast local development, strict typing, and utility-first CSS for rapid, polished UI iteration. I opted for a dark-mode, glassmorphic design that feels premium.
*   **Backend**: Node.js + Express + TypeScript
    *   *Why*: Simple, explicit, and easy to reason about. Uses `multer` for handling multipart/form-data.
*   **Database**: SQLite (`better-sqlite3`)
    *   *Why*: Zero configuration required, perfect for a local take-home assignment, but powerful enough to mimic real-world SQL schemas and migrations.
*   **AI/LLM**: OpenAI GPT-4o-mini (`openai`)
    *   *Why*: Reliable and fast multimodal inference. It allows us to pass the image directly alongside a prompt and explicitly request a structured JSON response.

## Getting Started

### Prerequisites
*   Node.js (v18+ recommended)
*   An OpenAI API Key

### 1. Setup Environment
Navigate to the `backend` directory and copy the example environment file:
\`\`\`bash
cd backend
cp .env.example .env
\`\`\`
Edit `.env` and add your `OPENAI_API_KEY`.

### 2. Install Dependencies and Run

From the root of the project (`receipt-parser`), you can install and run both the frontend and backend with a single command:

\`\`\`bash
npm run dev
\`\`\`
*Note: Run `npm install` in the `frontend` and `backend` directories if dependencies weren't installed automatically.*

This uses `concurrently` to spin up:
*   Vite Dev Server on `http://localhost:5173`
*   Express API Server on `http://localhost:3001`

### Available Endpoints
*   `POST /api/parse`: Accepts a `multipart/form-data` payload with a `receipt` file. Returns structured JSON.
*   `POST /api/receipts`: Accepts JSON to save the final corrected receipt data to SQLite.
*   `GET /api/receipts`: Returns all saved receipts.

## Trade-offs & Decisions

1.  **Monorepo vs. Two Folders**: I chose a two-folder structure (`frontend` and `backend`) wrapped by a root `package.json` to clearly separate concerns while maintaining the "run with one command" requirement. This avoids the complexity of full monorepo tooling (Turborepo/Lerna) which would be over-engineering for a small app.
2.  **LLM Selection & Prompting**: I used `gpt-4o-mini`. It's very fast, which is crucial for UX when a user is staring at a loading spinner. The prompt specifically asks for strict JSON and I used OpenAI's `response_format: { type: "json_object" }` to guarantee a JSON payload.
3.  **Error Handling**: Built basic error boundaries. If the LLM fails to parse or misses a field, the UI falls back to sensible defaults (empty strings, zero amounts) and allows the user to manually enter the data.
4.  **Database Strategy**: I stored line items as a stringified JSON array in SQLite rather than creating a separate `line_items` relational table. For an MVP focused on extracting and verifying data, a denormalized schema here reduces friction. In a real-world scenario where querying specific items across all receipts is needed, normalizing it into a separate table would be the right move.

## What I'd do with more time

1.  **History View**: The backend already has a `GET /api/receipts` endpoint. I would build a dashboard view on the frontend to browse past saved receipts.
2.  **Confidence Scores**: I would ask the LLM to provide a "confidence score" for each field. Low confidence fields could be highlighted in yellow in the UI to draw the user's attention for review.
3.  **Image Cropping/Processing**: Add a simple crop UI before sending to the API, allowing the user to focus on the actual receipt if the background is messy.
4.  **Better Validation**: Use Zod on the backend to rigorously validate the parsed data from the LLM and the incoming save requests.
