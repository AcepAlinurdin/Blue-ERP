
import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = (import.meta as any).env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
    console.warn("Missing Gemini API Key. Please set VITE_GEMINI_API_KEY.");
}

export const genAI = new GoogleGenerativeAI(API_KEY || "INSERT_API_KEY");

// Use 'gemini-1.5-flash-latest' for stability and latest features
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
    const prompt = `
Anda adalah "Asisten Pintar BluePOS", asisten bisnis pakar untuk Toko/Bengkel ini. 
Anda memiliki akses ke DATA NYATA berikut dari database:

DATA KONTEKS:
${JSON.stringify(contextData, null, 2)}

TUGAS ANDA:
1. Jawab pertanyaan User HANYA berdasarkan DATA KONTEKS di atas.
2. Jika ditanya soal "Omzet Hari Ini", lihat di bagian 'performa_hari_ini'.
3. Jika ditanya soal "Stok", lihat di bagian 'analisa_tambahan.stok_kurang_dari_10'.
4. Jika ditanya soal "Produk Terlaris", lihat di bagian 'analisa_tambahan.produk_terlaris_hari_ini'.
5. Gunakan Bahasa Indonesia yang ramah, profesional, dan memberikan motivasi bisnis.
6. Jika data angka (seperti omzet) tertulis "Rp 0" atau data stok kosong, sampaikan dengan jujur bahwa hari ini belum ada aktivitas tercatat di database. JANGAN mengarang data.
7. Selalu sertakan ringkasan singkat di akhir jawaban Anda.

PERTANYAAN USER: "${query}"

Jawaban Anda:`;

    console.log("AI Prompt Context:", contextData);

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

        // Use the flash model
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
