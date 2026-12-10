export type Status = 'pending' | 'approved' | 'changes_requested'

export interface Project {
  id: string
  title: string
  client_name: string | null
  description: string | null
  created_at: string
}

export interface Update {
  id: string
  project_id: string
  title: string
  body: string | null
  evidence_path: string | null
  status: Status
  created_at: string
}

export interface Approval {
  id: string
  update_id: string
  decision: Exclude<Status, 'pending'>
  feedback: string | null
  created_at: string
}

export interface SharedUpdate {
  id: string
  title: string
  body: string | null
  evidence_path: string | null
  status: Status
  created_at: string
  latest_feedback: string | null
}

export interface SharedProject {
  title: string
  client_name: string | null
  description: string | null
  updates: SharedUpdate[]
}
