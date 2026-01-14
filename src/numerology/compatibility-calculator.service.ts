import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nService } from '../i18n';
import type {
  DateNumber,
  Composite,
  CompositePosition,
  CompatibilityResult,
} from './interfaces/numerology.interfaces';
import type { UnsuitablePatterns } from '../config';

@Injectable()
export class CompatibilityCalculatorService {
  constructor(
    private configService: ConfigService,
    private i18n: I18nService,
  ) {}

  getDateNumber(dateString: string): DateNumber {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    return {
      d: this.collapseNumbers(day),
      m: this.collapseNumbers(month),
      y: this.collapseNumbers(this.digitsStringSum(year)),
    };
  }

  getComposite(x: DateNumber, y: DateNumber): Composite {
    const result: Composite = {};

    // Positions 1-3: Direct sums
    result[1] = {
      number: this.collapseNumbers(x.d + y.d),
      description: 'п.x1 + п.y1',
      isReversed: false,
    };
    result[2] = {
      number: this.collapseNumbers(x.m + y.m),
      description: 'п.x2 + п.y2',
      isReversed: false,
    };
    result[3] = {
      number: this.collapseNumbers(x.y + y.y),
      description: 'п.x3 + п.y3',
      isReversed: false,
    };

    // Positions 4-9: Composite formulas
    result[4] = {
      number: this.collapseNumbers(result[1].number + result[2].number),
      description: 'п.1 + п.2',
      isReversed: false,
    };
    result[5] = {
      number: this.collapseNumbers(result[2].number + result[3].number),
      description: 'п.2 + п.3',
      isReversed: false,
    };
    result[6] = {
      number: this.collapseNumbers(result[4].number + result[5].number),
      description: 'п.4 + п.5',
      isReversed: false,
    };
    result[7] = {
      number: this.collapseNumbers(result[4].number + result[3].number),
      description: 'п.4 + п.3',
      isReversed: false,
    };
    result[8] = {
      number: this.collapseNumbers(result[2].number + result[6].number),
      description: 'п.2 + п.6',
      isReversed: false,
    };
    result[9] = {
      number: this.collapseNumbers(result[1].number + result[3].number),
      description: 'п.1 + п.3 (п.7 + п.8)',
      isReversed: false,
    };

    // Position 0: Auxiliary value
    result[0] = {
      number: this.collapseNumbers(result[7].number + result[8].number),
      description: '!!! вспомогательный 9+',
      isReversed: false,
    };

    // Positions 10-12: Difference formulas
    result[10] = {
      number: this.collapseNumbers(result[1].number - result[2].number),
      description: 'п.1 - п.2',
      isReversed: false,
    };
    result[11] = {
      number: this.collapseNumbers(result[2].number - result[3].number),
      description: 'п.2 - п.3',
      isReversed: false,
    };
    result[12] = {
      number: this.collapseNumbers(result[10].number - result[11].number),
      description: 'п.10 - п.11',
      isReversed: false,
    };

    // Calculate isReversed for positions 1-6
    for (let index = 1; index <= 6; index++) {
      result[index].isReversed =
        (index !== 1 && result[index].number === result[1].number) ||
        (index !== 2 && result[index].number === result[2].number) ||
        (index !== 3 && result[index].number === result[3].number) ||
        (index !== 4 && result[index].number === result[4].number) ||
        (index !== 5 && result[index].number === result[5].number) ||
        (index !== 6 && result[index].number === result[6].number);
    }

    return result;
  }

  calculateCompatibility(
    person1Date: string,
    person2Date: string,
  ): CompatibilityResult {
    const person1Number = this.getDateNumber(person1Date);
    const person2Number = this.getDateNumber(person2Date);

    // Primary compatibility
    const composite1 = this.getComposite(person1Number, person2Number);

    // Personal analysis for person 1
    const composite2 = this.getComposite(person1Number, {
      d: composite1[1].number,
      m: composite1[2].number,
      y: composite1[3].number,
    });

    // Personal analysis for person 2
    const composite3 = this.getComposite(person2Number, {
      d: composite1[1].number,
      m: composite1[2].number,
      y: composite1[3].number,
    });

    // Relationship analysis
    const composite4 = this.getComposite(
      {
        d: composite2[1].number,
        m: composite2[2].number,
        y: composite2[3].number,
      },
      {
        d: composite3[1].number,
        m: composite3[2].number,
        y: composite3[3].number,
      },
    );

    return {
      person1Date,
      person2Date,
      person1Number,
      person2Number,
      composite1,
      composite2,
      composite3,
      composite4,
    };
  }

  getNumberDescription(
    position: number,
    number: number,
    isReversed: boolean,
  ): string {
    const reverseKey = isReversed ? 'reversed' : 'text';
    const key = `transcriptionComposite.position${position}.${number}.${reverseKey}`;
    const description = this.i18n.trans(key);

    return description === key ? '' : description;
  }

  getPositionTitle(position: number): string {
    const key = `transcriptionComposite.position${position}.title`;
    const title = this.i18n.trans(key);

    return title === key ? `Position ${position}` : title;
  }

  isIdealCouple(result: CompatibilityResult): boolean {
    const patterns = this.configService.get<UnsuitablePatterns>(
      'numerology.unsuitablePatterns',
    );

    if (!patterns) return true;

    // Check composite1 against 'composite' patterns
    if (this.hasUnsuitablePattern(result.composite1, patterns.composite)) {
      return false;
    }

    // Check composite2 and composite3 against 'personal' patterns
    if (this.hasUnsuitablePattern(result.composite2, patterns.personal)) {
      return false;
    }
    if (this.hasUnsuitablePattern(result.composite3, patterns.personal)) {
      return false;
    }

    return true;
  }

  private hasUnsuitablePattern(
    composite: Composite,
    patterns: Record<number, number[]>,
  ): boolean {
    for (const [positionStr, numbers] of Object.entries(patterns)) {
      const position = parseInt(positionStr, 10);
      const item = composite[position];

      if (!item) continue;

      // Check: number is in the list AND isReversed = true
      if (item.isReversed && numbers.includes(item.number)) {
        return true;
      }
    }

    return false;
  }

  private digitsStringSum(number: number): number {
    return String(number)
      .split('')
      .reduce((sum, digit) => sum + parseInt(digit, 10), 0);
  }

  private collapseNumbers(number: number): number {
    if (number <= 0) {
      while (number <= 0) {
        number += 22;
      }
      return number;
    }

    if (number > 22) {
      const result = number % 22;
      return result === 0 ? 22 : result;
    }

    return number;
  }
}
