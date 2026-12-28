export type DiffChunk = { type: 'same' | 'add' | 'del'; text: string };
export type DetectedKind = 'bijoy' | 'mixed' | 'unicode' | 'other' | 'empty';
export type SegmentType = 'converted' | 'normalized' | 'unchanged';
export interface FixSegment {
  type: SegmentType;
  /** This span in the fixed output. */
  text: string;
  /** This span as it appeared in the input. */
  source: string;
}
export interface FixResult {
  input: string;
  fixed: string;
  detected: DetectedKind;
  steps: string[];
  changed: boolean;
  changes: DiffChunk[];
  changedWords: number;
  segments: FixSegment[];
}
export function detectKind(text: string): DetectedKind;
export function fixText(input: string): FixResult;
export function segmentText(text: string): FixSegment[];
export function diffTokens(a: string, b: string): DiffChunk[];
