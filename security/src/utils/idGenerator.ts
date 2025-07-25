export function generateUserId(): string {
  const part1 = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  const part2 = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  const part3 = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  
  return `U-${part1}-${part2}-${part3}`;
}