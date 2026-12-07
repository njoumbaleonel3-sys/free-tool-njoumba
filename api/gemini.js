export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Methode non autorisee' });
  }
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'Pas de prompt' });

    const key = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Desole, Gemini n'a pas repondu. Reessaie.";
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: 'Erreur serveur' });
  }
}
