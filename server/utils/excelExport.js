import ExcelJS from 'exceljs';

const formatIST = (dateValue) => {
  if (!dateValue) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateValue));
};

const STATUS_STYLES = {
  Pending: { argb: 'FFFEF3C7', font: 'FF92400E' },
  Verified: { argb: 'FFDCFCE7', font: 'FF166534' },
  Rejected: { argb: 'FFFEE2E2', font: 'FF991B1B' },
};

export const buildRegistrationsWorkbook = async (registrations) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Raghu Engineering College - Mega Project Expo 2.0';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Registrations', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const columns = [
    { header: 'S.No', key: 'sno', width: 7 },
    { header: 'Team ID', key: 'teamId', width: 14 },
    { header: 'Team Name', key: 'teamName', width: 24 },
    { header: 'Total Members', key: 'totalMembers', width: 14 },
    { header: 'Checked In', key: 'checkedInSummary', width: 13 },
    { header: 'Checked-In Codes', key: 'checkedInCodes', width: 28 },
    { header: 'Status', key: 'paymentStatus', width: 13 },
    { header: 'Amount (INR)', key: 'amountPaid', width: 14 },
    { header: 'UTR Number', key: 'transactionId', width: 18 },
    { header: 'Submitted At (IST)', key: 'submittedAt', width: 22 },
    { header: 'Lead Name', key: 'leadName', width: 22 },
    { header: 'Lead Roll No', key: 'leadRollNo', width: 16 },
    { header: 'Lead Email', key: 'leadEmail', width: 28 },
    { header: 'Lead Phone', key: 'leadPhone', width: 15 },
    { header: 'Lead Year', key: 'leadYear', width: 12 },
    { header: 'Lead College', key: 'leadCollege', width: 28 },
    { header: 'Member 2 Name', key: 'm2Name', width: 20 },
    { header: 'Member 2 Phone', key: 'm2Phone', width: 14 },
    { header: 'Member 2 Email', key: 'm2Email', width: 26 },
    { header: 'Member 2 Year', key: 'm2Year', width: 12 },
    { header: 'Member 2 College', key: 'm2College', width: 26 },
    { header: 'Member 3 Name', key: 'm3Name', width: 20 },
    { header: 'Member 3 Phone', key: 'm3Phone', width: 14 },
    { header: 'Member 3 Email', key: 'm3Email', width: 26 },
    { header: 'Member 3 Year', key: 'm3Year', width: 12 },
    { header: 'Member 3 College', key: 'm3College', width: 26 },
    { header: 'Member 4 Name', key: 'm4Name', width: 20 },
    { header: 'Member 4 Phone', key: 'm4Phone', width: 14 },
    { header: 'Member 4 Email', key: 'm4Email', width: 26 },
    { header: 'Member 4 Year', key: 'm4Year', width: 12 },
    { header: 'Member 4 College', key: 'm4College', width: 26 },
    { header: 'Payment Screenshot', key: 'screenshotUrl', width: 26 },
  ];

  sheet.columns = columns;

  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B2253' },
    };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 11 };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF0B2253' } },
      bottom: { style: 'thin', color: { argb: 'FFF59E0B' } },
      left: { style: 'thin', color: { argb: 'FF1E3A8A' } },
      right: { style: 'thin', color: { argb: 'FF1E3A8A' } },
    };
  });

  registrations.forEach((reg, idx) => {
    const m2 = reg.teammates?.[0] || {};
    const m3 = reg.teammates?.[1] || {};
    const m4 = reg.teammates?.[2] || {};

    const checkIns = Array.isArray(reg.checkIns) ? reg.checkIns : [];
    const checkedInCodes = checkIns
      .sort((a, b) => a.memberIndex - b.memberIndex)
      .map((c) => `${c.memberCode} (${formatIST(c.checkedInAt)})`)
      .join(', ');

    const row = sheet.addRow({
      sno: idx + 1,
      teamId: reg.teamId || '—',
      teamName: reg.teamName,
      totalMembers: reg.totalMembers,
      checkedInSummary: `${checkIns.length} / ${reg.totalMembers}`,
      checkedInCodes: checkedInCodes || '—',
      paymentStatus: reg.paymentStatus,
      amountPaid: reg.amountPaid,
      transactionId: reg.transactionId,
      submittedAt: formatIST(reg.createdAt),
      leadName: reg.teamLead?.name || '',
      leadRollNo: reg.teamLead?.rollNo || '',
      leadEmail: reg.teamLead?.email || '',
      leadPhone: reg.teamLead?.phone || '',
      leadYear: reg.teamLead?.year || '',
      leadCollege: reg.teamLead?.collegeName || '',
      m2Name: m2.name || '',
      m2Phone: m2.phone || '',
      m2Email: m2.email || '',
      m2Year: m2.year || '',
      m2College: m2.collegeName || '',
      m3Name: m3.name || '',
      m3Phone: m3.phone || '',
      m3Email: m3.email || '',
      m3Year: m3.year || '',
      m3College: m3.collegeName || '',
      m4Name: m4.name || '',
      m4Phone: m4.phone || '',
      m4Email: m4.email || '',
      m4Year: m4.year || '',
      m4College: m4.collegeName || '',
      screenshotUrl:
        reg.screenshotUrl && /^https?:\/\//i.test(reg.screenshotUrl)
          ? { text: 'View Screenshot', hyperlink: reg.screenshotUrl }
          : reg.screenshotContentType
            ? 'Uploaded (View in Admin)'
            : '',
    });

    row.height = 22;
    row.eachCell((cell, colNumber) => {
      cell.alignment = { vertical: 'middle', horizontal: colNumber <= 7 ? 'center' : 'left' };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        };
      }
    });

    const utrCell = row.getCell('transactionId');
    utrCell.numFmt = '@';

    const statusCell = row.getCell('paymentStatus');
    const style = STATUS_STYLES[reg.paymentStatus] || STATUS_STYLES.Pending;
    statusCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: style.argb },
    };
    statusCell.font = { bold: true, color: { argb: style.font } };

    if (reg.screenshotUrl) {
      const linkCell = row.getCell('screenshotUrl');
      linkCell.font = { color: { argb: 'FF1D4ED8' }, underline: true };
    }
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  // Summary worksheet
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 20 },
  ];

  const totalTeams = registrations.length;
  const totalParticipants = registrations.reduce((sum, r) => sum + (Number(r.totalMembers) || 0), 0);
  const pendingCount = registrations.filter((r) => r.paymentStatus === 'Pending').length;
  const verifiedCount = registrations.filter((r) => r.paymentStatus === 'Verified').length;
  const rejectedCount = registrations.filter((r) => r.paymentStatus === 'Rejected').length;
  const verifiedAmount = registrations
    .filter((r) => r.paymentStatus === 'Verified')
    .reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);

  const summaryHeader = summarySheet.getRow(1);
  summaryHeader.height = 26;
  summaryHeader.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2253' } };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });

  summarySheet.addRows([
    { metric: 'Event', value: 'MEGA PROJECT EXPO 2.0' },
    { metric: 'Exported At (IST)', value: formatIST(new Date()) },
    { metric: 'Total Teams', value: totalTeams },
    { metric: 'Total Participants', value: totalParticipants },
    { metric: 'Pending Verification', value: pendingCount },
    { metric: 'Verified Teams', value: verifiedCount },
    { metric: 'Rejected Teams', value: rejectedCount },
    { metric: 'Verified Amount Collected (INR)', value: verifiedAmount },
  ]);

  return workbook;
};
