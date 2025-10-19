import React, { useState } from "react";
import EmailList from "./components/EmailList";
import EmailView from "./components/EmailView";

export default function App() {
  const [selected, setSelected] = useState<any | null>(null);
  return (
    <div className="min-h-screen grid grid-cols-3">
      <div className="col-span-1 border-r">
        <EmailList onSelect={setSelected} />
      </div>
      <div className="col-span-2">
        <EmailView email={selected} />
      </div>
    </div>
  );
}
