export enum WorkflowStage {
  INTAKE = "intake",
  FILE_REGISTRATION = "file_registration",
  FILE_CLASSIFICATION = "file_classification",
  EXTRACTION = "extraction",
  INTENT_CLASSIFICATION = "intent_classification",
  STATE_SYNTHESIS = "state_synthesis",
  MISSING_INFO_DETECTION = "missing_info_detection",
  CLARIFICATION = "clarification",
  PLANNING = "planning",
  DOWNSTREAM_HANDOFF = "downstream_handoff",
  ARTIFACT_GENERATION = "artifact_generation",
  REVIEW = "review",
  COMPLETE = "complete",
}

export enum ProjectType {
  SOLAR = "Solar",
  WIND = "Wind",
  BESS = "BESS",
  HYBRID = "Hybrid",
  DATA_CENTER = "Data Center",
  OTHER = "Other",
}

export enum FileRole {
  PROJECT_OVERVIEW = "project_overview",
  SITE_PLAN = "site_plan",
  EQUIPMENT_SCHEDULE = "equipment_schedule",
  INTERCONNECTION_DATA = "interconnection_data",
  UTILITY_DOCUMENT = "utility_document",
  STUDY_ASSUMPTIONS = "study_assumptions",
  PSSE_INPUT = "psse_input",
  ONE_LINE_DIAGRAM = "one_line_diagram",
  REACTIVE_CAPABILITY = "reactive_capability",
  DYNAMIC_MODEL = "dynamic_model",
  WEATHER_DATA = "weather_data",
  UNKNOWN = "unknown",
}

export enum FileStatus {
  REGISTERED = "registered",
  CLASSIFYING = "classifying",
  CLASSIFIED = "classified",
  PARSING = "parsing",
  PARSED = "parsed",
  EXTRACTING = "extracting",
  EXTRACTED = "extracted",
  FAILED = "failed",
}

export enum IntentType {
  CREATE_PROJECT_WORKSPACE = "create_project_workspace",
  ANALYZE_UPLOADED_FILES = "analyze_uploaded_files",
  BUILD_DASHBOARD = "build_dashboard",
  BUILD_WORKSTATION = "build_workstation",
  EXTRACT_PROJECT_DATA = "extract_project_data",
  PREPARE_PSSE_INPUTS = "prepare_psse_inputs",
  GENERATE_PSSE_PLAN = "generate_psse_plan",
  SUMMARIZE_PROJECT = "summarize_project",
  REQUEST_MISSING_INFORMATION = "request_missing_information",
  MODIFY_EXISTING_PROJECT = "modify_existing_project",
  EXPORT_ARTIFACTS = "export_artifacts",
}

export enum QuestionPriority {
  BLOCKING = "blocking",
  HIGH = "high",
  MEDIUM = "medium",
  LOW = "low",
}

export enum ConfidenceLevel {
  HIGH = "high",
  MEDIUM = "medium",
  LOW = "low",
  UNVERIFIED = "unverified",
}

export enum JobStatus {
  PENDING = "pending",
  RUNNING = "running",
  COMPLETED = "completed",
  FAILED = "failed",
}

export enum AgentAction {
  ASK_CLARIFICATION = "ask_clarification",
  PARSE_FILE = "parse_file",
  EXTRACT_ENTITIES = "extract_entities",
  SUMMARIZE_STATE = "summarize_state",
  CREATE_PLAN = "create_plan",
  PREPARE_PSSE_OUTPUT = "prepare_psse_output",
  WAIT_FOR_CONFIRMATION = "wait_for_confirmation",
  CLASSIFY_FILES = "classify_files",
  DETECT_MISSING_INFO = "detect_missing_info",
}

export enum AuditAction {
  PROJECT_CREATED = "project_created",
  FILE_UPLOADED = "file_uploaded",
  FILE_CLASSIFIED = "file_classified",
  EXTRACTION_STARTED = "extraction_started",
  EXTRACTION_COMPLETED = "extraction_completed",
  INTENT_CLASSIFIED = "intent_classified",
  CLARIFICATION_ASKED = "clarification_asked",
  CLARIFICATION_ANSWERED = "clarification_answered",
  PLAN_GENERATED = "plan_generated",
  ARTIFACT_CREATED = "artifact_created",
  WORKFLOW_TRANSITION = "workflow_transition",
  CONVERSATION_TURN = "conversation_turn",
  GEMINI_CALL = "gemini_call",
  GEMINI_VALIDATION_FAILURE = "gemini_validation_failure",
}
