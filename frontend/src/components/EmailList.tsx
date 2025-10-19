import React, { useEffect, useState } from "react";
import { searchEmails } from "../services/api";

export default function EmailList({ onSelect }: { onSelect: (e: any) => void }) {
  const [emails, setEmails] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [account, setAccount] = useState("");
  const [folder, setFolder] = useState("");

  async function doSearch() {
    const res = await searchEmails(q || undefined, account || undefined, folder || undefined);
    setEmails(res.hits || []);
  }

  useEffect(() => { doSearch(); }, []);

  return (
    <div className="p-4">
      <div className="flex gap-2 mb-4">
        <input placeholder="Search..." value={q} onChange={e=>setQ(e.target.value)} className="border p-2 flex-1" />
        <input placeholder="AccountId" value={account} onChange={e=>setAccount(e.target.value)} className="border p-2 w-40" />
        <input placeholder="Folder" value={folder} onChange={e=>setFolder(e.target.value)} className="border p-2 w-40" />
        <button onClick={doSearch} className="bg-blue-600 text-white px-4 rounded">Search</button>
      </div>

      <div className="space-y-2">
        {emails.map((em: any) => (
          <div key={em.id} className="p-3 border rounded hover:shadow cursor-pointer" onClick={()=>onSelect(em)}>
            <div className="flex justify-between">
              <div>
                <div className="font-semibold">{em.subject}</div>
                <div className="text-sm">{em.from} • {new Date(em.date).toLocaleString()}</div>
              </div>
              <div className="text-sm">
                {em.labels?.map((l:string)=>(<span key={l} className="inline-block px-2 py-1 bg-gray-100 rounded ml-2">{l}</span>))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
