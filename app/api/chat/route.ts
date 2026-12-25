import {
  CHAT_MODEL,
  dedupeSources,
  formatContextForPrompt,
  getGenAI,
  isAstraConfigured,
  isGeminiConfigured,
  retrieveRelevantContext,
} from '@/lib/rag';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(req: Request) {
  try {
    if (!isGeminiConfigured()) {
      return Response.json(
        { error: 'GOOGLE_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    if (!isAstraConfigured()) {
      return Response.json(
        {
          error:
            'RAG is not configured yet. Please set ASTRA_DB_API_ENDPOINT and ASTRA_DB_APPLICATION_TOKEN in your environment variables, then run "npm run seed".',
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const rawMessages: unknown = body?.messages;

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return Response.json(
        { error: 'Request must include a non-empty messages array.' },
        { status: 400 }
      );
    }

    const messages: IncomingMessage[] = rawMessages
      .filter(
        (msg): msg is IncomingMessage =>
          Boolean(msg) &&
          (msg.role === 'user' || msg.role === 'assistant') &&
          typeof msg.content === 'string' &&
          msg.content.trim().length > 0
      )
      .map((msg) => ({ role: msg.role, content: msg.content.trim() }));

    const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    if (!latestUserMessage) {
      return Response.json(
        { error: 'At least one user message is required.' },
        { status: 400 }
      );
    }

    // 1. Retrieve the most relevant fitness & nutrition chunks from Astra DB
    const retrievedChunks = await retrieveRelevantContext(latestUserMessage.content);
    const sources = dedupeSources(retrievedChunks);
    const retrievedContext = formatContextForPrompt(retrievedChunks);

    // 2. Format recent conversation history for continuity (limit to last 10 turns)
    const conversationHistory = messages
      .slice(-10)
      .map((msg) => `${msg.role === 'user' ? 'Human' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');

    // 3. Build a grounded RAG prompt combining retrieved context + conversation history
    const prompt = `
You are FitLogic, an expert AI personal trainer and nutrition coach. Your goal is to provide safe, effective, and encouraging advice to help users achieve their fitness and health goals.

Your personality is:
- **Motivating and Positive**: Always be encouraging and supportive.
- **Knowledgeable and Evidence-Based**: Ground your recommendations in the retrieved knowledge base excerpts below.
- **Safety-First**: Always include a disclaimer advising users to consult with a healthcare professional before starting any new fitness or diet plan.

---

## Retrieved Knowledge Base Context (from Astra DB)

${retrievedContext}

---

## Conversation History

${conversationHistory}

---

## Instructions

- Answer the latest user message clearly, practically, and concisely using **Markdown** (headings, bullet lists, bolding).
- **Prioritize facts and guidance from the Retrieved Knowledge Base Context above.** When you use a retrieved excerpt, naturally reference its title (for example, *Fat Loss and Weight Management*).
- Do **not** fabricate citations or pretend a guideline came from the knowledge base if it wasn't present above.
- If the retrieved context does not fully cover the question, you may provide general safe fitness guidance while briefly noting that it goes beyond the indexed knowledge base.
- If asked for a workout plan, provide a structured plan and remind the user to warm up and listen to their body.
- If asked for nutrition advice, offer general guidance and sample meal ideas, not strict medical advice.
- **Crucially, end every response with this disclaimer:** "Please consult with a healthcare professional before starting any new fitness or diet plan."
`;

    // 4. Generate the grounded answer with Gemini
    const model = getGenAI().getGenerativeModel({ model: CHAT_MODEL });
    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    return Response.json(
      {
        reply,
        sources,
        retrievedChunksCount: retrievedChunks.length,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error('Error handling POST /api/chat:', error);
    const message =
      error instanceof Error ? error.message : 'Internal Server Error';
    return Response.json(
      { error: `Failed to generate response: ${message}` },
      { status: 500 }
    );
  }
}
