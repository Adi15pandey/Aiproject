# Receipt Parser

### 1. What did you build?
A full-stack web application that allows users to upload a receipt image, which is parsed by an LLM (OpenAI \`gpt-4o-mini\`) into structured JSON (merchant, date, line items, and total). The UI surfaces this extracted data in an editable form, enabling the user to verify, correct, or add missing information before persisting the final structured record to a local SQLite database. The stack relies on React/Vite for the frontend, Node.js/Express for the backend API, and a simple local database schema to store the parsed artifacts.

### 2. What are the biggest tradeoffs you made, and why?
*   **Denormalized Line Items in DB**: I stored the line items as a stringified JSON array in the SQLite \`receipts\` table rather than creating a separate \`line_items\` relational table. For an MVP strictly focused on parsing and correcting single receipts, this significantly reduces schema complexity, API payload serialization overhead, and read/write logic. A relational setup would only be necessary if we needed cross-receipt queries for specific items (e.g., "how much did we spend on coffee globally").
*   **LLM Error Handling vs Automatic Retries**: Instead of implementing complex automatic retry logic if the LLM fails to parse or returns malformed data, I chose to fallback to empty defaults and surface the failure to the UI immediately. Because the core product loop *relies* on human correction, surfacing the failure quickly to the user so they can manually transcribe the receipt is much better UX than blocking them with a 15-second loading spinner while the backend blindly retries an unreadable image.

### 3. Where did you use an LLM, and for what?
*   **For the Product Feature**: I used the OpenAI API (\`gpt-4o-mini\`) in the backend endpoint (\`/api/parse\`) to perform multimodal inference on the uploaded image. The prompt uses OpenAI's \`response_format: { type: "json_object" }\` to reliably extract the data into our expected schema.
*   **For Development**: I used an AI Coding Assistant to scaffold the initial Vite+Express boilerplate, generate the Tailwind CSS UI layout, write the SQLite database initialization code, handle the file buffer conversions for the API layer, and iterate on styling bugs.

### 4. What would you do with another week?
*   **Confidence Scoring & Visual Feedback**: I would prompt the LLM to return a confidence score (0-1) for every extracted field and highlight low-confidence fields in yellow in the UI so the user knows exactly where to focus their attention.
*   **Image Pre-processing & Cropping**: I would add a simple client-side image cropper. Giving the LLM a clean, cropped image drastically improves accuracy and reduces token usage compared to passing an image of a receipt sitting on a cluttered desk.
*   **Strict Validation**: I would introduce Zod on both the backend and frontend to enforce strict schema validation for the LLM output and the save payloads.

### 5. What's one thing in this spec you'd push back on if I were your PM?
I would push back heavily on the ambiguity of "What is a line item?". By leaving this underspecified, we risk building a messy dataset where "Taxes", "Discounts", and "Tips" are sometimes treated as line items by the LLM and sometimes ignored, destroying our ability to reliably sum subtotals or categorize expenses downstream. 

If I were your engineer, I would ask you: *Is this app for tracking inventory/purchases, or for financial accounting?* If it's for accounting, we absolutely need dedicated, top-level fields for \`tax\`, \`tip\`, and \`subtotal\`, and we must explicitly instruct the LLM to exclude those from the \`line_items\` array. Relying on the user to manually separate taxes from line items during the correction flow is too high of a cognitive burden.

---

## Setup & Running Locally

1. Add your API key:
   Navigate to the backend and copy the env file:
   \`\`\`bash
   cd backend
   cp .env.example .env
   \`\`\`
   Edit \`.env\` and add your \`OPENAI_API_KEY\`.

2. Install dependencies and start the dev server:
   From the root \`receipt-parser\` folder:
   \`\`\`bash
   npm run install:all
   npm run dev
   \`\`\`

The Vite frontend runs on \`http://localhost:5173\` and the Express API runs on \`http://localhost:3001\`.
