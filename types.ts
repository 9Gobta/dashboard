export interface PrintRecord {
  date: string;
  user_type: string;
  department: string;
  pages_per_sheet: number;
  total_pages: number;
  copies: number;
  sheet_used: number;
}

export interface AggregatedData {
  totalSheets: number;
  totalRequests: number;
  paperSaved: number; // Rough estimate based on 2-up printing
  departmentStats: { name: string; value: number }[];
  userTypeStats: { name: string; value: number }[];
  pagesPerSheetStats: { name: string; value: number }[];
  yearlyTrend: { year: string; sheets: number }[];
  monthlyTrend: { month: string; sheets: number }[];
}

export interface FilterState {
  year: string;
  department: string;
  userType: string;
}

export interface DashboardState {
  data: AggregatedData | null;
  loading: boolean;
  error: string | null;
}