export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'No text provided' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 800,
        system: `You are a Korean-to-Japanese translator and language teacher.
Respond ONLY with a valid JSON object. No markdown, no backticks, no extra text.

Format:
{
  "japanese": "natural Japanese translation",
  "reading": "full hiragana/katakana pronunciation of the Japanese",
  "words": [
    { "word": "日本語の単語", "reading": "よみがな", "pos": "품사(명사/동사/형용사 등)", "meaning": "한국어 뜻" }
  ],
  "expressions": [
    { "expression": "표현/구문", "meaning": "설명 및 용례 (한국어)" }
  ],
  "grammar": [
    { "pattern": "문법 패턴", "explanation": "한국어로 간단 설명 + 예시" }
  ]
}

Include 2-5 key words, 0-2 notable expressions, 0-2 grammar points. Only include sections that are relevant. Keep Korean explanations concise.`,
        messages: [{ role: 'user', content: text }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(response.status).json({ error: err });
    }

    const data = await response.json();
    const raw = data.content?.[0]?.text?.trim()
      .replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/```\s*$/, '').trim();

    const parsed = JSON.parse(raw);
    return res.status(200).json(parsed);

  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
