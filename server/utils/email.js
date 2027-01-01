import {
  createCheckinToken,
  createPassPageToken,
  generatePassPngBuffer,
  getMemberCode,
} from './checkinToken.js';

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

  const addRecipient = (person, role, memberIndex) => {
    const email = typeof person?.email === 'string' ? person.email.trim().toLowerCase() : '';
    if (!email || seen.has(email)) return;
    seen.add(email);
    recipients.push({
      email,
      name: typeof person?.name === 'string' && person.name.trim() ? person.name.trim() : 'Participant',
      role,
      memberIndex,
    });
  };

  addRecipient(registration.teamLead, 'Team Lead', 0);
  if (Array.isArray(registration.teammates)) {
    registration.teammates.forEach((member, idx) => {
      addRecipient(member, `Member ${idx + 2}`, idx + 1);
    });
  }

  return recipients;
};

const buildRosterData = (registration) => {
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
    .map((row, idx) => {
      const borderStyle = idx === rosterRows.length - 1 ? '' : 'border-bottom:1px solid #e2e8f0;';
      return `
        <tr>
          <td width="42%" style="padding:12px 14px;${borderStyle}font-weight:600;font-size:14px;color:#0b2253;word-break:break-word;">${escapeHtml(row.name)}</td>
          <td width="26%" style="padding:12px 10px;${borderStyle}color:#475569;font-size:13px;">${escapeHtml(row.role)}</td>
          <td width="32%" style="padding:12px 14px;${borderStyle}color:#475569;font-size:13px;word-break:break-word;">${escapeHtml(row.college)}</td>
        </tr>`;
    })
    .join('');

  const rosterText = rosterRows
    .map((r) => `- ${r.name} (${r.role}, ${r.college})`)
    .join('\n');

  return { rosterHtml, rosterText };
};

const renderEmailShell = ({
  headerSubtitle,
  recipientName,
  introHtml,
  teamId = '',
  teamName,
  utr,
  amountLabel,
  amount,
  totalMembers,
  timeLabel,
  timeValue,
  badgeStyle,
  badgeLabel,
  rosterHtml,
  whatsappUrl = '',
  passBlockHtml = '',
  footerNoteHtml,
}) => {
  const safeWhatsappUrl =
    whatsappUrl && /^https?:\/\//i.test(whatsappUrl) ? escapeHtml(whatsappUrl) : '';
  const whatsappBlockHtml = safeWhatsappUrl
    ? `
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin-top:22px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
                  <tr>
                    <td style="padding:16px 18px;text-align:center;">
                      <p style="margin:0 0 10px;font-size:13px;line-height:1.5;color:#166534;font-weight:600;">
                        Join the official WhatsApp group for stall numbers, reporting schedule &amp; live updates:
                      </p>
                      <a href="${safeWhatsappUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;border-radius:10px;background:#16a34a;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">
                        Join WhatsApp Group &#8594;
                      </a>
                    </td>
                  </tr>
                </table>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <style>
      @media only screen and (max-width: 600px) {
        .outer-pad { padding: 8px 4px !important; }
        .card-shell { width: 100% !important; max-width: 100% !important; border-radius: 12px !important; }
        .header-pad { padding: 24px 16px !important; }
        .card-body { padding: 22px 14px !important; }
        .detail-cell { padding: 13px 14px !important; font-size: 13px !important; }
        .detail-val { padding: 13px 14px !important; font-size: 14px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;width:100%;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;-webkit-text-size-adjust:100%;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#f8fafc;">
      <tr>
        <td align="center" class="outer-pad" style="padding:16px 8px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="card-shell" style="width:100%;max-width:640px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;border-collapse:separate;border-spacing:0;">
            <tr>
              <td class="header-pad" style="background:#0b2253;padding:28px 20px;text-align:center;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#fbbf24;">Raghu Engineering College • SCOPE IoT</p>
                <h1 style="margin:0;font-size:24px;line-height:1.25;color:#ffffff;">MEGA PROJECT EXPO 2.0</h1>
                <p style="margin:8px 0 0;font-size:13px;color:#cbd5e1;">${headerSubtitle}</p>
              </td>
            </tr>
            <tr>
              <td class="card-body" style="padding:26px 20px;">
                <p style="margin:0 0 12px;font-size:16px;color:#0f172a;">Hi <strong>${recipientName}</strong>,</p>
                <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#334155;">${introHtml}</p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;margin-bottom:24px;border-collapse:separate;border-spacing:0;overflow:hidden;">
                  ${teamId ? `<tr>
                    <td class="detail-cell" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Team ID</td>
                    <td class="detail-val" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:15px;font-weight:800;color:#0b2253;font-family:monospace;letter-spacing:0.6px;text-align:right;">${teamId}</td>
                  </tr>` : ''}
                  <tr>
                    <td class="detail-cell" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">Team Name</td>
                    <td class="detail-val" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;text-align:right;word-break:break-word;">${teamName}</td>
                  </tr>
                  <tr>
                    <td class="detail-cell" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">UTR Number</td>
                    <td class="detail-val" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;font-family:monospace;text-align:right;">${utr}</td>
                  </tr>
                  <tr>
                    <td class="detail-cell" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">${amountLabel}</td>
                    <td class="detail-val" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#0b2253;text-align:right;">&#8377;${amount} (${totalMembers} member${Number(totalMembers) === 1 ? '' : 's'})</td>
                  </tr>
                  <tr>
                    <td class="detail-cell" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">${timeLabel}</td>
                    <td class="detail-val" style="padding:13px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;text-align:right;">${timeValue}</td>
                  </tr>
                  <tr>
                    <td class="detail-cell" style="padding:14px 16px;font-size:13px;color:#64748b;">Payment Status</td>
                    <td class="detail-val" style="padding:14px 16px;text-align:right;">
                      <span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;${badgeStyle}">${badgeLabel}</span>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#64748b;">Team Roster</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;border-collapse:separate;border-spacing:0;table-layout:fixed;">
                  <tr style="background:#f1f5f9;">
                    <th width="42%" align="left" style="padding:11px 14px;border-bottom:1px solid #e2e8f0;font-size:11px;letter-spacing:0.5px;text-transform:uppercase;color:#64748b;">Name</th>
                    <th width="26%" align="left" style="padding:11px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;letter-spacing:0.5px;text-transform:uppercase;color:#64748b;">Role</th>
                    <th width="32%" align="left" style="padding:11px 14px;border-bottom:1px solid #e2e8f0;font-size:11px;letter-spacing:0.5px;text-transform:uppercase;color:#64748b;">College</th>
                  </tr>
                  ${rosterHtml}
                </table>
                ${passBlockHtml}
                ${whatsappBlockHtml}

                <p style="margin:22px 0 0;font-size:13px;line-height:1.65;color:#475569;">${footerNoteHtml}</p>
              </td>
            </tr>
            <tr>
              <td style="background:#f1f5f9;padding:16px 20px;text-align:center;font-size:12px;color:#64748b;">
                Raghu Engineering College • Mega Project Expo 2.0
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

const buildEmailContent = (registration, recipient) => {
  const teamId = escapeHtml(registration.teamId || '');
  const teamName = escapeHtml(registration.teamName);
  const recipientName = escapeHtml(recipient.name);
  const utr = escapeHtml(registration.transactionId);
  const amount = escapeHtml(registration.amountPaid);
  const totalMembers = escapeHtml(registration.totalMembers);
  const submittedAt = escapeHtml(formatIST(registration.createdAt));
  const contactEmailRaw = process.env.CONTACT_EMAIL || 'akhilcharankumarpujari@gmail.com';
  const contactEmail = escapeHtml(contactEmailRaw);
  const whatsappUrl = (process.env.WHATSAPP_GROUP_URL || '').trim();
  const { rosterHtml, rosterText } = buildRosterData(registration);

  const subjectSuffix = registration.teamId ? ` (${registration.teamId})` : '';
  const subject = `Registration Confirmed – Mega Project Expo 2.0 | Team ${registration.teamName}${subjectSuffix}`;

  const htmlContent = renderEmailShell({
    headerSubtitle: '23rd February 2027 • Registration Received',
    recipientName,
    introHtml: `You have successfully registered for <strong>Mega Project Expo 2.0</strong> as part of team <strong>${teamName}</strong>. Our organizing team is now verifying your payment screenshot and UTR number.`,
    teamId,
    teamName,
    utr,
    amountLabel: 'Amount Paid',
    amount,
    totalMembers,
    timeLabel: 'Submitted At (IST)',
    timeValue: submittedAt,
    badgeStyle: 'background:#fef3c7;color:#92400e;',
    badgeLabel: 'Pending Verification',
    rosterHtml,
    whatsappUrl,
    footerNoteHtml: `Please save your <strong>UTR number (${utr})</strong> for reference. If you have any questions, contact us at <a href="mailto:${contactEmail}" style="color:#0b2253;font-weight:600;">${contactEmail}</a>.`,
  });

  const textContent = [
    `Hi ${recipient.name},`,
    '',
    `You have successfully registered for Mega Project Expo 2.0 as part of team "${registration.teamName}".`,
    'Our organizing team is now verifying your payment screenshot and UTR number.',
    '',
    ...(registration.teamId ? [`Team ID: ${registration.teamId}`] : []),
    `Team Name: ${registration.teamName}`,
    `UTR Number: ${registration.transactionId}`,
    `Amount Paid: INR ${registration.amountPaid} (${registration.totalMembers} member(s))`,
    `Submitted At (IST): ${formatIST(registration.createdAt)}`,
    'Payment Status: Pending Verification',
    'Event Date: 23rd February 2027',
    '',
    'Team Roster:',
    rosterText,
    ...(whatsappUrl ? ['', `Join Official WhatsApp Group: ${whatsappUrl}`] : []),
    '',
    `Please keep your UTR number (${registration.transactionId}) for reference.`,
    `Questions? Contact ${contactEmailRaw}`,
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
      const { subject, htmlContent, textContent, attachments } = await buildContent(
        registration,
        recipient
      );

      const payload = {
        sender: { name: senderName, email: senderEmail },
        to: [{ email: recipient.email, name: recipient.name }],
        subject,
        htmlContent,
        textContent,
      };
      if (Array.isArray(attachments) && attachments.length > 0) {
        payload.attachment = attachments;
      }

      const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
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

const buildStatusEmailContent = async (registration, recipient, paymentStatus) => {
  const isVerified = paymentStatus === 'Verified';
  const teamId = escapeHtml(registration.teamId || '');
  const teamName = escapeHtml(registration.teamName);
  const recipientName = escapeHtml(recipient.name);
  const utr = escapeHtml(registration.transactionId);
  const amount = escapeHtml(registration.amountPaid);
  const totalMembers = escapeHtml(registration.totalMembers);
  const updatedAt = escapeHtml(formatIST(Date.now()));
  const contactEmailRaw = process.env.CONTACT_EMAIL || 'akhilcharankumarpujari@gmail.com';
  const contactEmail = escapeHtml(contactEmailRaw);
  const { rosterHtml, rosterText } = buildRosterData(registration);

  const subjectSuffix = registration.teamId ? ` (${registration.teamId})` : '';
  const subject = isVerified
    ? `Payment Verified – Entry Pass Included | Team ${registration.teamName}${subjectSuffix}`
    : `Payment Verification Issue – Mega Project Expo 2.0 | Team ${registration.teamName}${subjectSuffix}`;

  const badgeLabel = isVerified ? 'Payment Verified' : 'Payment Rejected';
  const whatsappUrl = isVerified ? (process.env.WHATSAPP_GROUP_URL || '').trim() : '';

  // Generate individual member QR entry pass strictly after verification
  let passBlockHtml = '';
  let passTextLine = '';
  const attachments = [];
  if (isVerified && registration.teamId && registration._id) {
    const memberIndex = Number.isInteger(recipient.memberIndex) ? recipient.memberIndex : 0;
    const memberCode = getMemberCode(registration.teamId, memberIndex);
    const checkinToken = createCheckinToken(registration.teamId, memberIndex);
    const passPageToken = createPassPageToken(registration._id, memberIndex);

    if (checkinToken && passPageToken) {
      const apiBase = (
        process.env.API_PUBLIC_URL || 'https://projectexpo-api.vercel.app'
      ).replace(/\/$/, '');
      const clientBase = (process.env.CLIENT_URL || 'https://megaprojectexpo.vercel.app')
        .split(',')[0]
        .trim()
        .replace(/\/$/, '');
      const passImgUrl = `${apiBase}/api/pass/${encodeURIComponent(passPageToken)}.png`;
      const passPageUrl = `${clientBase}/pass?token=${encodeURIComponent(passPageToken)}`;

      try {
        const pngBuffer = await generatePassPngBuffer(checkinToken);
        if (pngBuffer) {
          attachments.push({
            name: `${memberCode}-entry-pass.png`,
            content: pngBuffer.toString('base64'),
          });
        }
      } catch (qrErr) {
        console.error('QR PNG generation error for email:', qrErr.message);
      }

      passBlockHtml = `
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin-top:22px;background:#ffffff;border:2px solid #0b2253;border-radius:14px;overflow:hidden;">
                  <tr>
                    <td style="background:#0b2253;padding:12px 16px;text-align:center;">
                      <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#fbbf24;">Your Personal Entry QR Pass</p>
                      <p style="margin:4px 0 0;font-size:17px;font-weight:800;font-family:monospace;letter-spacing:0.8px;color:#ffffff;">${escapeHtml(memberCode)}</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:18px 16px;text-align:center;">
                      <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#334155;">
                        Show this QR at the registration desk on <strong>23rd February 2027</strong>. Each teammate has their own unique pass.
                      </p>
                      <img src="${escapeHtml(passImgUrl)}" width="210" height="210" alt="Entry QR Pass ${escapeHtml(memberCode)}" style="display:block;margin:0 auto;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;" />
                      <p style="margin:12px 0 0;">
                        <a href="${escapeHtml(passPageUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 22px;border-radius:10px;background:#0b2253;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">
                          Open Digital Entry Pass &#8594;
                        </a>
                      </p>
                      <p style="margin:10px 0 0;font-size:11px;color:#64748b;">
                        A copy of your QR PNG is also attached to this email so it works offline at the venue.
                      </p>
                    </td>
                  </tr>
                </table>`;

      passTextLine = `\nYour Personal Entry Pass Code: ${memberCode}\nOpen Digital Entry Pass: ${passPageUrl}\n(Your QR code PNG is also attached for offline venue check-in.)\n`;
    }
  }

  const htmlContent = renderEmailShell({
    headerSubtitle: isVerified
      ? '23rd February 2027 • Seat Confirmed'
      : '23rd February 2027 • Action Required',
    recipientName,
    introHtml: isVerified
      ? `Great news! The payment for team <strong>${teamName}</strong> has been <strong>verified</strong>. Your team's spot for <strong>Mega Project Expo 2.0</strong> on <strong>23rd February 2027</strong> is now confirmed.`
      : `We could not verify the payment screenshot / UTR submitted for team <strong>${teamName}</strong>, so your registration status has been marked as <strong>Rejected</strong>.`,
    teamId,
    teamName,
    utr,
    amountLabel: 'Amount',
    amount,
    totalMembers,
    timeLabel: 'Updated At (IST)',
    timeValue: updatedAt,
    badgeStyle: isVerified
      ? 'background:#dcfce7;color:#166534;'
      : 'background:#fee2e2;color:#991b1b;',
    badgeLabel,
    rosterHtml,
    passBlockHtml,
    whatsappUrl,
    footerNoteHtml: isVerified
      ? `Please keep this email and your <strong>UTR number (${utr})</strong> handy for event-day check-in. Questions? Contact us at <a href="mailto:${contactEmail}" style="color:#0b2253;font-weight:600;">${contactEmail}</a>.`
      : `Please <strong>do not pay again before checking with us</strong>. Reply or email <a href="mailto:${contactEmail}" style="color:#0b2253;font-weight:600;">${contactEmail}</a> with your team name (<strong>${teamName}</strong>), UTR (<strong>${utr}</strong>), and payment proof so we can resolve this quickly.`,
  });

  const textContent = [
    `Hi ${recipient.name},`,
    '',
    isVerified
      ? `Great news! The payment for team "${registration.teamName}" has been VERIFIED. Your spot for Mega Project Expo 2.0 on 23rd February 2027 is confirmed.`
      : `We could not verify the payment screenshot / UTR submitted for team "${registration.teamName}". Your status has been marked as REJECTED.`,
    '',
    ...(registration.teamId ? [`Team ID: ${registration.teamId}`] : []),
    `Team Name: ${registration.teamName}`,
    `UTR Number: ${registration.transactionId}`,
    `Amount: INR ${registration.amountPaid} (${registration.totalMembers} member(s))`,
    `Updated At (IST): ${formatIST(Date.now())}`,
    `Payment Status: ${badgeLabel}`,
    'Event Date: 23rd February 2027',
    '',
    'Team Roster:',
    rosterText,
    ...(passTextLine ? [passTextLine] : []),
    ...(whatsappUrl ? ['', `Join Official WhatsApp Group: ${whatsappUrl}`] : []),
    '',
    isVerified
      ? `Please keep this email and your UTR number (${registration.transactionId}) for check-in. Questions? Contact ${contactEmailRaw}`
      : `Please do not pay again before checking with us. Email ${contactEmailRaw} with your team name, UTR (${registration.transactionId}), and payment proof to resolve this.`,
  ].join('\n');

  return { subject, htmlContent, textContent, attachments };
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
