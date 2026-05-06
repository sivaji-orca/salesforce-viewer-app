/// <reference types="vite/client" />

// ── Session ───────────────────────────────────────────────────────────────────

export interface SFSessionInfo {
  instanceUrl:  string
  orgId:        string
  username:     string
  displayName:  string
  orgType:      string
}

// ── Org ───────────────────────────────────────────────────────────────────────

export interface SFLimit {
  Max:       number
  Remaining: number
}

export interface SFLimits { [key: string]: SFLimit }

export interface SFUser {
  Id:            string
  Name:          string
  Username:      string
  IsActive:      boolean
  LastLoginDate: string | null
}

// ── sObjects ──────────────────────────────────────────────────────────────────

export interface SFSObjectRef {
  name:         string
  label:        string
  custom:       boolean
  queryable:    boolean
  createable:   boolean
  updateable:   boolean
  deletable:    boolean
  keyPrefix:    string | null
  labelPlural:  string
}

export interface SFPicklistValue { value: string; label: string; defaultValue: boolean; active: boolean }

export interface SFField {
  name:            string
  label:           string
  type:            string
  length:          number
  nillable:        boolean
  unique:          boolean
  custom:          boolean
  defaultValue:    unknown
  picklistValues:  SFPicklistValue[]
  referenceTo:     string[]
  relationshipName:string | null
  externalId:      boolean
}

export interface SFChildRelationship {
  childSObject:      string
  field:             string
  relationshipName:  string | null
  cascadeDelete:     boolean
}

export interface SFDescribeResult {
  name:               string
  label:              string
  custom:             boolean
  fields:             SFField[]
  childRelationships: SFChildRelationship[]
  recordTypeInfos:    { name: string; defaultRecordTypeMapping: boolean }[]
}

// ── Metadata ──────────────────────────────────────────────────────────────────

export interface SFApexClass {
  Id:              string
  Name:            string
  Status:          string
  LastModifiedDate:string
  LastModifiedBy:  { Name: string } | null
}

export interface SFApexTrigger {
  Id:              string
  Name:            string
  TableEnumOrId:   string
  Status:          string
  LastModifiedDate:string
  LastModifiedBy:  { Name: string } | null
}

export interface SFFlow {
  Id:              string
  DeveloperName:   string
  Status:          string
  ProcessType:     string
  LastModifiedDate:string
}

export interface SFValidationRule {
  Id:              string
  ValidationName:  string
  Active:          boolean
  Description:     string | null
  EntityDefinition:{ QualifiedApiName: string } | null
}

export interface SFPermissionSet {
  Id:          string
  Name:        string
  Label:       string
  IsCustom:    boolean
  Description: string | null
}

export interface SFCustomObject {
  Id:               string
  DeveloperName:    string
  Label:            string
  DeploymentStatus: string
  Description:      string | null
}

// ── SOQL ──────────────────────────────────────────────────────────────────────

export interface SFQueryResult {
  records:        Record<string, unknown>[]
  totalSize:      number
  done:           boolean
  nextRecordsUrl: string | null
}

// ── Logs ──────────────────────────────────────────────────────────────────────

export interface SFApexLog {
  Id:              string
  LogUser:         { Name: string }
  Operation:       string
  Application:     string
  Status:          string
  LogLength:       number
  LastModifiedDate:string
}

// ── API interface ─────────────────────────────────────────────────────────────

interface AuthApi {
  login:                  (opts: { orgUrl: string; username: string; password: string; securityToken: string; consumerKey: string; consumerSecret: string }) => Promise<{ success: boolean; session?: SFSessionInfo; error?: string }>
  loginClientCredentials: (opts: { orgUrl: string; consumerKey: string; consumerSecret: string }) => Promise<{ success: boolean; session?: SFSessionInfo; error?: string }>
  logout:     ()                   => Promise<{ success: boolean }>
  getSession: ()                   => Promise<{ hasSession: boolean; session: SFSessionInfo | null }>
  getUserInfo:()                   => Promise<{ success: boolean; error?: string }>
}

interface OrgApi {
  orgInfo: () => Promise<{ success: boolean; error?: string }>
  limits:  () => Promise<{ success: boolean; limits?: SFLimits; error?: string }>
  users:   () => Promise<{ success: boolean; users?: SFUser[]; totalSize?: number; error?: string }>
}

interface SObjectsApi {
  list:     ()              => Promise<{ success: boolean; sobjects?: SFSObjectRef[]; error?: string }>
  describe: (type: string)  => Promise<{ success: boolean; fields?: SFField[]; childRelationships?: SFChildRelationship[]; name?: string; label?: string; custom?: boolean; error?: string }>
}

interface MetadataApi {
  apexClasses:     ()           => Promise<{ success: boolean; records?: SFApexClass[];     totalSize?: number; error?: string }>
  apexClassBody:   (id: string) => Promise<{ success: boolean; Body?: string; Name?: string; Status?: string; ApiVersion?: number; error?: string }>
  apexTriggers:    ()           => Promise<{ success: boolean; records?: SFApexTrigger[];   totalSize?: number; error?: string }>
  apexTriggerBody: (id: string) => Promise<{ success: boolean; Body?: string; Name?: string; TableEnumOrId?: string; error?: string }>
  flows:           ()           => Promise<{ success: boolean; records?: SFFlow[];          totalSize?: number; error?: string }>
  validationRules: ()           => Promise<{ success: boolean; records?: SFValidationRule[];totalSize?: number; error?: string }>
  permissionSets:  ()           => Promise<{ success: boolean; records?: SFPermissionSet[]; totalSize?: number; error?: string }>
  customObjects:   ()           => Promise<{ success: boolean; records?: SFCustomObject[];  totalSize?: number; error?: string }>
}

interface SoqlApiInterface {
  query:     (soql: string)           => Promise<{ success: boolean } & Partial<SFQueryResult> & { error?: string }>
  queryMore: (nextRecordsUrl: string) => Promise<{ success: boolean } & Partial<SFQueryResult> & { error?: string }>
}

interface LogsApi {
  getLogs:       ()                   => Promise<{ success: boolean; records?: SFApexLog[]; totalSize?: number; error?: string }>
  getLogBody:    (id: string)         => Promise<{ success: boolean; body?: string; error?: string }>
  deleteLogs:    (ids: string[])      => Promise<{ success: boolean; deleted?: number; failed?: number; error?: string }>
  deleteAllLogs: ()                   => Promise<{ success: boolean; deleted?: number; failed?: number; error?: string }>
}

interface Api {
  minimize: () => void
  maximize: () => void
  close:    () => void
  auth:     AuthApi
  org:      OrgApi
  sobjects: SObjectsApi
  metadata: MetadataApi
  soql:     SoqlApiInterface
  logs:     LogsApi
}

declare global {
  interface Window { api: Api }
}
