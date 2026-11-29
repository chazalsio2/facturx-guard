import nodemailer from 'nodemailer';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

// In-memory / dev fallback email transporter (prints cleanly in dev, sends via SMTP if configured)
export async function sendEmail({ to, subject, html }: SendEmailOptions): Promise<{ success: boolean; id?: string }> {
  try {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const fromAddress = process.env.SMTP_FROM || 'FacturX Guard <no-reply@facturx-guard.com>';

    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const info = await transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        html,
      });

      return { success: true, id: info.messageId };
    }

    // Transparent logging for staging & local test drive
    console.log(`[TRANSACTIONAL EMAIL SIMULATION] To: ${to} | Subject: "${subject}"`);
    return { success: true, id: `sim_${Date.now()}` };
  } catch (err: any) {
    console.error('Email sending error:', err);
    return { success: false };
  }
}

export function getWelcomeEmailHtml(companyName: string): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://facturx-guard.vercel.app';
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #090d16; color: #f8fafc; padding: 32px; border-radius: 16px; border: 1px solid #1e293b;">
      <div style="display: flex; align-items: center; margin-bottom: 24px;">
        <h1 style="color: #10b981; font-size: 24px; margin: 0;">FacturX Guard</h1>
      </div>
      <h2 style="color: #ffffff; font-size: 20px;">Bienvenue sur votre plateforme de conformité Factur-X</h2>
      <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
        Bonjour et bienvenue chez FacturX Guard pour <strong>${companyName}</strong>. Votre espace est opérationnel pour sécuriser l'ensemble de vos factures électroniques avant l'échéance de la réforme 2026.
      </p>
      <div style="background: #0f172a; padding: 20px; border-radius: 12px; border: 1px solid #334155; margin: 24px 0;">
        <h3 style="color: #38bdf8; font-size: 16px; margin-top: 0;">Vos avantages immédiats :</h3>
        <ul style="color: #cbd5e1; font-size: 13px; line-height: 1.8; padding-left: 20px;">
          <li>Audit syntaxique, anti-XXE et contrôle EN 16931 illimité</li>
          <li>Auto-réparation déterministe en 1 clic (clés de TVA modulo 97, totaux)</li>
          <li>Accès à l'API B2B pour connecter Pennylane, Sage ou Cegid</li>
        </ul>
      </div>
      <a href="${appUrl}/dashboard" style="display: inline-block; background: #10b981; color: #022c22; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 14px;">Accéder à mon espace client &rarr;</a>
      <hr style="border: 0; border-top: 1px solid #1e293b; margin: 32px 0;" />
      <p style="color: #64748b; font-size: 11px;">FacturX Guard • Moteur de conformité conforme aux spécifications FNFE-MPE & DGFiP.</p>
    </div>
  `;
}

export function getAuditAlertEmailHtml(companyName: string, fileName: string, score: number, errorsCount: number): string {
  const isOk = errorsCount === 0;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://facturx-guard.vercel.app';
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #090d16; color: #f8fafc; padding: 32px; border-radius: 16px; border: 1px solid #1e293b;">
      <h2 style="color: ${isOk ? '#10b981' : '#f43f5e'}; font-size: 20px;">Rapport d'audit Factur-X : ${isOk ? 'Facture Conforme' : 'Anomalies Détectées'}</h2>
      <p style="color: #94a3b8; font-size: 14px;">Document analysé : <strong>${fileName}</strong> pour l'entreprise <strong>${companyName}</strong>.</p>
      <div style="background: #0f172a; padding: 16px; border-radius: 12px; border: 1px solid #334155; margin: 20px 0;">
        <p style="margin: 0; font-size: 16px; color: #ffffff;">Score de conformité : <strong>${score}/100</strong></p>
        <p style="margin: 4px 0 0 0; font-size: 13px; color: ${isOk ? '#34d399' : '#fb7185'};">
          ${isOk ? 'Aucune anomalie bloquante.' : `${errorsCount} erreur(s) pouvant entraîner un rejet DGFiP/PDP.`}
        </p>
      </div>
      <a href="${appUrl}/dashboard" style="display: inline-block; background: #10b981; color: #022c22; font-weight: bold; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-size: 13px;">Voir le diagnostic complet</a>
    </div>
  `;
}
