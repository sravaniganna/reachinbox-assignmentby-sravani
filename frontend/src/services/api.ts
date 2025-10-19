import axios from "axios";
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export async function searchEmails(q?: string, accountId?: string, folder?: string) {
  const params: any = {};
  if (q) params.q = q;
  if (accountId) params.accountId = accountId;
  if (folder) params.folder = folder;
  const resp = await axios.get(`${API_BASE}/emails`, { params });
  return resp.data;
}
