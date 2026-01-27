
import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = (import.meta as any).env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
    console.warn("Missing Gemini API Key. Please set VITE_GEMINI_API_KEY.");
}

export const genAI = new GoogleGenerativeAI(API_KEY || "INSERT_API_KEY");

// Use a known stable model if "flash" specific string fails, but "gemini-1.5-flash" is standard now.
export const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

export async function analyzeProductImage(file: File) {
    try {
        const reader = new FileReader();
        const result = await new Promise<string>((resolve) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
        });

        // Remove "data:image/jpeg;base64," part
        const base64Data = result.split(',')[1];

        const prompt = `Analyze this food image for a POS system. Identify:
    1. Product Name (Indonesian)
    2. Category (Makanan/Minuman)
    3. Estimated Price (IDR numeric only)
    
    Return JSON format: { "name": "...", "category": "...", "price": 0 }
    
    If unsure, provide best guess.`;

        const resultAI = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: base64Data,
                    mimeType: file.type,
                },
            },
        ]);

        const text = resultAI.response.text();
        // Clean up JSON markdown code block if present
        const jsonStr = text.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error("AI Analysis Failed", error);
        throw error;
    }
}

export async function chatWithBusinessData(query: string, contextData: any) {
    // Context data would be sales summary, top products, etc. passed as string
    const prompt = `You are a helpful business assistant for a small Indonesian business (UMKM) called BluePOS.
  Answer the user's question based on this data context:
  ${JSON.stringify(contextData)}
  
  User Question: ${query}
  
  Answer in Bahasa Indonesia, helpful and concise.`;

    const result = await model.generateContent(prompt);
    return result.response.text();
}

export async function extractReceiptData(file: File) {
    try {
        const reader = new FileReader();
        const result = await new Promise<string>((resolve) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
        });

        const base64Data = result.split(',')[1];

        const prompt = `Analyze this supplier receipt image. Extract:
    1. Merchant Name
    2. Date (YYYY-MM-DD)
    3. Items (List of {name, qty, price, total, unit}) -> Detect unit (kg, gr, pcs, pack, btl, ltr, etc.) if available, default to 'pcs'.
    4. Total Amount
    
    Return JSON format.`;

        // Use the flash model for speed and cost effectiveness
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const resultAI = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: base64Data,
                    mimeType: file.type,
                },
            },
        ]);

        const text = resultAI.response.text();
        const jsonStr = text.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error("Receipt Scan Failed", error);
        throw error;
    }
}

export async function analyzeStockTrend(transactions: any[], inventoryLogs: any[]) {
    try {
        const prompt = `Analyze this sales and inventory data for a small restaurant (BluePOS).
    
    Transaction History (Last 30 Days):
    ${JSON.stringify(transactions)} // Arrays of { date, items: [{name, qty}] }

    Inventory Logs:
    ${JSON.stringify(inventoryLogs)} // Arrays of { date, product_name, type, qty }

    Task:
    1. Identify "Fast Moving" items (Top 20% sales velocity).
    2. Identify "Slow Moving" items (Bottom 20% sales velocity).
    3. Predict stocked items that will run out in next 3 days based on daily avg usage.
    4. Recommend "Restock List" for Ingredients.

    Return JSON format:
    {
        "fast_moving": ["Item A", "Item B"],
        "slow_moving": ["Item X"],
        "predicted_stockout": [{ "name": "Item Y", "days_left": 2 }],
        "restock_recommendation": [{ "name": "Ingredient Z", "reason": "High usage" }]
    }
    `;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const jsonStr = text.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error("Stock Analysis Failed", error);
        throw error;
    }
}
