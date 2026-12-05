"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function MfaPage() {
  const router = useRouter();
  const [factorId, setFactorId] = useState("");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const sb = createClient();
      const { data } = await sb.auth.mfa.listFactors();
      const existing = data?.totp?.[0];
      if (existing) {
        setFactorId(existing.id);
        return;
      }
      const { data: e, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `ARCANO ${Date.now()}` });
      if (error || !e) {
        setMsg(error?.message ?? "Não foi possível iniciar a verificação.");
        return;
      }
      setFactorId(e.id);
      setQr(e.totp.qr_code);
      setSecret(e.totp.secret);
    })();
  }, []);

  async function verify(ev: React.FormEvent) {
    ev.preventDefault();
    const sb = createClient();
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    if (error) {
      setMsg("Código inválido. Tente de novo.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="center">
      <form className="box" onSubmit={verify}>
        <p className="mono">Segurança</p>
        <h1>Verificação em duas etapas</h1>
        {qr ? (
          <>
            <p>Escaneie o código com um aplicativo autenticador (Google Authenticator, Authy, 1Password) e digite o número de 6 dígitos.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code para o aplicativo autenticador" width={180} height={180} />
            <p><small>Ou digite a chave: {secret}</small></p>
          </>
        ) : (
          <p>Digite o código de 6 dígitos do seu aplicativo autenticador.</p>
        )}
        {msg && <p className="msg">{msg}</p>}
        <label><span className="mono">Código</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required /></label>
        <button className="btn" type="submit" disabled={!factorId}>Confirmar</button>
      </form>
    </div>
  );
}
