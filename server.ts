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

// --- Legacy API Endpoints Removed ---
// The Express server no longer handles /api/* routes.
// The Vite middleware (via vite.config.ts) will proxy all /api requests to the FastAPI backend.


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
