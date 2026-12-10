export const ROLES = Object.freeze({
  ADMIN: 'admin',
  MANAGER: 'manager',
  EMPLOYEE: 'employee',
});

export const ROLE_VALUES = Object.values(ROLES);

export const MEMBER_STATUS = Object.freeze({ ACTIVE: 'active', INACTIVE: 'inactive' });

export const ARTICLE_STATUS = Object.freeze({ DRAFT: 'draft', PUBLISHED: 'published' });

export const DOCUMENT_TYPES = Object.freeze({
  pdf: ['application/pdf'],
  docx: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
    'application/zip',
  ],
  txt: ['text/plain'],
});

export const DOCUMENT_MIME = Object.freeze({
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain; charset=utf-8',
});

export const IMAGE_TYPES = Object.freeze({
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  webp: ['image/webp'],
});

export const MAX_IMAGE_SIZE_MB = 2;

export const ACTIVITY_ACTIONS = Object.freeze([
  'workspace.created',
  'workspace.updated',
  'document.uploaded',
  'document.deleted',
  'document.renamed',
  'document.moved',
  'folder.created',
  'folder.renamed',
  'folder.deleted',
  'article.created',
  'article.updated',
  'article.deleted',
  'article.published',
  'article.unpublished',
  'member.invited',
  'member.joined',
  'member.removed',
  'member.role_updated',
  'member.status_updated',
]);
