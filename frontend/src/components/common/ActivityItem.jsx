import {
  FileUp,
  FileX,
  FilePen,
  FolderPlus,
  FolderPen,
  FolderX,
  FolderInput,
  BookPlus,
  BookOpen,
  BookX,
  Eye,
  EyeOff,
  UserPlus,
  UserMinus,
  UserCog,
  Mail,
  Building2,
  Activity as ActivityIcon,
} from 'lucide-react'
import { formatDateTime, timeAgo } from '../../utils/format'

const ICONS = {
  'workspace.created': [Building2, 'bg-brand-50 text-brand-600'],
  'workspace.updated': [Building2, 'bg-brand-50 text-brand-600'],
  'document.uploaded': [FileUp, 'bg-emerald-50 text-emerald-600'],
  'document.deleted': [FileX, 'bg-red-50 text-red-600'],
  'document.renamed': [FilePen, 'bg-sky-50 text-sky-600'],
  'document.moved': [FolderInput, 'bg-sky-50 text-sky-600'],
  'folder.created': [FolderPlus, 'bg-amber-50 text-amber-600'],
  'folder.renamed': [FolderPen, 'bg-amber-50 text-amber-600'],
  'folder.deleted': [FolderX, 'bg-red-50 text-red-600'],
  'article.created': [BookPlus, 'bg-brand-50 text-brand-600'],
  'article.updated': [BookOpen, 'bg-brand-50 text-brand-600'],
  'article.deleted': [BookX, 'bg-red-50 text-red-600'],
  'article.published': [Eye, 'bg-emerald-50 text-emerald-600'],
  'article.unpublished': [EyeOff, 'bg-slate-100 text-slate-600'],
  'member.invited': [Mail, 'bg-sky-50 text-sky-600'],
  'member.joined': [UserPlus, 'bg-emerald-50 text-emerald-600'],
  'member.removed': [UserMinus, 'bg-red-50 text-red-600'],
  'member.role_updated': [UserCog, 'bg-brand-50 text-brand-600'],
  'member.status_updated': [UserCog, 'bg-amber-50 text-amber-600'],
}

export default function ActivityItem({ activity, compact = false }) {
  const [Icon, color] = ICONS[activity.action] || [ActivityIcon, 'bg-slate-100 text-slate-600']
  return (
    <div className="flex gap-3">
      <span className={`flex shrink-0 items-center justify-center rounded-xl ${color} ${compact ? 'h-8 w-8' : 'h-10 w-10'}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-navy-900 ${compact ? 'text-sm' : 'text-sm font-medium'}`}>{activity.message}</p>
        <p className="mt-0.5 text-xs text-slate-400" title={formatDateTime(activity.createdAt)}>
          {compact ? timeAgo(activity.createdAt) : `${formatDateTime(activity.createdAt)} · ${timeAgo(activity.createdAt)}`}
        </p>
      </div>
    </div>
  )
}
