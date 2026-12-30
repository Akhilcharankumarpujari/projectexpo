const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatIST = (dateValue) => {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(dateValue || Date.now()));
  } catch {
    return new Date().toISOString();
  }
};

export const collectTeamRecipients = (registration) => {
  const seen = new Set();
  const recipients = [];

  const addRecipient = (person, role) => {
    const email = typeof person?.email === 'string' ? person.email.trim().toLowerCase() : '';
    if (!email || seen.has(email)) return;
    seen.add(email);
    recipients.push({
      email,
      name: typeof person?.name === 'string' && person.name.trim() ? person.name.trim() : 'Participant',
      role,
    });
  };

  addRecipient(registration.teamLead, 'Team Lead');
  if (Array.isArray(registration.teammates)) {
    registration.teammates.forEach((member, idx) => {
      addRecipient(member, `Member ${idx + 2}`);
    });
  }

  return recipients;
};

const buildEmailContent = (registration, recipient) => {
  const teamName = escapeHtml(registration.teamName);
  const recipientName = escapeHtml(recipient.name);
  const utr = escapeHtml(registration.transactionId);
  const amount = escapeHtml(registration.amountPaid);
  const totalMembers = escapeHtml(registration.totalMembers);
  const submittedAt = escapeHtml(formatIST(registration.createdAt));
  const contactEmail = escapeHtml(process.env.CONTACT_EMAIL || 'akhilcharankumarpujari@gmail.com');

  const rosterRows = [
    {
      name: registration.teamLead?.name || '—',
      role: 'Team Lead',
      college: registration.teamLead?.collegeName || '—',
    },
    ...(Array.isArray(registration.teammates)
      ? registration.teammates.map((m, i) => ({
          name: m?.name || '—',
          role: `Member ${i + 2}`,
          college: m?.collegeName || '—',
        }))
      : []),
  ];

  const rosterHtml = rosterRows
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0b2253;">${escapeHtml(row.name)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">${escapeHtml(row.role)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">${escapeHtml(row.college)}</td>
        </tr>`
    )
    .join('');

  const rosterText = rosterRows
    .map((r) => `- ${r.name} (${r.role}, ${r.college})`)
    .join('\n');

  const subject = `Registration Confirmed – Mega Project Expo 2.0 | Team ${registration.teamName}`;

  const htmlContent = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;background:#f8fafc;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b2253;padding:28px 24px;text-align:center;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#fbbf24;">Raghu Engineering College • SCOPE IoT</p>
                <h1 style="margin:0;font-size:24px;line-height:1.2;color:#ffffff;">MEGA PROJECT EXPO 2.0</h1>
                <p style="margin:8px 0 0;font-size:13px;color:#cbd5e1;">23rd February 2027 • Registration Received</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;">
                <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${recipientName}</strong>,</p>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">
                  You have successfully registered for <strong>Mega Project Expo 2.0</strong> as part of team <strong>${teamName}</strong>. Our organizing team is now verifying your payment screenshot and UTR number.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Team Name</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;text-align:right;">${teamName}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">UTR Number</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;font-family:monospace;text-align:right;">${utr}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Amount Paid</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;text-align:right;">&#8377;${amount} (${totalMembers} member${Number(registration.totalMembers) === 1 ? '' : 's'})</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Submitted At (IST)</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;text-align:right;">${submittedAt}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#64748b;">Payment Status</td>
                    <td style="padding:12px 16px;text-align:right;">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;">Pending Verification</span>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#64748b;">Team Roster</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;border-collapse:separate;">
                  <tr style="background:#f1f5f9;">
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;color:#64748b;">Name</th>
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;color:#64748b;">Role</th>
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;color:#64748b;">College</th>
                  </tr>
                  ${rosterHtml}
                </table>

                <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#475569;">
                  Please save your <strong>UTR number (${utr})</strong> for reference. If you have any questions, contact us at <a href="mailto:${contactEmail}" style="color:#0b2253;font-weight:600;">${contactEmail}</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#f1f5f9;padding:16px 24px;text-align:center;font-size:12px;color:#64748b;">
                Raghu Engineering College • Mega Project Expo 2.0
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textContent = [
    `Hi ${recipient.name},`,
    '',
    `You have successfully registered for Mega Project Expo 2.0 as part of team "${registration.teamName}".`,
    'Our organizing team is now verifying your payment screenshot and UTR number.',
    '',
    `Team Name: ${registration.teamName}`,
    `UTR Number: ${registration.transactionId}`,
    `Amount Paid: INR ${registration.amountPaid} (${registration.totalMembers} member(s))`,
    `Submitted At (IST): ${formatIST(registration.createdAt)}`,
    'Payment Status: Pending Verification',
    'Event Date: 23rd February 2027',
    '',
    'Team Roster:',
    rosterText,
    '',
    `Please keep your UTR number (${registration.transactionId}) for reference.`,
    `Questions? Contact ${process.env.CONTACT_EMAIL || 'akhilcharankumarpujari@gmail.com'}`,
  ].join('\n');

  return { subject, htmlContent, textContent };
};

const dispatchTeamEmails = async (registration, buildContent, logLabel) => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.EMAIL_FROM?.trim();
  const senderName = process.env.EMAIL_FROM_NAME?.trim() || 'Mega Project Expo 2.0';

  if (!apiKey || !senderEmail) {
    console.warn(`Email skipped (${logLabel}): BREVO_API_KEY or EMAIL_FROM is not configured.`);
    return { skipped: true, sent: 0, failed: 0 };
  }

  const recipients = collectTeamRecipients(registration);
  if (recipients.length === 0) {
    return { skipped: false, sent: 0, failed: 0 };
  }

  const results = await Promise.allSettled(
    recipients.map(async (recipient) => {
      const { subject, htmlContent, textContent } = buildContent(registration, recipient);

      const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: recipient.email, name: recipient.name }],
          subject,
          htmlContent,
          textContent,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        throw new Error(`Brevo HTTP ${response.status}: ${errBody.slice(0, 200)}`);
      }
    })
  );

  let sent = 0;
  let failed = 0;
  results.forEach((result, idx) => {
    if (result.status === 'fulfilled') {
      sent += 1;
    } else {
      failed += 1;
      console.error(
        `${logLabel} email failed for ${recipients[idx].email}:`,
        result.reason?.message || result.reason
      );
    }
  });

  console.log(`${logLabel} emails for "${registration.teamName}": sent=${sent}, failed=${failed}`);
  return { skipped: false, sent, failed };
};

const buildStatusEmailContent = (registration, recipient, paymentStatus) => {
  const isVerified = paymentStatus === 'Verified';
  const teamName = escapeHtml(registration.teamName);
  const recipientName = escapeHtml(recipient.name);
  const utr = escapeHtml(registration.transactionId);
  const amount = escapeHtml(registration.amountPaid);
  const totalMembers = escapeHtml(registration.totalMembers);
  const updatedAt = escapeHtml(formatIST(Date.now()));
  const contactEmailRaw = process.env.CONTACT_EMAIL || 'akhilcharankumarpujari@gmail.com';
  const contactEmail = escapeHtml(contactEmailRaw);

  const rosterRows = [
    {
      name: registration.teamLead?.name || '—',
      role: 'Team Lead',
      college: registration.teamLead?.collegeName || '—',
    },
    ...(Array.isArray(registration.teammates)
      ? registration.teammates.map((m, i) => ({
          name: m?.name || '—',
          role: `Member ${i + 2}`,
          college: m?.collegeName || '—',
        }))
      : []),
  ];

  const rosterHtml = rosterRows
    .map(
      (row) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0b2253;">${escapeHtml(row.name)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">${escapeHtml(row.role)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">${escapeHtml(row.college)}</td>
        </tr>`
    )
    .join('');

  const rosterText = rosterRows
    .map((r) => `- ${r.name} (${r.role}, ${r.college})`)
    .join('\n');

  const subject = isVerified
    ? `Payment Verified – Mega Project Expo 2.0 | Team ${registration.teamName}`
    : `Payment Verification Issue – Mega Project Expo 2.0 | Team ${registration.teamName}`;

  const headerSubtitle = isVerified
    ? '23rd February 2027 • Seat Confirmed'
    : '23rd February 2027 • Action Required';

  const introText = isVerified
    ? `Great news! The payment for team <strong>${teamName}</strong> has been <strong>verified</strong>. Your team's spot for <strong>Mega Project Expo 2.0</strong> on <strong>23rd February 2027</strong> is now confirmed.`
    : `We could not verify the payment screenshot / UTR submitted for team <strong>${teamName}</strong>, so your registration status has been marked as <strong>Rejected</strong>.`;

  const badgeStyle = isVerified
    ? 'background:#dcfce7;color:#166534;'
    : 'background:#fee2e2;color:#991b1b;';

  const badgeLabel = isVerified ? 'Payment Verified' : 'Payment Rejected';

  const footerNote = isVerified
    ? `Please keep this email and your <strong>UTR number (${utr})</strong> handy for event-day check-in. Questions? Contact us at <a href="mailto:${contactEmail}" style="color:#0b2253;font-weight:600;">${contactEmail}</a>.`
    : `Please <strong>do not pay again before checking with us</strong>. Reply or email <a href="mailto:${contactEmail}" style="color:#0b2253;font-weight:600;">${contactEmail}</a> with your team name (<strong>${teamName}</strong>), UTR (<strong>${utr}</strong>), and payment proof so we can resolve this quickly.`;

  const htmlContent = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;background:#f8fafc;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background:#0b2253;padding:28px 24px;text-align:center;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#fbbf24;">Raghu Engineering College • SCOPE IoT</p>
                <h1 style="margin:0;font-size:24px;line-height:1.2;color:#ffffff;">MEGA PROJECT EXPO 2.0</h1>
                <p style="margin:8px 0 0;font-size:13px;color:#cbd5e1;">${headerSubtitle}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;">
                <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${recipientName}</strong>,</p>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#334155;">${introText}</p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Team Name</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;text-align:right;">${teamName}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">UTR Number</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;font-family:monospace;text-align:right;">${utr}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Amount</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;text-align:right;">&#8377;${amount} (${totalMembers} member${Number(registration.totalMembers) === 1 ? '' : 's'})</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Updated At (IST)</td>
                    <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;text-align:right;">${updatedAt}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#64748b;">Payment Status</td>
                    <td style="padding:12px 16px;text-align:right;">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;${badgeStyle}">${badgeLabel}</span>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#64748b;">Team Roster</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;border-collapse:separate;">
                  <tr style="background:#f1f5f9;">
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;color:#64748b;">Name</th>
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;color:#64748b;">Role</th>
                    <th align="left" style="padding:9px 12px;font-size:11px;text-transform:uppercase;color:#64748b;">College</th>
                  </tr>
                  ${rosterHtml}
                </table>

                <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#475569;">${footerNote}</p>
              </td>
            </tr>
            <tr>
              <td style="background:#f1f5f9;padding:16px 24px;text-align:center;font-size:12px;color:#64748b;">
                Raghu Engineering College • Mega Project Expo 2.0
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textContent = [
    `Hi ${recipient.name},`,
    '',
    isVerified
      ? `Great news! The payment for team "${registration.teamName}" has been VERIFIED. Your spot for Mega Project Expo 2.0 on 23rd February 2027 is confirmed.`
      : `We could not verify the payment screenshot / UTR submitted for team "${registration.teamName}". Your status has been marked as REJECTED.`,
    '',
    `Team Name: ${registration.teamName}`,
    `UTR Number: ${registration.transactionId}`,
    `Amount: INR ${registration.amountPaid} (${registration.totalMembers} member(s))`,
    `Updated At (IST): ${formatIST(Date.now())}`,
    `Payment Status: ${badgeLabel}`,
    'Event Date: 23rd February 2027',
    '',
    'Team Roster:',
    rosterText,
    '',
    isVerified
      ? `Please keep this email and your UTR number (${registration.transactionId}) for check-in. Questions? Contact ${contactEmailRaw}`
      : `Please do not pay again before checking with us. Email ${contactEmailRaw} with your team name, UTR (${registration.transactionId}), and payment proof to resolve this.`,
  ].join('\n');

  return { subject, htmlContent, textContent };
};

export const sendRegistrationEmails = async (registration) =>
  dispatchTeamEmails(registration, buildEmailContent, 'Registration');

export const sendStatusUpdateEmails = async (registration, paymentStatus) => {
  if (paymentStatus !== 'Verified' && paymentStatus !== 'Rejected') {
    return { skipped: true, sent: 0, failed: 0 };
  }
  return dispatchTeamEmails(
    registration,
    (reg, recipient) => buildStatusEmailContent(reg, recipient, paymentStatus),
    `Status (${paymentStatus})`
  );
};
