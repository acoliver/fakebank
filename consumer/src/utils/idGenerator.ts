export class CustomerIdGenerator {
  private static readonly LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  private static readonly ID_FORMAT = /^[A-Z]-\d{3}-\d{3}-\d{3}$/;

  public static generate(): string {
    const letter = this.getRandomLetter();
    const segment1 = this.getRandomDigits(3);
    const segment2 = this.getRandomDigits(3);
    const segment3 = this.getRandomDigits(3);
    
    return `${letter}-${segment1}-${segment2}-${segment3}`;
  }

  public static validate(id: string): boolean {
    return this.ID_FORMAT.test(id);
  }

  private static getRandomLetter(): string {
    const index = Math.floor(Math.random() * this.LETTERS.length);
    return this.LETTERS[index] || 'A';
  }

  private static getRandomDigits(count: number): string {
    let result = '';
    for (let i = 0; i < count; i++) {
      result += Math.floor(Math.random() * 10).toString();
    }
    return result;
  }
}