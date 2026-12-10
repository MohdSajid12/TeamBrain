export const ROLES = { ADMIN: 'admin', MANAGER: 'manager', EMPLOYEE: 'employee' }

export const ROLE_LABELS = {
  admin: 'Workspace Admin',
  manager: 'Manager',
  employee: 'Employee',
}

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))

export const FILE_TYPES = [
  { value: 'pdf', label: 'PDF' },
  { value: 'docx', label: 'DOCX' },
  { value: 'txt', label: 'TXT' },
]

export const ACCEPTED_FILES = '.pdf,.docx,.txt'
export const MAX_FILE_SIZE_MB = 10
export const MAX_IMAGE_SIZE_MB = 2

export const FOLDER_COLORS = ['#6938EF', '#2E90FA', '#12B76A', '#F79009', '#F04438', '#EE46BC', '#0BA5EC', '#17152F']
