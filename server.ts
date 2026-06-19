/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser limits set high to support base64 image uploads smoothly
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Data storage configuration
const DATA_DIR = path.join(process.cwd(), "data");
const ISSUES_FILE = path.join(DATA_DIR, "issues.json");

// Ensure data directory and file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Pre-populate database with elegant realistic Indian civic issues for an immediate beautiful map/dashboard experience
const DEFAULT_ISSUES = [
  {
    id: "civic_issue_1",
    image_url: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?q=80&w=800&auto=format&fit=crop",
    category: "Pothole",
    severity: "Critical",
    confidence: 96,
    title: "Large crater pothole on Outer Ring Road",
    description: "TO THE ASSISTANT ENGINER, PUBLIC WORKS DEPARTMENT (PWD), BENGALURU.\n\nSubject: Critical immediate intervention required for deep crater-style pothole on high-speed transit corridor.\n\nDescription: This report highlights a highly dangerous crater pothole located on South-Bound lane of Outer Ring Road, right under the flyover girder. The pothole measures approximately 1.5 meters wide with a vertical drop of 18cm, forcing vehicles (particularly two-wheelers) to make highly unstable lane maneuvers during night transit. There have been three minor slips reported in the past 48 hours. Urgent asphalt laying, milling is needed.",
    department: "PWD",
    latitude: 12.9716,
    longitude: 77.5946, // Bangalore
    status: "Pending",
    created_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(), // 12 hours ago
    upvotes: 42
  },
  {
    id: "civic_issue_2",
    image_url: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?q=80&w=800&auto=format&fit=crop",
    category: "Garbage",
    severity: "High",
    confidence: 93,
    title: "Uncontrolled solid trash dump near high school gate",
    description: "TO THE SANITATION COMMISSIONER, MUNICIPAL CORPORATION, DELHI.\n\nSubject: Unsanitary open pile of unsegregated wet and industrial waste causing disease risk.\n\nDescription: A continuous dump of garbage has accumulated directly parallel to the entrance wall of the Government Senior Secondary School. High amounts of decaying organic matter are causing offensive odors and attracting a stray cattle. This poses a massive public health threat to school-going students. Requesting urgent cleanup loader arrival and continuous surveillance.",
    department: "Municipal Corporation",
    latitude: 28.6139,
    longitude: 77.2090, // Delhi
    status: "In Progress",
    created_at: new Date(Date.now() - 36 * 3600 * 1000).toISOString(), // 36 hours ago
    upvotes: 28
  },
  {
    id: "civic_issue_3",
    image_url: "https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?q=80&w=800&auto=format&fit=crop",
    category: "Broken Streetlight",
    severity: "Medium",
    confidence: 89,
    title: "Entire dark stretch of streetlights on Sector 14 market lane",
    description: "TO THE DIVISIONAL ENGINEER (LUMINAIRES), ELECTRICITY DEPARTMENT, MUMBAI.\n\nSubject: Repair request for 5 consecutive non-functional sodium lamp poles.\n\nDescription: The commercial market corridor of Sector 14 has turned into a total dark zone starting from 7 PM daily due to broken LED streetlight heads on poles L14-01 to L14-05. Local female shopkeepers and pedestrians are reporting security concerns, and there has been an increase in mobile snatching attempts. Request immediate light replacements.",
    department: "Electricity Department",
    latitude: 19.0760,
    longitude: 72.8777, // Mumbai
    status: "Pending",
    created_at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), // 2 days ago
    upvotes: 19
  },
  {
    id: "civic_issue_4",
    image_url: "https://images.unsplash.com/photo-1542044896530-05d85be9b11a?q=80&w=800&auto=format&fit=crop",
    category: "Water Leakage",
    severity: "High",
    confidence: 94,
    title: "Pressurized underground drinking water pipe burst",
    description: "TO THE DIVISIONAL ENGINEER, METROPOLITAN WATER SUPPLY AND SEWERAGE BOARD, CHENNAI.\n\nSubject: Immediate containment required for major clean water pipeline rupture.\n\nDescription: Pressurized drinking water is bubbling heavily through a joint seam on the side walkway of Anna Salai Crossway. Thousands of liters of high-purity water are overflowing into the storm drains, causing muddy silt accumulation. This water waste is occurring while surrounding colonies face dry pipelines. Urgent pressure isolation and replacement of the gasket are needed.",
    department: "Water Department",
    latitude: 13.0827,
    longitude: 80.2707, // Chennai
    status: "Resolved",
    created_at: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(), // 5 days ago
    upvotes: 56
  }
];

function getIssues(): any[] {
  try {
    if (!fs.existsSync(ISSUES_FILE)) {
      fs.writeFileSync(ISSUES_FILE, JSON.stringify(DEFAULT_ISSUES, null, 2), "utf8");
      return DEFAULT_ISSUES;
    }
    const content = fs.readFileSync(ISSUES_FILE, "utf8");
    return JSON.parse(content);
  } catch (err) {
    console.error("Error reading issues file, falling back to empty list", err);
    return DEFAULT_ISSUES;
  }
}

function saveIssues(issues: any[]) {
  try {
    fs.writeFileSync(ISSUES_FILE, JSON.stringify(issues, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing issues file", err);
  }
}

// Lazy initializer for Google GenAI client
let googleAIClient: GoogleGenAI | null = null;
function getGoogleAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.log("No valid GEMINI_API_KEY environment variable provided. Falling back to high-fidelity mock analyzer.");
    return null;
  }
  if (!googleAIClient) {
    googleAIClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Lazy initialized GoogleGenAI SDK with key validation check successful.");
  }
  return googleAIClient;
}

// Deep, professional fallback mock analyser responses depending on selected issues
const MOCK_SCENARIOS = {
  Pothole: {
    category: "Pothole",
    severity: "High",
    confidence: 94,
    title: "Deep pothole causing vehicular damage and safety hazards",
    description: "TO THE ASSISTANT ENGINER, PUBLIC WORKS DEPARTMENT (PWD).\n\nSubject: Critical immediate intervention required for asphalt reinstatement.\n\nDescription: This report highlights a severe potholes cluster located on the lane. The pothole is approximately 1.1 meters wide with a critical drop of 14cm, inducing abrupt tire alignment shifts, critical suspension damage, and forcing two-wheelers to perform sudden swerving. Immediate cold-mix application is requested to prevent accidents.",
    department: "PWD"
  },
  Garbage: {
    category: "Garbage",
    severity: "High",
    confidence: 92,
    title: "Public roadway solid waste pile up and unsegregated plastic",
    description: "TO THE SANITATION COMPTROLLER, MUNICIPAL CORPORATION.\n\nSubject: Open municipal refuse dump creating biohazard and vector risk.\n\nDescription: An extensive solid waste collection points has formed on the public pathway. Strong rotting odors, active insect breeding, and stray animal foraging have compromised citizen safety. Urgently request deployment of cleanup shovel loader and strict trash bins placement.",
    department: "Municipal Corporation"
  },
  "Broken Streetlight": {
    category: "Broken Streetlight",
    severity: "Medium",
    confidence: 88,
    title: "Faulty streetlight luminaire creating complete twilight dark zone",
    description: "TO THE DIVISIONAL ELECTRICAL ENGINEER, STATE ELECTRICITY DEPARTMENT.\n\nSubject: Street lighting fixture failure repair.\n\nDescription: The lighting pole in front is non-functional, plunging a 50-meter stretch into absolute dark. Pedestrians, especially elderly folks, are unable to walk comfortably, and the spot has become vulnerable to street crime. Please repair or replace the LED luminaire head.",
    department: "Electricity Department"
  },
  "Water Leakage": {
    category: "Water Leakage",
    severity: "High",
    confidence: 91,
    title: "Major underground drinking water distribution pipeline leak",
    description: "TO THE SUB-DIVISIONAL ENGINEER, METROPOLITAN WATER AUTHORITY.\n\nSubject: Pressure loss and high-volume water wastage.\n\nDescription: Pressurized water is spraying through underground gravel, creating an active soil erosion hazard and flooding the footpath. Nearby residential complex is experiencing major tap water pressure drop. Request immediate emergency repair clamp crew.",
    department: "Water Department"
  },
  "Illegal Dumping": {
    category: "Illegal Dumping",
    severity: "Critical",
    confidence: 95,
    title: "Illegal industrial brick and concrete rubble dumping",
    description: "TO THE FIELD SQUAD ENFORCEMENT LEADER, MUNICIPAL CORPORATION.\n\nSubject: Illegal commercial masonry dump blocking civic pathway.\n\nDescription: Large truckloads of construction concrete wreckage and tile debris have been dumped unlawfully under the dark of night. Pedestrians are forced onto active traffic road. Urgently requesting cleanup and investigation via CCTV cameras.",
    department: "Municipal Corporation"
  },
  "Drain Blockage": {
    category: "Drain Blockage",
    severity: "High",
    confidence: 90,
    title: "Open drainage system clogged with discarded plastic refuse",
    description: "TO THE DRAINS DIVISION BOARD, SEWERAGE AND WATER WORKS.\n\nSubject: Urgent drainage desilting request to prevent flooding.\n\nDescription: The storm drain is fully choked with silty mud, leaves, and plastic bottles, causing black, smelly water to overflow onto active lanes. It is a severe mosquito breeding health hazard. Requesting deep desilting grab arm immediately.",
    department: "Water Department"
  }
};

// --- HTTP API GET/POST Endpoints ---

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// GET /api/issues - Return all issues
app.get("/api/issues", (req, res) => {
  try {
    const issues = getIssues();
    res.json(issues);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to retrieve issues: " + err.message });
  }
});

// GET /api/issues/:id - Single issue
app.get("/api/issues/:id", (req, res) => {
  try {
    const issues = getIssues();
    const issue = issues.find((i) => i.id === req.params.id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found" });
    }
    res.json(issue);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to fetch issue: " + err.message });
  }
});

// POST /api/issues - Save issue or report
app.post("/api/issues", (req, res) => {
  try {
    const {
      image_url,
      category,
      severity,
      confidence,
      title,
      description,
      department,
      latitude,
      longitude
    } = req.body;

    if (!category || !title || !description || !department) {
      return res.status(400).json({ error: "Missing required complaint fields" });
    }

    const issues = getIssues();
    const newIssue = {
      id: "civic_issue_" + Date.now(),
      image_url: image_url || "https://images.unsplash.com/photo-1584824486509-112e4181ff6b?q=80&w=800&auto=format&fit=crop", // placeholder
      category,
      severity: severity || "Medium",
      confidence: confidence || 100,
      title,
      description,
      department,
      latitude: Number(latitude) || 12.9716, // Bangalore default center
      longitude: Number(longitude) || 77.5946,
      status: "Pending",
      created_at: new Date().toISOString(),
      upvotes: 0
    };

    issues.unshift(newIssue); // add to top
    saveIssues(issues);
    res.status(201).json(newIssue);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to save issue: " + err.message });
  }
});

// PATCH /api/issues/:id - Update status (or simple upvote toggle)
app.patch("/api/issues/:id", (req, res) => {
  try {
    const { status, upvoteAction } = req.body;
    const issues = getIssues();
    const issueIndex = issues.findIndex((i) => i.id === req.params.id);

    if (issueIndex === -1) {
      return res.status(404).json({ error: "Issue not found" });
    }

    const issue = issues[issueIndex];

    if (status) {
      if (!["Pending", "In Progress", "Resolved"].includes(status)) {
        return res.status(400).json({ error: "Invalid status value" });
      }
      issue.status = status;
    }

    if (upvoteAction === "increment") {
      issue.upvotes = (issue.upvotes || 0) + 1;
    } else if (upvoteAction === "decrement") {
      issue.upvotes = Math.max(0, (issue.upvotes || 0) - 1);
    }

    issues[issueIndex] = issue;
    saveIssues(issues);
    res.json(issue);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to update issue: " + err.message });
  }
});

// DELETE /api/issues/reset - Quick Dev helper for hackathon to clear DB to default demo presets
app.post("/api/issues/reset", (req, res) => {
  try {
    saveIssues(DEFAULT_ISSUES);
    res.json({ message: "Database reset to initial demo seeds successfully", data: DEFAULT_ISSUES });
  } catch (err: any) {
    res.status(500).json({ error: "Reset failed: " + err.message });
  }
});

// POST /api/analyze - Use Gemini Vision Web SDK or simulate if no key or error occurs
app.post("/api/analyze", async (req, res) => {
  try {
    const { image, mimeType, categoryHint } = req.body;

    if (!image) {
      return res.status(400).json({ error: "No image base64 data received for analysis" });
    }

    const ai = getGoogleAI();
    
    // Fallback Mock Logic when API key is unconfigured or dummy placeholders are supplied
    if (!ai) {
      console.log("Analyzing via High-Fidelity Mock engine (categoryHint:", categoryHint, ")");
      // Guess category from categoryHint or picker, or cycle randomly
      const categoryKeys = Object.keys(MOCK_SCENARIOS);
      const chosenCategory = (categoryHint && MOCK_SCENARIOS[categoryHint as keyof typeof MOCK_SCENARIOS])
        ? (categoryHint as keyof typeof MOCK_SCENARIOS)
        : (categoryKeys[Math.floor(Math.random() * categoryKeys.length)] as keyof typeof MOCK_SCENARIOS);
        
      const presetResponse = { ...MOCK_SCENARIOS[chosenCategory] };
      // Inject random slight offset in confidence so it feels highly alive and authentic
      presetResponse.confidence = Math.floor(Math.random() * 8) + 88; // 88 to 95
      
      // Delay simulated analysis for 1.8 seconds to display beautiful dynamic skeleton steps
      await new Promise(resolve => setTimeout(resolve, 1800));
      return res.json({
        ...presetResponse,
        simulated: true,
        message: "Gemini analysis simulated because GEMINI_API_KEY is not configured. Add your real key in Settings > Secrets to link real Vision API execution."
      });
    }

    // Prepare real Gemini call
    const imageBase64Data = image.split(",")[1] || image; // strip out media header if exists
    const finalMimeType = mimeType || "image/jpeg";

    const imagePart = {
      inlineData: {
        mimeType: finalMimeType,
        data: imageBase64Data
      }
    };

    const promptText = `
      You are an advanced, civic duty AI assistant analyzing citizen-reported urban infrastructure grievances in India.
      Inspect the provided image and extract the primary civic violation or defect.
      
      Generate a professional, structured, formal government-style complaint written precisely in public service style. Address the letter properly to the department head with appropriate salutation, an informative subject line, a constructive and detailed description of the threat/defect, and an articulate call for remedial action. Do not sound too generic or overly defensive. Write elegant and detailed complaint content.
      
      Supported categories:
      - Pothole
      - Garbage
      - Broken Streetlight
      - Water Leakage
      - Illegal Dumping
      - Drain Blockage

      Supported severities:
      - Low
      - Medium
      - High
      - Critical (Select Critical if there's high potential for direct impact on human life, fatal motorcycle skids, or structural wall collapse).

      Rules for Department Routing:
      - Pothole -> "PWD"
      - Garbage -> "Municipal Corporation"
      - Illegal Dumping -> "Municipal Corporation"
      - Broken Streetlight -> "Electricity Department"
      - Water Leakage -> "Water Department"
      - Drain Blockage -> "Water Department"

      Return ONLY a single valid JSON object following this JSON format schema exactly, with NO trailing markdown blocks, no prefixing, and no backticks:
      {
        "category": "One of the 6 supported categories exact spelling",
        "severity": "One of the 4 supported severities exact spelling",
        "confidence": 92, // integer confidence score between 50 and 100
        "title": "A short descriptive, professional visual summary (e.g. 'Deep continuous pothole cluster impeding Sector 5 crossing')",
        "description": "A highly detailed, elegant, structured formal complaint letter ready to be routed to government authorities.",
        "department": "The exact assigned department name based on rules"
      }
    `;

    console.log("Calling Gemini 3.5 Flash Vision engine...");
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, { text: promptText }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            severity: { type: Type.STRING },
            confidence: { type: Type.INTEGER },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            department: { type: Type.STRING }
          },
          required: ["category", "severity", "confidence", "title", "description", "department"]
        }
      }
    });

    const parsedText = response.text?.trim() || "";
    console.log("Gemini API raw response text size:", parsedText.length);
    
    let resultJSON;
    try {
      resultJSON = JSON.parse(parsedText);
    } catch (parseErr) {
      console.error("Failed to parse JSON string returned from Gemini:", parsedText);
      // Fallback extraction in case markdown blocks slipped through
      const cleanJSONString = parsedText.replace(/```json/g, "").replace(/```/g, "").trim();
      resultJSON = JSON.parse(cleanJSONString);
    }

    res.json({
      ...resultJSON,
      simulated: false
    });

  } catch (apiErr: any) {
    console.error("Failed real Gemini API dispatch:", apiErr);
    res.status(500).json({
      error: "Gemini API call failed: " + apiErr.message,
      suggestion: "Make sure your GEMINI_API_KEY is valid and has billing enabled, or review image formatting."
    });
  }
});

// --- Vite & App Mounting Sequence ---

async function startServer() {
  // Mount Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    console.log("Launching dev environment with Vite HMR middleware layer...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Launching production distribution server...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\x1b[32m✔ Bharat Civic AI Server activated successfully!\x1b[0m`);
    console.log(`\x1b[34m➜ Local server link: http://localhost:${PORT}\x1b[0m`);
  });
}

startServer();
