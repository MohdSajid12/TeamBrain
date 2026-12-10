import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, Users, Folder, BookOpen, UploadCloud, FolderPlus, PenSquare, UserPlus, ArrowRight, HardDrive } from 'lucide-react'
import StatCard from '../components/common/StatCard'
import ActivityItem from '../components/common/ActivityItem'
import FileIcon, { fileTypeLabel } from '../components/common/FileIcon'
import UploadModal from '../components/documents/UploadModal'
import FolderFormModal from '../components/folders/FolderFormModal'
import { Spinner, ErrorState, EmptyState, Button } from '../components/ui'
import { dashboardService } from '../services/team.service'
import { folderService } from '../services/document.service'
import { useFetch } from '../hooks/useFetch'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { useDocumentActions } from '../hooks/useDocumentActions'
import { formatBytes, formatDate, greeting } from '../utils/format'

export default function Dashboard() {
  const { user, workspace, canEditContent, canManageTeam } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => dashboardService.get(), [])
  const { data: folders } = useFetch(() => folderService.list(), [])
  const [uploadOpen, setUploadOpen] = useState(false)
  const [folderOpen, setFolderOpen] = useState(false)
  const { handlers, modals } = useDocumentActions({ folders: folders || [], onChange: reload })

  if (loading && !data) return <Spinner label="Loading your workspace..." />
  if (error) return <ErrorState message={error} onRetry={reload} />

  const { stats, recentDocuments, recentActivities } = data
  const firstName = user?.name?.split(' ')[0]

  const quickActions = [
    { label: 'Upload document', icon: UploadCloud, onClick: () => setUploadOpen(true), show: true },
    { label: 'Create folder', icon: FolderPlus, onClick: () => setFolderOpen(true), show: canEditContent },
    { label: 'Write article', icon: PenSquare, onClick: () => navigate('/knowledge-base/new'), show: canEditContent },
    { label: 'Invite teammate', icon: UserPlus, onClick: () => navigate('/team?invite=1'), show: canManageTeam },
  ].filter((a) => a.show)

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-brand-600/50 blur-3xl" />
        <div className="absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-brand-200">{workspace?.name}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {greeting()}, {firstName} 👋
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              {stats.documents === 0 && stats.articles === 0
                ? 'Your workspace is ready. Upload your first documents or write a knowledge article to get your team started.'
                : `Your team has ${stats.documents} document${stats.documents === 1 ? '' : 's'} and ${stats.articles} knowledge article${stats.articles === 1 ? '' : 's'} in one place.`}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10">
            <HardDrive className="h-5 w-5 text-brand-300" />
            <div>
              <p className="text-xs text-slate-400">Storage used</p>
              <p className="font-bold">{formatBytes(stats.storageUsed)}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={FileText} label="Total Documents" value={stats.documents} to="/documents" tone="brand" />
        <StatCard icon={Users} label="Total Team Members" value={stats.members} hint={`${stats.activeMembers} active`} to="/team" tone="blue" />
        <StatCard icon={Folder} label="Total Folders" value={stats.folders} to="/folders" tone="amber" />
        <StatCard
          icon={BookOpen}
          label="Total Knowledge Articles"
          value={stats.articles}
          hint={canEditContent ? `${stats.publishedArticles} published` : undefined}
          to="/knowledge-base"
          tone="green"
        />
      </section>

      {/* Quick actions */}
      <section className="card p-5">
        <h2 className="mb-4 text-base font-bold text-navy-900">Quick actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-brand-300 hover:bg-lavender"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold text-navy-900">{label}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent documents */}
        <section className="card lg:col-span-3">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-base font-bold text-navy-900">Recent document uploads</h2>
            <Link to="/documents" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {recentDocuments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents yet"
              description="Upload PDFs, Word documents or text files to share them with your team."
              action={
                <Button icon={UploadCloud} onClick={() => setUploadOpen(true)}>
                  Upload document
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {recentDocuments.map((doc) => (
                <li key={doc._id}>
                  <button onClick={() => handlers.onView(doc)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-lavender">
                    <FileIcon type={doc.fileType} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-navy-900">{doc.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {fileTypeLabel(doc.fileType)} · {formatBytes(doc.size)} · {doc.uploadedBy?.name || doc.uploaderName}
                      </p>
                    </div>
                    <span className="hidden text-xs text-slate-400 sm:block">{formatDate(doc.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent activity */}
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-base font-bold text-navy-900">Recent activities</h2>
            <Link to="/activity" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-slate-500">No activity yet.</p>
          ) : (
            <div className="space-y-4 border-t border-slate-100 px-5 py-4">
              {recentActivities.map((a) => (
                <ActivityItem key={a._id} activity={a} compact />
              ))}
            </div>
          )}
        </section>
      </div>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={reload} folders={folders || []} />
      <FolderFormModal
        open={folderOpen}
        onClose={() => setFolderOpen(false)}
        onSubmit={async (values) => {
          const folder = await folderService.create(values)
          toast.success(`Folder “${folder.name}” created`)
          reload()
        }}
      />
      {modals}
    </div>
  )
}
