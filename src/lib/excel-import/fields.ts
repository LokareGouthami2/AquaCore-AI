/** AquaCore fields an Excel column can be mapped to, and what they feed. */
export interface AquaCoreField {
  key: string;
  label: string;
  required?: boolean;
  hint?: string;
}

export const AQUACORE_FIELDS: AquaCoreField[] = [
  // --- identity: at least one of these two must be mapped ---------------
  { key: "studentName", label: "Student Name", hint: "Used to match an existing student, or create a new one if there's no match" },
  { key: "studentCode", label: "Student ID", hint: "Optional — if your sheet has its own ID column. Auto-generated for new students otherwise" },

  // --- roster fields: only used the first time a student is created,
  // or to update their profile on a later re-upload ----------------------
  { key: "dob", label: "Date of Birth" },
  { key: "age", label: "Age (years)", hint: "Used to estimate Date of Birth if that column isn't in your sheet" },
  { key: "gender", label: "Gender" },
  { key: "batch", label: "Batch / Group" },
  { key: "primaryStroke", label: "Primary Stroke" },
  { key: "secondaryStroke", label: "Secondary Stroke" },
  { key: "eventFocus", label: "Event Focus" },
  { key: "notes", label: "Coach Notes", hint: "Any free-text column — appended to the student's notes" },

  // --- history fields: create dated EventTiming / PhysicalRecord rows ---
  { key: "date", label: "Date", hint: "Required only for rows with a timing or physical measurement" },
  { key: "event", label: "Event", hint: "e.g. 100m Freestyle — required together with Timing" },
  { key: "timing", label: "Timing", hint: "mm:ss.hh or plain seconds, e.g. 1:08.40 or 68.40" },
  { key: "meetName", label: "Meet Name" },
  { key: "height", label: "Height (cm)" },
  { key: "weight", label: "Weight (kg)" },
  { key: "physicalLoad", label: "Physical Load (0-10)" },
  { key: "mentalLoad", label: "Mental Load (0-10)" },
  { key: "sleepHours", label: "Sleep (hours)" },
];

export const IGNORE_FIELD = "__ignore__";
