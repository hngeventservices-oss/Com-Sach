import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY;

export const analyzeSalesImage = async (base64Image: string): Promise<{ cash: number, transfer: number, total: number } | null> => {
  if (!apiKey) {
    console.error("API Key not found");
    return null;
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image
            }
          },
          {
            text: "Analyze this image of a restaurant sales report or receipt. Extract the total Cash amount, Transfer/Card amount, and Total Revenue. Return JSON."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cash: { type: Type.NUMBER, description: "Total cash collected" },
            transfer: { type: Type.NUMBER, description: "Total bank transfer or card payments" },
            total: { type: Type.NUMBER, description: "Total revenue sum" }
          },
          required: ["cash", "transfer", "total"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return null;

  } catch (error) {
    console.error("Gemini analysis failed:", error);
    return null;
  }
};

export const analyzeFinancialReport = async (data: any): Promise<string> => {
    if (!apiKey) {
        return "Lỗi: Không tìm thấy API Key.";
    }

    const ai = new GoogleGenAI({ apiKey: apiKey });
    
    // Construct prompt
    const prompt = `
        Bạn là một chuyên gia kinh tế và quản lý nhà hàng. Hãy phân tích báo cáo tài chính sau đây của nhà hàng "Cơm Sạch" cho tháng ${data.month}:
        
        SỐ LIỆU:
        - Tổng Doanh thu: ${data.revenue.toLocaleString()} đ
        - Tổng Chi phí: ${data.totalCost.toLocaleString()} đ
        - Lợi nhuận ròng: ${data.profit.toLocaleString()} đ (Biên độ: ${data.profitMargin}%)
        
        CHI TIẾT CHI PHÍ:
        - Mua sắm nguyên liệu: ${data.inputCost.toLocaleString()} đ
        - Chi phí Cố định: ${data.fixedCost.toLocaleString()} đ
        - Lương Nhân viên: ${data.salaryCost.toLocaleString()} đ
        
        DÒNG TIỀN (CASH FLOW):
        - Tiền mặt: Đầu kỳ ${data.openingCash.toLocaleString()}, Thu ${data.cashIn.toLocaleString()}, Chi ${data.cashOut.toLocaleString()}, Tồn ${data.closingCash.toLocaleString()}
        - Ngân hàng: Đầu kỳ ${data.openingBank.toLocaleString()}, Thu ${data.transferIn.toLocaleString()}, Chi ${data.transferOut.toLocaleString()}, Tồn ${data.closingBank.toLocaleString()}

        YÊU CẦU:
        1. Nhận xét ngắn gọn về sức khỏe tài chính và lợi nhuận.
        2. Phân tích cơ cấu chi phí (nguyên liệu, lương...) có hợp lý không?
        3. Đánh giá tình hình dòng tiền (tiền mặt và ngân hàng).
        4. Đưa ra 3 lời khuyên cụ thể để cắt giảm chi phí hoặc tăng doanh thu trong tháng tới.
        
        Hãy dùng giọng văn chuyên nghiệp, khách quan và khuyến khích.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt
        });
        return response.text || "Không thể phân tích dữ liệu.";
    } catch (error) {
        console.error("Gemini financial analysis failed:", error);
        return "Lỗi khi kết nối với chuyên gia AI.";
    }
};