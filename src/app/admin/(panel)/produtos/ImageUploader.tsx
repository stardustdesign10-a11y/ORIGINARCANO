"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { createUploadUrl, registerImage } from "./actions";

export default function ImageUploader({ productId }: { productId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setBusy(true);
    setMsg("");
    const sb = createClient();
    let ok = 0;
    for (const f of files) {
      if (f.size > 5 * 1024 * 1024) { setMsg(`"${f.name}" passa de 5 MB.`); continue; }
      const r = await createUploadUrl(productId, f.name, f.type);
      if ("error" in r) { setMsg("Formato não aceito. Use JPG, PNG ou WebP."); continue; }
      const { error } = await sb.storage.from("products").uploadToSignedUrl(r.path, r.token, f);
      if (error) { setMsg("Falha no envio da foto."); continue; }
      await registerImage(productId, r.path);
      ok++;
    }
    setBusy(false);
    e.target.value = "";
    if (ok) router.refresh();
  }

  return (
    <div>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onChange} disabled={busy} />
      {busy && <p><small>Enviando...</small></p>}
      {msg && <p className="msg">{msg}</p>}
    </div>
  );
}
