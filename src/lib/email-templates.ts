function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapUsaPharmaLayout(title: string, badge: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0A1628;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#0A1628;padding:24px 32px;color:#FFFFFF;">
              <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#6EE7B7;font-weight:600;">${escapeHtml(badge)}</div>
              <div style="margin-top:6px;font-size:20px;font-weight:700;letter-spacing:-0.02em;">USA PHARMA — Unique System Association</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#FAFBFD;border-top:1px solid #E2E8F0;padding:20px 32px;font-size:12px;line-height:1.6;color:#64748B;">
              <div><strong>USA Pharma</strong> · Dehradun Operations (Sahastradhara Road, Dehradun - 248001) &amp; Bangalore Head Office</div>
              <div style="margin-top:4px;">If you did not initiate this request, please ignore this email or contact <a href="mailto:usapharma07@gmail.com" style="color:#1D4ED8;">usapharma07@gmail.com</a>.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildAccountInviteEmail(input: {
  name: string;
  roleName: string;
  employeeCode?: string | null;
  activateUrl: string;
  otp: string;
  expiresHours: number;
}) {
  const subject = "Activate Your USA Pharma Portal Account";
  const html = wrapUsaPharmaLayout(
    subject,
    "Account Invitation",
    `
      <h1 style="margin:0 0 14px;font-size:22px;color:#0A1628;">Welcome to USA Pharma, ${escapeHtml(input.name)}</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334155;">
        An administrator has provisioned your <strong>${escapeHtml(input.roleName)}</strong> account${input.employeeCode ? ` (Employee Code: <strong>${escapeHtml(input.employeeCode)}</strong>)` : ""}.
        Use the secure button below to verify your email address and set your password.
      </p>
      <div style="margin:24px 0;">
        <a href="${escapeHtml(input.activateUrl)}" style="display:inline-block;background:#0A1628;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:13px 26px;border-radius:999px;">
          Activate Account
        </a>
      </div>
      <div style="background:#FAFBFD;border:1px solid #E2E8F0;border-radius:12px;padding:16px;margin:20px 0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.14em;color:#64748B;">Verification Code</div>
        <div style="margin-top:6px;font-family:monospace;font-size:24px;font-weight:700;letter-spacing:0.25em;color:#0A1628;">${escapeHtml(input.otp)}</div>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
        This invitation link expires in <strong>${input.expiresHours} hours</strong> and can only be used once.
      </p>
    `
  );
  const text = [
    `Welcome to USA Pharma, ${input.name}.`,
    `Role: ${input.roleName}${input.employeeCode ? ` (${input.employeeCode})` : ""}`,
    `Activate your account: ${input.activateUrl}`,
    `Verification OTP: ${input.otp}`,
    `This single-use link expires in ${input.expiresHours} hours.`,
  ].join("\n\n");

  return { subject, html, text };
}

export function buildOtpVerificationEmail(input: {
  name: string;
  otp: string;
  purposeLabel: string;
  expiresMinutes: number;
}) {
  const subject = `USA Pharma Verification Code (${input.purposeLabel})`;
  const html = wrapUsaPharmaLayout(
    subject,
    "Security Verification",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#0A1628;">Verification Code</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334155;">
        Hello ${escapeHtml(input.name)}, use the one-time verification code below to complete your <strong>${escapeHtml(input.purposeLabel)}</strong>.
      </p>
      <div style="background:#FAFBFD;border:1px solid #E2E8F0;border-radius:12px;padding:18px;text-align:center;margin:22px 0;">
        <div style="font-family:monospace;font-size:30px;font-weight:700;letter-spacing:0.28em;color:#0A1628;">${escapeHtml(input.otp)}</div>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
        Expires in <strong>${input.expiresMinutes} minutes</strong>. Never share this code with anyone—USA Pharma staff will never ask for your OTP.
      </p>
    `
  );
  const text = `Hello ${input.name},\n\nYour USA Pharma verification code for ${input.purposeLabel} is: ${input.otp}\n\nThis code expires in ${input.expiresMinutes} minutes and is single-use.`;
  return { subject, html, text };
}

export function buildPasswordResetEmail(input: {
  name: string;
  resetUrl: string;
  otp: string;
  expiresMinutes: number;
}) {
  const subject = "Reset Your USA Pharma Portal Password";
  const html = wrapUsaPharmaLayout(
    subject,
    "Password Reset",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#0A1628;">Password Reset Request</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334155;">
        Hello ${escapeHtml(input.name)}, we received a request to reset the password for your USA Pharma account.
      </p>
      <div style="margin:24px 0;">
        <a href="${escapeHtml(input.resetUrl)}" style="display:inline-block;background:#0A1628;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:13px 26px;border-radius:999px;">
          Reset Password
        </a>
      </div>
      <div style="background:#FAFBFD;border:1px solid #E2E8F0;border-radius:12px;padding:16px;margin:20px 0;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.14em;color:#64748B;">Or Use Verification OTP</div>
        <div style="margin-top:6px;font-family:monospace;font-size:24px;font-weight:700;letter-spacing:0.25em;color:#0A1628;">${escapeHtml(input.otp)}</div>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748B;">
        Valid for <strong>${input.expiresMinutes} minutes</strong> (single-use). Resetting your password revokes all existing active sessions.
      </p>
    `
  );
  const text = [
    `Hello ${input.name},`,
    `Reset your USA Pharma password using this single-use link: ${input.resetUrl}`,
    `Or enter verification OTP: ${input.otp}`,
    `Valid for ${input.expiresMinutes} minutes.`,
  ].join("\n\n");

  return { subject, html, text };
}

export function buildPasswordChangedEmail(input: { name: string; ipAddress?: string | null }) {
  const subject = "USA Pharma Security Alert — Password Updated";
  const html = wrapUsaPharmaLayout(
    subject,
    "Security Alert",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#0A1628;">Password Updated</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334155;">
        Hello ${escapeHtml(input.name)}, your USA Pharma portal password was successfully updated${input.ipAddress ? ` from IP ${escapeHtml(input.ipAddress)}` : ""}. All prior sessions have been signed out.
      </p>
      <p style="margin:0;font-size:13px;color:#64748B;">
        If you did not make this change, notify your administrator immediately.
      </p>
    `
  );
  const text = `Hello ${input.name},\n\nYour USA Pharma portal password was updated. All prior sessions have been revoked. If this was not you, contact your administrator immediately.`;
  return { subject, html, text };
}

export function buildAccountStatusEmail(input: { name: string; status: string }) {
  const subject = `USA Pharma Account Status: ${input.status}`;
  const html = wrapUsaPharmaLayout(
    subject,
    "Account Status Notice",
    `
      <h1 style="margin:0 0 12px;font-size:22px;color:#0A1628;">Account Status Updated</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#334155;">
        Hello ${escapeHtml(input.name)}, your USA Pharma portal account status is now <strong>${escapeHtml(input.status)}</strong>.
      </p>
    `
  );
  const text = `Hello ${input.name},\n\nYour USA Pharma portal account status is now ${input.status}.`;
  return { subject, html, text };
}

export function buildEnquiryAlertEmail(input: {
  enquiryId: string;
  name: string;
  email: string;
  phone?: string | null;
  organization?: string | null;
  enquiryType: string;
  subject: string;
  message: string;
}) {
  const subject = `[USA Pharma Enquiry] ${input.subject}`;
  const html = wrapUsaPharmaLayout(
    subject,
    "New Corporate Enquiry",
    `
      <h1 style="margin:0 0 12px;font-size:20px;color:#0A1628;">New Website Enquiry Received</h1>
      <p style="margin:0 0 16px;font-size:14px;color:#475569;">Reference ID: <strong>${escapeHtml(input.enquiryId)}</strong></p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="border:1px solid #E2E8F0;border-radius:10px;font-size:14px;">
        <tr><td style="color:#64748B;width:130px;">From</td><td><strong>${escapeHtml(input.name)}</strong> (${escapeHtml(input.email)})</td></tr>
        ${input.phone ? `<tr><td style="color:#64748B;">Phone</td><td>${escapeHtml(input.phone)}</td></tr>` : ""}
        ${input.organization ? `<tr><td style="color:#64748B;">Organization</td><td>${escapeHtml(input.organization)}</td></tr>` : ""}
        <tr><td style="color:#64748B;">Category</td><td>${escapeHtml(input.enquiryType)}</td></tr>
        <tr><td style="color:#64748B;">Subject</td><td>${escapeHtml(input.subject)}</td></tr>
      </table>
      <div style="margin-top:16px;padding:16px;background:#FAFBFD;border:1px solid #E2E8F0;border-radius:10px;font-size:14px;line-height:1.65;white-space:pre-line;">
        ${escapeHtml(input.message)}
      </div>
    `
  );
  const text = `New USA Pharma Enquiry (${input.enquiryId})\nFrom: ${input.name} <${input.email}>\nType: ${input.enquiryType}\nSubject: ${input.subject}\n\n${input.message}`;
  return { subject, html, text };
}
