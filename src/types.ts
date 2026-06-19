/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type IssueCategory =
  | 'Pothole'
  | 'Garbage'
  | 'Broken Streetlight'
  | 'Water Leakage'
  | 'Illegal Dumping'
  | 'Drain Blockage';

export type IssueSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export type IssueStatus = 'Pending' | 'In Progress' | 'Resolved';

export interface Issue {
  id: string;
  image_url: string; // Will store base64 or api route URL
  category: IssueCategory;
  severity: IssueSeverity;
  confidence: number;
  title: string;
  description: string;
  department: string;
  latitude: number;
  longitude: number;
  status: IssueStatus;
  created_at: string;
  upvotes: number;
  hasUpvoted?: boolean; // Client state tracking per browser
}

export interface AnalyzeResponse {
  category: IssueCategory;
  severity: IssueSeverity;
  confidence: number;
  title: string;
  description: string;
  department: string;
}
