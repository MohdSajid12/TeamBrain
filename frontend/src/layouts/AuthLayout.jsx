import { Outlet } from 'react-router-dom'
import { FileText, FolderKanban, BookOpen, ShieldCheck } from 'lucide-react'
import Logo from '../components/common/Logo'

const features = [
  { icon: FileText, title: 'All your documents', text: 'Upload, preview and organise PDFs, Word files and notes.' },
  { icon: BookOpen, title: 'A living knowledge base', text: 'Write guides and policies your whole team can find.' },
  { icon: FolderKanban, title: 'Organised by folders', text: 'Keep every department’s files in the right place.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Each company gets its own isolated, role-protected workspace.' },
]

export default function AuthLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-white">
      <div className="no-scrollbar flex w-full flex-col overflow-y-auto px-6 py-6 sm:px-12 lg:w-[52%] xl:px-20">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
        <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} TeamBrain. All rights reserved.</p>
      </div>

      <div className="relative hidden flex-1 overflow-hidden bg-navy-900 lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="no-scrollbar relative flex w-full flex-col overflow-y-auto px-12 py-6 xl:px-16">
          <div className="my-auto">
            <span className="mb-3 inline-flex w-fit items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-200 ring-1 ring-white/15">
              Team knowledge, organised
            </span>
            <h2 className="max-w-lg text-2xl font-extrabold leading-tight tracking-tight text-white [@media(min-height:760px)]:text-4xl">
              One home for your company’s <span className="text-brand-300">documents and know-how.</span>
            </h2>
            <p className="mt-3 max-w-md text-sm text-slate-300">
              Stop digging through chats and inboxes. TeamBrain keeps files, guides and people in one shared workspace.
            </p>
            <div className="mt-6 grid max-w-xl gap-3 sm:grid-cols-2">
              {features.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-semibold text-white">{title}</p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400 [@media(max-height:560px)]:hidden">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
