import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const geminiService = {
  async generateInsights(employeeData: any) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analise os dados deste colaborador e forneça 3 insights estratégicos (em português) sobre seu desempenho, gaps de competência ou sugestões de retenção. Retorne apenas um array JSON de strings.
        Dados: ${JSON.stringify(employeeData)}`,
        config: {
          responseMimeType: "application/json"
        }
      });
      return JSON.parse(response.text || "[]");
    } catch (error) {
      console.error("Gemini Error:", error);
      return ["Não foi possível gerar insights no momento."];
    }
  }
};
