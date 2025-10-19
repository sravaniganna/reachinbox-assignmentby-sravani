export interface Email {
  id: string;
  accountId: string;
  folder: string;
  from: string;
  to: string[];
  subject: string;
  date: string;
  text?: string;
  html?: string;
  raw?: string;
  labels?: string[];
  attachments?: Array<{ filename: string; contentType: string; size: number }>;
}
