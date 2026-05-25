import dotenv from 'dotenv';

const ENV = process.env.ENV || __ENV.ENV || 'qa';

dotenv.config({
  path: `.env.${ENV}`
});

function requiredEnv(name) {
  const value = process.env[name] || __ENV[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

export const credentials = {
  clientId: requiredEnv('MILANA_CLIENT_ID'),
  clientSecret: requiredEnv('MILANA_CLIENT_SECRET'),
};

// K6-friendly config for URLs and credentials, scoped under K6-Performance
// Environment-aware credentials for Milana Data Export
/*const qaDefaults = {
  clientId: 'AF2E2A2E-564D-4798-8460-0E81F8BD76B1',
  clientSecret: 'Yyc/PpcfqiTYSKWDTUj4O4DA5BvGSqgN',
};
const stageDefaults = {
  clientId: '31DD03B9-1048-450E-A96F-DD244DE4113C',
  clientSecret: '6iWhy6r1v98oI0axyUqnud0ClIrWGBjT',
};
export const credentials = {
  // Env vars override defaults; otherwise choose based on __ENV.ENV
  clientId: __ENV.MILANA_CLIENT_ID || ((__ENV.ENV || 'qa').toLowerCase() === 'stage' ? stageDefaults.clientId : qaDefaults.clientId),
  clientSecret: __ENV.MILANA_CLIENT_SECRET || ((__ENV.ENV || 'qa').toLowerCase() === 'stage' ? stageDefaults.clientSecret : qaDefaults.clientSecret),
};
*/

// Environment-aware base URLs: choose stage or qa by __ENV.ENV, allow explicit overrides
const ENV = (__ENV.ENV || 'qa').toLowerCase();
const isStage = ENV === 'stage';
const isProd = ENV === 'prod' || ENV === 'production';
export const url = {
  MilanaDataExport_baseURL:
    __ENV.MILANA_API_BASE ||
    (isProd
      ? 'https://milana.stridyn.aderant.com/milana-dataexport-api/api/'
      : isStage
        ? 'https://milanadataexport.api.stage.alncorp.com/api/'
        : 'https://api.qa.stridyn.aderant.com/milana-dataexport-api/api/'),
  AutoDocket_baseURL:
    __ENV.AUTODOCKET_API_BASE ||
    (isProd
      ? 'https://milana.stridyn.aderant.com/milana-autodocket-readapi/api/'
      : isStage
        ? 'https://autodocketread.api.stage.alncorp.com/api/'
        : 'https://api.qa.stridyn.aderant.com/milana-autodocket-readapi/api/'),
  Admin_baseURL:
    __ENV.ADMIN_API_BASE ||
    (isProd
      ? 'https://milana.stridyn.aderant.com/milana-admin-api/api/'
      : isStage
        ? 'https://api.stage.stridyn.aderant.com/milana-admin-api/api/'
        : 'https://api.qa.stridyn.aderant.com/milana-admin-api/api/'),
  CaseManagement_baseURL:
    __ENV.CASE_MGMT_API_BASE ||
    (isProd
      ? 'https://api.stridyn.aderant.com/milana-casemanagement-writeapi/api/'
      : isStage
        ? 'https://api.stage.stridyn.aderant.com/milana-casemanagement-writeapi/api/'
        : 'https://api.qa.stridyn.aderant.com/milana-casemanagement-writeapi/api/'),
};

export const stageurls = {
  MilanaDataExport_baseURL: __ENV.STAGE_MILANA_API_BASE || 'https://milanadataexport.api.qa.alncorp.com/api/',
  AutoDocket_baseURL: __ENV.STAGE_AUTODOCKET_API_BASE || 'https://api.stage.stridyn.aderant.com/milana-autodocket-readapi/api/',
};

export const endpoints = {
  MilanaDataExport_Judge: 'Cases/Judge',
  // GetCases endpoint with paging query parameters
  MilanaDataExport_GetCases: 'Cases?pageSize=1&pageNumber=4',
  AutoDocket_Accounts: 'Account/autodocket-accounts?isDeleted=false',
  // AutoDocket account setting endpoint; ACCOUNT_ID can be overridden via env
  AutoDocket_AccountSetting: `Account/autodocket-account-setting?accountid=${__ENV.ACCOUNT_ID || '284'}`,
  // AutoDocket accounts identity endpoint; EMAIL can be overridden via env
  AutoDocket_AccountsIdentity: `Account/autodocket-accounts-identity?email=${__ENV.IDENTITY_EMAIL || 'ppalle@alncorp.net'}`,
  // AutoDocket attorney email domains endpoint
  AutoDocket_AttorneyEmailDomains: 'AttorneyEmailDomains/attorney-Email-Domains',
  // AutoDocket email details endpoint; EMAIL_ID can be overridden via env
  AutoDocket_EmailDetails: `email-content/email-details/${__ENV.EMAIL_ID || '185216'}`,
  // AutoDocket email body endpoint; EMAIL_ID can be overridden via env
  AutoDocket_EmailBody: `email-content/email-body/${__ENV.EMAIL_ID || '185322'}`,
  // New endpoint: Email Attachments by ID
  AutoDocket_EmailAttachments: `email-content/email-attachments/${__ENV.EMAIL_ID || '185322'}`,
  // New endpoint: Email Activities by ID
  AutoDocket_EmailActivities: `email-content/email-activities/${__ENV.EMAIL_ID || '185322'}`,
  // New endpoint: AutoDocket Case Mapping by Email ID
  AutoDocket_AutoDocketCaseMapping: `email-content/auto-docket-case-mapping/${__ENV.EMAIL_ID || '185322'}`,
  // Case Management: Save Client
  SaveClient: 'Client/SaveClient',
  // Case Management: Save Matter
  SaveMatter: 'Matter/SaveMatter',
  // Case Management: Case Information
  CaseInformation: 'Case/CaseInformation',
  // Case Management: Docket Save Docket Information
  Docket_SaveDocketInformation: 'Docket/SaveDocketInformation',
  // Case Management: Docket Save Events (bulk)
  CaseInformation_Docket_SaveEvent: 'Docket/SaveEvents',
};
