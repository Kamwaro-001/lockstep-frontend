import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'minorCurrency',
  standalone: true,
})
export class MinorCurrencyPipe implements PipeTransform {
  transform(minorUnits: number | bigint | null | undefined, currency = 'KES'): string {
    if (minorUnits === null || minorUnits === undefined) {
      return `${currency} 0.00`;
    }

    const num = typeof minorUnits === 'bigint' ? Number(minorUnits) : minorUnits;
    const isNegative = num < 0;
    const abs = Math.abs(Math.trunc(num));

    const major = Math.floor(abs / 100).toLocaleString('en-US');
    const minor = (abs % 100).toString().padStart(2, '0');

    return `${isNegative ? '-' : ''}${currency} ${major}.${minor}`;
  }
}
