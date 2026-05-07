export type LineItem = {
  name: string;
  amount: number;
};

export type ParsedReceipt = {
  merchant: string | null;
  date: string | null;
  total: number | null;
  line_items: LineItem[];
};

export type SavedReceipt = ParsedReceipt & {
  id: number;
  created_at: string;
};
