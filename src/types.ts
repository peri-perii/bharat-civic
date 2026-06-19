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
  imageUrl: string;
  category: IssueCategory;
  severity: IssueSeverity;
  confidence: number;
  title: string;
  description: string;
  department: string;
  latitude: number;
  longitude: number;
  status: IssueStatus;
  createdAt: string;
  upvotes: number;
  needsReview?: boolean;
  hasUpvoted?: boolean; // Client-side state only — not persisted
}

export interface AnalyzeResponse {
  category: IssueCategory;
  severity: IssueSeverity;
  confidence: number;
  title: string;
  description: string;
  department: string;
  needsReview: boolean;
  imageUrl: string;
  demoMode?: boolean;
}
