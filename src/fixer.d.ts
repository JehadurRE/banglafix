declare module '../shared/fixer.mjs' {
  export type DiffChunk = { type: 'same' | 'add' | 'del'; text: string };
  export type DetectedKind = 'bijoy' | 'unicode' | 'other' | 'empty';
  export interface FixResult {
    input: string;
    fixed: string;
    detected: DetectedKind;
    steps: string[];
    changed: boolean;
    changes: DiffChunk[];
    changedWords: number;
  }
  export function detectKind(text: string): DetectedKind;
  export function fixText(input: string): FixResult;
  export function diffTokens(a: string, b: string): DiffChunk[];
}
