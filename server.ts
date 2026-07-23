import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import multer from "multer";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), 'tmp_uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage setup
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 150 * 1024 * 1024 }, // 150MB limit
});

app.use(express.json());

// Initialize Gemini Client
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
      timeout: 180000, // 3 minutes timeout
    },
  });
}

// Helper function to retry Gemini File API upload on network timeout
async function uploadFileWithRetry(ai: GoogleGenAI, filePath: string, mimeType: string, maxRetries = 3) {
  let lastError: any = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Uploading file to Gemini File API (Attempt ${attempt}/${maxRetries})...`);
      const fileObj = await ai.files.upload({
        file: filePath,
        config: {
          mimeType: mimeType,
        },
      });
      return fileObj;
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini File API upload attempt ${attempt} failed:`, err.message || err);
      if (attempt < maxRetries) {
        await new Promise((res) => setTimeout(res, 2500 * attempt));
      }
    }
  }
  throw lastError;
}

// API Health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Chinese SRT Generator API" });
});

// Process Video / Audio API Endpoint
app.post("/api/process-video", upload.single("video"), async (req: express.Request & { file?: Express.Multer.File }, res: express.Response) => {
  let uploadedFilePath: string | null = null;
  let geminiFileObj: any = null;

  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "សូមជ្រើសរើសវីដេអូ ឬសំឡេងជាមុនសិន! (Please select a video or audio file first)" });
    }

    uploadedFilePath = file.path;
    const mimeType = file.mimetype || "video/mp4";
    const originalName = file.originalname || "uploaded_media";

    console.log(`Processing media upload: ${originalName}, Size: ${(file.size / 1024 / 1024).toFixed(2)}MB, Type: ${mimeType}`);

    const ai = getGeminiClient();

    let mediaPart: any;

    // Check file size: if <= 20MB, use inlineData (Base64) to avoid separate File API connection timeouts
    if (file.size <= 20 * 1024 * 1024) {
      console.log(`Using Base64 inlineData for direct streaming (${(file.size / 1024 / 1024).toFixed(2)}MB <= 20MB)...`);
      const fileBuffer = fs.readFileSync(uploadedFilePath);
      const base64Data = fileBuffer.toString("base64");
      mediaPart = {
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      };
    } else {
      // 1. Upload File to Gemini File API with retry logic for larger files
      console.log("Uploading media file to Gemini File API...");
      geminiFileObj = await uploadFileWithRetry(ai, uploadedFilePath, mimeType);

      console.log("File uploaded successfully. Remote File URI:", geminiFileObj.uri, "State:", geminiFileObj.state);

      // Wait if file is in PROCESSING state
      let currentFile = geminiFileObj;
      while (currentFile.state === "PROCESSING") {
        console.log("Waiting for media file processing on Gemini File API...");
        await new Promise((resolve) => setTimeout(resolve, 2000));
        currentFile = await ai.files.get({ name: geminiFileObj.name });
        if (currentFile.state === "FAILED") {
          throw new Error("Gemini File API failed to process the uploaded media file.");
        }
      }

      mediaPart = {
        fileData: {
          fileUri: geminiFileObj.uri,
          mimeType: geminiFileObj.mimeType || mimeType,
        },
      };
    }

    // 2. Formulate Prompt
    const promptText = `
Analyse this Chinese video or audio file thoroughly and split speech subtitles by speaker gender:

1. Provide a detailed, natural, and comprehensive summary of the conversation or narrative in KHMER LANGUAGE (ភាសាខ្មែរ).
2. Extract all speech spoken by MALE speakers into standard SRT subtitle format (Simplified Chinese text). Format timestamps as 00:00:00,000 --> 00:00:00,000.
3. Extract all speech spoken by FEMALE speakers into standard SRT subtitle format (Simplified Chinese text). Format timestamps as 00:00:00,000 --> 00:00:00,000.
4. Highlight 3-5 main topics covered in the media in Khmer language.
5. Provide statistics on male vs female speaker lines/utterances count.

Return strictly structured JSON format:
{
  "summary": "អត្ថបទសង្ខេបជាភាសាខ្មែរយ៉ាងលម្អិត...",
  "male_srt": "1\\n00:00:01,000 --> 00:00:04,000\\n你好，很高兴见到你。\\n\\n2\\n00:00:08,000 --> 00:00:11,500\\n这个项目进展非常顺利。",
  "female_srt": "1\\n00:00:04,500 --> 00:00:07,500\\n你好！我也很高兴。\\n\\n2\\n00:00:12,000 --> 00:00:15,000\\n是的，我们接下来讨论下一步计划。",
  "key_topics": ["ការណែនាំអំពីគម្រោងថ្មី", "ការពិភាក្សាលើកាលវិភាគ", "ដំណោះស្រាយបញ្ហាបច្ចេកទេស"],
  "speaker_stats": {
    "male_utterances": 5,
    "female_utterances": 4,
    "dominant_gender": "male"
  }
}
`;

    const textPart = {
      text: promptText,
    };

    // 3. Generate Content using Gemini 3.6 Flash with retry mechanism
    console.log("Generating SRT and Khmer Summary with gemini-3.6-flash...");
    let responseText = "{}";
    let attempts = 0;
    const maxGenAttempts = 2;

    while (attempts < maxGenAttempts) {
      attempts++;
      try {
        console.log(`GenerateContent attempt ${attempts}/${maxGenAttempts}...`);
        const response = await ai.models.generateContent({
          model: "gemini-3.6-flash",
          contents: [mediaPart, textPart],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING, description: "Detailed content summary in Khmer (ភាសាខ្មែរ)" },
                male_srt: { type: Type.STRING, description: "Standard SRT subtitles for male speakers in Chinese Simplified" },
                female_srt: { type: Type.STRING, description: "Standard SRT subtitles for female speakers in Chinese Simplified" },
                key_topics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Key topics in Khmer"
                },
                speaker_stats: {
                  type: Type.OBJECT,
                  properties: {
                    male_utterances: { type: Type.INTEGER },
                    female_utterances: { type: Type.INTEGER },
                    dominant_gender: { type: Type.STRING }
                  }
                }
              },
              required: ["summary", "male_srt", "female_srt"]
            }
          }
        });
        responseText = response.text || "{}";
        break;
      } catch (genErr: any) {
        console.error(`GenerateContent attempt ${attempts} failed:`, genErr.message || genErr);
        if (attempts >= maxGenAttempts) {
          throw genErr;
        }
        await new Promise((res) => setTimeout(res, 2500));
      }
    }

    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse Gemini response JSON:", responseText);
      throw new Error("Invalid response format from Gemini model.");
    }

    res.json({
      summary: parsedData.summary || "គ្មានអត្ថបទសង្ខេប",
      male_srt: parsedData.male_srt || "",
      female_srt: parsedData.female_srt || "",
      key_topics: parsedData.key_topics || [],
      speaker_stats: parsedData.speaker_stats || {
        male_utterances: 0,
        female_utterances: 0,
        dominant_gender: "balanced"
      },
      fileName: originalName,
      fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      mediaType: mimeType.startsWith("video/") ? "video" : "audio",
      processedAt: new Date().toISOString()
    });

  } catch (error: any) {
    console.error("Error processing video:", error);
    res.status(500).json({
      error: error.message || "មានបញ្ហាក្នុងការប្រៀបធៀប ឬដំណើរការវីដេអូ! (Error processing media file)"
    });
  } finally {
    // Cleanup temporary local upload file
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      try {
        fs.unlinkSync(uploadedFilePath);
      } catch (err) {
        console.error("Failed to delete local temp file:", err);
      }
    }
  }
});

// Demo / Sample Data Endpoint for testing without uploading large media files
app.post("/api/sample-demo", (req, res) => {
  const sampleType = req.body?.sampleType || "business";

  if (sampleType === "interview") {
    return res.json({
      summary: "កិច្ចសម្ភាសន៍រវាងអ្នកកាសែតប្រុស និងអ្នកជំនាញស្រីអំពីការអភិវឌ្ឍបច្ចេកវិទ្យា AI នៅចិន។ អ្នកជំនាញបានពន្យល់ពីឱកាសការងារ ការអប់រំ និងផលប៉ះពាល់លើសង្គមក្នុងយុគសម័យឌីជីថល។",
      key_topics: [
        "ការរៀនសូត្របច្ចេកវិទ្យា AI នៅសាលារៀន",
        "ឱកាសការងារសម្រាប់យុវជន",
        "អនាគតនៃឧស្សាហកម្មបច្ចេកវិទ្យាចិន"
      ],
      male_srt: `1
00:00:01,000 --> 00:00:04,500
女士们先生们，欢迎来到今天的科技访谈节目。

2
00:00:09,000 --> 00:00:13,200
请问人工智能技术对未来的就业市场会产生什么深刻影响？

3
00:00:18,500 --> 00:00:22,000
非常感谢您今天精彩 shared 的见解和解答。`,
      female_srt: `1
00:00:05,000 --> 00:00:08,800
大家好！很高兴今天能在这里和大家探讨人工智能的发展。

2
00:00:13,500 --> 00:00:18,000
人工智能将创造全新的工作岗位，尤其是在数据分析与智能制造领域。`,
      speaker_stats: {
        male_utterances: 3,
        female_utterances: 2,
        dominant_gender: "male"
      },
      fileName: "sample_interview_chinese.mp4",
      fileSize: "12.4 MB",
      mediaType: "video",
      processedAt: new Date().toISOString()
    });
  }

  // Default sample business meeting
  res.json({
    summary: "ជំនួបពិភាក្សាពាណិជ្ជកម្មរវាងនាយកគ្រប់គ្រងប្រុស និងអ្នកសម្របសម្រួលស្រី អំពីផែនការបើកទីផ្សារថ្មីនៅអាស៊ីអាគ្នេយ៍។ ភាគីទាំងពីរបានព្រមព្រៀងលើកាលវិភាគការងារ និងកញ្ចប់ថវិកាវិនិយោគ។",
    key_topics: [
      "ការបើកសាខាថ្មីនៅអាស៊ីអាគ្នេយ៍",
      "ការគ្រោងថវិកា និងចំណាយប្រតិបត្តិការ",
      "កាលវិភាគអនុវត្តគម្រោងប្រចាំត្រីមាស"
    ],
    male_srt: `1
00:00:01,200 --> 00:00:04,800
各位同事，大家早安。我们现在开始讨论东南亚市场的拓展计划。

2
00:00:09,500 --> 00:00:13,800
关于第一季度的预算分配，市场部准备得怎么样了？

3
00:00:18,200 --> 00:00:22,000
很好，我们同意按照这个方案推进执行。`,
    female_srt: `1
00:00:05,000 --> 00:00:09,200
经理好！我们已经完成了东南亚各国的市场调研与竞争分析。

2
00:00:14,000 --> 00:00:18,000
市场预算已经整理完毕，预计初期投资资金在两百万左右。`,
    speaker_stats: {
      male_utterances: 3,
      female_utterances: 2,
      dominant_gender: "male"
    },
    fileName: "sample_chinese_meeting.mp3",
    fileSize: "8.5 MB",
    mediaType: "audio",
    processedAt: new Date().toISOString()
  });
});

// Translation API for SRT lines
app.post("/api/translate", async (req, res) => {
  try {
    const { text, targetLang = "khmer" } = req.body;
    if (!text) return res.status(400).json({ error: "Text is required" });

    const ai = getGeminiClient();
    const prompt = targetLang === "khmer"
      ? `Translate the following Chinese sentence into natural, clear KHMER language (ភាសាខ្មែរ). Output only the translated sentence without explanation: "${text}"`
      : `Translate the following Chinese sentence into clear ENGLISH. Output only the translated sentence without explanation: "${text}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
    });

    res.json({ translation: response.text ? response.text.trim() : "" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Translation failed" });
  }
});

// Start Express and Vite server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

startServer();
