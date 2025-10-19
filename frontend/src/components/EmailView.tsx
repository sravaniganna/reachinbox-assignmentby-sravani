import React from "react";

export default function EmailView({ email }: { email: any | null }) {
  if (!email) return <div className="p-4">Select an email to view</div>;
  return (
    <div className="p-4">
      <h2 className="text-xl font-bold">{email.subject}</h2>
      <div className="text-sm text-gray-600">{email.from} • {new Date(email.date).toLocaleString()}</div>
      <div className="mt-4">
        <pre className="whitespace-pre-wrap">{email.text}</pre>
      </div>
      <div className="mt-4">
        <strong>Labels:</strong> {email.labels?.join(", ")}
      </div>
    </div>
  );
}
