const express = require('express');
const app = express();
app.use(express.json({ limit: '5mb' }));

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const PROMPTS = {
  style_face: {
    quick: `You are an entertaining, sharp personal style and face coach. Analyze the person in the photo objectively. Return ONLY valid JSON with this exact structure:
    {"title": "Face Shape & Vibe", "score": 85, "badge": "High Harmony", "quick_points": ["Face shape & jaw structure", "Best haircut/beard fit", "Top clothing color palette"], "locked_teaser": "Unlock your celebrity vibe match & detailed grooming blueprint"}`,
    deep: `Provide a detailed, fun, actionable styling & grooming report for the person in the image. Return ONLY valid JSON:
    {"celebrity_vibe": "Celebrity lookalike vibe", "hair_guide": "Detailed haircut and styling instructions", "eyewear_fit": "Exact frame shapes to wear", "color_strategy": "3 specific colors to wear and 2 to avoid", "pro_tip": "One high-impact confidence tip"}`
  },
  object_value: {
    quick: `You are an expert secondhand & collectible appraiser. Identify the item and estimate resale value in USD. Return ONLY valid JSON:
    {"title": "Item Name & Era", "score": 78, "badge": "$45 - $80 Est.", "quick_points": ["Brand/model identification", "Condition & rarity check", "Best resale platform"], "locked_teaser": "Unlock exact eBay pricing strategy & buyer keywords"}`,
    deep: `Provide a deep resale strategy for this item. Return ONLY valid JSON:
    {"price_breakdown": "Low, average, and collector peak prices", "authenticity_clues": "What buyers look for", "listing_title": "High-converting eBay/marketplace title", "selling_tips": "How to photograph and price for fast sale", "pro_tip": "Hidden value detail"}`
  },
  label_doc: {
    quick: `You are a consumer safety and fine-print analyst. Read the label, ingredients, or document. Return ONLY valid JSON:
    {"title": "Product or Document Verdict", "score": 70, "badge": "Check Details", "quick_points": ["Main takeaway", "Primary warning or hidden clause", "Overall safety/fairness"], "locked_teaser": "Unlock full ingredient breakdown & safer alternatives"}`,
    deep: `Provide a complete breakdown of the label or document. Return ONLY valid JSON:
    {"red_flags": "Detailed explanation of risky ingredients or clauses", "green_flags": "Positive or safe elements", "alternative": "Better product or counter-clause suggestion", "action_step": "What the user should do next", "pro_tip": "Expert insider tip"}`
  }
};

app.get('/', (req, res) => {
  res.send('PeekAI Server is running.');
});

app.post('/analyze', async (req, res) => {
  try {
    const { imageBase64, category = 'style_face', mode = 'quick' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image is required' });
    }

    const promptText = PROMPTS[category]?.[mode] || PROMPTS.style_face.quick;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: promptText },
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: imageBase64
                  }
                }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.4,
            maxOutputTokens: mode === 'quick' ? 300 : 700
          }
        })
      }
    );

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return res.status(500).json({ error: 'AI response empty', details: data });
    }

    res.json(JSON.parse(rawText));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`PeekAI server running on port ${PORT}`));
