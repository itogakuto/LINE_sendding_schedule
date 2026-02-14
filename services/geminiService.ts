import { GoogleGenAI } from "@google/genai";
import { DraftRequest } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateLineDraft = async (request: DraftRequest): Promise<string> => {
  try {
    const prompt = `
      あなたはLINEメッセージの作成アシスタントです。
      以下の条件に基づいて、相手に送るための自然な日本語のLINEメッセージを1つだけ作成してください。
      引用符や挨拶文（「はい、こちらがメッセージです」など）は不要です。メッセージ本文のみを出力してください。
      絵文字を適度に使用してLINEらしくしてください。

      相手: ${request.recipientName}
      トピック: ${request.topic}
      トーン: ${request.tone === 'polite' ? '敬語・丁寧' : request.tone === 'casual' ? 'タメ口・親しみやすい' : request.tone === 'romantic' ? '親密・恋人向け' : 'ビジネスライク'}
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text?.trim() || "エラーが発生しました。もう一度お試しください。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI生成中にエラーが発生しました。APIキーを確認してください。";
  }
};
