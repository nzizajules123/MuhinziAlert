declare module 'rwanda' {
  export function Provinces(): string[];
  export function Districts(options?: { provinces?: string | string[] }): string[] | undefined;
  export function Sectors(options?: { province: string; district: string }): string[] | undefined;
  export function Cells(options?: {
    province: string;
    district: string;
    sector: string;
  }): string[] | undefined;
  export function Villages(options?: {
    province: string;
    district: string;
    sector: string;
    cell: string;
  }): string[] | undefined;
}
