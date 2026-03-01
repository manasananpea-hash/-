
import { GoogleGenAI } from "@google/genai";

export async function analyzeMeterImage(base64Image: string, type: 'water' | 'electric'): Promise<number | null> {
  try {
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key");

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Read the numeric value from this ${type} meter. 
    Return ONLY the number. Ignore any leading zeros if they don't seem significant for the reading, but usually keep them if it's a standard meter. 
    If you see a decimal point, include it. If it's hard to read, make your best guess.
    Return just the number, no text.`;

    const base64Data = base64Image.split(',')[1] || base64Image;

    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Data
            }
          }
        ]
      }
    });

    const text = result.text;
    if (!text) return null;
    
    const number = parseFloat(text.replace(/[^0-9.]/g, ''));
    return isNaN(number) ? null : number;
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return null;
  }
}
