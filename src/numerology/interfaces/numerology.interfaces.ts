export interface DateNumber {
  d: number;
  m: number;
  y: number;
}

export interface CompositePosition {
  number: number;
  description: string;
  isReversed: boolean;
}

export type Composite = Record<number, CompositePosition>;

export interface CompatibilityResult {
  person1Date: string;
  person2Date: string;
  person1Number: DateNumber;
  person2Number: DateNumber;
  composite1: Composite;
  composite2: Composite;
  composite3: Composite;
  composite4: Composite;
}
