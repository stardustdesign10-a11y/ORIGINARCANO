/** Envio de e-mail via Resend (opcional). Sem RESEND_API_KEY, não envia nada. */
export async function sendWelcome(to: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const from = process.env.EMAIL_FROM ?? "ARCANO <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to,
      subject: "Você está na lista da ARCANO",
      html: "<p>Obrigado por entrar na lista.</p><p>Você será avisado assim que a ARCANO chegar.</p><p>Se não foi você, ignore este e-mail.</p>",
    }),
  });
  if (!res.ok) console.error("falha ao enviar e-mail", res.status);
}
