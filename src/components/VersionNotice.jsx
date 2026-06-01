import { Button } from './ui'

export default function VersionNotice({ versionState }) {
  if (!versionState?.showPrompt) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6">
      <section className="w-full max-w-sm rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center text-amber-950 shadow-xl">
        <p className="text-lg font-semibold">تحديث جديد مطلوب</p>
        <p className="mt-2 text-sm">
          توجد نسخة أحدث من اللعبة. سيتم تحديث الصفحة تلقائياً حتى يعمل كل اللاعبين على نفس النسخة.
        </p>
        <p className="mt-2 text-xs text-amber-800" dir="ltr">
          current: {versionState.current.version}
          <br />
          latest: {versionState.latest?.version}
        </p>
        <div className="mt-4">
          <Button className="!min-h-11 !text-base" onClick={versionState.reload}>
            تحديث الآن
          </Button>
        </div>
      </section>
      </div>
  )
}
